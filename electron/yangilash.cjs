// noor'ning o'zini yangilashi. Reliz sahifasidagi noor.json yangi versiyani aytadi, noor uni fonda tayyorlab qo'yadi:
// eski o'rnatuvchi kompyuterda turgani uchun yangisidan faqat o'zgargan bo'laklar yuklanadi (bo'lmasa — to'liq fayl).
// O'rnatish jim o'tadi: kompyuter yonganda yoki odam yo'qligida (main.cjs), yoki noor oynasidagi tugma bilan.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto"), { spawn } = require("child_process");

const yangiroq = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const oqi = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
const bloklar = (gz) => { const f = JSON.parse(zlib.gunzipSync(gz)).files[0]; return f.checksums.map((c, i) => ({ k: c + f.sizes[i], n: f.sizes[i] })); };

// Yangi faylni yig'ish rejasi: [{ eski: true, at, n }] — eski fayldan, [{ at, n }] — internetdan
function reja(eski, yangi) {
  const bor = new Map(); let o = 0; for (const b of eski) { if (!bor.has(b.k)) bor.set(b.k, o); o += b.n; }
  const r = []; let at = 0;
  for (const b of yangi) {
    const e = bor.get(b.k), son = r[r.length - 1], x = e === undefined ? { at, n: b.n } : { eski: true, at: e, n: b.n };
    if (son && !son.eski === !x.eski && son.at + son.n === x.at) son.n += b.n; else r.push(x);
    at += b.n;
  }
  return r;
}

