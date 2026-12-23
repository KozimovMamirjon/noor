// quti kutubxonasi: fayllar diskda, ma'lumotlar db.json da.
// Tuzilma:  <root>/media/<id>.<ext>   <root>/thumbs/<id>.jpg   <root>/db.json
const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const { nativeImage, net } = require("electron");
const { execFile } = require("child_process");

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".avif", ".svg", ".jfif", ".heic", ".tiff", ".tif", ".ico"]);
const VIDEO_EXT = new Set([".mp4", ".webm", ".mov", ".m4v", ".mkv", ".avi"]);
const MIME_EXT = {
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif", "image/avif": ".avif",
  "image/svg+xml": ".svg", "image/bmp": ".bmp", "image/jpg": ".jpg", "image/pjpeg": ".jpg", "image/x-icon": ".ico", "image/vnd.microsoft.icon": ".ico", "image/tiff": ".tiff", "video/x-m4v": ".m4v", "video/mp4": ".mp4", "video/webm": ".webm", "video/quicktime": ".mov",
};

function kindOf(ext) {
  ext = ext.toLowerCase();
  if (ext === ".gif") return "gif";
  if (IMAGE_EXT.has(ext)) return "image";
  if (VIDEO_EXT.has(ext)) return "video";
  return null;
}

class Library {
  constructor(root, onChange) {
    this.onChange = onChange || (() => {});
    this.setRoot(root);
  }

  setRoot(root) {
    this.root = root;
    this.mediaDir = path.join(root, "media");
    this.thumbDir = path.join(root, "thumbs");
    this.dbPath = path.join(root, "db.json");
    fs.mkdirSync(this.mediaDir, { recursive: true });
    fs.mkdirSync(this.thumbDir, { recursive: true });
    this.db = { version: 1, items: [] };
    try {
      const raw = JSON.parse(fs.readFileSync(this.dbPath, "utf8"));
      if (raw && Array.isArray(raw.items)) this.db = raw;
    } catch (e) {
      if (fs.existsSync(this.dbPath)) {
        // buzilgan bo'lsa, zaxira nusxa qoldiramiz — hech narsa yo'qolmasin
        fs.copyFileSync(this.dbPath, this.dbPath + ".broken-" + Date.now());
      }
    }
  }

  // Yozishni guruhlab, atomik bajaramiz (avval .tmp, keyin almashtirish).
  // silent: oynalarga xabar bermaymiz (fonda rang/davomiylik to'ldirish uchun)
  save(silent) {
    this.dirty = true;
    clearTimeout(this._t);
    this._t = setTimeout(() => this.flush(), 250);
    if (silent) return;
    clearTimeout(this._n);
    this._n = setTimeout(() => this.onChange(), 120);
  }
  flush(attempt = 0) {
    clearTimeout(this._t);
    if (!this.dirty) return true;
    const tmp = this.dbPath + ".tmp";
    try {
      fs.writeFileSync(tmp, JSON.stringify(this.db));
      fs.renameSync(tmp, this.dbPath);
      this.dirty = false;
      return true;
    } catch (e) {
      // OneDrive/antivirus faylni qisqa vaqt ushlab turishi mumkin — qayta urinamiz
      if (attempt < 8) {
        const wait = 50 * 2 ** attempt;
        if (attempt < 3) { const t = Date.now(); while (Date.now() - t < wait) {} return this.flush(attempt + 1); }
        this._t = setTimeout(() => this.flush(attempt + 1), wait);
      } else console.error("[quti] db.json yozilmadi:", e.message);
      return false;
    }
  }

  // Importlarni navbat bilan bajaramiz: dublikat poygasi va papka almashtirish xavfsiz bo'ladi.
  enqueue(fn) {
    this.pending = (this.pending || 0) + 1;
    const run = (this._q || Promise.resolve()).then(fn).finally(() => { this.pending--; });
    this._q = run.catch(() => {});
    return run;
  }
  idle() {
    return this._q || Promise.resolve();
  }

  list() {
    return this.db.items;
  }
  get(id) {
    return this.db.items.find((i) => i.id === id);
  }
  filePath(item) {
    return path.join(this.mediaDir, item.file);
  }

  findDuplicate(hash) {
    return this.db.items.find((i) => i.hash === hash);
  }

