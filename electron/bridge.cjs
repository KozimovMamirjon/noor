// Brauzer kengaytmasi bilan aloqa: faqat 127.0.0.1 da, faqat kengaytma manbasidan.
const http = require("http");

const BRIDGE_PORT = +process.env.NUR_BRIDGE_PORT || 47321; // sinovlarda boshqa port
const MAX_BODY = 60 * 1024 * 1024;

function allowedOrigin(req) {
  // Oddiy veb-sahifalar Origin va Sec-Fetch-Site sarlavhalarini soxtalashtira olmaydi.
  const origin = req.headers.origin;
  if (origin) return /^(chrome|moz|edge)-extension:\/\//.test(origin);
  // Yandex (va ruxsati bor kengaytmalar) GET so'rovda Origin yubormaydi —
  // bunda brauzer "Sec-Fetch-Site: none" qo'yadi; veb-sahifadan bu hech qachon kelmaydi.
  return req.headers["sec-fetch-site"] === "none";
}

// Kengaytmaga yuboriladigan qisqa ma'lumot (fayl yo'llari emas).
function brief(it) {
  if (!it) return null;
  const sug = ((it.ai && it.ai.tags) || []).map((t) => t.t).filter((t) => !(it.tags || []).includes(t) && !(it.aiNo || []).includes(t));
  const cat = it.cat !== undefined ? it.cat : (it.ai && it.ai.cat && it.ai.cat.c) || null;
  return { id: it.id, title: it.title, kind: it.kind, tags: it.tags || [], cols: it.cols || [], cat, suggested: sug.slice(0, 5), analyzed: !!it.ai };
}

function startBridge({ library, onSaved, focusQuti }) {
  const server = http.createServer((req, res) => {
    const origin = req.headers.origin;
    const ok = allowedOrigin(req);
    if (ok && origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }
    if (req.method === "OPTIONS") { res.writeHead(ok ? 204 : 403); return res.end(); }
    if (!ok) { res.writeHead(403); return res.end("forbidden"); }
    const url = new URL(req.url, "http://127.0.0.1");

    if (req.method === "GET" && url.pathname === "/ping") {
      return json(res, 200, { ok: true, app: "quti", items: library.list().length });
    }
    // Eng ko'p ishlatilgan teglar — kengaytma panelida "to'plam" sifatida ko'rsatiladi
    if (req.method === "GET" && url.pathname === "/tags") {
      const count = {};
      for (const it of library.list()) for (const t of it.tags || []) count[t] = (count[t] || 0) + 1;
      const tags = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([t, n]) => ({ t, n }));
      return json(res, 200, { ok: true, tags });
    }
    // Kolleksiyalar — kengaytma panelida "kolleksiyaga qo'shish" ro'yxati
    if (req.method === "GET" && url.pathname === "/cols") {
      return json(res, 200, { ok: true, cols: library.collections().map((c) => ({ id: c.id, name: c.name, count: c.count })) });
    }
    if (req.method === "GET" && url.pathname === "/item") {
      const it = library.get(url.searchParams.get("id") || "");
      return it ? json(res, 200, { ok: true, item: brief(it) }) : json(res, 404, { ok: false, error: "topilmadi" });
    }

    readBody(req, res, async (body) => {
      if (req.method === "POST" && url.pathname === "/open") {
        focusQuti(body && body.id);
        return json(res, 200, { ok: true });
      }
      if (req.method === "POST" && url.pathname === "/tag") {
        const it = library.get(body.id || "");
        if (!it) return json(res, 404, { ok: false, error: "topilmadi" });
        const t = clean(body.tag).toLowerCase();
        if (!t) return json(res, 400, { ok: false, error: "teg bo'sh" });
        const s = new Set(it.tags || []);
        body.on === false ? s.delete(t) : s.add(t);
        library.update(it.id, { tags: [...s] });
        return json(res, 200, { ok: true, item: brief(library.get(it.id)) });
      }
      if (req.method === "POST" && url.pathname === "/collect") {
        const it = library.get(body.id || "");
        if (!it) return json(res, 404, { ok: false, error: "topilmadi" });
        let colId = body.col;
        if (!colId && clean(body.name)) colId = library.createCollection(clean(body.name)).id;
        if (!colId || !library.collect([it.id], colId, body.on !== false)) {
          if (!(library.collections().some((c) => c.id === colId))) return json(res, 404, { ok: false, error: "kolleksiya topilmadi" });
        }
        const cols = library.collections().map((c) => ({ id: c.id, name: c.name, count: c.count }));
        return json(res, 200, { ok: true, col: colId, cols, item: brief(library.get(it.id)) });
      }
      if (req.method === "POST" && url.pathname === "/save") return save(body, res);
      res.writeHead(404);
      res.end();
    });
  });

  async function save(body, res) {
    try {
      const meta = { title: clean(body.title), source: body.pageUrl || body.url || "", tags: Array.isArray(body.tags) ? body.tags.map(clean).filter(Boolean) : [] };
      let job;
      if (body.dataUrl && /^data:(image|video)\//.test(body.dataUrl)) {
        const [head, b64] = body.dataUrl.split(",");
        const mime = head.slice(5).split(";")[0];
        const ext = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/gif": ".gif", "image/avif": ".avif", "video/mp4": ".mp4", "video/webm": ".webm" }[mime] || ".png";
        job = library.importBuffer(Buffer.from(b64, "base64"), ext, meta);
      } else if (body.url && /^https?:/.test(body.url)) {
        job = library.importUrl(body.url, { ...meta, referer: body.pageUrl, wantVideo: body.kind === "video" || !!body.fallbackRect });
      } else {
        return json(res, 400, { ok: false, error: "url yoki dataUrl kerak" });
      }
      // Uzoq yuklashlar (video) kengaytmani kutib qoldirmasin: 20 soniyadan keyin "navbatda" deymiz,
      // natijani esa ilova o'zi bildiradi.
      job.then((r) => onSaved(r), (e) => onSaved({ error: e.message }));
      const r = await Promise.race([job, new Promise((ok) => setTimeout(() => ok(null), 20000))]);
      if (!r) return json(res, 202, { ok: true, queued: true });
      const id = (r.added && r.added[0] && r.added[0].id) || (r.dupIds && r.dupIds[0]) || null;
      json(res, 200, { ok: true, added: r.added ? r.added.length : 0, duplicates: r.duplicates || 0, note: r.note || null, item: brief(id && library.get(id)) });
    } catch (e) {
      json(res, 500, { ok: false, error: e.message });
    }
  }

  server.on("error", (e) => console.error("[bridge]", e.message));
  server.listen(BRIDGE_PORT, "127.0.0.1");
  return server;
}

function readBody(req, res, cb) {
  if (req.method !== "POST") { res.writeHead(404); return res.end(); }
  let size = 0;
  const chunks = [];
  req.on("data", (c) => {
    size += c.length;
    if (size > MAX_BODY) { req.destroy(); return; }
    chunks.push(c);
  });
  req.on("end", () => {
    let body = {};
    try { if (chunks.length) body = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
    catch (_) { return json(res, 400, { ok: false, error: "JSON xato" }); }
    cb(body || {});
  });
}

function clean(s) {
  return typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, 160) : "";
}
function json(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}

module.exports = { startBridge, BRIDGE_PORT };
