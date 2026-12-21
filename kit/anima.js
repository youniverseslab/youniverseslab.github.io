// Regla de animación del Lab (fase 4.3), para las escenas de /kit/escenas y los dibujos de la web.
// Las escenas ya traen la regla dentro (SMIL): se animan una vez al aparecer (unos 1,8 s), acaban en la postura
// del logo y se repiten al pasar el ratón o al tocarlas. Este script añade lo que el SVG no sabe hacer solo:
//  - con «reducir movimiento», se quedan quietas en la postura final;
//  - si están fuera de la pantalla al cargar, se animan cuando se ven por primera vez;
//  - en el móvil (sin ratón), se repiten al volver a verse.
// Vale para todo <svg class="yv-escena"> o <svg data-yv-anima>, también los que se añaden después.
// Además:
//  - <img data-yv-en-linea src="/kit/escenas/rec.svg">: se cambia por el SVG dentro de la página (así sigue el modo
//    claro u oscuro y reacciona al ratón). Mientras tanto, o sin JavaScript, se ve la imagen (que se anima una vez).
//  - <svg class="ilus"> con animaciones CSS (dibujos antiguos de la web): se repiten al pasar el ratón o tocarlos.
// Cargarlo con defer: <script src="/kit/anima.js" defer></script>
(() => {
  if (window.YVAnima) return;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const sinRaton = matchMedia("(hover: none)");
  const vistos = new WeakMap(); // svg → "nunca" | "dentro" | "fuera"

  const final = (svg) => { try { svg.pauseAnimations(); svg.setCurrentTime(1e4); } catch {} };
  const empezar = (svg) => { try { svg.unpauseAnimations(); svg.setCurrentTime(0); } catch {} };

  const io = "IntersectionObserver" in window && new IntersectionObserver((es) => {
    for (const e of es) {
      const svg = e.target, antes = vistos.get(svg);
      if (e.isIntersecting) {
        vistos.set(svg, "dentro");
        if (quieto.matches) continue;
        if (antes === "nunca" || (antes === "fuera" && sinRaton.matches)) empezar(svg);
      } else if (antes === "dentro") vistos.set(svg, "fuera");
    }
  }, { threshold: 0.35 });

  function vigila(svg) {
    if (vistos.has(svg)) return;
    vistos.set(svg, "nunca");
    if (quieto.matches) final(svg);
    else if (io) {
      // hasta que se vea, quieta al principio (así no se gasta la animación fuera de la pantalla)
      try { svg.pauseAnimations(); svg.setCurrentTime(0); } catch {}
    }
    if (io) io.observe(svg);
  }

  // ---------- imágenes que pasan a SVG dentro de la página ----------
  const textos = {};
  let cuenta = 0;
  function enLinea(img) {
    if (img.dataset.yvHecho) return; img.dataset.yvHecho = "1";
    const src = img.getAttribute("src");
    (textos[src] ||= fetch(src).then((r) => (r.ok ? r.text() : Promise.reject(r.status)))).then((txt) => {
      const id = (txt.match(/<svg[^>]*\sid="([^"]+)"/) || [])[1];
      const n = ++cuenta;
      const caja = document.createElement("div");
      caja.innerHTML = id ? txt.split(id).join(id + "-" + n) : txt;
      const svg = caja.querySelector("svg"); if (!svg || !img.isConnected) return;
      svg.setAttribute("class", (img.getAttribute("class") || "") + " " + (svg.getAttribute("class") || ""));
      if (img.getAttribute("alt") === "") { svg.setAttribute("aria-hidden", "true"); svg.removeAttribute("role"); svg.querySelector("title")?.remove(); }
      img.replaceWith(svg);
    }).catch(() => {});
  }

  // ---------- dibujos con animaciones CSS: se repiten al pasar el ratón o tocarlos ----------
  function css(svg) {
    if (svg.dataset.yvHecho) return; svg.dataset.yvHecho = "1";
    const otra = () => { if (quieto.matches) return; svg.getAnimations({ subtree: true }).forEach((a) => { a.cancel(); a.play(); }); };
    svg.addEventListener("mouseenter", otra); svg.addEventListener("click", otra);
  }

  const SEL = "svg.yv-escena, svg[data-yv-anima]";
  const buscar = (raiz) => {
    if (!raiz.querySelectorAll) return;
    const con = (sel) => [...(raiz.matches && raiz.matches(sel) ? [raiz] : []), ...raiz.querySelectorAll(sel)];
    con(SEL).forEach(vigila);
    con("img[data-yv-en-linea]").forEach(enLinea);
    con("svg.ilus:not(.yv-escena):not([data-yv-anima])").forEach(css);
  };
  buscar(document);
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) buscar(n); })
    .observe(document.documentElement, { childList: true, subtree: true });
  // si se activa «reducir movimiento» con la página abierta
  quieto.addEventListener("change", () => { if (quieto.matches) document.querySelectorAll(SEL).forEach(final); });

  window.YVAnima = { vigila, repetir: empezar };
})();