  async hashFile(p) {
    return new Promise((res, rej) => {
      const h = crypto.createHash("sha1");
      fs.createReadStream(p).on("data", (d) => h.update(d)).on("end", () => res(h.digest("hex"))).on("error", rej);
    });
  }

  async makeThumb(src, id, kind) {
    let img = null;
    try {
      if (kind === "video" || kind === "gif" || process.platform === "win32") {
        img = await nativeImage.createThumbnailFromPath(src, { width: 600, height: 600 });
      }
    } catch (_) {}
    if (!img || img.isEmpty()) {
      const full = nativeImage.createFromPath(src);
      if (!full.isEmpty()) {
        const { width } = full.getSize();
        img = width > 600 ? full.resize({ width: 600, quality: "good" }) : full;
      }
    }
    if (!img || img.isEmpty()) return null;
    const out = path.join(this.thumbDir, id + ".jpg");
    await fsp.writeFile(out, img.toJPEG(86));
    const s = img.getSize();
    return { thumb: id + ".jpg", w: s.width, h: s.height };
  }

  // Diskdagi faylni kutubxonaga qo'shish (nusxa olinadi, asl fayl joyida qoladi)
  async importFile(src, meta = {}) {
    const ext = path.extname(src).toLowerCase();
    const kind = kindOf(ext);
    if (!kind) return { skipped: src, reason: "format" };
    const hash = await this.hashFile(src);
    const dup = this.findDuplicate(hash);
    if (dup) return { duplicate: dup };

    const id = crypto.randomUUID();
    const file = id + ext;
    const dest = path.join(this.mediaDir, file);
    await fsp.copyFile(src, dest);
    const stat = await fsp.stat(dest);
    const th = await this.makeThumb(dest, id, kind);

    const item = {
      id, kind, file, hash,
      thumb: th ? th.thumb : null,
      w: th ? th.w : 1, h: th ? th.h : 1,
      title: meta.title || path.basename(src, ext),
      source: meta.source || "",
      tags: meta.tags || [],
      colors: [],
      size: stat.size,
      duration: null,
      createdAt: Date.now(),
    };
    this.db.items.unshift(item);
    this.save();
    return { item };
  }

  importPaths(paths, meta) {
    return this.enqueue(() => this._importPaths(paths, meta));
  }
  async _importPaths(paths, meta) {
    const files = [];
    for (const p of paths) await collect(p, files);
    const res = { added: [], duplicates: 0, dupIds: [], skipped: 0 };
    for (const f of files) {
      try {
        const r = await this.importFile(f, meta);
        if (r.item) res.added.push(r.item);
        else if (r.duplicate) { res.duplicates++; res.dupIds.push(r.duplicate.id); }
        else res.skipped++;
      } catch (e) {
        res.skipped++;
      }
    }
    return res;
  }

  importBuffer(buf, ext, meta) {
    return this.enqueue(() => this._importBuffer(buf, ext, meta));
  }
  async _importBuffer(buf, ext, meta) {
    const tmp = path.join(this.root, ".incoming-" + crypto.randomUUID() + ext);
    await fsp.writeFile(tmp, buf);
    try {
      return await this._importPaths([tmp], meta);
    } finally {
      fsp.rm(tmp, { force: true }).catch(() => {});
    }
  }

