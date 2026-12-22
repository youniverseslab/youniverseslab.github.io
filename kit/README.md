# Kit común del Lab (`/kit/`)

Lo que comparten todas las apps de YOUNIVERSES Lab: la letra (Inter), los colores, el modo claro/oscuro, el idioma, una cabecera pequeña con vuelta al Lab, el icono y la escena de cada app (fase 4.3) y los componentes (botones, campos, ventanas de alto fijo con pestañas, avisos e iconos de interfaz). Se ven todos juntos en `/kit/muestra` (página de prueba, sin enlazar ni en el mapa del sitio). Para **descargar** logos, iconos, escenas, colores y letras (personas, no código): el kit de marca en `/marca`. El modo y el idioma se guardan con las mismas claves que la web principal (`yv-theme` e `yv-lang`), así que lo que se elige en el Lab se ve igual en cada app, y al revés.

Cada app lo añade cuando le toca, sin cambiar su estética de golpe (eso es la fase 4). De momento lo usan **Revela** y **Secuencia** (`/editor`; siempre oscura y sin la cabecera del kit: su propia barra lleva el icono y el nombre, para no quitar sitio al vídeo).

## Cómo se añade a una app

En el `<head>`, antes de los estilos de la app y **sin `defer`** (así el modo se aplica antes de pintar la página):

```html
<link rel="stylesheet" href="/kit/kit.css">
<script src="/kit/kit.js"></script>
```

Si la app usa escenas (dibujos animados), añade también:

```html
<script src="/kit/anima.js" defer></script>
```

Donde vaya la cabecera, normalmente lo primero del `<body>`:

```html
<div data-yv-cabecera data-app="Revela" data-funcion="edita tus fotos" data-funcion-en="photo editor" data-icono="revela"></div>
```

`data-funcion` (y `data-funcion-en`) y `data-icono` son opcionales: con ellos la cabecera muestra el icono de la app y «Nombre · función».

La cabecera mide `var(--yv-cabecera-alto)` (40 px). Si la app ocupa toda la pantalla, réstalo de su alto: `height: calc(100dvh - var(--yv-cabecera-alto, 0px))`.

### Opciones (en la etiqueta `<script>`)

- `data-idiomas="es en"`: la app está en los dos idiomas. El kit pone `lang` y `data-lang` en `<html>` y muestra el botón ESP/ENG. Por defecto solo español: el kit no toca el idioma y no muestra el botón.
- `data-tema="no"`: la app no tiene modo claro/oscuro (por ejemplo, si siempre es oscura). El kit no toca `data-theme` y no muestra el botón.

## Qué hace

- **Modo claro/oscuro:** pone `data-theme="light"` o `"dark"` en `<html>`. Usa la elección guardada o, si no hay, la del sistema, y la sigue si cambia. Para adaptar la app basta con su CSS (`html[data-theme="dark"] …`).
- **Idioma:** con `data-idiomas="es en"`, pone `data-lang` y `lang` en `<html>`. Los textos fijos pueden ir como `<span class="yv-es">…</span><span class="yv-en">…</span>`.
- **Varias pestañas:** si se cambia el modo o el idioma en otra pestaña del Lab, se aplica también aquí.
- **Colores** (cambian solos en modo oscuro): `--yv-ink` (texto), `--yv-muted` (texto secundario), `--yv-violet` (acento), `--yv-line` (bordes), `--yv-soft` (fondos suaves), `--yv-panel` (paneles), `--yv-bg` (fondo) y `--yv-font` (tipografía).

## Letra, colores y medidas

