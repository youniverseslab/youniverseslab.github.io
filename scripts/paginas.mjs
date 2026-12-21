// Mantiene iguales la cabecera y el pie de todas las páginas, pone la versión (?v=) a estilos.css y a los .js compartidos, escribe en la portada las apps elegidas en el catálogo
// (campo «portada» de catalogo.json, con portada.js) y rehace el mapa del sitio.
//   node scripts/paginas.mjs          → aplica los cambios
//   node scripts/paginas.mjs --check  → solo comprueba (falla si algo no está al día); lo usa GitHub en cada subida
// La cabecera y el pie se editan en plantillas/cabecera.html y plantillas/pie.html.
import { readFileSync, writeFileSync, readdirSync, statSync, lstatSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, sep } from "node:path";
import vm from "node:vm";

const RAIZ = new URL("..", import.meta.url).pathname;
const SITIO = "https://youniverseslab.github.io";
const CHECK = process.argv.includes("--check");
// Páginas que no llevan la cabecera común (tienen la suya) o que no van al mapa del sitio.
const SIN_CABECERA = new Set(["admin.html"]);
const FUERA_DEL_MAPA = new Set(["404.html", "admin.html", "marca.html"]); // marca: kit de marca, oculto de momento
// Rutas que viven en otros repositorios pero forman parte de la web principal.
const EXTRA_EN_MAPA = ["/editor/", "/convertidor/"];

const quitarComentario = (s) => s.replace(/^<!--[\s\S]*?-->\n/, "").trim();
const CABECERA = quitarComentario(readFileSync(join(RAIZ, "plantillas/cabecera.html"), "utf8"));
const PIE = quitarComentario(readFileSync(join(RAIZ, "plantillas/pie.html"), "utf8"));

function paginas(dir = RAIZ) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (n.startsWith(".") || ["node_modules", "plantillas", "scripts", "img", "kit"].includes(n)) return [];
    if (lstatSync(p).isSymbolicLink()) return []; // un enlace a otro repo (por ejemplo, para probar) no es parte de la web
    if (statSync(p).isDirectory()) return paginas(p);
    return n.endsWith(".html") ? [relative(RAIZ, p).split(sep).join("/")] : [];
  });
}
// ruta pública de un archivo: index.html → carpeta/, otros → sin .html
const ruta = (f) => "/" + f.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");