  // Havoladan yuklab olish: to'g'ridan-to'g'ri rasm/video, yoki sahifadagi og:image/og:video,
  // yoki (agar o'rnatilgan bo'lsa) yt-dlp orqali.
  importUrl(url, meta = {}) {
    return this.enqueue(() => this._importUrl(url, meta, 0));
  }
  async _importUrl(url, meta = {}, depth = 0) {
    if (depth > 2) throw new Error("Sahifa juda ko'p marta yo'naltirdi");
    const source = meta.source || url;
    // Asl sifat: ma'lum CDN'larda kichraytirilgan nusxa o'rniga originalni so'raymiz.
    let res;
    for (const cand of qualityCandidates(url)) {
      try {
        res = await httpGet(cand, meta.referer);
        if (res.ok) { url = cand; break; }
      } catch (e) {
        if (cand === url) throw new Error("Havola ochilmadi: " + e.message);
      }
    }
    if (!res) throw new Error("Havola ochilmadi");
    if (!res.ok) throw new Error("Sayt " + res.status + " javob qaytardi");
    const type = (res.headers.get("content-type") || "").split(";")[0].trim();

    if (type.startsWith("image/") || type.startsWith("video/")) {
      const buf = Buffer.from(await res.arrayBuffer());
      let ext = MIME_EXT[type] || path.extname(new URL(url).pathname).toLowerCase();
      if (!kindOf(ext)) ext = type.startsWith("video/") ? ".mp4" : ".jpg";
      return this._importBuffer(buf, ext, { ...meta, source, title: meta.title || titleFromUrl(url) });
    }

    if (type.includes("html")) {
      const html = await res.text();
      const media = pickMeta(html, url);
      const title = meta.title || media.title || titleFromUrl(url);
      if (media.video && !isStreamingSite(url)) {
        try { return await this._importUrl(media.video, { ...meta, source, title, referer: url }, depth + 1); } catch (_) {}
      }
      if (isStreamingSite(url) || media.video) {
        const viaYt = await this.tryYtDlp(url, { ...meta, source, title });
        if (viaYt) return viaYt;
      }
      if (media.image) {
        const r = await this._importUrl(media.image, { ...meta, source, title, referer: url }, depth + 1);
        // Video post edi, lekin yuklovchi yo'q — rasm saqlandi, sababini aytamiz
        if ((media.video || meta.wantVideo) && !(await findYtDlp())) r.note = NEED_YT;
        return r;
      }
      const viaYt = await this.tryYtDlp(url, { ...meta, source, title });
      if (viaYt) return viaYt;
      if (!(await findYtDlp()) && (isStreamingSite(url) || media.video)) throw new Error(NEED_YT);
      throw new Error("Bu sahifada saqlanadigan rasm yoki video topilmadi");
    }
    throw new Error("Bu turdagi fayl qo'llab-quvvatlanmaydi (" + (type || "noma'lum") + ")");
  }

  async tryYtDlp(url, meta) {
    const bin = await findYtDlp();
    if (!bin) return null;
    const ffmpeg = await findTool("ffmpeg");
    const out = path.join(this.root, ".yt-" + crypto.randomUUID());
    await fsp.mkdir(out, { recursive: true });
    try {
      await new Promise((resolve, reject) => {
        const args = ffmpeg
          ? ["-f", "bv*[ext=mp4]+ba[ext=m4a]/bv*+ba/b", "--merge-output-format", "mp4", "--ffmpeg-location", ffmpeg]
          : ["-f", "b[ext=mp4]/b"];
        execFile(bin, [...args, "--no-playlist", "--no-mtime", "-o", path.join(out, "%(title).80s.%(ext)s"), url],
          { windowsHide: true, timeout: 10 * 60 * 1000 }, (err) => (err ? reject(err) : resolve()));
      });
      const files = (await fsp.readdir(out)).map((f) => path.join(out, f));
      if (!files.length) return null;
      return await this._importPaths(files, { ...meta, title: meta.title || path.parse(files[0]).name });
    } catch (_) {
      return null;
    } finally {
      fsp.rm(out, { recursive: true, force: true }).catch(() => {});
    }
  }

