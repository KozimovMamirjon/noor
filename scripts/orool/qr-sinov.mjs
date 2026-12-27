// QR ni teskari o'qib tekshirish: format, niqob, xato tuzatish baytlari va matn. node scripts/orool/qr-sinov.mjs
import { qr } from "../../src/orool/qr.js";
const N = 29; let bad = 0;
for (const t of ["http://192.168.100.123:54321/aB3dE6gH9jK2", "x", "a".repeat(53)]) {
  const M = Array.from({ length: N }, () => Array(N).fill(0)); for (const m of qr(t).matchAll(/M(\d+) (\d+)h1/g)) M[m[2]][m[1]] = 1;
  const fn = (r, c) => (r < 9 && (c < 9 || c > N - 9)) || (r > N - 9 && c < 9) || r === 6 || c === 6 || (Math.abs(r - 22) < 3 && Math.abs(c - 22) < 3);
  let f = ""; for (let c = 0; c < 6; c++) f += M[8][c]; f += "" + M[8][7] + M[8][8] + M[7][8]; for (let r = 5; r >= 0; r--) f += M[r][8]; let f2 = ""; for (let i = 0; i < 7; i++) f2 += M[N - 1 - i][8]; for (let c = N - 8; c < N; c++) f2 += M[8][c];
  let v = parseInt(f, 2) ^ 0x5412, q = v; for (let i = 14; i > 9; i--) if (q >> i & 1) q ^= 0x537 << (i - 10); // BCH qoldig'i 0 bo'lishi kerak
  let b = "", up = 1; for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c = 5; for (let k = 0; k < N; k++) { const r = up ? N - 1 - k : k; for (const x of [c, c - 1]) if (!fn(r, x)) b += M[r][x] ^ ((r + x) % 2 ? 0 : 1); } up ^= 1; }
  const B = b.match(/.{8}/g).map((x) => parseInt(x, 2)), gm = (a, z) => { let p = 0; for (; z; z >>= 1) { if (z & 1) p ^= a; a = a << 1 ^ (a & 128 ? 285 : 0); } return p; };
  let syn = 0, al = 1; for (let i = 0; i < 15; i++) { syn |= B.reduce((s, x) => gm(s, al) ^ x, 0); al = gm(al, 2); }
  const d = B.map((x) => x.toString(2).padStart(8, "0")).join(""), n = parseInt(d.slice(4, 12), 2), s = Buffer.from(d.slice(12, 12 + n * 8).match(/.{8}/g).map((x) => parseInt(x, 2))).toString();
  const ok = f === f2 && q === 0 && v >> 13 === 1 && (v >> 10 & 7) === 0 && B.length === 70 && syn === 0 && s === t && M[N - 8][8]; if (!ok) bad++; console.log(ok ? "ok" : "XATO", t.slice(0, 44));
}
process.exit(bad);
