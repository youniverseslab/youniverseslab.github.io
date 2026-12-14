// Copia de seguridad de todas las apps del Lab.
// Todas comparten esta dirección, así que desde aquí se puede leer y restaurar lo que cada una guarda en el navegador
// (localStorage e IndexedDB) sin tocar el código de las apps. Sirve para cambiar de navegador, de dispositivo o de dirección.
(() => {
  const $ = (s) => document.querySelector(s);
  const en = () => document.documentElement.getAttribute("data-lang") === "en";
  const tr = (es, en_) => (en() ? en_ : es);

  // A qué app pertenece cada dato (por el nombre con el que lo guarda)
  const APPS = [
    ["YOUNIVERSES (web, editor, convertidor)", (k) => /^yv-|^youniverses-|^yiouyi/.test(k)],
    ["Ruta Verde", (k) => /^rv-|^ctas\./.test(k)],
    ["Copa a Copa", (k) => /^mc:/.test(k)],
    ["Portals", (k) => /^portals/.test(k)],
    ["Taller de píxeles", (k) => /^pixeles-|^taller-pixeles/.test(k)],
    ["Fábrica de Beats", (k) => /^fdb/.test(k)],
    ["REC", (k) => /^rec(\.|$)/.test(k)],
    ["Sala de lectura", (k) => /^sala-lectura/.test(k)],
    ["Escribiendo mi historia", (k) => /^tintatecla\./.test(k)],
  ];
  const appDe = (k) => (APPS.find(([, f]) => f(k)) || [tr("Otros", "Other")])[0];
  const DB_CONOCIDAS = ["youniverses-editor", "fdb-samples", "rec", "sala-lectura", "taller-pixeles"];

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
  async function inventario() {
    const grupos = {};
    const add = (app, tipo, nombre, bytes) => { (grupos[app] ||= { items: [], bytes: 0 }).items.push({ tipo, nombre }); grupos[app].bytes += bytes; };
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); add(appDe(k), "ls", k, (localStorage.getItem(k) || "").length * 2); }
    for (const n of await nombresDB()) {
      const d = await leerDB(n); if (!d) continue;
      const bytes = JSON.stringify(d).length; add(appDe(n), "db", n, bytes);
      inventario.cache[n] = d;
    }
    return grupos;
  }
  inventario.cache = {};

  async function pintarInventario() {
    $("#cp-lista").innerHTML = `<p class="muted">${tr("Mirando qué hay guardado…", "Checking what's saved…")}</p>`;
    inventario.cache = {};
    const g = await inventario();
    const apps = Object.keys(g);
    if (!apps.length) { $("#cp-lista").innerHTML = `<p class="muted">${tr("En este navegador no hay nada guardado de las apps.", "Nothing from the apps is saved in this browser.")}</p>`; $("#cp-exportar").disabled = true; return; }
    $("#cp-lista").innerHTML = apps.map((a) => `<label class="cp-app"><input type="checkbox" checked data-app="${a}"> <b>${a}</b> <span class="muted">· ${tam(g[a].bytes)}</span></label>`).join("");
    $("#cp-exportar").disabled = false;
    pintarInventario.g = g;
  }

  async function exportar() {
    const b = $("#cp-exportar"); b.disabled = true; $("#cp-estado").textContent = tr("Preparando la copia…", "Preparing the backup…");
    try {
      const elegidas = new Set([...document.querySelectorAll("[data-app]:checked")].map((x) => x.dataset.app));
      const copia = { app: "YOUNIVERSES · copia de seguridad", version: 1, origen: location.origin, fecha: new Date().toISOString(), localStorage: {}, indexedDB: [] };
      for (const [a, { items }] of Object.entries(pintarInventario.g)) {
        if (!elegidas.has(a)) continue;
        for (const it of items) {
          if (it.tipo === "ls") copia.localStorage[it.nombre] = localStorage.getItem(it.nombre);
          else copia.indexedDB.push(inventario.cache[it.nombre]);
        }
      }
      const blob = new Blob([JSON.stringify(copia)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = `youniverses-copia-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      $("#cp-estado").textContent = tr(`Copia descargada (${tam(blob.size)}). Guárdala en un sitio seguro.`, `Backup downloaded (${tam(blob.size)}). Keep it somewhere safe.`);
    } catch (e) { $("#cp-estado").textContent = tr("No se pudo hacer la copia: ", "The backup failed: ") + e.message; }
    b.disabled = false;
  }

  async function restaurar(file) {
    $("#cp-estado2").textContent = tr("Leyendo la copia…", "Reading the backup…");
    try {
      const c = JSON.parse(await file.text());
      if (!c || c.version !== 1 || !c.localStorage) throw new Error(tr("Ese archivo no es una copia de YOUNIVERSES.", "That file is not a YOUNIVERSES backup."));
      const n = Object.keys(c.localStorage).length + c.indexedDB.length;
      if (!confirm(tr(`Se van a restaurar ${n} datos de la copia del ${new Date(c.fecha).toLocaleString()}. Lo que haya ahora de esas apps en este navegador se sustituirá. ¿Seguir?`, `${n} items from the backup of ${new Date(c.fecha).toLocaleString()} will be restored. What those apps have now in this browser will be replaced. Continue?`))) { $("#cp-estado2").textContent = ""; return; }
      for (const [k, v] of Object.entries(c.localStorage)) localStorage.setItem(k, v);
      for (const d of c.indexedDB) await escribirDB(d);
      $("#cp-estado2").textContent = tr("¡Listo! Abre o recarga cada app para ver tus datos.", "Done! Open or reload each app to see your data.");
      pintarInventario();
    } catch (e) { $("#cp-estado2").textContent = tr("No se pudo restaurar: ", "Restore failed: ") + e.message; }
  }

  $("#cp-exportar").addEventListener("click", exportar);
  $("#cp-archivo").addEventListener("change", (e) => { if (e.target.files[0]) restaurar(e.target.files[0]); e.target.value = ""; });
  pintarInventario();
})();
