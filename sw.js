// Service worker de YOUNIVERSES: permite instalar la web como app y abrirla sin conexión.
// Estrategia: siempre primero la red (así nunca se queda una versión vieja) y, si no hay conexión, la copia guardada.
const CACHE = "yv-202612221200";
// Esta dirección la comparten otras apps (/bus, /portals, /tallerdepixeles, /projects…): este service worker solo atiende
// lo que es de la web de YOUNIVERSES y solo borra sus propias copias («yv-…»), nunca las de las demás apps.
const OWN_DIRS = /^\/(img|kit|editor|convertidor|herramientas|en)\//;
const OWN_PAGES = /^\/(catalogo|copia|admin|novedades|contacto|privacidad|terminos|programador|404)?$/;
const own = (p) => OWN_DIRS.test(p) || OWN_PAGES.test(p) || /^\/[^/]+\.[a-z0-9]+$/i.test(p);
const SHELL = ["/", "/estilos.css", "/site.js", "/portada.js", "/img/logo.svg", "/img/simbolo-animado.svg", "/favicon.svg", "/editor/", "/convertidor/", "/kit/kit.css", "/kit/kit.js", "/kit/anima.js", "/kit/fuentes/inter-latin-wght-normal.woff2", "/kit/iconos/secuencia.svg", "/kit/iconos/secuencia-pestana.svg", "/kit/escenas/secuencia.svg", "/i18n.js", "/manifest.webmanifest"];
const SKIP = /\.(mp4|webm|mov|mp3|wav|zip)$/i; // archivos grandes: no se guardan

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("yv-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || !own(url.pathname) || SKIP.test(url.pathname) || req.headers.has("range")) return;
  e.respondWith((async () => {
    try {
      // «no-cache»: pregunta siempre a GitHub si hay versión nueva (si no la hay, responde al momento sin volver a descargar), páginas incluidas
      const res = await fetch(req, { cache: "no-cache" }); // también las páginas: así nunca sale una versión vieja guardada por el navegador
      if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true }); // estilos.css?v=… sin conexión: vale la copia guardada sin «?v»
      if (hit) return hit;
      if (req.mode === "navigate") { const home = await caches.match("/"); if (home) return home; }
      throw err;
    }
  })());
});