  update(id, patch, silent) {
    const item = this.get(id);
    if (!item) return null;
    const allowed = ["title", "source", "tags", "colors", "duration", "w", "h", "note", "ai", "aiNo", "cat", "fav", "cols", "hues", "pal"];
    for (const k of allowed) if (k in patch) item[k] = patch[k];
    if (item.tags) item.tags = [...new Set(item.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))];
    this.save(silent);
    return item;
  }

  updateMany(ids, fn) {
    for (const id of ids) {
      const it = this.get(id);
      if (it) fn(it);
    }
    this.save();
  }

  // ---- Kolleksiyalar: db.collections = [{id, name, created, updated}], element: it.cols = [kolleksiya id] ----
  collections() {
    const list = this.db.collections || [];
    return list.map((c) => {
      const items = this.db.items.filter((i) => (i.cols || []).includes(c.id));
      return { ...c, count: items.length, cover: items.slice(0, 3).map((i) => i.thumb ? "thumb/" + i.thumb : "media/" + i.file) };
    });
  }
  createCollection(name, ids = []) {
    name = String(name || "").trim().slice(0, 60);
    if (!name) return null;
    this.db.collections = this.db.collections || [];
    const c = { id: crypto.randomUUID(), name, created: Date.now(), updated: Date.now() };
    this.db.collections.unshift(c);
    if (ids.length) this.collect(ids, c.id, true, true);
    this.save();
    return c;
  }
  renameCollection(id, name) {
    const c = (this.db.collections || []).find((x) => x.id === id);
    name = String(name || "").trim().slice(0, 60);
    if (!c || !name) return null;
    c.name = name; c.updated = Date.now();
    this.save();
    return c;
  }
  // Kolleksiyani o'chirish — elementlar kutubxonada qoladi
  deleteCollection(id) {
    this.db.collections = (this.db.collections || []).filter((x) => x.id !== id);
    for (const it of this.db.items) if (it.cols && it.cols.includes(id)) it.cols = it.cols.filter((x) => x !== id);
    this.save();
    return true;
  }
  collect(ids, colId, on, noSave) {
    const c = (this.db.collections || []).find((x) => x.id === colId);
    if (!c) return 0;
    let n = 0;
    for (const id of ids) {
      const it = this.get(id);
      if (!it) continue;
      const has = (it.cols || []).includes(colId);
      if (on && !has) { it.cols = [...(it.cols || []), colId]; n++; }
      if (!on && has) { it.cols = it.cols.filter((x) => x !== colId); n++; }
    }
    c.updated = Date.now();
    if (!noSave) this.save();
    return n;
  }
  // Kolleksiya fayllarini tanlangan papkaga asl sifatda nusxalash
  async exportCollection(colId, dir) {
    const c = (this.db.collections || []).find((x) => x.id === colId);
    if (!c) return 0;
    const safe = c.name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim() || "kolleksiya";
    const out = path.join(dir, safe);
    await fsp.mkdir(out, { recursive: true });
    let n = 0;
    for (const it of this.db.items.filter((i) => (i.cols || []).includes(colId))) {
      const ext = path.extname(it.file);
      const base = String(it.title || it.id).replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").slice(0, 80).trim() || it.id;
      let dst = path.join(out, base + ext), k = 2;
      while (fs.existsSync(dst)) dst = path.join(out, `${base} (${k++})${ext}`);
      await fsp.copyFile(path.join(this.mediaDir, it.file), dst);
      n++;
    }
    return { n, out };
  }

  async remove(ids) {
    const set = new Set(ids);
    const gone = this.db.items.filter((i) => set.has(i.id));
    this.db.items = this.db.items.filter((i) => !set.has(i.id));
    this.save();
    for (const it of gone) {
      await fsp.rm(path.join(this.mediaDir, it.file), { force: true }).catch(() => {});
      if (it.thumb) await fsp.rm(path.join(this.thumbDir, it.thumb), { force: true }).catch(() => {});
    }
    return gone.length;
  }
}

// Chromium (net.fetch) boshqa saytdan Referer qo'yishni bloklaydi (ERR_BLOCKED_BY_CLIENT),
// Pinterest kabi CDN'lar esa uni so'rashi mumkin — shuning uchun avval Node fetch, keyin net.fetch.
async function httpGet(url, referer) {
  const headers = { "User-Agent": UA, Accept: "image/avif,image/webp,image/*,video/*,text/html;q=0.9,*/*;q=0.8" };
  if (referer) headers.Referer = referer;
  try {
    return await fetch(url, { headers, redirect: "follow" });
  } catch (e) {
    return await net.fetch(url, { headers: { "User-Agent": UA } });
  }
}

