# Kit común del Lab (`/kit/`)

Lo que comparten todas las apps de YOUNIVERSES Lab: los colores, el modo claro/oscuro, el idioma y una cabecera pequeña con vuelta al Lab. El modo y el idioma se guardan con las mismas claves que la web principal (`yv-theme` e `yv-lang`), así que lo que se elige en el Lab se ve igual en cada app, y al revés.

Cada app lo añade cuando le toca, sin cambiar su estética de golpe (eso es la fase 4). De momento lo usa **Revela**.

## Cómo se añade a una app

En el `<head>`, antes de los estilos de la app y **sin `defer`** (así el modo se aplica antes de pintar la página):

```html
<link rel="stylesheet" href="/kit/kit.css">
<script src="/kit/kit.js"></script>
```

Donde vaya la cabecera, normalmente lo primero del `<body>`:

```html
<div data-yv-cabecera data-app="Nombre de la app"></div>
```

La cabecera mide `var(--yv-cabecera-alto)` (40 px). Si la app ocupa toda la pantalla, réstalo de su alto: `height: calc(100dvh - var(--yv-cabecera-alto, 0px))`.

### Opciones (en la etiqueta `<script>`)

- `data-idiomas="es en"`: la app está en los dos idiomas. El kit pone `lang` y `data-lang` en `<html>` y muestra el botón ESP/ENG. Por defecto solo español: el kit no toca el idioma y no muestra el botón.
- `data-tema="no"`: la app no tiene modo claro/oscuro (por ejemplo, si siempre es oscura). El kit no toca `data-theme` y no muestra el botón.

## Qué hace

- **Modo claro/oscuro:** pone `data-theme="light"` o `"dark"` en `<html>`. Usa la elección guardada o, si no hay, la del sistema, y la sigue si cambia. Para adaptar la app basta con su CSS (`html[data-theme="dark"] …`).
- **Idioma:** con `data-idiomas="es en"`, pone `data-lang` y `lang` en `<html>`. Los textos fijos pueden ir como `<span class="yv-es">…</span><span class="yv-en">…</span>`.
- **Varias pestañas:** si se cambia el modo o el idioma en otra pestaña del Lab, se aplica también aquí.
- **Colores** (cambian solos en modo oscuro): `--yv-ink` (texto), `--yv-muted` (texto secundario), `--yv-violet` (acento), `--yv-line` (bordes), `--yv-soft` (fondos suaves), `--yv-panel` (paneles), `--yv-bg` (fondo) y `--yv-font` (tipografía).

## Desde el código de la app

```js
YV.tema                 // "light" o "dark"
YV.idioma               // "es" o "en"
YV.ponerTema("dark")    // también YV.ponerIdioma("en")
YV.t("Hola", "Hello")   // texto según el idioma
document.addEventListener("yv:tema", (e) => { /* e.detail: "light" o "dark" */ });
document.addEventListener("yv:idioma", (e) => { /* e.detail: "es" o "en" */ });
```

## Reglas

- Todo lleva el prefijo `yv-` (clases, variables y eventos) para no chocar con los estilos y el código de cada app.
- La app tiene que seguir funcionando sin el kit (por ejemplo, abierta con doble clic desde el ordenador, donde `/kit/` no existe): la cabecera no aparece y el modo es el del sistema.
- `kit.js` y `kit.css` se usan en varias apps a la vez: cualquier cambio aquí se prueba en todas las que lo usan.
