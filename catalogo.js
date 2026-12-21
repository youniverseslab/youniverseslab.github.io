// Catálogo de YOUNIVERSES: lee catalogo.json (se edita desde /admin) y lo muestra en tarjetas o en lista.
(() => {
  const d = document.documentElement, $ = (s) => document.querySelector(s);
  const en = () => d.getAttribute("data-lang") === "en";
  const T = {
    tipo: { web: ["Herramienta web", "Web tool"], app: ["App", "App"], programa: ["Programa", "Program"], audio: ["Audio", "Audio"] },
    estado: { estable: ["Estable", "Stable"], beta: ["Beta", "Beta"], revision: ["En revisión", "Under review"], desarrollo: ["En desarrollo", "In development"], idea: ["Idea", "Idea"], pausado: ["En pausa", "Paused"] },
  };
  const ORDEN = { estable: 0, beta: 1, revision: 2, desarrollo: 3, idea: 4, pausado: 5 };
  const t = (grupo, k) => (T[grupo][k] || [k, k])[en() ? 1 : 0];
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let todos = [], fechas = {};
  const st = { tipo: "", estado: "", q: "", orden: "madurez", vista: "tarjetas" };
  try { st.vista = localStorage.getItem("yv-cat-vista") === "lista" ? "lista" : "tarjetas"; } catch {}

  const hace = (iso) => {
    if (!iso) return "";
    const dias = Math.floor((Date.now() - new Date(iso)) / 864e5);
    if (dias < 1) return en() ? "today" : "hoy";
    if (dias < 2) return en() ? "yesterday" : "ayer";
    if (dias < 30) return en() ? `${dias} days ago` : `hace ${dias} días`;
    const m = Math.round(dias / 30);
    return en() ? `${m} month${m > 1 ? "s" : ""} ago` : `hace ${m} ${m > 1 ? "meses" : "mes"}`;
  };
  const abrir = (p) => (/^https?:/.test(p.url) ? ` target="_blank" rel="noopener"` : "");
  const nombre = (p) => esc(en() && p.nombre_en ? p.nombre_en : p.nombre);
  const desc = (p) => esc(en() && p.descripcion_en ? p.descripcion_en : p.descripcion);
  // dibujo de cada app (fase 4.3): la escena en las tarjetas y el icono en la lista; si no tiene (Ruta Verde), su imagen
  const ESCENA = /^[a-z-]+$/;
  const img = (p, cls) => p.escena && ESCENA.test(p.escena)
    ? (cls === "cat-mini"
      ? `<img class="${cls} cat-icono" src="/kit/iconos/${p.escena}.svg" alt="" data-yv-en-linea>`
      : `<img class="${cls} cat-escena" src="/kit/escenas/${p.escena}.svg" alt="" loading="lazy" data-yv-en-linea>`)
    : p.imagen
    ? `<img class="${cls}" src="/${esc(p.imagen)}" alt="" loading="lazy">`
    : `<span class="${cls} cat-sin-img" aria-hidden="true">${esc((p.nombre || "?")[0])}</span>`;
  const etiquetas = (p) => `<span class="cat-tag">${t("tipo", p.tipo)}</span><span class="cat-tag est-${esc(p.estado)}">${t("estado", p.estado)}</span>${p.por ? `<span class="cat-tag por">${en() ? "by" : "por"} ${esc(p.por)}</span>` : ""}`;
  const fecha = (p) => (fechas[p.repo] ? `${en() ? "Updated" : "Actualizada"} ${hace(fechas[p.repo])}` : "");

  function chips(el, grupo, clave) {
    const usados = [...new Set(todos.map((p) => p[clave]))].sort((a, b) => (ORDEN[a] ?? 9) - (ORDEN[b] ?? 9));
    el.innerHTML = [["", en() ? "All" : "Todos"], ...usados.map((k) => [k, t(grupo, k)])]
      .map(([k, l]) => `<button type="button" class="chip${st[clave] === k ? " on" : ""}" data-${clave}="${esc(k)}" aria-pressed="${st[clave] === k}">${esc(l)}</button>`).join("");
  }
  function textos() {
    $("#cat-q").placeholder = en() ? "Search…" : "Buscar…";
    const O = { madurez: ["Más maduras", "Most mature"], recientes: ["Recientes", "Recent"], nombre: ["Nombre", "Name"] };
    [...$("#cat-orden").options].forEach((o) => (o.textContent = O[o.value][en() ? 1 : 0]));
  }
  function pintar() {
    textos();
    chips($("#cat-tipos"), "tipo", "tipo"); chips($("#cat-estados"), "estado", "estado");
    const q = st.q.trim().toLowerCase();
    let lista = todos.filter((p) => (!st.tipo || p.tipo === st.tipo) && (!st.estado || p.estado === st.estado)
      && (!q || [p.nombre, p.nombre_en, p.descripcion, p.descripcion_en, p.por].join(" ").toLowerCase().includes(q)));
    lista.sort((a, b) => st.orden === "nombre" ? nombre(a).localeCompare(nombre(b))
      : st.orden === "recientes" ? String(fechas[b.repo] || "").localeCompare(String(fechas[a.repo] || ""))
      : (b.destacado - a.destacado) || ((ORDEN[a.estado] ?? 9) - (ORDEN[b.estado] ?? 9)));
    $("#cat-cuenta").textContent = en() ? `${lista.length} project${lista.length === 1 ? "" : "s"}` : `${lista.length} proyecto${lista.length === 1 ? "" : "s"}`;
    document.querySelectorAll("[data-vista]").forEach((b) => { const on = b.dataset.vista === st.vista; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const out = $("#cat-lista");
    out.className = st.vista === "lista" ? "cat-filas" : "cat-tarjetas";
    if (!lista.length) { out.innerHTML = `<p class="muted">${en() ? "Nothing matches those filters." : "No hay nada con esos filtros."}</p>`; return; }
    out.innerHTML = lista.map((p) => st.vista === "lista"
      ? `<a class="cat-fila" href="${esc(p.url)}"${abrir(p)}>${img(p, "cat-mini")}<span class="cat-txt"><b>${nombre(p)}</b><span>${desc(p)}</span></span><span class="cat-etq">${etiquetas(p)}</span><span class="cat-fecha">${fecha(p)}</span></a>`
      : `<a class="cat-card" href="${esc(p.url)}"${abrir(p)}>${img(p, "cat-img")}<span class="cat-body"><span class="cat-etq">${etiquetas(p)}</span><b>${nombre(p)}</b><span class="cat-desc">${desc(p)}</span><span class="cat-pie"><span class="cat-fecha">${fecha(p)}</span><span class="cat-abrir">${en() ? "Open" : "Abrir"} →</span></span></span></a>`).join("");
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tipo], [data-estado], [data-vista]"); if (!b) return;
    if ("tipo" in b.dataset) st.tipo = b.dataset.tipo;
    if ("estado" in b.dataset) st.estado = b.dataset.estado;
    if ("vista" in b.dataset) { st.vista = b.dataset.vista; try { localStorage.setItem("yv-cat-vista", st.vista); } catch {} }
    pintar();
  });
  $("#cat-q").addEventListener("input", (e) => { st.q = e.target.value; pintar(); });
  $("#cat-orden").addEventListener("change", (e) => { st.orden = e.target.value; pintar(); });
  new MutationObserver(() => todos.length && pintar()).observe(d, { attributes: true, attributeFilter: ["data-lang"] });

  fetch("/catalogo.json", { cache: "no-cache" }).then((r) => r.json()).then((j) => {
    todos = (j.proyectos || []).filter((p) => p.visible);
    pintar();
    // fecha de la última actualización de cada repositorio (API pública de GitHub; si falla, no se muestra)
    let cache = null; try { cache = JSON.parse(sessionStorage.getItem("yv-cat-fechas") || "null"); } catch {}
    if (cache) { fechas = cache; pintar(); return; }
    const orgs = [...new Set(todos.map((p) => p.repo && p.repo.split("/")[0]).filter(Boolean))];
    Promise.all(orgs.map((o) => fetch(`https://api.github.com/orgs/${o}/repos?per_page=100`).then((r) => (r.ok ? r.json() : [])).catch(() => [])))
      .then((ls) => { ls.flat().forEach((r) => (fechas[r.full_name] = r.pushed_at)); try { sessionStorage.setItem("yv-cat-fechas", JSON.stringify(fechas)); } catch {} pintar(); });
  }).catch(() => { $("#cat-lista").innerHTML = `<p class="muted">${en() ? "The catalog could not be loaded." : "No se ha podido cargar el catálogo."}</p>`; });
})();
