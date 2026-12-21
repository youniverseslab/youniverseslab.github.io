// Escribe marca.json: la lista de todo lo que sale en el kit de marca (/marca), sacada de los mismos archivos que usan
// la web y las apps (kit/iconos, kit/escenas, img/logo*.svg…). Así el kit de marca no se queda nunca atrás:
// si cambia un icono, cambia también aquí. Sirve también para que cualquier chat sepa qué piezas hay.
//   node scripts/marca.mjs          → escribe marca.json
//   node scripts/marca.mjs --check  → solo comprueba que está al día (lo usa GitHub en cada subida)
// Para añadir otra identidad (yiouyi, diosdepiloto): una entrada más en IDENTIDADES con sus logos, colores y letras.
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const RAIZ = new URL("..", import.meta.url).pathname;
const CHECK = process.argv.includes("--check");

// Chapas (kit/chapas): el icono con volumen, para perfiles y redes; las escribe generador/kit.py como los iconos.
// Apps del Lab: id del archivo en el kit → nombre y función (los nombres nuevos de la 4.2)
const APPS = [
  ["secuencia", "Secuencia", "edita tus vídeos"],
  ["alquimia", "Alquimia", "convertidor de archivos"],
  ["pixela", "Pixela", "taller de pixel art"],
  ["orbita", "Órbita", "programa tus vídeos"],
  ["tinta", "Tinta", "escribe tu historia"],
  ["refugio", "Refugio", "tu sala de lectura"],
  ["syds", "Syds", "genera y produce beats"],
  ["portals", "Portals", "del móvil al PC"],
  ["rec", "REC", "pantalla, cámara y voz"],
  ["revela", "Revela", "edita tus fotos"],
  ["projects", "PROjects", "organiza tus proyectos"],
];
const WEB = [["web-contacto", "Contacto", "dibujo de la página de contacto"], ["web-copia", "Copia", "dibujo de la copia de seguridad"]];

const IDENTIDADES = [{
  id: "lab",
  nombre: "YOUNIVERSES Lab",
  logos: [
    { id: "simbolo", nombre: "Símbolo", nota: "El planeta con su anillo. Para avatares, iconos y marcas pequeñas.", svg: "kit/iconos/lab.svg", animado: "kit/escenas/lab.svg", perfiles: true },
    { id: "logo", nombre: "Logo con letras", nota: "Símbolo y nombre. Para cabeceras, portadas y documentos.", claro: "img/logo.svg", oscuro: "img/logo-oscuro.svg" },
    { id: "chapa", nombre: "Chapa", nota: "El símbolo en una chapa con volumen. Para fotos de perfil y redes (fuera del Lab). Anillo oscuro.", svg: "kit/chapas/lab.svg", chapa: true },
    { id: "simbolo-pequeno", nombre: "Símbolo pequeño", nota: "Sin anillo, para 16–32 px (pestaña del navegador).", svg: "kit/iconos/lab-pestana.svg" },
  ],
  apps: APPS.map(([id, nombre, funcion]) => ({ id, nombre, funcion, icono: `kit/iconos/${id}.svg`, pequeno: `kit/iconos/${id}-pestana.svg`, escena: `kit/escenas/${id}.svg`, chapa: `kit/chapas/${id}.svg` })),
  web: WEB.map(([id, nombre, nota]) => ({ id, nombre, nota, escena: `kit/escenas/${id}.svg` })),
  colores: [
    { grupo: "Marca", lista: [
      ["Planeta", "#6C5CE7", "El violeta del Lab: planetas, botones principales. Igual en claro y oscuro.", "--yv-planeta"],
      ["Violeta claro", "#A99EF5", "Anillo y luna en modo claro; detalles.", "--yv-violeta-claro"],
      ["Violeta suave", "#D9D4FB", "Detalles dentro de los planetas, fondos de acento.", "--yv-violeta-suave"],
      ["Anillo en oscuro", "#ECEBF5", "Anillo y luna sobre fondo oscuro (también el texto en oscuro).", "--yv-anillo"],
      ["Acento en oscuro", "#8B7DFF", "Enlaces y acentos sobre fondo oscuro.", "--yv-violet"],
      ["Oro", "#F5B83D", "La estrella fugaz (Novedades, Revela). Solo como chispa.", ""],
    ] },
    { grupo: "Modo claro", lista: [
      ["Tinta", "#12131F", "Texto.", "--yv-ink"],
      ["Gris", "#6B6C7B", "Texto secundario.", "--yv-muted"],
      ["Línea", "#E7E6F0", "Bordes.", "--yv-line"],
      ["Fondo suave", "#F6F5FC", "Fondos de tarjetas y dibujos.", "--yv-soft"],
      ["Blanco", "#FFFFFF", "Fondo y paneles.", "--yv-bg"],
    ] },
    { grupo: "Modo oscuro", lista: [
      ["Fondo oscuro", "#0E0F18", "Fondo.", "--yv-bg"],
      ["Panel oscuro", "#151624", "Paneles.", "--yv-panel"],
      ["Fondo suave oscuro", "#171826", "Fondos de tarjetas y dibujos.", "--yv-soft"],
      ["Línea oscura", "#2B2C40", "Bordes.", "--yv-line"],
      ["Gris claro", "#A4A3B8", "Texto secundario.", "--yv-muted"],
    ] },
    { grupo: "Estados", lista: [
      ["Bien", "#1F9D61", "Hecho, guardado (en oscuro #4CC38A).", "--yv-ok"],
      ["Cuidado", "#B7791F", "Avisos (en oscuro #E5B454).", "--yv-aviso"],
      ["Error", "#D93F45", "Errores y borrar (en oscuro #FF6B70).", "--yv-error"],
    ] },
  ],
  letras: [
    { nombre: "Inter", uso: "La letra del Lab: textos, menús, botones y títulos de la web y del kit.", pesos: [400, 500, 600, 700, 800], archivos: ["kit/fuentes/inter-latin-wght-normal.woff2", "kit/fuentes/inter-latin-ext-wght-normal.woff2"], licencia: "kit/fuentes/licencias/inter-OFL.txt", oficial: "https://rsms.me/inter/" },
  ],
}];