class Yangilash {
  // base: .../releases; eski: o'rnatilgan versiyaning o'rnatuvchisi (NSIS o'zi saqlab qo'yadi); apps: ilova paketlari
  constructor({ dir, base, version, eski, apps, fetch, onState = () => {} }) {
    Object.assign(this, { dir, base, version, eski, apps, fetch, onState, holat: { s: "" } });
    const t = this.tayyor(); if (t) this.holat = { s: "tayyor", v: t.version };
    else try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} // o'rnatib bo'lingan yoki chala qolgan fayl; o'rnatuvchi hali yopilmagan bo'lsa keyingi safar
  }
  get fayl() { return path.join(this.dir, "noor-Windows.exe"); }
  set(h) { this.holat = h; this.onState(h); }
  // Yuklab, tekshirilgan va hali o'rnatilmagan versiya. Tez-tez so'raladi, yuklash paytida ham: hech narsani o'zgartirmaydi
  tayyor() {
    const t = oqi(path.join(this.dir, "tayyor.json"));
    return t && yangiroq(t.version, this.version) && fs.existsSync(this.fayl) ? t : null;
  }
  // Jim o'rnatish bir versiya uchun bir marta uriniladi: o'xshamasa noor har yonganda qayta-qayta yopilib ochilmasin
  jimMumkin() { const t = this.tayyor(); return !!t && !t.urinildi; }

  tekshir() { return (this.ish ||= this._tekshir().catch((e) => { console.error("[yangilash]", e.message); this.set(this.tayyor() ? this.holat : { s: "xato", e: e.message }); }).finally(() => { this.ish = null; })); }
  async _tekshir() {
    if (this.holat.s !== "tayyor") this.set({ s: "qidirilmoqda" });
    const m = JSON.parse(await this.ol(this.base + "/latest/download/noor.json"));
    if (!/^\d+\.\d+\.\d+$/.test(m.version) || !/^[0-9a-f]{64}$/.test(m.sha256)) throw new Error("Yangilanish ma'lumoti noto'g'ri");
    if (yangiroq(m.version, this.version)) {
      const t = this.tayyor(); if (t && t.sha256 === m.sha256) return this.set({ s: "tayyor", v: t.version });
      fs.rmSync(this.dir, { recursive: true, force: true }); fs.mkdirSync(this.dir, { recursive: true });
      const p = (x) => this.set({ s: "yuklanmoqda", v: m.version, p: x }); p(0);
      try { await this.bolaklab(m, p); } catch (e) { console.error("[yangilash] to'liq yuklanadi:", e.message); await this.apps.download(`${this.base}/download/v${m.version}/noor-Windows.exe`, this.fayl, m, p); }
      await this.ilovalar(m.apps); // yangi noor ochilganda ilovalari ham yangi bo'lsin
      fs.writeFileSync(path.join(this.dir, "tayyor.json"), JSON.stringify({ version: m.version, sha256: m.sha256 }));
      return this.set({ s: "tayyor", v: m.version });
    }
    if (await this.ilovalar(this.apps.packs.apps)) this.qayta = true; // noor yangi, ilovasi eski qolgan
    this.set({ s: "yangi" });
  }
  // O'rnatilgan ilovalarning yangi paketini tayyorlab qo'yadi; almashish noor qayta ochilganda (apps.cjs)
  async ilovalar(packs = {}) {
    let n = 0;
    for (const [id, p] of Object.entries(packs)) {
      const m = this.apps.devDirs ? null : this.apps.meta(id);
      if (!m || !this.apps.installed(id) || m.sha256 === p.sha256) continue;
      const k = oqi(path.join(this.apps.dir(id) + ".new", "pack.json"));
      if (k && k.sha256 === p.sha256) { n++; continue; }
      const r = await this.apps.install(id, () => {}, p); if (r.ok) n++; else throw new Error(id + ": " + r.error);
    }
    return n;
  }
  async ol(url, qism) {
    const r = await this.fetch(url, { cache: "no-store", ...(qism && { headers: { Range: qism } }) });
    if (r.status !== (qism ? 206 : 200)) throw new Error("server " + r.status + " javob qaytardi");
    return Buffer.from(await r.arrayBuffer());
  }
  async bolaklab(m, p) {
    const u = (v) => `${this.base}/download/v${v}/noor-Windows.exe`;
    const [a, b] = (await Promise.all([this.ol(u(this.version) + ".blockmap"), this.ol(u(m.version) + ".blockmap")])).map(bloklar);
    if (a.reduce((s, x) => s + x.n, 0) !== fs.statSync(this.eski).size) throw new Error("eski o'rnatuvchi boshqa");
    const r = reja(a, b), jami = r.reduce((s, x) => s + (x.eski ? 0 : x.n), 0);
    if (jami > m.size * 0.6) throw new Error("farqi katta");
    const kir = await fs.promises.open(this.eski), chiq = await fs.promises.open(this.fayl, "w"), h = crypto.createHash("sha256"), BUF = Buffer.alloc(1 << 20);
    const yoz = async (x) => { h.update(x); await chiq.write(x); };
    let olindi = 0;
    try {
      for (const x of r) {
        // Fayl kitobi bo'lib o'qiladi: 100 MB xotiraga olinmasin
        if (x.eski) for (let i = 0; i < x.n;) { const { bytesRead } = await kir.read(BUF, 0, Math.min(BUF.length, x.n - i), x.at + i); if (!bytesRead) throw new Error("eski o'rnatuvchi o'qilmadi"); await yoz(BUF.subarray(0, bytesRead)); i += bytesRead; }
        else for (let i = 0; i < x.n; i += 8e6) { const n = Math.min(8e6, x.n - i), d = await this.ol(u(m.version), `bytes=${x.at + i}-${x.at + i + n - 1}`); if (d.length !== n) throw new Error("bo'lak chala keldi"); await yoz(d); p((olindi += n) / jami * 0.99); }
      }
    } finally { await kir.close(); await chiq.close(); }
    if (h.digest("hex") !== m.sha256) throw new Error("yig'ilgan fayl mos kelmadi");
    this.yuklandi = jami;
  }
  // O'rnatuvchi tugashini noor'ning o'zi kuta olmaydi (yopiladi), shuning uchun kutib qayta ochishni cmd bajaradi.
  // O'rnatish o'xshamasa ham noor ochiladi: eski holicha. Chaqirgan joy darhol noor'ni yopishi kerak
  ornat(exe, ochiq) {
    const t = this.tayyor(); if (!t) return false;
    fs.writeFileSync(path.join(this.dir, "tayyor.json"), JSON.stringify({ ...t, urinildi: true }));
    spawn(process.env.ComSpec || "cmd.exe", ["/d", "/c", `start "" /wait "%NOOR_YANGI%" /S --updated & start "" "%NOOR_EXE%"${ochiq ? "" : " --fonda"}`],
      { env: { ...process.env, NOOR_YANGI: this.fayl, NOOR_EXE: exe }, windowsVerbatimArguments: true, windowsHide: true, detached: true, stdio: "ignore", cwd: process.env.SystemRoot }).unref();
    return true;
  }
}
module.exports = { Yangilash, yangiroq, reja };
