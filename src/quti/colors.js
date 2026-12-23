// Rasmdan asosiy ranglarni ajratib olish (kichik canvas + oddiy kvantlash).
export function extractColors(imgEl, count = 5) {
  const S = 48;
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(imgEl, 0, 0, S, S);
  const { data } = ctx.getImageData(0, 0, S, S);
  const buckets = new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const b = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
    b.r += data[i]; b.g += data[i + 1]; b.b += data[i + 2]; b.n++;
    buckets.set(key, b);
  }
  const sorted = [...buckets.values()].sort((a, b) => b.n - a.n).map((b) => [b.r / b.n, b.g / b.n, b.b / b.n]);
  const out = [];
  for (const col of sorted) {
    if (out.every((o) => dist(o, col) > 38)) out.push(col);
    if (out.length >= count) break;
  }
  return out.map(hex);
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const hex = ([r, g, b]) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

export function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function colorDistance(a, b) {
  return dist(hexToRgb(a), hexToRgb(b));
}

// Qidiruv palitrasi — rang oilalari (o'zbekcha nomlar bilan)
export const COLOR_FAMILIES = [
  ["#ef4444", "qizil"], ["#f97316", "to'q sariq"], ["#facc15", "sariq"], ["#84cc16", "och yashil"], ["#22c55e", "yashil"],
  ["#14b8a6", "zumrad"], ["#06b6d4", "moviy"], ["#3b82f6", "ko'k"], ["#6366f1", "to'q ko'k"], ["#a855f7", "binafsha"],
  ["#ec4899", "pushti"], ["#92400e", "jigarrang"], ["#ffffff", "oq"], ["#8b8b93", "kulrang"], ["#0a0a0a", "qora"],
];
export function colorName(hex) {
  const f = COLOR_FAMILIES.find(([h]) => h === hex);
  return f ? f[1] : /^hsl/.test(hex) ? "tanlangan tus" : hex;
}

// "#rrggbb" yoki "hsl(h, s%, l%)" → [r, g, b]
function toRgb(c) {
  const m = /^hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/.exec(c);
  if (!m) return hexToRgb(c);
  const h = +m[1], s = m[2] / 100, l = m[3] / 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

// ---- Palitra bo'yicha rang qidiruvi (qooti uslubida) ----
// Ball = Σ (rasmdagi har bir asosiy rangning ulushi × tanlangan rangga yaqinligi).
// Rangli tanlovda tus eng muhim: och yoki to'q ko'k ham "ko'k"; kulrang/oq esa hisoblanmaydi.
function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
export function rgb2lab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const chromaOf = (a, b) => Math.hypot(a, b);
const hueOf = (a, b) => (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
// Tus — odatdagi rang g'ildiragi (HSL) bo'yicha: "ko'k" oilasi bu yerda tekis taqsimlangan
function hueRgb([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!d) return 0;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
export function queryLab(color) { const rgb = toRgb(color); const q = rgb2lab(rgb); q.hue = hueRgb(rgb); return q; }
export function palScore(pal, q) {
  if (!pal || !pal.c) return 0;
  const [qL, qa, qb] = q, qC = chromaOf(qa, qb), qH = q.hue != null ? q.hue : hueOf(qa, qb);
  let s = 0;
  for (const c of pal.c) {
    const C = chromaOf(c.a, c.b);
    let sim;
    if (qC > 18) {
      if (C < 16) continue; // kulrang/oq/qora — rangli qidiruvga kirmaydi
      let dh = Math.abs(hueRgb(hexToRgb(c.hex)) - qH); if (dh > 180) dh = 360 - dh;
      const sh = dh <= 12 ? 1 : Math.max(0, 1 - (dh - 12) / 28); // ±12° to'liq, ±40° gacha kamayib boradi
      const sc = Math.min(1, C / (qC * 0.45));            // xira (bej, pastel) bo'lsa kamroq
      const sl = Math.max(0, 1 - Math.abs(c.l - qL) / 75); // yorug'lik farqi kam ta'sir qiladi
      sim = sh * sc * (0.55 + 0.45 * sl);
    } else {
      // oq / kulrang / qora tanlansa: rangsiz va yorug'ligi yaqin ranglar
      if (C > 16) continue;
      sim = Math.max(0, 1 - Math.abs(c.l - qL) / 22);
    }
    s += c.w * sim;
  }
  return s;
}
