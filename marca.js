// Kit de marca (/marca): todas las piezas del Lab para descargar, sacadas de marca.json (lo escribe scripts/marca.mjs).
// Los SVG son los mismos archivos que usan la web y las apps. Los PNG, los vídeos y el ZIP se hacen aquí, en el
// dispositivo, al pulsar el botón: no se guardan copias en el repositorio, así que nunca hay una versión vieja suelta.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const TEMAS = {
    claro: { anillo: "#A99EF5", hueco: "#FFFFFF", fondo: "#FFFFFF", suave: "#F6F5FC" },
    oscuro: { anillo: "#ECEBF5", hueco: "#0E0F18", fondo: "#0E0F18", suave: "#171826" },
  };
  const PERFILES = [
    ["Libre", 0, 0], ["YouTube · perfil (800)", 800, 0.75], ["GitHub · perfil (500)", 500, 0.84], ["Instagram / TikTok (1080)", 1080, 0.75],
    ["X · perfil (400)", 400, 0.75], ["Icono de app (512)", 512, 0.86], ["Favicon (32)", 32, 1],
  ];
  const textos = {};
  const traer = (f) => (textos[f] ||= fetch("/" + f, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(f); return r.text(); }));
  let datos = null, cuenta = 0;

  // ---------- SVG: color fijo, quieto (postura final) o animado ----------
  const conColores = (svg, tema, hueco) => svg
    .replaceAll("var(--yv-anillo,#A99EF5)", TEMAS[tema].anillo)
    .replaceAll("var(--yv-hueco,#FFFFFF)", hueco || TEMAS[tema].hueco);
  const unico = (svg) => { const n = "m" + ++cuenta + "-"; return svg.replace(/id="([^"]+)"/g, `id="${n}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${n}$1)`).replace(/(begin="[^"]*")/g, (m) => m.replace(/([\w-]+)\.(mouseenter|click)/g, `${n}$1.$2`)); };

  // «Hornea» un fotograma: lee el estado de cada animación en el tiempo t y lo deja escrito, sin animaciones.
  // Hace falta para los PNG y los vídeos (el navegador dibuja un SVG animado siempre en su primer fotograma).
  const horno = document.createElement("div");
  horno.style.cssText = "position:fixed;left:-10000px;top:0;width:800px;height:400px;opacity:0;pointer-events:none";
  document.body.append(horno);
  function hornear(svgTxt, tiempos) {
    horno.innerHTML = unico(svgTxt);
    const svg = horno.querySelector("svg");
    svg.setAttribute("width", "720"); svg.setAttribute("height", "300");
    const ANIM = "animate, animateMotion, animateTransform, set";
    if (!svg.querySelector(ANIM)) { const s = new XMLSerializer().serializeToString(svg); return tiempos.map(() => s); }
    svg.pauseAnimations();
    const todos = [...svg.querySelectorAll("*")];
    const animados = [...new Set([...svg.querySelectorAll(ANIM)].map((a) => a.parentNode))];
    const fotos = tiempos.map((t) => {
      svg.setCurrentTime(t);
      const cambios = animados.map((el) => {
        const c = {}, anims = [...el.children].filter((a) => a.matches(ANIM));
        for (const a of anims) {
          if (a.localName === "animateMotion" || a.localName === "animateTransform") {
            const p = el.parentNode.getScreenCTM(), m = el.getScreenCTM();
            if (p && m) { const l = p.inverse().multiply(m); c.transform = `matrix(${l.a} ${l.b} ${l.c} ${l.d} ${l.e} ${l.f})`; }
          } else {
            const at = a.getAttribute("attributeName");
            let v;
            if (el[at] && el[at].animVal !== undefined) v = el[at].animVal.value ?? el[at].animVal;
            else v = getComputedStyle(el).getPropertyValue(at);
            if (at === "d") { const m = /path\("(.*)"\)/.exec(v); v = m ? m[1] : el.getAttribute("d"); }
            if (typeof v === "string") v = v.replace(/px$/, "");
            if (v !== "" && v != null) c[at] = String(v);
          }
        }
        return [todos.indexOf(el), c];
      });
      const copia = svg.cloneNode(true);
      const todosC = [...copia.querySelectorAll("*")];
      for (const [i, c] of cambios) for (const [k, v] of Object.entries(c)) todosC[i].setAttribute(k, v);
      copia.querySelectorAll(ANIM).forEach((a) => a.remove());
      copia.removeAttribute("width"); copia.removeAttribute("height");
      return new XMLSerializer().serializeToString(copia);
    });
    horno.innerHTML = "";
    return fotos;
  }
  const FINAL = 30; // segundos: todas las animaciones han acabado

  // SVG → PNG (canvas) con el fondo y el margen elegidos
  function aImagen(svgTxt) {
    return new Promise((ok, mal) => {
      const img = new Image();
      img.onload = () => ok(img); img.onerror = () => mal(new Error("no se pudo dibujar " + ((/aria-label="([^"]+)"/.exec(svgTxt) || [])[1] || "la imagen")));
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgTxt);
    });
  }
  const medidas = (svgTxt) => { const v = /viewBox="([^"]+)"/.exec(svgTxt)[1].split(/[\s,]+/).map(Number); return { w: v[2], h: v[3] }; };
  async function lienzo(svgTxt, { ancho, fondo, margen = 0, alto }) {
    const m = medidas(svgTxt), proporcion = m.h / m.w;
    const W = Math.round(ancho), H = Math.round(alto || ancho * proporcion);
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, W, H); }
    const sitio = 1 - margen, w = W * sitio, h = Math.min(H * sitio, w * proporcion), w2 = h / proporcion;
    const limpio = svgTxt.replace(/<svg\b[^>]*>/, (t) => t.replace(/\s(width|height)="[^"]*"/g, "").replace("<svg", `<svg width="${w2}" height="${h}"`));
    const img = await aImagen(limpio);
    g.drawImage(img, (W - w2) / 2, (H - h) / 2, w2, h);
    return c;
  }
  const blob = (c, tipo = "image/png") => new Promise((ok) => c.toBlob(ok, tipo));
  function bajar(b, nombre) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nombre;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // vídeo de una escena animada (MP4 si el navegador sabe, si no WebM), hecho fotograma a fotograma
  async function video(svgTxt, nombre, { ancho = 1080, fondo }, aviso) {
    const fps = 30, dur = 3.2, n = Math.round(fps * dur);
    const tiempos = Array.from({ length: n }, (_, i) => i / fps);
    aviso("Preparando fotogramas…");
    const fotos = hornear(svgTxt, tiempos);
    const imgs = [];
    for (let i = 0; i < n; i++) imgs.push(await lienzo(fotos[i], { ancho, fondo }));
    const c = document.createElement("canvas"); c.width = imgs[0].width; c.height = imgs[0].height + (imgs[0].height % 2);
    const g = c.getContext("2d");
    const tipo = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(c.captureStream(fps), { mimeType: tipo, videoBitsPerSecond: 6e6 });
    const trozos = []; rec.ondataavailable = (e) => e.data.size && trozos.push(e.data);
    const fin = new Promise((ok) => (rec.onstop = ok));
    aviso("Grabando el vídeo…");
    g.fillStyle = fondo || "#FFFFFF"; g.fillRect(0, 0, c.width, c.height); g.drawImage(imgs[0], 0, 0);
    rec.start();
    const t0 = performance.now();
    await new Promise((ok) => {
      const paso = () => {
        const i = Math.min(n - 1, Math.floor(((performance.now() - t0) / 1000) * fps));
        g.fillStyle = fondo || "#FFFFFF"; g.fillRect(0, 0, c.width, c.height); g.drawImage(imgs[i], 0, 0);
        if (performance.now() - t0 < dur * 1000 + 150) requestAnimationFrame(paso); else ok();
      };
      requestAnimationFrame(paso);
    });
    rec.stop(); await fin;
    bajar(new Blob(trozos, { type: tipo }), nombre + (tipo.includes("mp4") ? ".mp4" : ".webm"));
  }

  // ---------- fichas ----------
  // pieza: { id, nombre, nota, svg (con variables) | claro+oscuro (fijos), animado?, perfiles? }
  const fichas = new Map();
  function ficha(p, clase = "") {
    const id = "f" + fichas.size; fichas.set(id, p);
    const anim = p.animado ? `<button type="button" data-modo="animado">Animado</button>` : "";
    return `<article class="mk-ficha ${clase}" id="${id}" data-tema="claro">
  <div class="mk-vista" data-vista></div>
  <div class="mk-info"><b>${esc(p.nombre)}</b>${p.nota ? `<span>${esc(p.nota)}</span>` : ""}</div>
  <div class="mk-mandos">
    ${p.chapa ? "" : `<div class="mk-par" role="group" aria-label="Fondo"><button type="button" data-tema-ficha="claro" aria-pressed="true">Claro</button><button type="button" data-tema-ficha="oscuro" aria-pressed="false">Oscuro</button></div>`}
    ${anim ? `<div class="mk-par" role="group" aria-label="Movimiento"><button type="button" data-modo="quieto" aria-pressed="true">Quieto</button>${anim.replace("<button", '<button aria-pressed="false"')}</div>` : ""}
  </div>
  <div class="mk-bajar">
    <button type="button" class="mk-b" data-bajar="svg">SVG</button>
    <button type="button" class="mk-b" data-bajar="png">PNG</button>
    ${p.animado ? `<button type="button" class="mk-b" data-bajar="video">Vídeo</button><button type="button" class="mk-b" data-bajar="svg-animado" title="SVG que se anima solo (para webs)">SVG animado</button>` : ""}
  </div>
  <div class="mk-png" hidden>
    <label>Tamaño <select data-perfil>${PERFILES.map(([n], i) => `<option value="${i}">${esc(n)}</option>`).join("")}</select></label>
    <label data-libre>Ancho <input type="number" data-ancho value="1024" min="16" max="4096" step="1"> px</label>
    <label>Fondo <select data-fondo><option value="">Transparente</option><option value="blanco">Blanco</option><option value="oscuro">Oscuro</option><option value="suave">Suave</option><option value="violeta">Violeta</option></select></label>
    <label>Margen <select data-margen><option value="0">0 %</option><option value=".1">10 %</option><option value=".2">20 %</option></select></label>
    <button type="button" class="mk-b mk-si" data-hacer-png>Descargar PNG</button>
  </div>
  <p class="mk-estado" aria-live="polite"></p>
