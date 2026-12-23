// Rang profili: rasmning asosiy ranglari va har birining ulushi (Lab rang fazosida k-means).
// Rasm saqlanganda fonda bir marta hisoblanadi — qidiruv faqat shu kichik ma'lumot bilan ishlaydi,
// shuning uchun minglab rasmda ham bir zumda.
const path = require("path");
const { createRequire } = require("module");

const PAL_V = 1;
const K = 6;

function srgb2lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function rgb2lab(r, g, b) {
  const R = srgb2lin(r), G = srgb2lin(g), B = srgb2lin(b);
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  let z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  x = f(x); y = f(y); z = f(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");

// Piksellardan palitra: kvantlangan "chelaklar" → eng kattalaridan boshlab k-means (deterministik)
function paletteFromPixels(data, channels) {
  const px = [];
  for (let i = 0; i < data.length; i += channels) px.push([data[i], data[i + 1], data[i + 2]]);
  const lab = px.map((p) => rgb2lab(p[0], p[1], p[2]));
  const buckets = new Map();
  lab.forEach((l, i) => {
    const key = Math.round(l[0] / 12) + "," + Math.round(l[1] / 14) + "," + Math.round(l[2] / 14);
    const b = buckets.get(key) || { n: 0, i };
    b.n++; buckets.set(key, b);
  });
  const seeds = [...buckets.values()].sort((a, b) => b.n - a.n);
  const cent = [];
  for (const s of seeds) {
    const c = lab[s.i];
    if (cent.every((o) => Math.hypot(o[0] - c[0], o[1] - c[1], o[2] - c[2]) > 18)) cent.push([...c]);
    if (cent.length >= K) break;
  }
  const assign = new Array(lab.length).fill(0);
  for (let it = 0; it < 8; it++) {
    const sum = cent.map(() => [0, 0, 0, 0, 0, 0, 0]);
    lab.forEach((l, i) => {
      let bi = 0, bd = Infinity;
      for (let k = 0; k < cent.length; k++) {
        const c = cent[k], d = (l[0] - c[0]) ** 2 + (l[1] - c[1]) ** 2 + (l[2] - c[2]) ** 2;
        if (d < bd) { bd = d; bi = k; }
      }
      assign[i] = bi;
      const s = sum[bi]; s[0] += l[0]; s[1] += l[1]; s[2] += l[2]; s[3] += px[i][0]; s[4] += px[i][1]; s[5] += px[i][2]; s[6]++;
    });
    sum.forEach((s, k) => { if (s[6]) cent[k] = [s[0] / s[6], s[1] / s[6], s[2] / s[6], s[3] / s[6], s[4] / s[6], s[5] / s[6], s[6]]; });
  }
  const n = lab.length || 1;
  return cent
    .filter((c) => c[6])
    .map((c) => ({ l: Math.round(c[0]), a: Math.round(c[1]), b: Math.round(c[2]), w: Math.round((c[6] / n) * 1000) / 1000, hex: hex(c[3], c[4], c[5]) }))
    .sort((x, y) => y.w - x.w);
}

async function palette(file, dir = __dirname) {
  const sharp = createRequire(path.join(dir, "ai-worker.cjs"))("sharp"); // o'rnatilgan ilovada toopla paketi ichida
  const { data, info } = await sharp(file, { animated: false, limitInputPixels: 2e8 })
    .rotate().resize(64, 64, { fit: "inside" }).flatten({ background: "#ffffff" }).raw()
    .toBuffer({ resolveWithObject: true });
  return { v: PAL_V, c: paletteFromPixels(data, info.channels) };
}

// Fon navbati: rang profili yo'q (yoki eski) elementlarni birma-bir hisoblaydi
class PaletteIndexer {
  constructor(library, onBatch, dir) { this.dir = dir; this.library = library; this.onBatch = onBatch || (() => {}); this.busy = false; this.failed = new Set(); }
  todo() { return this.library.list().filter((it) => (!it.pal || it.pal.v !== PAL_V) && !this.failed.has(it.id)); }
  async kick() {
    if (this.busy) return;
    this.busy = true;
    let n = 0;
    try {
      for (let it = this.todo()[0]; it; it = this.todo()[0]) {
        const src = it.kind === "video" ? (it.thumb ? path.join(this.library.thumbDir, it.thumb) : null) : this.library.filePath(it);
        try {
          if (!src) throw new Error("manba yo'q");
          const pal = await palette(src, this.dir);
          const patch = { pal };
          if (!(it.colors && it.colors.length)) patch.colors = pal.c.slice(0, 5).map((c) => c.hex);
          this.library.update(it.id, patch, true);
        } catch (e) {
          // asl fayl o'qilmasa (masalan, SVG) — miniatyuradan urinib ko'ramiz
          try {
            if (!it.thumb) throw e;
            this.library.update(it.id, { pal: await palette(path.join(this.library.thumbDir, it.thumb), this.dir) }, true);
          } catch (_) { this.failed.add(it.id); }
        }
        if (++n % 40 === 0) { this.onBatch(); await new Promise((r) => setTimeout(r, 30)); }
      }
    } finally {
      this.busy = false;
      if (n) this.onBatch();
    }
  }
}

module.exports = { palette, paletteFromPixels, PaletteIndexer, PAL_V };
