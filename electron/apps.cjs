// Ilova paketlari: hub kichik turadi, har bir ilovaning og'ir qismi (lug'at bazasi, AI kutubxonalari)
// "O'rnatish" bosilganda yuklanadi. Joyi: <userData>/apps/<id>. Ro'yxat va nazorat summasi: packs.json
// (scripts/build-packs.cjs yozadi) — hub faqat o'zi bilan kelgan summaga mos faylni ochadi.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { promisify } = require("util");
const execFile = promisify(require("child_process").execFile);

const BASE = process.env.NOOR_PACKS_BASE;
const rm = (p) => { try { fs.rmSync(p, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); } catch (e) { console.error("[apps]", e.message); } };

// Papkani butunligicha chetga suradi. O'chirib ketaverilsa, bitta band fayl ilovani chala qoldirib yo'qotib qo'yadi.
// noor yopilgach orool yordamchisi bir necha soniya ishlab turishi mumkin, shuning uchun biroz kutiladi
function chetga(dir, ms = 6000) {
  const t = Date.now();
  while (fs.existsSync(dir)) {
    try { fs.renameSync(dir, dir + ".old"); } catch (e) { if (Date.now() - t > ms) { console.error("[apps]", e.message); return false; } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200); }
  }
  return true;
}
class Apps {
  // caches: { id: [papkalar] } — ilova o'chirilganda birga ketadigan qayta yuklanadigan fayllar
  constructor({ root, packs, devDirs, caches = {}, fetch }) {
    Object.assign(this, { root, packs, devDirs, caches, fetch, jobs: new Map() });
    if (!devDirs) this.applyPending();
  }
  dir(id) { return this.devDirs ? this.devDirs[id] : path.join(this.root, id); }
  meta(id) { try { return JSON.parse(fs.readFileSync(path.join(this.dir(id), "pack.json"), "utf8")); } catch { return null; } }
  installed(id) { return !!this.devDirs || (!!this.meta(id) && !fs.existsSync(this.dir(id) + ".del")); } // .del — o'chirilgan, fayli hali band
  state(id) {
    const m = this.devDirs ? null : this.meta(id);
    return { installed: this.installed(id), update: !!m && m.sha256 !== this.packs.apps[id].sha256, size: this.packs.apps[id].size, managed: !this.devDirs };
  }

  // Ishlab turgan ilova fayllarini Windows band qilib turadi — almashtirish va o'chirish keyingi ochilishda bajariladi
  applyPending() {
    for (const id of Object.keys(this.packs.apps)) {
      const dir = this.dir(id), del = dir + ".del", next = dir + ".new";
      if (fs.existsSync(del)) { rm(dir); (this.caches[id] || []).forEach(rm); if (!fs.existsSync(dir)) rm(del); }
      rm(dir + ".old");
      if (fs.existsSync(path.join(next, "pack.json"))) { if (chetga(dir)) { fs.renameSync(next, dir); try { fs.rmSync(dir + ".old", { recursive: true, force: true }); } catch {} } } // .old band bo'lsa keyingi ochilishda o'chadi
      else rm(next);
      rm(dir + ".zip");
    }
  }

  // p: paket ma'lumoti; berilmasa shu noor bilan kelgani
  install(id, onProgress, p = this.packs.apps[id]) {
    if (!this.packs.apps[id]) return Promise.resolve({ ok: false, error: "Bunday ilova yo'q" });
    if (!this.jobs.has(id)) this.jobs.set(id, this._install(id, onProgress, p).catch((e) => ({ ok: false, error: e.message })).finally(() => this.jobs.delete(id)));
    return this.jobs.get(id);
  }
  async _install(id, onProgress, p) {
    const dir = this.dir(id), zip = dir + ".zip", next = dir + ".new";
    fs.mkdirSync(this.root, { recursive: true });
    rm(next);
    try {
      await this.download((BASE || this.packs.base) + "/" + p.file, zip, p, onProgress);
      onProgress(1);
      fs.mkdirSync(next);
      // tar.exe Windows 10/11 ning o'zida bor va zip'ni ochadi
      await execFile(path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe"), ["-xf", zip, "-C", next], { windowsHide: true });
      fs.writeFileSync(path.join(next, "pack.json"), JSON.stringify({ sha256: p.sha256 })); // oxirida: to'liq ochilganining belgisi
    } catch (e) {
      rm(next);
      throw e.code === "ENOSPC" ? new Error("Diskda joy yetmadi") : e;
    } finally {
      rm(zip);
    }
    rm(dir + ".del");
    if (fs.existsSync(dir)) return { ok: true, restart: true };
    fs.renameSync(next, dir);
    return { ok: true };
  }
  async download(url, file, p, onProgress) {
    let r;
    try { r = await this.fetch(url); } catch { throw new Error("Internetga ulanib bo'lmadi"); }
    if (!r.ok) throw new Error("Yuklab bo'lmadi (server " + r.status + " javob qaytardi)");
    const hash = crypto.createHash("sha256");
    const out = await fs.promises.open(file, "w");
    let got = 0;
    try {
      for await (const chunk of r.body) { hash.update(chunk); await out.write(chunk); got += chunk.length; onProgress(Math.min(0.99, got / p.size)); }
    } catch (e) {
      throw e.code === "ENOSPC" ? e : new Error("Yuklash uzilib qoldi, qayta urinib ko'ring");
    } finally { await out.close(); }
    if (hash.digest("hex") !== p.sha256) throw new Error("Fayl to'liq yuklanmadi, qayta urinib ko'ring");
  }

  // Foydalanuvchi ma'lumotlari (kutubxona, saqlangan so'zlar) bu papkada emas — ularga tegilmaydi
  remove(id) { if (this.devDirs || !this.packs.apps[id]) return false; fs.writeFileSync(this.dir(id) + ".del", ""); return true; }
}
module.exports = { Apps };