function cabeceraPara(f, html) {
  const r = ruta(f);
  // idioma: en las páginas con versión en el otro idioma, los botones llevan a esa página
  const alt = {};
  for (const m of html.matchAll(/<link rel="alternate" hreflang="(es|en)" href="([^"]+)">/g)) alt[m[1]] = m[2].replace(SITIO, "");
  const idioma = alt.es && alt.en
    ? `<div class="lang" role="group" aria-label="Idioma / Language">\n          <a data-set-lang="es" href="${alt.es}" aria-label="Español">ESP</a><a data-set-lang="en" href="${alt.en}" aria-label="English">ENG</a>\n        </div>`
    : `<div class="lang" role="group" aria-label="Idioma / Language">\n          <button type="button" data-set-lang="es" aria-label="Español">ESP</button><button type="button" data-set-lang="en" aria-label="English">ENG</button>\n        </div>`;
  let c = CABECERA.replace("{{IDIOMA}}", idioma);
  // marca en el menú la sección actual
  c = c.replace(/<nav>([\s\S]*?)<\/nav>/, (_, nav) => "<nav>" + nav.replace(/<a ([^>]*?)href="([^"]+)"/g, (m, antes, href) => {
    const activa = href === "/" ? r === "/" : r === href || r === href + "/" || r.startsWith(href + "/");
    if (!activa) return m;
    return `<a ${antes}href="${href}" data-activa`;
  }).replace(/<a ([^>]*)data-activa([^>]*)>/, (m, a, b) => {
    const attrs = (a + b).replace(/\s+/g, " ").trim();
    return /class="/.test(attrs) ? `<a ${attrs.replace(/class="([^"]*)"/, 'class="$1 on"')}>` : `<a ${attrs} class=on>`;
  }) + "</nav>");
  return c;
}

let cambios = 0;
const escribir = (f, nuevo) => {
  const p = join(RAIZ, f), viejo = readFileSync(p, "utf8");
  if (viejo === nuevo) return;
  cambios++;
  if (CHECK) console.log("No está al día: " + f);
  else writeFileSync(p, nuevo);
};

// ---------- versión de los estilos y scripts compartidos ----------
// Cada página pide /estilos.css?v=… (y lo mismo con los .js de la raíz) con una huella de su contenido: cuando cambian,
// cambia la dirección y ningún navegador ni la caché de GitHub pueden servir la versión vieja junto a una página nueva.
const VERSIONADOS = ["estilos.css", "site.js", "portada.js", "catalogo.js", "copia.js"];
const huella = Object.fromEntries(VERSIONADOS.map((n) => [n, createHash("sha256").update(readFileSync(join(RAIZ, n))).digest("hex").slice(0, 8)]));
const versionar = (html) => html.replace(/(\s(?:href|src)=")\/(estilos\.css|site\.js|portada\.js|catalogo\.js|copia\.js)(?:\?v=[^"]*)?"/g, (_, a, n) => `${a}/${n}?v=${huella[n]}"`);

const todas = paginas();
for (const f of todas) {
  const html = readFileSync(join(RAIZ, f), "utf8");
  let nuevo = versionar(html);
  if (!SIN_CABECERA.has(f) && /<header class="top">/.test(html)) {
    nuevo = nuevo.replace(/<header class="top">[\s\S]*?<\/header>/, cabeceraPara(f, nuevo));
    nuevo = nuevo.replace(/<footer>[\s\S]*?<\/footer>/, PIE);
  }
  escribir(f, nuevo);
}

// ---------- apps de la portada (desde catalogo.json, con portada.js) ----------
{
  const caja = { };
  vm.runInNewContext(readFileSync(join(RAIZ, "portada.js"), "utf8"), caja);
  const { proyectos } = JSON.parse(readFileSync(join(RAIZ, "catalogo.json"), "utf8"));
  const dentro = caja.yvPortada.html(proyectos);
  const bloque = `<!-- portada-apps: se rehace sola desde catalogo.json (node scripts/paginas.mjs) -->\n      <div id="portada-apps" data-firma="${caja.yvPortada.firma(dentro)}">${dentro}</div>\n      <!-- /portada-apps -->`;
  const html = readFileSync(join(RAIZ, "index.html"), "utf8");
  if (!/<!-- portada-apps[\s\S]*?<!-- \/portada-apps -->/.test(html)) { console.log("index.html no tiene el hueco de las apps de la portada"); process.exit(1); }
  escribir("index.html", html.replace(/<!-- portada-apps[\s\S]*?<!-- \/portada-apps -->/, () => bloque));
}

// ---------- mapa del sitio ----------
const urls = [];
for (const f of todas) {
  if (FUERA_DEL_MAPA.has(f)) continue;
  const html = readFileSync(join(RAIZ, f), "utf8");
  if (/<meta name="robots" content="noindex/.test(html)) continue;
  const canon = (html.match(/<link rel="canonical" href="([^"]+)">/) || [])[1] || SITIO + ruta(f);
  const alt = [...html.matchAll(/<link rel="alternate" hreflang="(es|en)" href="([^"]+)">/g)].map((m) => [m[1], m[2]]);
  urls.push({ loc: canon, alt });
}
for (const r of EXTRA_EN_MAPA) urls.push({ loc: SITIO + r, alt: [] });
const orden = (u) => [u.loc === SITIO + "/" ? 0 : u.alt.length ? 2 : 1, u.loc];
urls.sort((a, b) => { const [x, y] = [orden(a), orden(b)]; return x[0] - y[0] || x[1].localeCompare(y[1]); });
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
  urls.map((u) => `  <url><loc>${u.loc}</loc>${u.alt.map(([l, h]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${h}"/>`).join("")}</url>`).join("\n") + "\n</urlset>\n";
escribir("sitemap.xml", sitemap);

if (CHECK && cambios) { console.log(`\n${cambios} archivo(s) sin actualizar. Ejecuta: node scripts/paginas.mjs`); process.exit(1); }
console.log(CHECK ? "Cabeceras, pies y mapa del sitio al día." : `${cambios} archivo(s) actualizados.`);
