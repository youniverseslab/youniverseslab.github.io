# YOUNIVERSES Lab · web principal

Web de **https://youniverseslab.github.io**: inicio, catálogo, páginas de herramientas, copia de seguridad y los archivos comunes (estilos, idioma, iconos) que usan las demás apps.
Las demás apps del Lab viven en sus propios repositorios y se publican en su ruta (`/editor`, `/convertidor`, `/bus`, `/portals`, `/projects`…).

**PROjects** (el organizador) ya no está aquí: desde el 20/12/2026 vive en su propio repositorio, `youniverseslab/projects`, y sus datos en el privado `youniverseslab/projects-datos`. Esta web solo la nombra en `copia.js` (la copia de seguridad trae su lista de GitHub) y en `sw.js` (no la atiende: tiene su propio repositorio).

## Cómo se edita

- **Cabecera y pie de todas las páginas:** `plantillas/cabecera.html` y `plantillas/pie.html`. Después, `node scripts/paginas.mjs` los copia a todas las páginas y rehace `sitemap.xml`.
- **Versión de los estilos y scripts compartidos:** las páginas piden `/estilos.css?v=…` (y lo mismo con `site.js`, `portada.js`, `catalogo.js` y `copia.js`) con una huella de su contenido. `node scripts/paginas.mjs` la pone al día; si se olvida, GitHub lo hace solo al subir. Así nadie ve una página nueva con estilos viejos.
- **Aire bajo la cabecera, igual en todas las páginas:** con dibujo o símbolo, unos 24 px hasta el dibujo y 42 px hasta el título (como la portada); sin dibujo, el título a unos 30 px; en las herramientas, la miga de pan a 24 px. Las reglas están juntas al final de la parte de dibujos de `estilos.css`. Los dibujos de cabecera (`svg.ilus`) llevan el `viewBox` recortado a lo que se ve.
- **Estilos compartidos:** `estilos.css`, `site.js` e `i18n.js` también los usan Secuencia (repo `editor`: `site.js`, `i18n.js`) y el Convertidor (los tres). Antes de borrar una regla o una función, buscarla también en esos dos repos.
- **Kit de marca** (`/marca`, oculto de momento: sin enlace, fuera del mapa del sitio y con `noindex`): logos, iconos, escenas, colores y letras del Lab para descargar en SVG (claro u oscuro, quieto o animado), PNG (a medida o en tamaños de perfil), vídeo, paletas (.ase, .gpl, CSS, JSON) o todo en un ZIP. Lee `marca.json`, que escribe `node scripts/marca.mjs` a partir de los archivos del kit (GitHub comprueba en cada subida que está al día). Los PNG, vídeos y el ZIP se hacen en el navegador al pulsar: no se guardan en el repo. Para otra identidad (yiouyi, diosdepiloto), añadirla en `scripts/marca.mjs`. JSZip en `lib/`. **Chapas** (`kit/chapas/`): el icono de cada app en una chapa con volumen (anillo oscuro) para perfiles, redes e iconos para instalar (`img/icon-*.png` y `favicon-180.png`, sobre violeta); dentro de la web y las apps los dibujos siguen planos.
- **Kit común de las apps** (colores, modo claro/oscuro, idioma y cabecera pequeña con vuelta al Lab): `kit/`. Lo usan Revela y PROjects; cómo añadirlo a una app en `kit/README.md`.
- **Catálogo:** desde `/admin` (o editando `catalogo.json`). Las imágenes van en `img/catalogo/`.
- **Apps de la portada:** también desde `/admin`, con «En la portada» (Grande, En la lista o No) y en el orden del catálogo. `portada.js` las pinta igual en dos sitios: `node scripts/paginas.mjs` las deja escritas en `index.html` (entre `<!-- portada-apps -->` y `<!-- /portada-apps -->`) y el navegador las vuelve a leer de `catalogo.json` al abrir la portada. Al guardar desde `/admin`, GitHub rehace solo `index.html` (ver `.github/workflows/comprobar.yml`).
- **Novedades:** en `novedades.html`; las tres más recientes se copian a mano en la portada (`index.html`).
- **Contacto y redes:** `contacto.html`. Solo salen las redes que ya existen (ahora, YouTube @youniverseslab); para añadir una, copiar el enlace de YouTube y cambiar dirección, icono y nombre.
- **Comprobaciones:** `node scripts/comprobar.mjs` revisa enlaces rotos, JSON, errores de sintaxis y que las cabeceras estén al día. GitHub lo ejecuta solo en cada subida.

Sin dependencias ni instalación: solo HTML, CSS y JavaScript.

## Licencia

- **Código** (HTML, CSS, JavaScript y scripts): software libre bajo la [GNU General Public License, versión 3 o posterior](LICENSE). Puedes usarlo, estudiarlo, modificarlo y compartirlo; si distribuyes una versión modificada, también debe ser software libre con su código disponible.
- **Contenido** (textos, imágenes, capturas del catálogo, ilustraciones, logotipos, nombre y marca YOUNIVERSES): © 2026 YOUNIVERSES, todos los derechos reservados. No está incluido en la licencia del código.
