// Sahifa tepasidagi rang o'tishi: OKLab'da aralashtiriladi (kulrangga "kirlanmaydi"), nuqtali dither bilan (telefonda qatlam-qatlam bo'lmaydi)
// node scripts/3d/osmon.cjs → mobile/art/osmon-{day,night}.png + osmon.json (holat qatori uchun yuqori chet ranglari)
const sharp = require("sharp"), fs = require("fs"), path = require("path"), OUT = path.join(__dirname, "..", "..", "mobile", "art");
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const lab = (h) => { const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const rgb = ([L, a, b]) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => gam(Math.min(1, Math.max(0, v))) * 255); };
// [rang, x, y, eni, bo'yi, kuchi]
const T = {
  day: { bg: "#eeedf1", spots: [["#b7b4ff", 0.0, 0.02, 0.62, 0.42, 3.2], ["#d6ccff", 0.5, 0.0, 0.5, 0.4, 1.7], ["#fbd3e6", 0.86, 0.02, 0.36, 0.3, 1.9], ["#ffd2b4", 1.08, 0.33, 0.44, 0.26, 3.4], ["#dedcff", 0.25, 0.5, 0.6, 0.3, 0.9]] },
  night: { bg: "#17171c", spots: [["#3f3b80", 0.0, 0.02, 0.62, 0.42, 3.0], ["#332f62", 0.5, 0.0, 0.5, 0.4, 1.6], ["#46305a", 0.86, 0.02, 0.36, 0.3, 1.6], ["#5a3a3c", 1.08, 0.33, 0.44, 0.26, 2.6], ["#22213c", 0.25, 0.5, 0.6, 0.3, 0.9]] },
};
const W = 412, H = 620, bars = {}; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
(async () => { for (const [name, t] of Object.entries(T)) {
  const bg = lab(t.bg), sp = t.spots.map(([c, ...r]) => [lab(c), ...r]), buf = Buffer.alloc(W * H * 3); bars[name] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / (W - 1), v = y / (H - 1), f = 1 - Math.min(1, Math.max(0, (v - 0.35) / 0.65)); const fade = f * f * (3 - 2 * f); let w = 1; const c = [...bg];
    for (const [k, cx, cy, sx, sy, p] of sp) { const g = p * fade * Math.exp(-(((u - cx) / sx) ** 2) - ((v - cy) / sy) ** 2); w += g; for (let i = 0; i < 3; i++) c[i] += k[i] * g; }
    const o = rgb(c.map((q) => q / w)); if (y === 0 && x % 51 === 0 && bars[name].length < 9) bars[name].push("#" + o.map((q) => Math.round(q).toString(16).padStart(2, "0")).join(""));
    const d = fade > 0.001 ? rnd() + rnd() - 1 : 0; for (let i = 0; i < 3; i++) buf[(y * W + x) * 3 + i] = Math.min(255, Math.max(0, Math.round(o[i] + d)));
  }
  await sharp(buf, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 9 }).toFile(path.join(OUT, "osmon-" + name + ".png")); console.log(name, (fs.statSync(path.join(OUT, "osmon-" + name + ".png")).size / 1024).toFixed(0), "KB", bars[name].join(","));
} fs.writeFileSync(path.join(OUT, "osmon.json"), JSON.stringify({ day: bars.day.join(","), night: bars.night.join(",") })); })();
