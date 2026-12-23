// AI navbati: yangi elementlarni fonda tahlil qiladi (teg takliflari + rasmdagi matn).
const { nativeImage } = require("electron");
const { fork } = require("child_process");
const path = require("path");
const fs = require("fs");

const AI_V = 4; // tahlil versiyasi — model/lug'at o'zgarsa oshiriladi va hammasi qayta tahlil qilinadi

class AI {
  constructor({ library, dir, userData, onStatus }) {
    this.dir = dir; // ai-worker.cjs va AI kutubxonalari turgan papka
    this.library = library;
    this.userData = userData;
    this.onStatus = onStatus || (() => {});
    this.status = { state: "off", pending: 0, progress: 0 };
    this.proc = null;
    this.busy = null; // hozir tahlil qilinayotgan id
    this.failed = new Set();
  }

  start() {
    if (this.proc) return;
    // onnxruntime Intel Mac uchun chiqarilmaydi — u yerda AI tahlil o'chiq turadi, qolgan hammasi ishlaydi
    if (process.platform === "darwin" && process.arch === "x64") return this.setStatus({ state: "off" });
    this.proc = fork(path.join(this.dir, "ai-worker.cjs"), [], {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
      serialization: "advanced",
      windowsHide: true,
      stdio: ["ignore", "inherit", "inherit", "ipc"],
    });
    this.setStatus({ state: "loading", progress: 0 });
    this.proc.on("message", (m) => this.onMessage(m));
    this.proc.on("exit", (code) => {
      this.proc = null;
      if (this.busy) { this.failed.add(this.busy); this.busy = null; }
      if (this.status.state !== "off") {
        this.setStatus({ state: "error", error: "AI jarayoni to'xtadi (" + code + ")" });
        // bir oz kutib qayta ishga tushiramiz
        clearTimeout(this._restart);
        this._restart = setTimeout(() => this.status.state === "error" && this.start(), 30000);
      }
    });
    this.proc.send({
      type: "init",
      modelsDir: process.env.NUR_MODELS || path.join(this.userData, "models"),
      tessDir: path.join(this.userData, "tessdata"),
      langs: ["eng", "rus"],
    });
  }

  stop() {
    this.setStatus({ state: "off" });
    clearTimeout(this._restart);
    if (this.proc) { this.proc.kill(); this.proc = null; }
    this.busy = null;
  }

  setStatus(patch) {
    this.status = { ...this.status, ...patch };
    this.onStatus(this.status);
  }

  todo() {
    return this.library.list().filter((it) => (!it.ai || it.ai.v !== AI_V) && !this.failed.has(it.id));
  }

  // Kutubxona o'zgarganda chaqiriladi
  kick() {
    if (!this.proc) return;
    const pending = this.todo().length;
    if (this.status.state === "ready" || this.status.state === "working") this.setStatus({ state: pending ? "working" : "ready", pending });
    this.next();
  }

  async next() {
    if (!this.proc || this.busy || !["ready", "working"].includes(this.status.state)) return;
    const it = this.todo()[0];
    if (!it) return this.setStatus({ state: "ready", pending: 0 });
    this.busy = it.id;
    this.setStatus({ state: "working", pending: this.todo().length });
    const buf = await this.input(it).catch(() => null);
    if (!buf) {
      // rasm o'qilmadi (masalan, SVG) — bo'sh natija yozamiz, qayta urinmaymiz
      this.library.update(it.id, { ai: { v: AI_V, tags: [], text: "" } }, true);
      this.busy = null;
      return setImmediate(() => this.next());
    }
    this.proc.send({ type: "job", id: it.id, buf });
  }

  // Tahlil uchun rasm: asl fayldan 1600px gacha JPEG (video uchun kadr)
  async input(it) {
    const file = this.library.filePath(it);
    // Rasmlar asl holida yuboriladi — AI jarayoni o'zi sifatli kichraytiradi (sharp: webp/avif/EXIF ham).
    // Windows miniatyurasi rasmni o'zgartirib yuborishi mumkin, bu esa tur aniqlashni buzadi.
    if (it.kind !== "video") {
      try {
        const st = fs.statSync(file);
        if (st.size < 80 * 1024 * 1024) return new Uint8Array(fs.readFileSync(file));
      } catch (_) {}
    }
    let img = null;
    try { img = await nativeImage.createThumbnailFromPath(file, { width: 1600, height: 1600 }); } catch (_) {}
    if (!img || img.isEmpty()) {
      const full = nativeImage.createFromPath(file);
      if (!full.isEmpty()) img = full.getSize().width > 1600 ? full.resize({ width: 1600, quality: "best" }) : full;
    }
    if ((!img || img.isEmpty()) && it.thumb) img = nativeImage.createFromPath(path.join(this.library.thumbDir, it.thumb));
    if (!img || img.isEmpty()) return null;
    return new Uint8Array(img.toJPEG(92));
  }

  onMessage(m) {
    if (m.type === "status") {
      if (m.state === "ready") { this.setStatus({ state: "ready", progress: 1, error: null }); this.kick(); }
      else this.setStatus(m);
      return;
    }
    if (m.type === "result") {
      const id = m.id;
      this.busy = null;
      if (m.error) {
        this.failed.add(id);
        console.error("[ai]", id, m.error);
      } else if (this.library.get(id)) {
        this.library.update(id, { ai: { v: AI_V, tags: m.tags || [], cat: m.cat || null, text: m.text || "" } });
      }
      setImmediate(() => this.next());
    }
  }
}

module.exports = { AI, AI_V };