const USO = "Los logos, iconos y dibujos son de YOUNIVERSES (todos los derechos reservados). Puedes usarlos para hablar del Lab, enlazarlo o enseñar sus apps, tal cual: sin cambiar los colores ni las proporciones, sin recortar el anillo y sin usarlos como si fueran tuyos o de otra marca. Las letras tienen su propia licencia (Inter: SIL Open Font License 1.1).";

// comprueba que existen los archivos y calcula una huella de todo (cambia si cambia cualquier pieza)
const archivos = [];
const anota = (f) => { if (!f) return; if (!existsSync(join(RAIZ, f))) throw new Error("No existe " + f); archivos.push(f); };
for (const id of IDENTIDADES) {
  id.logos.forEach((l) => [l.svg, l.animado, l.claro, l.oscuro].forEach(anota));
  id.apps.forEach((a) => [a.icono, a.pequeno, a.escena, a.chapa].forEach(anota));
  id.web.forEach((w) => anota(w.escena));
  id.letras.forEach((l) => [...l.archivos, l.licencia].forEach(anota));
}
// ¿hay en el kit algún icono o escena que no esté en la lista?
const enLista = new Set(archivos);
const sueltos = ["kit/iconos", "kit/escenas", "kit/chapas"].flatMap((d) => readdirSync(join(RAIZ, d)).map((n) => d + "/" + n)).filter((f) => !enLista.has(f));
if (sueltos.length) console.warn("Aviso: en el kit hay archivos que no salen en marca.json:", sueltos.join(", "));

const h = createHash("sha256");
for (const f of archivos.sort()) h.update(f).update(readFileSync(join(RAIZ, f)));
const datos = { _nota: "Lo escribe scripts/marca.mjs: no editar a mano. Kit de marca en /marca.", huella: h.digest("hex").slice(0, 12), uso: USO, identidades: IDENTIDADES };
const texto = JSON.stringify(datos, null, 2) + "\n";
const ruta = join(RAIZ, "marca.json");
const antes = existsSync(ruta) ? readFileSync(ruta, "utf8") : "";
if (CHECK) {
  if (antes !== texto) { console.error("marca.json no está al día: ejecuta node scripts/marca.mjs"); process.exit(1); }
  console.log("✓ marca.json al día");
} else if (antes !== texto) { writeFileSync(ruta, texto); console.log("marca.json actualizado"); } else console.log("marca.json ya estaba al día");
