# YOUNIVERSES Lab · web principal

Web de **https://youniverseslab.github.io**: inicio, catálogo, páginas de herramientas, copia de seguridad y los archivos comunes (estilos, idioma, iconos) que usan las demás apps.
Las demás apps del Lab viven en sus propios repositorios y se publican en su ruta (`/editor`, `/convertidor`, `/bus`, `/portals`, `/projects`…).

**PROjects** (el organizador) ya no está aquí: desde el 20/12/2026 vive en su propio repositorio, `youniverseslab/projects`, y sus datos en el privado `youniverseslab/projects-datos`. Esta web solo la nombra en `copia.js` (la copia de seguridad trae su lista de GitHub) y en `sw.js` (no la atiende: tiene su propio repositorio).

## Cómo se edita

- **Cabecera y pie de todas las páginas:** `plantillas/cabecera.html` y `plantillas/pie.html`. Después, `node scripts/paginas.mjs` los copia a todas las páginas y rehace `sitemap.xml`.
- **Kit común de las apps** (colores, modo claro/oscuro, idioma y cabecera pequeña con vuelta al Lab): `kit/`. Cómo usarlo en `kit/README.md`.
- **Catálogo:** desde `/admin` (o editando `catalogo.json`). Las imágenes van en `img/catalogo/`.
- **Apps de la portada:** también desde `/admin`, con «En la portada» (Grande, En la lista o No) y en el orden del catálogo. `portada.js` las pinta igual en dos sitios: `node scripts/paginas.mjs` las deja escritas en `index.html` (entre `<!-- portada-apps -->` y `<!-- /portada-apps -->`) y el navegador las vuelve a leer de `catalogo.json` al abrir la portada. Al guardar desde `/admin`, GitHub rehace solo `index.html` (ver `.github/workflows/comprobar.yml`).
- **Novedades:** en `novedades.html`; las tres más recientes se copian a mano en la portada (`index.html`).
- **Comprobaciones:** `node scripts/comprobar.mjs` revisa enlaces rotos, JSON, errores de sintaxis y que las cabeceras estén al día. GitHub lo ejecuta solo en cada subida.

Sin dependencias ni instalación: solo HTML, CSS y JavaScript.

## Licencia

- **Código** (HTML, CSS, JavaScript y scripts): software libre bajo la [GNU General Public License, versión 3 o posterior](LICENSE). Puedes usarlo, estudiarlo, modificarlo y compartirlo; si distribuyes una versión modificada, también debe ser software libre con su código disponible.
- **Contenido** (textos, imágenes, capturas del catálogo, ilustraciones, logotipos, nombre y marca YOUNIVERSES): © 2026 YOUNIVERSES, todos los derechos reservados. No está incluido en la licencia del código.
