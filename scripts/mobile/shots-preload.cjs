// Sinov uchun: Android qobig'i (window.Droid) o'rnini bosadi. Bazaga so'rovlar soni va vaqtini ham sanaydi.
const { contextBridge } = require("electron");
let bars = null;
const { DatabaseSync } = require("node:sqlite");
const db = new DatabaseSync(process.env.OOQI_DB, { readOnly: true });
const cache = new Map();
let user = "", n = 0, ms = 0, bytes = 0, spoken = [];
let prog = process.env.OOQI_BOOT ? 40 : 100;
contextBridge.exposeInMainWorld("Droid", {
  ready: () => true,
  progress: () => prog,
  query: (sql, args) => {
    const t = performance.now();
    if (!cache.has(sql)) cache.set(sql, db.prepare(sql));
    const st = cache.get(sql);
    const list = st.all(...JSON.parse(args));
    const cols = st.columns().map((c) => c.name);
    const out = JSON.stringify({ cols, rows: list.map((r) => cols.map((c) => r[c])) });
    n++; ms += performance.now() - t; bytes += out.length;
    return out;
  },
  loadUser: () => user,
  saveUser: (s) => { user = s; },
  speak: (t, l) => { spoken.push(l + ":" + t); },
  bars: (top, bottom, night) => { bars = [top, bottom, night]; },
  lastBars: () => JSON.stringify(bars),
  pending: () => { const t = process.env.OOQI_PENDING || ""; process.env.OOQI_PENDING = ""; return t; },
});
contextBridge.exposeInMainWorld("DroidTest", { take: () => { const r = { n, ms: Math.round(ms), kb: Math.round(bytes / 1024), spoken }; n = ms = bytes = 0; spoken = []; return r; }, user: () => user });
