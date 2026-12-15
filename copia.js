// Copia de seguridad de todas las apps del Lab.
// Todas comparten esta dirección, así que desde aquí se puede leer y restaurar lo que cada una guarda en el navegador
// (localStorage e IndexedDB) sin tocar el código de las apps. Sirve para cambiar de navegador, de dispositivo o de dirección.
(() => {
  const $ = (s) => document.querySelector(s);
  const en = () => document.documentElement.getAttribute("data-lang") === "en";
  const tr = (es, en_) => (en() ? en_ : es);

  // Las apps que viven en esta dirección y lo que guarda cada una (por el nombre con el que lo guarda).
  // Copa a Copa y la web de yiouyi viven en otras direcciones: sus datos no se ven desde aquí.
  const APPS = [
    { id: "web", es: "Web y catálogo", en: "Website and catalog", que: ["Tema, idioma y vista del catálogo", "Theme, language and catalog view"], ls: (k) => /^yv-/.test(k) && !/^yv-(tl-h|tour|projects-)/.test(k) && !SECRETO(k), db: [] },
    { id: "projects", es: "PROjects", en: "PROjects", que: ["Tu lista de proyectos (se trae de GitHub) y preferencias", "Your project list (fetched from GitHub) and preferences"], ls: (k) => /^yv-projects-/.test(k) && !SECRETO(k), db: [] },
    { id: "editor", es: "Editor de vídeo", en: "Video editor", que: ["Proyectos, clips y ajustes", "Projects, clips and settings"], ls: (k) => /^yv-(tl-h|tour)/.test(k), db: ["youniverses-editor"] },
    { id: "bus", es: "Bus (Ruta Verde)", en: "Bus (Ruta Verde)", que: ["Favoritos, sitios y rutas recientes", "Favorites, places and recent routes"], ls: (k) => /^rv-|^ctas\./.test(k), db: [] },
    { id: "pixeles", es: "Taller de píxeles", en: "Pixel workshop", que: ["Dibujos y preferencias", "Drawings and preferences"], ls: (k) => /^pixeles-/.test(k), db: ["taller-pixeles"] },
    { id: "beats", es: "Fábrica de Beats", en: "Beat factory", que: ["Samples, beats y preferencias", "Samples, beats and preferences"], ls: (k) => /^fdb/.test(k), db: ["fdb-samples"] },
    { id: "rec", es: "REC", en: "REC", que: ["Grabaciones y ajustes", "Recordings and settings"], ls: (k) => /^rec(\.|$)/.test(k), db: ["rec"] },
    { id: "sala", es: "Sala de lectura", en: "Reading room", que: ["Biblioteca y lecturas", "Library and reading"], ls: (k) => /^sala-lectura/.test(k), db: ["sala-lectura"] },
    { id: "historia", es: "Escribiendo mi historia", en: "Writing my story", que: ["Textos y ajustes", "Texts and settings"], ls: (k) => /^tintatecla\./.test(k), db: [] },
    { id: "portals", es: "Portals (página)", en: "Portals (page)", que: ["Idioma y avisos de la página", "Page language and notices"], ls: (k) => /^portals/.test(k), db: [] },
  ];
  // Claves de acceso de GitHub (admin, PROjects): nunca van en la copia.
  const SECRETO = (k) => /token/i.test(k);
  const OTROS = { id: "otros", es: "Otros datos", en: "Other data", que: ["Datos que no reconozco", "Data I don't recognise"], ls: () => true, db: [] };
  const nombreApp = (a) => (en() ? a.en : a.es);
  const appDeLS = (k) => APPS.find((a) => a.ls(k)) || OTROS;
  const appDeDB = (n) => APPS.find((a) => a.db.includes(n)) || OTROS;
  const DB_CONOCIDAS = APPS.flatMap((a) => a.db);
  const ULTIMA = "yv-copia-ultima";
  // PROjects guarda la lista en un repositorio privado de GitHub: si hay clave en este navegador, se trae y se mete en la copia (la clave no).
  const PJ_REPO = "youniverseslab/projects", PJ_FILE = "proyectos.json";
  const pjClave = () => { try { return localStorage.getItem("yv-projects-token") || localStorage.getItem("yv-admin-token"); } catch { return null; } };
  async function traerProjects() {
    const t = pjClave(); if (!t) return null;
    const r = await fetch(`https://api.github.com/repos/${PJ_REPO}/contents/${PJ_FILE}`, { cache: "no-store", headers: { Authorization: "Bearer " + t, Accept: "application/vnd.github.raw+json" } });
    if (!r.ok) throw new Error(tr("no se pudo traer la lista de PROjects de GitHub", "couldn't fetch the PROjects list from GitHub"));
    return JSON.parse(await r.text());
  }

  // ---------- convertir datos del navegador a JSON y de vuelta (incluye archivos, fechas y binarios) ----------
  const aB64 = (buf) => { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
  const deB64 = (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  async function aJSON(v) {
    if (v instanceof Blob) return { __t: "blob", type: v.type, name: v.name, b64: aB64(await v.arrayBuffer()) };
    if (v instanceof ArrayBuffer) return { __t: "ab", b64: aB64(v) };
    if (ArrayBuffer.isView(v)) return { __t: "ta", c: v.constructor.name, b64: aB64(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)) };
    if (v instanceof Date) return { __t: "date", v: v.toISOString() };
    if (v instanceof Map) return { __t: "map", v: await aJSON([...v]) };
    if (v instanceof Set) return { __t: "set", v: await aJSON([...v]) };
    if (Array.isArray(v)) return Promise.all(v.map(aJSON));
    if (v && typeof v === "object") { const o = {}; for (const k of Object.keys(v)) o[k] = await aJSON(v[k]); return o; }
    return v;
  }
  function deJSON(v) {
    if (Array.isArray(v)) return v.map(deJSON);
    if (v && typeof v === "object") {
      switch (v.__t) {
        case "blob": { const u = deB64(v.b64); return v.name ? new File([u], v.name, { type: v.type }) : new Blob([u], { type: v.type }); }
        case "ab": return deB64(v.b64).buffer;
        case "ta": { const u = deB64(v.b64); const C = globalThis[v.c] || Uint8Array; return new C(u.buffer); }
        case "date": return new Date(v.v);
        case "map": return new Map(deJSON(v.v));
        case "set": return new Set(deJSON(v.v));
      }
      const o = {}; for (const k of Object.keys(v)) o[k] = deJSON(v[k]); return o;
    }
    return v;
  }
  const req = (r) => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });

  async function nombresDB() {
    let ns = [];
    try { ns = (await indexedDB.databases()).map((d) => d.name).filter(Boolean); } catch {}
    return [...new Set([...ns, ...DB_CONOCIDAS])];
  }
  async function leerDB(name) {
    const db = await new Promise((ok) => { const r = indexedDB.open(name); let nueva = false; r.onupgradeneeded = () => { nueva = true; }; r.onsuccess = () => { if (nueva) { r.result.close(); indexedDB.deleteDatabase(name); ok(null); } else ok(r.result); }; r.onerror = () => ok(null); });
    if (!db) return null;
    if (!db.objectStoreNames.length) { db.close(); return null; } // base vacía: no hay nada que copiar
    const out = { name, version: db.version, stores: [] };
    for (const s of db.objectStoreNames) {
      const st = db.transaction(s).objectStore(s);
      const [keys, values] = await Promise.all([req(st.getAllKeys()), req(st.getAll())]);
      out.stores.push({ name: s, keyPath: st.keyPath, autoIncrement: st.autoIncrement,
        indexes: [...st.indexNames].map((i) => { const x = st.index(i); return { name: i, keyPath: x.keyPath, unique: x.unique, multiEntry: x.multiEntry }; }),
        records: await Promise.all(keys.map(async (k, i) => ({ key: await aJSON(k), value: await aJSON(values[i]) }))) });
    }
    db.close();
    return out;
  }
  async function escribirDB(d) {
    await req(indexedDB.deleteDatabase(d.name)).catch(() => {});
    const db = await new Promise((ok, ko) => {
      const r = indexedDB.open(d.name, d.version || 1);
      r.onupgradeneeded = () => { for (const s of d.stores) { const st = r.result.createObjectStore(s.name, { keyPath: s.keyPath ?? undefined, autoIncrement: s.autoIncrement }); for (const i of s.indexes) st.createIndex(i.name, i.keyPath, { unique: i.unique, multiEntry: i.multiEntry }); } };
      r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error(tr("Cierra las otras pestañas de las apps y vuelve a intentarlo.", "Close the other app tabs and try again.")));
    });
    for (const s of d.stores) {
      const tx = db.transaction(s.name, "readwrite"), st = tx.objectStore(s.name);
      for (const r of s.records) s.keyPath != null ? st.put(deJSON(r.value)) : st.put(deJSON(r.value), deJSON(r.key));
      await new Promise((ok, ko) => { tx.oncomplete = ok; tx.onerror = () => ko(tx.error); });
    }
    db.close();
  }

  // ---------- inventario ----------
  const tam = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + " MB" : n > 1e3 ? Math.round(n / 1e3) + " KB" : n + " B");
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let inv = null, cacheDB = {};

  async function inventario() {
    const g = new Map([...APPS, OTROS].map((a) => [a.id, { app: a, ls: [], db: [], bytes: 0 }]));
    let secretos = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k === ULTIMA) continue;
      if (SECRETO(k)) { secretos++; continue; }
      const e = g.get(appDeLS(k).id); e.ls.push(k); e.bytes += (localStorage.getItem(k) || "").length * 2;
    }
    cacheDB = {};
    for (const n of await nombresDB()) {
      const d = await leerDB(n); if (!d) continue;
      cacheDB[n] = d; const e = g.get(appDeDB(n).id); e.db.push(n); e.bytes += JSON.stringify(d).length;
    }
    return { grupos: [...g.values()], secretos };
  }

  function pintarUltima() {
    let u = null; try { u = localStorage.getItem(ULTIMA); } catch {}
    const el = $("#cp-ultima"); if (!el) return;
    if (!u) { el.textContent = tr("Todavía no has hecho ninguna copia en este navegador.", "You haven't made a backup in this browser yet."); return; }
    const dias = Math.floor((Date.now() - new Date(u)) / 864e5);
    el.textContent = tr(`Última copia: ${new Date(u).toLocaleDateString()}${dias > 30 ? ` (hace ${dias} días: conviene hacer otra)` : ""}.`,
      `Last backup: ${new Date(u).toLocaleDateString()}${dias > 30 ? ` (${dias} days ago: time for a new one)` : ""}.`);
  }

  let pintando = null;
  function pintarInventario() { return (pintando ||= pintarInventario2().finally(() => { pintando = null; })); }
  async function pintarInventario2() {
    $("#cp-lista").innerHTML = `<p class="muted">${tr("Mirando qué hay guardado…", "Checking what's saved…")}</p>`;
    inv = await inventario();
    const pj = inv.grupos.find((e) => e.app.id === "projects"); pj.remoto = !!pjClave();
    const hayDatos = (e) => e.ls.length || e.db.length || e.remoto;
    const conDatos = inv.grupos.filter(hayDatos);
    $("#cp-lista").innerHTML = inv.grupos.filter((e) => e.app !== OTROS || e.ls.length || e.db.length).map((e) => {
      const hay = hayDatos(e);
      return `<label class="cp-app${hay ? "" : " vacia"}"><input type="checkbox" ${hay ? "checked" : "disabled"} data-app="${e.app.id}">
        <span class="cp-txt"><b>${esc(nombreApp(e.app))}</b><span class="muted">${esc(tr(...e.app.que))}</span></span>
        <span class="cp-tam">${hay ? (e.remoto ? tr("en GitHub", "on GitHub") : tam(e.bytes)) : e.app.id === "projects" ? tr("Entra en PROjects para incluirla", "Sign in to PROjects to include it") : tr("Sin datos", "No data")}</span></label>`;
    }).join("") + (inv.secretos ? `<p class="muted small">🔒 ${tr("Las claves de acceso de GitHub (admin y PROjects) no se copian, por seguridad: tendrás que volver a ponerlas.", "GitHub access keys (admin and PROjects) are not copied, for safety: you'll need to enter them again.")}</p>` : "");
    $("#cp-exportar").disabled = !conDatos.length;
    pintarUltima();
  }

  async function exportar() {
    const b = $("#cp-exportar"); b.disabled = true; $("#cp-estado").textContent = tr("Preparando la copia…", "Preparing the backup…");
    try {
      const elegidas = new Set([...document.querySelectorAll("#cp-lista [data-app]:checked")].map((x) => x.dataset.app));
      let avisoPJ = "";
      const copia = { app: "YOUNIVERSES · copia de seguridad", version: 1, origen: location.origin, fecha: new Date().toISOString(), apps: [], localStorage: {}, indexedDB: [] };
      for (const e of inv.grupos) {
        if (!elegidas.has(e.app.id)) continue;
        copia.apps.push(e.app.id);
        for (const k of e.ls) copia.localStorage[k] = localStorage.getItem(k);
        for (const n of e.db) copia.indexedDB.push(cacheDB[n]);
        if (e.remoto) { try { copia.projects = { repo: PJ_REPO, datos: await traerProjects() }; } catch (err) { avisoPJ = err.message; } }
      }
      const blob = new Blob([JSON.stringify(copia)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = `youniverses-copia-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      try { localStorage.setItem(ULTIMA, copia.fecha); } catch {}
      pintarUltima();
      $("#cp-estado").textContent = tr(`Copia descargada (${tam(blob.size)}). Guárdala en un sitio seguro.`, `Backup downloaded (${tam(blob.size)}). Keep it somewhere safe.`)
        + (avisoPJ ? " " + tr("Ojo: ", "Note: ") + avisoPJ + tr(" (el resto sí está en la copia).", " (everything else is in the backup).") : "");
    } catch (err) { $("#cp-estado").textContent = tr("No se pudo hacer la copia: ", "The backup failed: ") + err.message; }
    b.disabled = false;
  }

  // ---------- restaurar: primero se ve qué trae la copia y se elige qué recuperar ----------
  let pendiente = null;
  async function leerCopia(file) {
    $("#cp-estado2").textContent = tr("Leyendo la copia…", "Reading the backup…"); $("#cp-rest").hidden = true;
    try {
      const c = JSON.parse(await file.text());
      if (!c || c.version !== 1 || !c.localStorage) throw new Error(tr("Ese archivo no es una copia de YOUNIVERSES.", "That file is not a YOUNIVERSES backup."));
      const g = new Map();
      const add = (a, tipo, x) => { const e = g.get(a.id) || g.set(a.id, { app: a, ls: [], db: [] }).get(a.id); e[tipo].push(x); };
      for (const k of Object.keys(c.localStorage)) if (!SECRETO(k) && k !== ULTIMA) add(appDeLS(k), "ls", k);
      for (const d of c.indexedDB || []) add(appDeDB(d.name), "db", d);
      if (c.projects && c.projects.datos) add(APPS.find((a) => a.id === "projects"), "ls", null);
      if (!g.size) throw new Error(tr("La copia está vacía.", "The backup is empty."));
      const orden = (a) => { const i = APPS.indexOf(a); return i < 0 ? 99 : i; };
      pendiente = { c, grupos: [...g.values()].sort((x, y) => orden(x.app) - orden(y.app)) };
      $("#cp-rest-lista").innerHTML = pendiente.grupos.map((e) => `<label class="cp-app"><input type="checkbox" checked data-rapp="${e.app.id}">
        <span class="cp-txt"><b>${esc(nombreApp(e.app))}</b><span class="muted">${esc(tr(...e.app.que))}</span></span></label>`).join("");
      $("#cp-rest-fecha").textContent = tr(`Copia del ${new Date(c.fecha).toLocaleString()}. Elige qué quieres recuperar:`, `Backup from ${new Date(c.fecha).toLocaleString()}. Choose what to bring back:`);
      $("#cp-rest").hidden = false; $("#cp-estado2").textContent = "";
    } catch (err) { $("#cp-estado2").textContent = tr("No se pudo leer: ", "Couldn't read it: ") + err.message; }
  }
  async function restaurar() {
    if (!pendiente) return;
    const elegidas = new Set([...document.querySelectorAll("[data-rapp]:checked")].map((x) => x.dataset.rapp));
    const sel = pendiente.grupos.filter((e) => elegidas.has(e.app.id));
    if (!sel.length) return;
    if (!confirm(tr(`Lo que tengan ahora ${sel.length === 1 ? "esa app" : "esas " + sel.length + " apps"} en este navegador se sustituirá por la copia. ¿Seguir?`, `What ${sel.length === 1 ? "that app has" : "those " + sel.length + " apps have"} now in this browser will be replaced by the backup. Continue?`))) return;
    $("#cp-estado2").textContent = tr("Restaurando…", "Restoring…");
    try {
      for (const e of sel) {
        for (const k of e.ls) if (k) localStorage.setItem(k, pendiente.c.localStorage[k]);
        for (const d of e.db) await escribirDB(d);
      }
      const pjDatos = sel.some((e) => e.app.id === "projects") && pendiente.c.projects && pendiente.c.projects.datos;
      $("#cp-rest").hidden = true; pendiente = null;
      $("#cp-estado2").textContent = tr("¡Listo! Abre o recarga cada app para ver tus datos.", "Done! Open or reload each app to see your data.");
      if (pjDatos) {
        // la lista no se sube sola a GitHub: se descarga para revisarla y subirla a mano si hace falta
        const a = document.createElement("a"); a.className = "button alt"; a.textContent = tr("⬇ Descargar la lista de PROjects (proyectos.json)", "⬇ Download the PROjects list (proyectos.json)");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(pjDatos, null, 2) + "\n"], { type: "application/json" })); a.download = "proyectos.json";
        const p = document.createElement("p"); p.append(a); $("#cp-estado2").after(p);
      }
      pintarInventario();
    } catch (err) { $("#cp-estado2").textContent = tr("No se pudo restaurar: ", "Restore failed: ") + err.message; }
  }

  $("#cp-exportar").addEventListener("click", exportar);
  $("#cp-archivo").addEventListener("change", (e) => { if (e.target.files[0]) leerCopia(e.target.files[0]); e.target.value = ""; });
  $("#cp-restaurar").addEventListener("click", restaurar);
  $("#cp-cancelar").addEventListener("click", () => { pendiente = null; $("#cp-rest").hidden = true; });
  // al cambiar de idioma, se vuelven a escribir los textos de la lista
  new MutationObserver(() => { if (inv) pintarInventario(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
  pintarInventario();
})();
