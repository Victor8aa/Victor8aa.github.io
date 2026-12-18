(function () {
  'use strict';

  var STORE = { theme: 'portfolio-theme', lang: 'portfolio-lang' }; // preferencias independientes
  var root = document.documentElement;
  var mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var hasIO = 'IntersectionObserver' in window;
  var app = { lang: 'es', theme: 'light' };

  /* ---------- Almacenamiento seguro ---------- */
  function read(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }
  function write(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* sin almacenamiento */ } }
  function onMedia(mq, fn) {
    if (!mq || !mq.addEventListener && !mq.addListener) return;
    if (mq.addEventListener) mq.addEventListener('change', fn); else mq.addListener(fn);
  }

  /* ---------- Tema y idioma: se aplican de inmediato (evita destellos) ---------- */
  function applyTheme(theme) {
    app.theme = theme;
    root.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#171522' : '#F5F6FA');
  }
  var savedTheme = read(STORE.theme);
  applyTheme(savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : (mqDark && mqDark.matches ? 'dark' : 'light'));

  var savedLang = read(STORE.lang);
  app.lang = savedLang === 'en' || savedLang === 'es' ? savedLang : 'es';
  root.lang = app.lang;
  root.setAttribute('data-lang', app.lang);

  // Las animaciones de aparición solo se activan si hay soporte y el usuario no pidió reducir movimiento.
  // Si este archivo no carga, el contenido queda visible.
  var canAnimate = hasIO && !mqReduce.matches;
  if (canAnimate) root.classList.add('js');

  function t(key) {
    var dict = window.I18N || {};
    return (dict[app.lang] && dict[app.lang][key]) || (dict.es && dict.es[key]) || '';
  }

  document.addEventListener('DOMContentLoaded', function () {
    var menu = initMenu();
    var typer = initTypewriter();
    initI18n(menu, typer);
    initThemeControl();
    initActiveLink();
    initIconFallback();
    if (canAnimate) initReveal();
    initProgress();
    initParallax();
  });

  /* =========================================================
     Idioma (ES / EN)
     ========================================================= */
  function initI18n(menu, typer) {
    function apply() {
      Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
        var v = t(el.getAttribute('data-i18n'));
        if (v) el.textContent = v;
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-html]'), function (el) {
        var v = t(el.getAttribute('data-i18n-html')); // textos propios del sitio, no de usuarios
        if (v) el.innerHTML = v;
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-attr]'), function (el) {
        el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
          var parts = pair.split(':');
          var v = t(parts[1]);
          if (parts[0] && v) el.setAttribute(parts[0].trim(), v);
        });
      });
      document.title = t('meta.title');
      var desc = document.querySelector('meta[name="description"]');
      if (desc) desc.setAttribute('content', t('meta.description'));
      root.lang = app.lang;
      root.setAttribute('data-lang', app.lang);
      Array.prototype.forEach.call(document.querySelectorAll('[data-lang-value]'), function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-lang-value') === app.lang));
      });
      menu.refreshLabel();
    }

    apply();
    typer.restart();

    Array.prototype.forEach.call(document.querySelectorAll('[data-lang-value]'), function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-lang-value');
        if (next === app.lang) return;
        app.lang = next;
        write(STORE.lang, next); // no toca el tema
        apply();
        typer.restart();
      });
    });
  }

  /* =========================================================
     Tema claro / oscuro
     ========================================================= */
  function initThemeControl() {
    var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-theme-value]'));
    var timer = null;

    function sync() {
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-value') === app.theme));
      });
    }
    function set(theme, persist) {
      if (theme === app.theme) return;
      if (!mqReduce.matches) {
        root.classList.add('theme-switching');
        clearTimeout(timer);
        timer = setTimeout(function () { root.classList.remove('theme-switching'); }, 450);
      }
      applyTheme(theme);
      if (persist) write(STORE.theme, theme); // no toca el idioma
      sync();
    }

    sync();
    buttons.forEach(function (b) {
      b.addEventListener('click', function () { set(b.getAttribute('data-theme-value'), true); });
    });
    // Si el usuario nunca eligió tema, seguir el del sistema
    onMedia(mqDark, function () {
      var saved = read(STORE.theme);
      if (saved !== 'light' && saved !== 'dark') set(mqDark.matches ? 'dark' : 'light', false);
    });
  }

  /* =========================================================
     Menú móvil
     ========================================================= */
  function initMenu() {
    var toggle = document.querySelector('.nav-toggle');
    var menu = document.getElementById('menu');
    var api = { refreshLabel: function () {} };
    if (!toggle || !menu) return api;

    function refreshLabel() {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.querySelector('.sr-only').textContent = t(open ? 'nav.close' : 'nav.open');
    }
    function setMenu(open) {
      toggle.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
      refreshLabel();
    }

    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    api.refreshLabel = refreshLabel;
    return api;
  }

  /* =========================================================
     Enlace activo según la sección visible
     ========================================================= */
  function initActiveLink() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.site-nav a'));
    var sections = links
      .map(function (a) { return document.querySelector(a.getAttribute('href')); })
      .filter(Boolean);
    if (!hasIO) return;

    function markActive(id) {
      links.forEach(function (a) {
        var active = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-active', active);
        if (active) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) markActive(entry.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { observer.observe(s); });
  }

  /* =========================================================
     Iconos: si un logo no carga, se muestra una insignia con texto
     ========================================================= */
  function initIconFallback() {
    function useFallback(img) {
      var badge = document.createElement('span');
      badge.className = 'skill-icon skill-badge is-fallback';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = img.getAttribute('data-fallback') || '';
      img.replaceWith(badge);
    }
    Array.prototype.forEach.call(document.querySelectorAll('img.skill-icon'), function (img) {
      img.addEventListener('error', function () { useFallback(img); });
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) useFallback(img);
    });
  }

  /* =========================================================
     Aparición escalonada, una sola vez por elemento
     ========================================================= */
  function initReveal() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-stagger]'), function (box) {
      var step = parseInt(box.getAttribute('data-stagger'), 10) || 80;
      var cycle = parseInt(box.getAttribute('data-cycle'), 10) || 6;
      Array.prototype.forEach.call(box.children, function (el, i) {
        el.style.setProperty('--delay', (i % cycle) * step + 'ms');
      });
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        if (entry.isIntersecting) {
          el.classList.add('is-visible');
          observer.unobserve(el);
        } else if (entry.boundingClientRect.top < 0) {
          // Ya quedó arriba de la pantalla (por ejemplo, al entrar con #estudios): mostrar sin animar
          el.classList.add('is-visible', 'is-instant');
          observer.unobserve(el);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    Array.prototype.forEach.call(document.querySelectorAll('.reveal'), function (el) {
      observer.observe(el);
    });
  }

  /* =========================================================
     Barra de progreso de desplazamiento
     ========================================================= */
  function initProgress() {
    var bar = document.querySelector('.scroll-progress span');
    if (!bar) return;
    var ticking = false;

    function update() {
      ticking = false;
      var max = root.scrollHeight - window.innerHeight;
      var y = window.pageYOffset || root.scrollTop || 0;
      var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      bar.style.setProperty('--p', p.toFixed(4));
    }
    function request() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    update();
  }

  /* =========================================================
     Máquina de escribir
     ========================================================= */
  function initTypewriter() {
    var box = document.querySelector('.typewriter');
    var api = { restart: function () {} };
    if (!box) return api;

    var shown = box.querySelector('.tw-shown');
    var rest = box.querySelector('.tw-rest');
    var text = '';
    var i = 0, dir = 1, timer = null;
    var inView = true, tabVisible = !document.hidden;

    function render() {
      // Un espacio final pasa a la parte oculta: así el cursor nunca queda solo al inicio de la línea siguiente
      var typed = text.slice(0, i).replace(/\s+$/, '');
      shown.textContent = typed;
      rest.textContent = text.slice(typed.length);
    }
    function stop() { clearTimeout(timer); timer = null; }
    function schedule(ms) { stop(); timer = setTimeout(tick, ms); }

    function tick() {
      if (!inView || !tabVisible) { timer = null; return; } // en pausa fuera de pantalla
      if (dir === 1) {
        if (i < text.length) { i++; render(); schedule(52 + Math.random() * 38); }
        else { dir = -1; schedule(2000); }               // pausa con la frase completa
      } else {
        if (i > 0) { i--; render(); schedule(24); }
        else { dir = 1; schedule(650); }                 // breve pausa antes de reescribir
      }
    }
    function resume() { if (!timer && !mqReduce.matches && inView && tabVisible) schedule(300); }

    api.restart = function () {
      stop();
      text = t('hero.tagline');
      if (mqReduce.matches) {                             // sin ciclo: frase completa
        i = text.length; render();
        box.classList.add('is-static', 'is-ready');
        return;
      }
      box.classList.remove('is-static');
      i = 0; dir = 1; render();
      box.classList.add('is-ready');
      schedule(450);
    };

    if (hasIO) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) resume(); else stop();
      }).observe(box);
    }
    document.addEventListener('visibilitychange', function () {
      tabVisible = !document.hidden;
      if (tabVisible) resume(); else stop();
    });
    onMedia(mqReduce, function () { api.restart(); });
    return api;
  }

  /* =========================================================
     Profundidad ligera en Inicio (solo puntero fino y sin reducir movimiento)
     ========================================================= */
  function initParallax() {
    var hero = document.querySelector('.hero');
    var visual = document.querySelector('.hero-visual');
    if (!hero || !visual || !window.matchMedia) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var raf = 0, nx = 0, ny = 0;
    function paint() {
      raf = 0;
      visual.style.setProperty('--mx', nx.toFixed(3));
      visual.style.setProperty('--my', ny.toFixed(3));
    }
    hero.addEventListener('pointermove', function (e) {
      if (mqReduce.matches) return;
      var r = hero.getBoundingClientRect();
      nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (!raf) raf = window.requestAnimationFrame(paint);
    });
    hero.addEventListener('pointerleave', function () {
      nx = 0; ny = 0;
      if (!raf) raf = window.requestAnimationFrame(paint);
    });
  }
})();

document.addEventListener('DOMContentLoaded', function () {
  const modal = document.getElementById('game-gallery');
  const screen = document.getElementById('game-screen');
  const buttons = modal.querySelectorAll('[data-shot]');
  document.getElementById('show-game').addEventListener('click', function () {
    modal.showModal();
    modal.scrollTop = 0;
    screen.alt = 'Valatreo · ' + modal.querySelector('[aria-pressed="true"]').textContent;
  });
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      buttons.forEach(function (item) { item.setAttribute('aria-pressed', String(item === button)); });
      screen.src = 'assets/projects/' + button.dataset.shot + '.webp';
      screen.alt = 'Valatreo · ' + button.textContent;
    });
  });
});
