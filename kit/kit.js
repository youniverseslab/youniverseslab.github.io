// Kit común de YOUNIVERSES Lab: modo claro/oscuro, idioma, cabecera pequeña con vuelta al Lab, iconos y escenas de las apps,
// iconos de interfaz, ventanas con pestañas y avisos.
// Comparte la elección con la web principal (yv-theme e yv-lang en el navegador), así que el modo y el idioma
// que se eligen en el Lab se ven igual en cada app. Cargarlo en el <head>, sin defer. Cómo usarlo: /kit/README.md
(() => {
  const d = document.documentElement;
  const yo = document.currentScript;
  // Opciones en la etiqueta <script>: data-idiomas="es en" (por defecto solo "es") y data-tema="no" si la app no tiene modo claro/oscuro.
  const IDIOMAS = ((yo && yo.dataset.idiomas) || "es").split(/[\s,]+/).filter((x) => x === "es" || x === "en");
  const CON_TEMA = !(yo && yo.dataset.tema === "no");
  const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const avisar = (tipo, valor) => document.dispatchEvent(new CustomEvent(tipo, { detail: valor }));

  // ---------- modo claro / oscuro ----------
  const sistemaOscuro = matchMedia("(prefers-color-scheme: dark)");
  const temaGuardado = () => { const t = leer("yv-theme"); return t === "dark" || t === "light" ? t : null; };
  const temaInicial = () => temaGuardado() || (sistemaOscuro.matches ? "dark" : "light");
  function ponerTema(t, guardarlo = true) {
    if (!CON_TEMA || (t !== "dark" && t !== "light")) return;
    const antes = d.getAttribute("data-theme");
    d.setAttribute("data-theme", t);
    if (guardarlo) guardar("yv-theme", t);
    if (antes !== t) avisar("yv:tema", t);
  }

  // ---------- idioma ----------
  const idiomaInicial = () => {
    let l = leer("yv-lang");
    if (l !== "es" && l !== "en") l = /^es/i.test(navigator.language || "es") ? "es" : "en";
    return IDIOMAS.includes(l) ? l : IDIOMAS[0] || "es";
  };
  function ponerIdioma(l, guardarlo = true) {
    if (IDIOMAS.length < 2 || !IDIOMAS.includes(l)) return;
    const antes = d.getAttribute("data-lang");
    d.setAttribute("data-lang", l); d.lang = l;
    if (guardarlo) guardar("yv-lang", l);
    if (antes !== l) avisar("yv:idioma", l);
  }

  // Se aplican ya, antes de que se pinte la página.
  if (CON_TEMA) d.setAttribute("data-theme", temaInicial());
  if (IDIOMAS.length > 1) { const l = idiomaInicial(); d.setAttribute("data-lang", l); d.lang = l; }

  // Si se cambia en otra pestaña (en el Lab o en otra app), se sigue aquí.
  addEventListener("storage", (e) => {
    if (e.key === "yv-theme" && temaGuardado()) ponerTema(temaGuardado(), false);
    if (e.key === "yv-lang" && (e.newValue === "es" || e.newValue === "en")) ponerIdioma(e.newValue, false);
  });
  // Sin elección guardada, se sigue el modo del sistema.
  sistemaOscuro.addEventListener("change", () => { if (!temaGuardado()) ponerTema(sistemaOscuro.matches ? "dark" : "light", false); });

  // ---------- iconos y escenas de las apps ----------
  // <span data-yv-icono="revela"></span> (quieto) y <div data-yv-escena="revela"></div> (se anima con /kit/anima.js).
  // Se meten dentro de la página (no como <img>) para que sigan el modo claro u oscuro y se puedan animar.
  const APPS = ["lab", "secuencia", "alquimia", "pixela", "orbita", "tinta", "refugio", "syds", "portals", "rec", "revela", "projects"];
  const cache = {};
  let cuenta = 0;
  const traer = (ruta) => (cache[ruta] ||= fetch(ruta).then((r) => (r.ok ? r.text() : Promise.reject(r.status))));
  // Cada copia lleva sus propios id, para que varias en la misma página no se pisen.
  const unica = (svg, prefijo) => svg.split(prefijo).join(prefijo + "-" + ++cuenta);
  function dibujo(el) {
    if (el.dataset.yvListo) return;
    const esEscena = el.hasAttribute("data-yv-escena");
    const app = esEscena ? el.dataset.yvEscena : el.dataset.yvIcono;
    if (!/^[a-z-]+$/.test(app || "")) return;
    el.dataset.yvListo = "1";
    const pestana = !esEscena && el.hasAttribute("data-pestana") ? "-pestana" : "";
    traer(`/kit/${esEscena ? "escenas" : "iconos"}/${app}${pestana}.svg`).then((txt) => {
      el.innerHTML = unica(txt, `yv-${esEscena ? "e" : pestana ? "p" : "i"}-${app}`);
      const svg = el.querySelector("svg");
      if (svg && el.getAttribute("aria-hidden") === "true") { svg.removeAttribute("role"); svg.setAttribute("aria-hidden", "true"); svg.querySelector("title")?.remove(); }
    }).catch(() => {});
  }
  const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const UI = {
    cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    menos: '<path d="M5 12h14"/>',
    atras: '<path d="M15 5l-7 7 7 7"/>',
    adelante: '<path d="M9 5l7 7-7 7"/>',
    buscar: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    descargar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    subir: '<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>',
    borrar: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    ajustes: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    copiar: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
    aviso: '<path d="M12 3.5L2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.1"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    mas_opciones: '<circle cx="5.5" cy="12" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="18.5" cy="12" r=".8"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    pausa: '<path d="M8.5 5v14M15.5 5v14"/>',
    enlace: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  };
  const ui = (el) => { if (el.dataset.yvListo || !UI[el.dataset.yvUi]) return; el.dataset.yvListo = "1"; el.innerHTML = SVG(UI[el.dataset.yvUi]); };

  // ---------- ventanas con pestañas: <section class="yv-ventana" data-yv-pestanas> ----------
  function pestanas(v) {
    if (v.dataset.yvListo) return; v.dataset.yvListo = "1";
    const tabs = [...v.querySelectorAll('[role="tab"]')];
    const elegir = (t) => tabs.forEach((x) => {
      const si = x === t, panel = document.getElementById(x.getAttribute("aria-controls"));
      x.setAttribute("aria-selected", si); x.tabIndex = si ? 0 : -1; if (panel) panel.hidden = !si;
    });
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => elegir(t));
      t.addEventListener("keydown", (e) => {
        const n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!n) return;
        const o = tabs[(i + n + tabs.length) % tabs.length]; elegir(o); o.focus(); e.preventDefault();
      });
    });
    elegir(tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0]);
  }

  // ---------- avisos que aparecen un momento: YV.aviso("Guardado", "ok") ----------
  const TIPOS = { info: ["yv-info", "info"], ok: ["yv-ok", "ok"], cuidado: ["yv-cuidado", "aviso"], mal: ["yv-mal", "error"] };
  function aviso(texto, tipo = "info", ms = 3500) {
    let caja = document.querySelector(".yv-avisos");
    if (!caja) { caja = document.createElement("div"); caja.className = "yv-avisos"; caja.setAttribute("role", "status"); caja.setAttribute("aria-live", "polite"); document.body.append(caja); }
    const [clase, icono] = TIPOS[tipo] || TIPOS.info;
    const a = document.createElement("div");
    a.className = "yv-aviso " + clase;
    a.innerHTML = `<span data-yv-ui="${icono}" data-yv-listo="1">${SVG(UI[icono])}</span><span></span>`;
    a.lastChild.textContent = texto;
    caja.append(a);
    setTimeout(() => a.remove(), ms);
    return a;
  }

  // ---------- cabecera pequeña ----------
  // <div data-yv-cabecera data-app="Revela" data-funcion="edita tus fotos" data-icono="revela"></div>
  // (data-funcion y data-icono son opcionales; data-funcion-en, la función en inglés)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function cabecera(el) {
    if (el.dataset.yvListo) return; el.dataset.yvListo = "1";
    const app = el.dataset.app || document.title;
    const f = el.dataset.funcion, fen = el.dataset.funcionEn;
    const funcion = f ? (fen ? `<span class="yv-es">${esc(f)}</span><span class="yv-en">${esc(fen)}</span>` : esc(f)) : "";
    const icono = APPS.includes(el.dataset.icono) ? `<span data-yv-icono="${el.dataset.icono}" aria-hidden="true" style="width:24px;height:24px"></span>` : "";
    el.innerHTML = `<header class="yv-cabecera">
  <a class="yv-vuelta" href="/" title="Volver a YOUNIVERSES Lab / Back to YOUNIVERSES Lab" aria-label="Volver a YOUNIVERSES Lab / Back to YOUNIVERSES Lab">
    <svg class="yv-flecha" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true" class="yv-simbolo"><defs><clipPath id="yv-cab-k1" clipPathUnits="userSpaceOnUse"><rect x="-400" y="0" width="800" height="400" /><rect x="-400" y="-400" width="366.00" height="800" /><rect x="34.00" y="-400" width="400" height="800" /></clipPath><clipPath id="yv-cab-k2" clipPathUnits="userSpaceOnUse"><circle cx="0" cy="0" r="30.00" /></clipPath></defs><g transform="translate(60 60) rotate(-18)"><path d="M -48.60 0 A 48.60 13.20 0 0 1 48.60 0" fill="none" style="stroke:var(--yv-anillo,#A99EF5)" stroke-width="3.90" stroke-linecap="round" /><g transform="translate(34.99 -9.24) scale(1)"><circle r="4.2" style="fill:var(--yv-anillo,#A99EF5)" /></g></g><g transform="translate(60 60) scale(1) translate(-60 -60)"><circle cx="60" cy="60" r="30" fill="#6C5CE7" /><path d="M 51.6 47.4 L 73.8 60 L 51.6 72.6 Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round" /></g><g transform="translate(60 60) rotate(-18)"><path d="M -48.60 0 A 48.60 13.20 0 0 0 48.60 0" fill="none" stroke="#6C5CE7" stroke-width="7.50" stroke-linecap="round" clip-path="url(#yv-cab-k2)" /><path d="M -48.60 0 A 48.60 13.20 0 0 0 48.60 0" fill="none" style="stroke:var(--yv-anillo,#A99EF5)" stroke-width="3.90" stroke-linecap="round" /><g transform="scale(1)" /><g clip-path="url(#yv-cab-k1)"><g transform="translate(34.99 -9.24) scale(1)"><circle r="4.2" style="fill:var(--yv-anillo,#A99EF5)" /></g></g></g></svg>
    <span class="yv-lab"><b>YOUNIVERSES</b> Lab</span>
  </a>
  <span class="yv-barra" aria-hidden="true">/</span>
  <span class="yv-app">${icono}<b>${esc(app)}</b>${funcion ? `<span class="yv-punto" aria-hidden="true">·</span><span class="yv-funcion">${funcion}</span>` : ""}</span>
  <span class="yv-hueco"></span>
  ${CON_TEMA ? `<button type="button" class="yv-tema" data-yv-tema-boton aria-label="Modo claro u oscuro / Light or dark mode" title="Modo claro u oscuro / Light or dark mode"><span class="yv-oscuro">☾</span><span class="yv-claro">☀</span></button>` : ""}
  ${IDIOMAS.length > 1 ? `<div class="yv-idioma" role="group" aria-label="Idioma / Language"><button type="button" data-yv-idioma="es" aria-label="Español">ESP</button><button type="button" data-yv-idioma="en" aria-label="English">ENG</button></div>` : ""}
</header>`;
  }
  const todos = (raiz, sel) => [...(raiz.matches && raiz.matches(sel) ? [raiz] : []), ...raiz.querySelectorAll(sel)];
  const montar = (raiz = document) => {
    todos(raiz, "[data-yv-cabecera]").forEach(cabecera);
    todos(raiz, "[data-yv-icono], [data-yv-escena]").forEach(dibujo);
    todos(raiz, "[data-yv-ui]").forEach(ui);
    todos(raiz, "[data-yv-pestanas]").forEach(pestanas);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => montar()); else montar();
  // Lo que la app añada después (listas, fichas…) también se monta solo.
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) montar(n); })
    .observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-yv-tema-boton]")) ponerTema(d.getAttribute("data-theme") === "dark" ? "light" : "dark");
    const b = e.target.closest("[data-yv-idioma]"); if (b) ponerIdioma(b.dataset.yvIdioma);
  });

  // ---------- para el código de cada app ----------
  window.YV = {
    get tema() { return d.getAttribute("data-theme") || "light"; },
    get idioma() { return d.getAttribute("data-lang") || IDIOMAS[0] || "es"; },
    ponerTema, ponerIdioma,
    t: (es, en) => (d.getAttribute("data-lang") === "en" && en != null ? en : es), // texto según el idioma
    montarCabecera: montar, montar, aviso, apps: APPS,
  };
})();