// Kichraytirilgan rasm havolasidan asl nusxa havolalarini chiqaradi (birinchisi — eng sifatlisi).
function qualityCandidates(url) {
  const out = [];
  try {
    const u = new URL(url);
    const h = u.hostname;
    if (h === "i.pinimg.com") {
      const m = u.pathname.match(/^\/(?:\d+x\d*|originals)\/(.+?)(\.\w+)?$/);
      if (m) {
        const base = m[1];
        const ext = m[2] || ".jpg";
        out.push(`https://i.pinimg.com/originals/${base}${ext}`);
        for (const e of [".png", ".jpg", ".gif", ".webp"]) if (e !== ext) out.push(`https://i.pinimg.com/originals/${base}${e}`);
        out.push(`https://i.pinimg.com/1200x/${base}${ext}`, `https://i.pinimg.com/736x/${base}${ext}`);
      }
    } else if (h === "pbs.twimg.com" && u.pathname.startsWith("/media/")) {
      u.searchParams.set("name", "orig");
      out.push(u.href);
    } else if (/(^|\.)mir-s3-cdn-cf\.behance\.net$/.test(h)) {
      out.push(url.replace(/\/project_modules\/[^/]+\//, "/project_modules/source/"), url.replace(/\/project_modules\/[^/]+\//, "/project_modules/max_3840/"));
    } else if (h.endsWith("dribbble.com") && u.search) {
      out.push(url.split("?")[0]);
    } else if (h === "images.unsplash.com") {
      out.push(url.split("?")[0] + "?q=100&fm=jpg");
    } else if (/googleusercontent\.com$/.test(h)) {
      out.push(url.replace(/=[swh]\d+[^/]*$/, "=s0"));
    }
  } catch (_) {}
  out.push(url);
  return [...new Set(out)];
}

const NEED_YT = "Bu saytdan videoni asl sifatda olish uchun \"Video yuklovchi\" kerak: noor → Sozlamalar → O'rnatish";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";

async function collect(p, out) {
  let st;
  try { st = await fsp.stat(p); } catch { return; }
  if (st.isDirectory()) {
    for (const f of await fsp.readdir(p)) await collect(path.join(p, f), out);
  } else if (kindOf(path.extname(p))) out.push(p);
}

function titleFromUrl(u) {
  try {
    const url = new URL(u);
    const last = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || url.hostname);
    return last.replace(/\.[a-z0-9]{2,5}$/i, "").slice(0, 80) || url.hostname;
  } catch { return "havola"; }
}

function pickMeta(html, base) {
  const get = (prop) => {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*>`, "i");
    const tag = html.match(re);
    if (!tag) return null;
    const c = tag[0].match(/content=["']([^"']+)["']/i);
    return c ? decodeEntities(c[1]) : null;
  };
  const abs = (u) => { try { return u ? new URL(u, base).href : null; } catch { return null; } };
  const t = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  return {
    image: abs(get("og:image") || get("twitter:image") || get("og:image:url")),
    video: abs(get("og:video:secure_url") || get("og:video:url") || get("og:video")),
    title: get("og:title") || (t ? decodeEntities(t[1]).trim() : null),
  };
}
function decodeEntities(s) {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function isStreamingSite(u) {
  return /(youtube\.com|youtu\.be|instagram\.com|tiktok\.com|vimeo\.com|twitter\.com|x\.com|facebook\.com|dribbble\.com|pinterest\.[a-z.]+\/pin\/|pin\.it)/i.test(u);
}

// Tashqi vositalar: avval ilovaning o'z papkasi (sozlamalardan o'rnatilgan), keyin PATH.
let BIN_DIR = null;
const toolCache = {};
function setBinDir(d) { BIN_DIR = d; for (const k in toolCache) delete toolCache[k]; }
function findTool(name) {
  if (toolCache[name] !== undefined) return Promise.resolve(toolCache[name]);
  const local = BIN_DIR && path.join(BIN_DIR, name + (process.platform === "win32" ? ".exe" : ""));
  if (local && fs.existsSync(local)) return Promise.resolve((toolCache[name] = local));
  return new Promise((res) => {
    // Mac'da Finder'dan ochilgan ilova Homebrew papkalarini ko'rmaydi — ularni o'zimiz qo'shamiz
    const env = process.platform === "win32" ? process.env : { ...process.env, PATH: process.env.PATH + ":/opt/homebrew/bin:/usr/local/bin" };
    execFile(process.platform === "win32" ? "where" : "which", [name], { windowsHide: true, env }, (err, out) => {
      toolCache[name] = err ? null : out.split(/\r?\n/)[0].trim() || null;
      res(toolCache[name]);
    });
  });
}
const findYtDlp = () => findTool("yt-dlp");

module.exports = { Library, kindOf, setBinDir, findTool };
