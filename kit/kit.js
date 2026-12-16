// Kit común de YOUNIVERSES Lab: modo claro/oscuro, idioma y cabecera pequeña con vuelta al Lab.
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

  // ---------- cabecera pequeña: <div data-yv-cabecera data-app="Nombre de la app"></div> ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function cabecera(el) {
    if (el.dataset.yvListo) return; el.dataset.yvListo = "1";
    const app = el.dataset.app || document.title;
    el.innerHTML = `<header class="yv-cabecera">
  <a class="yv-vuelta" href="/" title="Volver a YOUNIVERSES Lab / Back to YOUNIVERSES Lab" aria-label="Volver a YOUNIVERSES Lab / Back to YOUNIVERSES Lab">
    <svg class="yv-flecha" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
    <svg class="yv-simbolo" viewBox="0 0 120 120" aria-hidden="true"><g transform="translate(60 60) rotate(-18)"><path d="M -48.6 0 A 48.6 13.2 0 0 1 48.6 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g><circle cx="60" cy="60" r="30" fill="var(--yv-violet)"/><path d="M 51.6 47.4 L 73.8 60 L 51.6 72.6 Z" fill="#fff" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><g transform="translate(60 60) rotate(-18)"><path d="M -48.6 0 A 48.6 13.2 0 0 0 48.6 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="34.992" cy="-9.24" r="5" fill="currentColor"/></g></svg>
    <span class="yv-lab"><b>YOUNIVERSES</b> Lab</span>
  </a>
  <span class="yv-barra" aria-hidden="true">/</span>
  <span class="yv-app">${esc(app)}</span>
  <span class="yv-hueco"></span>
  ${CON_TEMA ? `<button type="button" class="yv-tema" data-yv-tema-boton aria-label="Modo claro u oscuro / Light or dark mode" title="Modo claro u oscuro / Light or dark mode"><span class="yv-oscuro">☾</span><span class="yv-claro">☀</span></button>` : ""}
  ${IDIOMAS.length > 1 ? `<div class="yv-idioma" role="group" aria-label="Idioma / Language"><button type="button" data-yv-idioma="es" aria-label="Español">ESP</button><button type="button" data-yv-idioma="en" aria-label="English">ENG</button></div>` : ""}
</header>`;
  }
  const montar = () => document.querySelectorAll("[data-yv-cabecera]").forEach(cabecera);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();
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
    montarCabecera: montar,
  };
})();
