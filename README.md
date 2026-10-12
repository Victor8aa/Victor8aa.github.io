# Portafolio de Víctor Ochoa

Sitio estático (HTML, CSS y JavaScript sin dependencias ni compilación) con cuatro apartados: Inicio, Skills, Proyectos y Estudios. Incluye modo claro/oscuro, español/inglés, efecto de máquina de escribir y animaciones al desplazarse.

## Estructura

```
index.html              Contenido de la página
assets/css/styles.css   Estilos; los colores de ambos temas están en variables al inicio
assets/js/i18n.js       Textos en español e inglés
assets/js/main.js       Tema, idioma, máquina de escribir, animaciones, barra de progreso, menú
.nojekyll               Evita que GitHub Pages procese el sitio con Jekyll
```

Mantén las carpetas juntas: si subes solo `index.html`, la página se verá sin estilos.

## Probar en tu computadora

Abre `index.html` con doble clic, o desde la carpeta del proyecto ejecuta:

```
python3 -m http.server 8000
```

y entra a http://localhost:8000.

## Publicar en GitHub Pages

1. Crea en GitHub un repositorio llamado exactamente `Victor8aa.github.io`.
2. Sube todos los archivos de esta carpeta a la rama `main`.
3. En Settings > Pages elige "Deploy from a branch", rama `main`, carpeta `/ (root)`.
4. Después de uno o dos minutos el sitio estará en https://victor8aa.github.io

## Cómo editar el contenido

- **Textos:** viven en `assets/js/i18n.js` (una entrada por idioma). El HTML conserva el texto en español como respaldo.
- **Proyectos:** en `index.html`, cambia las etiquetas (`<ul class="tags">`) y el `href` de cada tarjeta. Sus descripciones están en `i18n.js` (`projects.pN.*`).
- **Skills:** copia una tarjeta `<li class="skill-card reveal">` y cambia el logo y el nombre. Los logos vienen de [devicon](https://devicon.dev) (versión fija v2.16.0); JavaFX, SQL, SSH y Cisco Packet Tracer son iconos SVG propios dentro del HTML. Los logos negros (GitHub, Flask) llevan la clase `inv-dark` para verse en el tema oscuro.
- **Estudios:** copia un bloque `<li class="timeline-item">` para agregar fechas, cursos o certificaciones, y agrega sus textos en `i18n.js`.
- **Colores:** variables al inicio de `styles.css` (`:root` para el tema claro y `:root[data-theme="dark"]` para el oscuro).

## Preferencias del usuario

El tema y el idioma se guardan por separado en `localStorage` (`portfolio-theme` y `portfolio-lang`). Si no hay tema guardado, se usa el del sistema; el idioma por defecto es español.

## Nota

El diseño sigue las características visuales descritas para el sitio de referencia. No se copió código del repositorio de referencia.
