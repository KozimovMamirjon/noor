// QR kod: 3-versiya, L daraja, 53 baytgacha (mahalliy manzil uchun yetadi). SVG yo'li qaytadi, 29×29.
const E = [], G = []; let x = 1; for (let i = 0; i < 255; i++) { E[i] = x; G[x] = i; x <<= 1; if (x > 255) x ^= 285; }
const mul = (a, b) => (a && b ? E[(G[a] + G[b]) % 255] : 0);
export function ec(d, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const h = [...g, 0]; g.forEach((c, j) => { h[j + 1] ^= mul(c, E[i]); }); g = h; }
  const r = [...d, ...Array(n).fill(0)]; for (let i = 0; i < d.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= mul(c, f); }); }
  return r.slice(d.length);
}
export function qr(text) {
  const N = 29, DATA = 55, EC = 15, b = [...new TextEncoder().encode(text)]; if (b.length > 53) throw new Error("uzun");
  const s = "0100" + [b.length, ...b].map((v) => v.toString(2).padStart(8, "0")).join("") + "0000", d = s.match(/.{8}/g).map((v) => parseInt(v, 2));
  for (let i = 0; d.length < DATA; i++) d.push(i % 2 ? 17 : 236);
  const bits = [...d, ...ec(d, EC)].map((v) => v.toString(2).padStart(8, "0")).join("") + "0000000", M = Array.from({ length: N }, () => Array(N).fill(null));
  const set = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) M[r][c] = v ? 1 : 0; };
  for (const [r, c] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) set(r + i, c + j, i >= 0 && i < 7 && j >= 0 && j < 7 && (i % 6 === 0 || j % 6 === 0 || (i > 1 && i < 5 && j > 1 && j < 5)));
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) set(N - 7 + i, N - 7 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const f = "111011111000100", A = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
  A.forEach(([r, c], i) => set(r, c, +f[i])); for (let i = 0; i < 7; i++) set(N - 1 - i, 8, +f[i]); for (let i = 7; i < 15; i++) set(8, N - 15 + i, +f[i]); set(N - 8, 8, 1);
  let k = 0, up = true; for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const q of [c, c - 1]) if (M[r][q] === null) M[r][q] = +bits[k++] ^ ((r + q) % 2 === 0 ? 1 : 0); } up = !up; }
  if (k !== bits.length) throw new Error("qr " + k);
  return M.flatMap((row, r) => row.map((v, c) => (v ? `M${c} ${r}h1v1h-1z` : ""))).join("");
}