</article>`;
  }
  // texto del SVG de una pieza en un tema
  async function svgDe(p, tema, animado) {
    if (animado) return traer(p.animado);
    if (p.svg) return traer(p.svg);
    return traer(tema === "oscuro" ? p.oscuro : p.claro);
  }
  async function pintarVista(el) {
    const p = fichas.get(el.id), tema = el.dataset.tema, animado = el.dataset.mov === "animado";
    const t = TEMAS[tema];
    const v = $("[data-vista]", el);
    v.style.background = t.suave; v.style.setProperty("--yv-anillo", t.anillo); v.style.setProperty("--yv-hueco", t.suave);
    let s = await svgDe(p, tema, animado);
    if (!animado && /<animate|<set /.test(s)) s = hornear(s, [FINAL])[0];
    v.innerHTML = unico(s);
    const svg = v.querySelector("svg");
    if (svg) { svg.removeAttribute("width"); svg.removeAttribute("height"); svg.setAttribute("aria-hidden", "true"); if (animado) svg.classList.add("yv-escena"); else svg.classList.remove("yv-escena"); }
  }
  async function descargar(el, que) {
    const p = fichas.get(el.id), tema = el.dataset.tema, base = `${datos.identidades[0].id}-${p.id}` + (p.chapa ? "" : `-${tema}`);
    const estado = $(".mk-estado", el); const aviso = (x) => (estado.textContent = x);
    try {
      if (que === "png") { $(".mk-png", el).hidden = !$(".mk-png", el).hidden; return; }
      const fijo = async (animado) => {
        let s = await svgDe(p, tema, animado);
        s = conColores(s, tema);
        if (!animado && /<animate|<set /.test(s)) s = hornear(s, [FINAL])[0];
        if (!/xmlns="http:\/\/www.w3.org\/2000\/svg"/.test(s)) s = s.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
        return s;
      };
      if (que === "svg") bajar(new Blob([await fijo(false)], { type: "image/svg+xml" }), base + ".svg");
      if (que === "svg-animado") {
        // en un archivo suelto, solo se anima al abrirlo (el ratón no lo repite)
        bajar(new Blob([await fijo(true)], { type: "image/svg+xml" }), base + "-animado.svg");
      }
      if (que === "video") {
        const s = conColores(await svgDe(p, tema, true), tema);
        $("[data-bajar=video]", el).disabled = true;
        await video(s, base + "-animado", { ancho: 1080, fondo: TEMAS[tema].suave }, aviso);
        $("[data-bajar=video]", el).disabled = false;
      }
      if (que === "hacer-png") {
        const sel = $("[data-perfil]", el), [nombre, perfil, hueco] = PERFILES[sel ? +sel.value : 0];
        const ancho = perfil || Math.max(16, Math.min(4096, +$("[data-ancho]", el).value || 1024));
        const fondoSel = $("[data-fondo]", el).value;
        const FONDOS = { blanco: "#FFFFFF", oscuro: "#161728", suave: TEMAS[tema].suave, violeta: "#6455E0" };
        // sello (símbolo plano): fondo blanco y su margen; chapa: el fondo y el margen que elijas
        const sello = perfil && perfil >= 400 && !p.chapa;
        const fondo = sello ? "#FFFFFF" : (FONDOS[fondoSel] || "");
        const margen = sello ? 1 - hueco : +$("[data-margen]", el).value;
        let s = conColores(await svgDe(p, tema, false), sello ? "claro" : tema, fondo || TEMAS[tema].hueco);
        if (/<animate|<set /.test(s)) s = hornear(s, [FINAL])[0];
        const cuadrado = perfil ? ancho : 0;
        const c = await lienzo(s, { ancho, fondo, margen, alto: cuadrado || undefined });
        bajar(await blob(c), `${base}${p.chapa && fondoSel ? "-fondo-" + fondoSel : ""}-${c.width}x${c.height}.png`);
        aviso(sello ? `${nombre}: fondo blanco y anillo violeta claro (el sello).` : "");
      }
    } catch (e) { aviso("No se pudo: " + e.message); }
  }

  // ---------- colores ----------
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function paleta(id) {
    return id.colores.map((g) => `<h3 class="mk-grupo">${esc(g.grupo)}</h3><div class="mk-colores">${g.lista.map(([n, hex, uso, v]) => {
      const [r, gg, b] = hexRgb(hex);
      return `<div class="mk-color"><i style="background:${hex}"></i><b>${esc(n)}</b><span>${esc(uso)}</span>
      <div class="mk-copiar"><button type="button" data-copiar="${hex}">${hex}</button><button type="button" data-copiar="rgb(${r}, ${gg}, ${b})">RGB</button>${v ? `<button type="button" data-copiar="var(${v})">CSS</button>` : ""}</div></div>`;
    }).join("")}</div>`).join("");
  }
  const todosColores = (id) => id.colores.flatMap((g) => g.lista.map(([n, hex, , v]) => ({ grupo: g.grupo, nombre: n, hex, variable: v })));
  const archivosPaleta = (id) => {
    const cs = todosColores(id);
    const css = `/* Colores de ${id.nombre} (kit de marca, /marca) */\n:root {\n${cs.map((c) => `  --${id.id}-${c.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")}: ${c.hex};`).join("\n")}\n}\n`;
    const gpl = `GIMP Palette\nName: ${id.nombre}\nColumns: 6\n#\n${cs.map((c) => { const [r, g, b] = hexRgb(c.hex); return `${String(r).padStart(3)} ${String(g).padStart(3)} ${String(b).padStart(3)}\t${c.nombre} (${c.grupo})`; }).join("\n")}\n`;
    const json = JSON.stringify(cs, null, 2) + "\n";
    return { css, gpl, json, ase: ase(cs) };
  };
  // Adobe Swatch Exchange (.ase): Photoshop, Illustrator, InDesign, Affinity…
  function ase(cs) {
    const partes = [];
    const u16 = (n) => { const b = new DataView(new ArrayBuffer(2)); b.setUint16(0, n); return new Uint8Array(b.buffer); };
    const u32 = (n) => { const b = new DataView(new ArrayBuffer(4)); b.setUint32(0, n); return new Uint8Array(b.buffer); };
    const f32 = (n) => { const b = new DataView(new ArrayBuffer(4)); b.setFloat32(0, n); return new Uint8Array(b.buffer); };
    partes.push(new TextEncoder().encode("ASEF"), u16(1), u16(0), u32(cs.length));
    for (const c of cs) {
      const nombre = c.nombre + "\0", nb = [];
      for (const ch of nombre) nb.push(...u16(ch.charCodeAt(0)));
      const [r, g, b] = hexRgb(c.hex);
      const cuerpo = [...u16(nombre.length), ...nb, ...new TextEncoder().encode("RGB "), ...f32(r / 255), ...f32(g / 255), ...f32(b / 255), ...u16(2)];
      partes.push(u16(1), u32(cuerpo.length), new Uint8Array(cuerpo));
    }
    return new Blob(partes, { type: "application/octet-stream" });
  }

  // ---------- letras ----------
  function letras(id) {
    return id.letras.map((l) => `<div class="mk-letra">
      <p class="mk-muestra-letra" style="font-family:${esc(l.nombre)}">Aa Bb Cc · Infinitos universos en tus manos</p>
      <div class="mk-pesos">${l.pesos.map((w) => `<span style="font-family:${esc(l.nombre)};font-weight:${w}">${w}</span>`).join("")}</div>
      <p><b>${esc(l.nombre)}</b> · ${esc(l.uso)}</p>
      <div class="mk-bajar"><a class="mk-b" href="${esc(l.oficial)}" target="_blank" rel="noopener">Instalar en el ordenador (web oficial)</a>
      ${l.archivos.map((a) => `<a class="mk-b" href="/${esc(a)}" download>${esc(a.split("/").pop())}</a>`).join("")}
      <a class="mk-b" href="/${esc(l.licencia)}" target="_blank">Licencia</a></div>
      <p class="mk-nota">Los .woff2 son para webs. Para usarla en programas de diseño, instálala desde la web oficial (misma letra).</p></div>`).join("");
  }

  // ---------- ZIP con todo ----------
  async function zipTodo(boton) {
    const id = datos.identidades[0];
    const estado = $("#mk-zip-estado"); const aviso = (x) => (estado.textContent = x);
    boton.disabled = true;
    try {
      if (!window.JSZip) await new Promise((ok, mal) => { const s = document.createElement("script"); s.src = "/lib/jszip.min.js"; s.onload = ok; s.onerror = () => mal(new Error("no se pudo cargar JSZip")); document.head.append(s); });
      const zip = new JSZip(), raiz = zip.folder(`${id.id}-kit-de-marca`);
      const piezas = [
        ...id.logos.map((p) => ["logos", p]),
        ...id.apps.flatMap((a) => [["apps/" + a.id, { id: a.id + "-chapa", svg: a.chapa, chapa: true }], ["apps/" + a.id, { id: a.id + "-icono", svg: a.icono }], ["apps/" + a.id, { id: a.id + "-pequeno", svg: a.pequeno }], ["apps/" + a.id, { id: a.id + "-escena", svg: a.escena, animado: a.escena }]]),
        ...id.web.map((w) => ["web", { id: w.id, svg: w.escena, animado: w.escena }]),
      ];
      let i = 0;
      for (const [carpeta, p] of piezas) {
        aviso(`Preparando ${++i} de ${piezas.length}… (${p.id})`);
        if (p.chapa) {
          // la chapa es una sola: transparente y sobre fondo oscuro y violeta, como las de perfil
          let s = await traer(p.svg); const f = raiz.folder(carpeta);
          f.file(`${p.id}.svg`, s);
          f.file(`${p.id}-1024.png`, await blob(await lienzo(s, { ancho: 1024, alto: 1024 })));
          for (const [n, c] of [["oscuro", "#161728"], ["violeta", "#6455E0"]]) f.file(`${p.id}-fondo-${n}-1024.png`, await blob(await lienzo(s, { ancho: 1024, alto: 1024, fondo: c, margen: .2 })));
          continue;
        }
        for (const tema of ["claro", "oscuro"]) {
          let s = conColores(await svgDe(p, tema, false), tema);
          if (/<animate|<set /.test(s)) s = hornear(s, [FINAL])[0];
          if (!/xmlns=/.test(s)) s = s.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
          const f = raiz.folder(carpeta);
          f.file(`${p.id}-${tema}.svg`, s);
          f.file(`${p.id}-${tema}-1024.png`, await blob(await lienzo(s, { ancho: 1024 })));
          if (p.animado) {
            let a = conColores(await svgDe(p, tema, true), tema);
            if (!/xmlns=/.test(a)) a = a.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
            f.file(`${p.id}-${tema}-animado.svg`, a);
          }
        }
      }
      aviso("Sellos y colores…");
      const lab = id.logos.find((l) => l.perfiles);
      const sello = conColores(await traer(lab.svg), "claro");
      for (const [n, w, h] of PERFILES.slice(1, 6)) raiz.folder("perfiles").file(`${id.id}-sello-${n.split(" ")[0].toLowerCase().replace(/[^a-z]/g, "")}-${w}.png`, await blob(await lienzo(sello, { ancho: w, alto: w, fondo: "#FFFFFF", margen: 1 - h })));
      const pal = archivosPaleta(id), fc = raiz.folder("colores");
      fc.file("colores.css", pal.css); fc.file("colores.json", pal.json); fc.file("colores.gpl", pal.gpl); fc.file("colores.ase", pal.ase);
      for (const l of id.letras) {
        const fl = raiz.folder("letras/" + l.nombre);
        for (const a of [...l.archivos, l.licencia]) fl.file(a.split("/").pop(), await (await fetch("/" + a)).blob());
        fl.file("LEEME.txt", `${l.nombre}: ${l.uso}\nPara instalarla en el ordenador: ${l.oficial}\n`);
      }
      raiz.file("LEEME.txt", `Kit de marca de ${id.nombre}\nhttps://youniverseslab.github.io/marca (versión ${datos.huella})\n\n${datos.uso}\n\n`
        + "Carpetas: logos, apps (chapa, icono, icono pequeño y escena de cada una), web (dibujos de la web), perfiles (sellos listos para redes), colores (CSS, JSON, GIMP/Inkscape/Krita .gpl y Adobe .ase) y letras.\n"
        + "Cada dibujo va en claro y oscuro, en SVG y PNG de 1024 px; las escenas, también en SVG animado (se anima una vez al abrirse).\n");
      aviso("Comprimiendo…");
      bajar(await zip.generateAsync({ type: "blob" }), `${id.id}-kit-de-marca.zip`);
      aviso("Listo.");
    } catch (e) { aviso("No se pudo hacer el ZIP: " + (e && e.message || e)); }
    boton.disabled = false;
  }

  // ---------- página ----------
  function pintar() {
    const id = datos.identidades[0];
    $("#mk-logos").innerHTML = id.logos.map((p) => ficha(p, p.id === "logo" ? "mk-ancha" : "")).join("");
    $("#mk-apps").innerHTML = id.apps.map((a) => `<section class="mk-app"><h3>${esc(a.nombre)} <span>· ${esc(a.funcion)}</span></h3><div class="mk-fichas">`
      + ficha({ id: a.id + "-icono", nombre: "Icono", nota: "Quieto. Cabeceras, listas, botones.", svg: a.icono })
      + ficha({ id: a.id + "-pequeno", nombre: "Icono pequeño", nota: "Sin anillo, para 16–32 px.", svg: a.pequeno })
      + ficha({ id: a.id + "-chapa", nombre: "Chapa", nota: "Con volumen, para perfiles y redes.", svg: a.chapa, chapa: true })
      + ficha({ id: a.id + "-escena", nombre: "Escena", nota: "Con su historia. Cabeceras, fichas, pantallas vacías.", svg: a.escena, animado: a.escena }, "mk-ancha")
      + `</div></section>`).join("");
    $("#mk-web").innerHTML = id.web.map((w) => ficha({ id: w.id, nombre: w.nombre, nota: w.nota, svg: w.escena, animado: w.escena }, "mk-ancha")).join("");
    $("#mk-colores").innerHTML = paleta(id);
    $("#mk-letras").innerHTML = letras(id);
    $("#mk-uso").textContent = datos.uso;
    $("#mk-version").textContent = datos.huella;
    document.querySelectorAll(".mk-ficha").forEach((el) => {
      el.dataset.mov = "quieto";
      pintarVista(el);
      // perfiles (sello) solo en el símbolo
      const p = fichas.get(el.id);
      if (!p.perfiles && !p.chapa) $("[data-perfil]", el).closest("label").remove();
      if (p.chapa) el.classList.add("mk-es-chapa");
    });
  }
  document.addEventListener("click", async (e) => {
    const f = e.target.closest(".mk-ficha");
    const tb = e.target.closest("[data-tema-ficha]");
    if (tb && f) { f.dataset.tema = tb.dataset.temaFicha; f.querySelectorAll("[data-tema-ficha]").forEach((b) => b.setAttribute("aria-pressed", b === tb)); pintarVista(f); return; }
    const mb = e.target.closest("button[data-modo]");
    if (mb && f) { f.dataset.mov = mb.dataset.modo; f.querySelectorAll("[data-modo]").forEach((b) => b.setAttribute("aria-pressed", b === mb)); pintarVista(f); return; }
    const bb = e.target.closest("[data-bajar]"); if (bb && f) return descargar(f, bb.dataset.bajar);
    if (e.target.closest("[data-hacer-png]") && f) return descargar(f, "hacer-png");
    const cp = e.target.closest("[data-copiar]");
    if (cp) { try { await navigator.clipboard.writeText(cp.dataset.copiar); } catch {} const t = cp.textContent; cp.textContent = "Copiado"; setTimeout(() => (cp.textContent = t), 1100); return; }
    const pb = e.target.closest("[data-paleta]");
    if (pb) {
      const id = datos.identidades[0], pal = archivosPaleta(id), k = pb.dataset.paleta;
      bajar(k === "ase" ? pal.ase : new Blob([pal[k]], { type: "text/plain" }), `${id.id}-colores.${k}`);
      return;
    }
    if (e.target.closest("#mk-zip")) zipTodo(e.target.closest("#mk-zip"));
  });
  document.addEventListener("change", (e) => {
    const s = e.target.closest("[data-perfil]"); if (!s) return;
    const f = s.closest(".mk-ficha"), libre = !+s.value, chapa = f.classList.contains("mk-es-chapa");
    $("[data-libre]", f).hidden = !libre; $("[data-fondo]", f).closest("label").hidden = !libre && !chapa; $("[data-margen]", f).closest("label").hidden = !libre && !chapa;
  });

  fetch("/marca.json", { cache: "no-cache" }).then((r) => r.json()).then((j) => { datos = j; pintar(); })
    .catch(() => ($("#mk-logos").innerHTML = "<p>No se pudo cargar el kit (¿sin conexión?).</p>"));
})();
