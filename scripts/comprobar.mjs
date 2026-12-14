// Comprobaciones antes de publicar. GitHub las ejecuta en cada subida (.github/workflows/comprobar.yml)
// y también se pueden lanzar a mano: node scripts/comprobar.mjs
//  1. Cabeceras, pies y mapa del sitio al día (scripts/paginas.mjs --check).
//  2. Que no haya enlaces internos rotos (href y src que empiezan por /).
//  3. Que los JSON se puedan leer y el JavaScript no tenga errores de sintaxis.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, sep, extname } from "node:path";
import { execFileSync } from "node:child_process";

const RAIZ = new URL("..", import.meta.url).pathname;
// Rutas que existen en la misma dirección pero viven en otros repositorios de youniverseslab.
const OTROS_REPOS = ["editor", "convertidor", "bus", "portals", "beats", "revela", "rec", "saladelectura", "escribiendomihistoria", "tallerdepixeles"];
const errores = [];

function archivos(dir = RAIZ) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (n.startsWith(".") || n === "node_modules") return [];
    return statSync(p).isDirectory() ? archivos(p) : [relative(RAIZ, p).split(sep).join("/")];
  });
}
const todos = archivos();

// 1. cabeceras y pies
try { execFileSync(process.execPath, [join(RAIZ, "scripts/paginas.mjs"), "--check"], { stdio: "pipe" }); }
catch (e) { errores.push("Cabeceras, pies o mapa del sitio sin actualizar:\n" + String(e.stdout)); }

// 2. enlaces internos
const existe = (ruta) => {
  const r = decodeURIComponent(ruta.split(/[?#]/)[0]).replace(/^\//, "");
  if (r === "") return existsSync(join(RAIZ, "index.html"));
  const primera = r.split("/")[0];
  if (OTROS_REPOS.includes(primera) && !existsSync(join(RAIZ, primera))) return true; // vive en su propio repositorio
  const p = join(RAIZ, r);
  return [p, p + ".html", join(p, "index.html")].some((x) => existsSync(x) && (statSync(x).isFile()));
};
for (const f of todos.filter((f) => f.endsWith(".html"))) {
  const html = readFileSync(join(RAIZ, f), "utf8");
  for (const m of html.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)) {
    const u = m[1];
    if (u.startsWith("//") || u.startsWith("/_blob/")) continue;
    if (!existe(u)) errores.push(`Enlace roto en ${f}: ${u}`);
  }
}

// 3. JSON y JavaScript
for (const f of todos) {
  const p = join(RAIZ, f), ext = extname(f);
  if (ext === ".json" || f.endsWith(".webmanifest")) {
    try { JSON.parse(readFileSync(p, "utf8")); } catch (e) { errores.push(`JSON no válido: ${f} (${e.message})`); }
  }
  if ((ext === ".js" || ext === ".mjs") && !f.includes("/vendor/") && !f.endsWith(".min.js")) {
    try { execFileSync(process.execPath, ["--experimental-default-type=module", "--check", p], { stdio: "pipe" }); }
    catch (e) { errores.push(`Error de sintaxis en ${f}:\n${String(e.stderr).split("\n").slice(0, 4).join("\n")}`); }
  }
}

if (errores.length) { console.error(errores.join("\n\n") + `\n\n✗ ${errores.length} problema(s).`); process.exit(1); }
console.log(`✓ Todo en orden (${todos.length} archivos revisados).`);
