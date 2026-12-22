// Apps de la portada: se pintan a partir de catalogo.json (campo «portada»: "grande", "lista" o "no"),
// en el mismo orden que el catálogo. Se eligen desde /admin.
// Lo usan dos sitios, para que siempre salga igual:
//  - scripts/paginas.mjs lo deja escrito dentro de index.html (se ve aunque falle el JavaScript, y lo lee Google);
//  - el navegador, al abrir la portada, vuelve a leer catalogo.json y lo cambia solo si el catálogo es distinto.
(function (raiz) {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const T = (es, en) => `<span class="es">${esc(es)}</span><span class="en">${esc(en || es)}</span>`;
  const TIPO = { web: ["Herramienta web", "Web tool"], app: ["App", "App"], programa: ["Programa", "Program"], audio: ["Audio", "Audio"] };
  const ESTADO = { estable: ["Estable", "Stable"], beta: ["Beta", "Beta"], revision: ["En revisión", "Under review"], desarrollo: ["En desarrollo", "In development"], idea: ["Idea", "Idea"], pausado: ["En pausa", "Paused"] };
  const par = (tabla, k) => tabla[k] || [k, k];

  const etiquetas = (p) => `<span class="cat-etq"><span class="cat-tag">${T(...par(TIPO, p.tipo))}</span><span class="cat-tag est-${esc(p.estado)}">${T(...par(ESTADO, p.estado))}</span></span>`;
  // Secuencia (/editor) se abre en otra pestaña en toda la web; las direcciones de fuera, también
  const destino = (p) => (p.url === "/editor" || /^https?:/.test(p.url) ? ` target="_blank" rel="noopener"` : "");
  // Portada en grande: la escena de la app; con CAPTURA, también una captura pequeña encima (opción C de la 4.3).
  const CAPTURA = true;
  const ESCENA = /^[a-z-]+$/;
  const dibujo = (p) => {
    if (!p.escena || !ESCENA.test(p.escena)) return img(p, "p-grande-img", false);
    const cap = CAPTURA && p.imagen ? `<img class="p-captura" src="/${esc(p.imagen)}" alt="" loading="lazy">` : "";
    return `<span class="p-grande-img p-escena"><img class="p-escena-svg" src="/kit/escenas/${p.escena}.svg" alt="" data-yv-en-linea>${cap}</span>`;
  };
  const mini = (p) => p.escena && ESCENA.test(p.escena) ? `<img class="cat-mini cat-icono" src="/kit/iconos/${p.escena}.svg" alt="" data-yv-en-linea>` : img(p, "cat-mini", true);
  const img = (p, cls, perezosa) => p.imagen ? `<img class="${cls}" src="/${esc(p.imagen)}" alt=""${perezosa ? ` loading="lazy"` : ""}>` : `<span class="${cls} cat-sin-img" aria-hidden="true">${esc((p.nombre || "?")[0])}</span>`;

  const grande = (p) => `<a class="p-grande" href="${esc(p.url)}"${destino(p)}>${dibujo(p)}<span class="p-grande-txt">${etiquetas(p)}`
    + `<b>${T(p.nombre, p.nombre_en)}</b><span class="p-desc">${T(p.descripcion, p.descripcion_en)}</span>`
    + `<em>${T((p.accion || "Abrir") + " →", (p.accion_en || p.accion || "Open") + " →")}</em></span></a>`;
  const fila = (p) => `<a class="cat-fila p-fila" href="${esc(p.url)}"${destino(p)}>${mini(p)}`
    + `<span class="cat-txt"><b>${T(p.nombre, p.nombre_en)}</b><span>${T(p.descripcion, p.descripcion_en)}</span></span>${etiquetas(p)}<span class="p-flecha" aria-hidden="true">→</span></a>`;

  function html(proyectos) {
    const vis = (proyectos || []).filter((p) => p.visible);
    const g = vis.filter((p) => p.portada === "grande"), l = vis.filter((p) => p.portada === "lista");
    return (g.length ? `<div class="p-grandes">${g.map(grande).join("")}</div>` : "")
      + (l.length ? `<h3 class="p-st">${T("Y además", "And also")}</h3><div class="cat-filas p-filas">${l.map(fila).join("")}</div>` : "");
  }
  // firma corta del resultado, para saber sin comparar el HTML si el catálogo ha cambiado
  function firma(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  raiz.yvPortada = { html, firma };

  if (typeof document === "undefined") return;
  const caja = document.getElementById("portada-apps"); if (!caja) return;
  fetch("/catalogo.json", { cache: "no-cache" }).then((r) => r.json()).then((j) => {
    const nuevo = html(j.proyectos), f = firma(nuevo);
    if (f !== caja.dataset.firma) { caja.innerHTML = nuevo; caja.dataset.firma = f; }
  }).catch(() => {}); // sin conexión o sin catálogo: se queda lo que ya trae la página
})(typeof window !== "undefined" ? window : globalThis);