- **Inter** variable (100–900) en `/kit/fuentes/`, con su licencia en `/kit/fuentes/licencias/`. La web principal la usa también (`estilos.css`). Las letras propias de cada app se quedan para sus títulos.
- Colores: además de los de arriba, `--yv-planeta` (#6C5CE7, siempre igual), `--yv-anillo` (anillo y luna: #A99EF5 en claro, #ECEBF5 en oscuro), `--yv-hueco` (el fondo que asoma en algunos dibujos: ponle el color del fondo donde va la escena), `--yv-violeta-claro`, `--yv-violeta-suave`, y los estados `--yv-ok`, `--yv-aviso`, `--yv-error` (con `-fondo`).
- Letra: `--yv-t-xs` 12 · `-s` 14 · `-m` 16 · `-l` 20 · `-xl` 26 · `-xxl` 34; clases `.yv-titulo`, `.yv-subtitulo`, `.yv-apartado`, `.yv-texto`, `.yv-nota`, `.yv-etiqueta`.
- Radios `--yv-r-s/m/l/pill` (8, 12, 16, 99) y espacios `--yv-e-1…6` (4, 8, 12, 16, 24, 32).

## Iconos y escenas de las apps

- `<span data-yv-icono="revela"></span>`: el icono (quieto). Con `data-pestana`, el de 16 px (sin anillo). Mide 40 px; cámbialo con `width` y `height`.
- `<div data-yv-escena="revela"></div>`: la escena, para cabeceras, fichas y pantallas vacías.
- Apps: `lab`, `secuencia`, `alquimia`, `pixela`, `orbita`, `tinta`, `refugio`, `syds`, `portals`, `rec`, `revela`, `projects` (y `web-contacto`, `web-copia` en escenas). Archivos en `iconos/` y `escenas/`.
- Se meten dentro de la página (no como `<img>`) para seguir el modo claro u oscuro. Con `aria-hidden="true"` en la caja, el dibujo no se lee.
- **Regla de animación** (`anima.js`): la escena se anima una vez al entrar (unos 1,8 s) y acaba en la postura del logo; se repite al pasar el ratón o al tocarla, y en el móvil al volver a verse. Con «reducir movimiento», quieta en la postura final. Los iconos, siempre quietos. Bucles solo cuando informan de algo (convirtiendo, grabando, cargando) y mientras dura.
- Los archivos salen de `materiales/fase4-identidad` (repo privado `projects-datos`) con `generador/kit.py`: no editarlos a mano.

## Componentes

- Botones: `.yv-boton` (principal) y `.yv-secundario`, `.yv-suave`, `.yv-peligro`, `.yv-pequeno`, `.yv-redondo`.
- Campos: `<label class="yv-campo"><span>Nombre</span><input><small>Ayuda</small></label>`; `.yv-mal` si hay error; `.yv-fila` para casillas.
- Ventana de alto fijo con pestañas: `<section class="yv-ventana" data-yv-pestanas style="--yv-ventana-alto: 320px">` con `.yv-pestanas` (botones `role="tab"` con `aria-controls`) y `.yv-ventana-cuerpo` (paneles `role="tabpanel"`). No cambia de tamaño al cambiar de pestaña; lo que no cabe, con barra lateral. Flechas ← → para moverse.
- Avisos: `<div class="yv-aviso yv-ok"><span data-yv-ui="ok"></span><span>Texto</span></div>` (`.yv-info`, `.yv-ok`, `.yv-cuidado`, `.yv-mal`), o uno que aparece un momento: `YV.aviso("Guardado", "ok")`.
- Iconos de interfaz: `<span data-yv-ui="descargar"></span>` (cerrar, mas, menos, atras, adelante, buscar, descargar, subir, borrar, editar, ajustes, copiar, ok, info, aviso, error, menu, mas_opciones, play, pausa, enlace). Toman el color del texto.
- Todo lo que la app añada después a la página (listas, fichas…) se monta solo.

## Desde el código de la app

```js
YV.tema                 // "light" o "dark"
YV.idioma               // "es" o "en"
YV.ponerTema("dark")    // también YV.ponerIdioma("en")
YV.t("Hola", "Hello")   // texto según el idioma
YV.aviso("Guardado", "ok") // aviso que aparece un momento (info, ok, cuidado, mal)
YV.apps                 // lista de apps con icono y escena
document.addEventListener("yv:tema", (e) => { /* e.detail: "light" o "dark" */ });
document.addEventListener("yv:idioma", (e) => { /* e.detail: "es" o "en" */ });
```

## Reglas

- Todo lleva el prefijo `yv-` (clases, variables y eventos) para no chocar con los estilos y el código de cada app.
- La app tiene que seguir funcionando sin el kit (por ejemplo, abierta con doble clic desde el ordenador, donde `/kit/` no existe): la cabecera no aparece y el modo es el del sistema.
- `kit.js`, `kit.css` y `anima.js` se usan en varias apps a la vez: cualquier cambio aquí se prueba en todas las que lo usan.
- Una app que funcione sin conexión tiene que guardar en su `sw.js` los archivos del kit que usa (también las fuentes, los iconos y las escenas).
