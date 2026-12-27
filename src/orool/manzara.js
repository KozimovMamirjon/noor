// Ochiq musiqa bo'limi: qo'shiqqa mos manzara (sahnalar.js). Pastini surish = qo'shiqni surish. Interfeysi plastinka.js niki bilan bir xil.
// Qo'shiq vaqti yangilanganda qayta chizilmaydi. Chizish faqat bo'lim ochiq turganda ishlaydi, yopilsa butunlay to'xtaydi.
import { G, EN, kadr, shovqin } from "./sahnalar.js";
export const MW = 600, MH = 96;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const s = { g: null, p: 0, on: false, walk: 0, lv: 0, lq: 0.5, sx: 900, ph: 0, q: 0, b: 0, t: 0, tr: 1, tw: 50, rw: 124, lev: new Map(), h: new Float32Array(EN), hz: 1.5, duz: 0 };
let raf = 0, t0 = 0, sur = null, x2 = null, qk = null, nishon = 0, kutT = 0;
const sahna = (id) => G.find((g) => g.id === id) || G[0], kalit = (o) => o.m.app + "\n" + o.m.t;

// ---- haqiqiy ovoz: bo'lim yopiq bo'lsa ham qo'shiqning qayeri kuchli bo'lgani yozib boriladi (faqat xotirada) ----
let past = 0, baland = 0.3, oldin = 0, zarbT = 0; const bor = new Uint8Array(EN);
function tozala(k) { qk = k; bor.fill(0); s.lev.clear(); s.hz = 1.5; s.duz = 0; for (let x = 0; x < EN; x++) s.h[x] = shovqin(x, k.length); }
export function ovoz(v, m, pos) { // v: 0..1
  if (!m || !m.on) { nishon = 0; return; } const k = m.app + "\n" + m.t; if (k !== qk) tozala(k);
  baland = Math.max(v, baland * 0.998); past = Math.min(v, past + (baland - past) * 0.012); const n = cl((v - past) / Math.max(baland - past, baland * 0.25, 0.03)); nishon = v < 0.004 ? 0 : 0.12 + 0.88 * n;
  if (m.d) { const x = Math.round(9 + (pos / m.d) * 178); if (x >= 0 && x < EN) { s.h[x] = bor[x] ? s.h[x] + (n * 1.1 - s.h[x]) * 0.3 : n * 1.1; bor[x] = 1; } }
  // Zarb: ovoz birdan ko'tarildi. Qadam shu zarbga moslashadi, lekin hech qachon orqaga yurmaydi
  const t = performance.now(), d = t - zarbT; if (n - oldin > 0.26 && d > 240) { if (d < 2400) { let h = 1000 / d; while (h > 2.4) h /= 2; while (h < 1) h *= 2; s.hz += (h - s.hz) * 0.14; } zarbT = t; const f = s.b % 1; s.duz = f > 0.5 ? 1 - f : -f; } oldin += (n - oldin) * 0.55;
}

// o: { m, esc, ic, mm, pos, src, g, boshqa, tg } — main.js dagi yordamchilar
export function chiz(o) {
  const { m, esc, ic } = o, tug = (a, i, l) => `<button class="b" data-a="${a}" title="${l}" aria-label="${l}" style="width:38px;height:38px">${ic(i, 22)}</button>`;
  return `<canvas class="mz" width="1200" height="192" aria-hidden="true"></canvas><div class="sl" role="slider" aria-label="Qo‘shiq joyi" aria-valuemin="0"></div>
<div class="pn"><div class="t" title="${esc(m.t)}"><span>${esc(m.t)}</span></div><div class="u">${esc(o.src)}</div></div>
<div class="pt"><span class="num vq"></span>${o.boshqa}${o.tg}${tug("mb", m.next ? "prev" : "b10", m.next ? "Oldingisi" : "10 soniya orqaga")}${tug("mp", m.on ? "pause" : "play", m.on ? "Pauza" : "Davom")}${tug("mn", m.next ? "next" : "f10", m.next ? "Keyingisi" : "10 soniya oldinga")}</div>`;
}
// Uzun nom sekin surilib to'liq ko'rinadi
export function nom(v) {
  const t = v.querySelector(".pn .t"), n = t.firstChild; n.getAnimations().forEach((a) => a.cancel()); const x = n.offsetWidth - t.clientWidth; t.classList.toggle("lg", x > 0);
  if (x > 0 && !calm.matches) n.animate([{ transform: "none" }, { transform: "none", offset: 0.25 }, { transform: `translateX(${-x - 28}px)`, offset: 0.75 }, { transform: `translateX(${-x - 28}px)` }], { duration: 3000 + x * 45, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
}
// Yozuv va tugmalar ostidagi nuqtalar xira bo'lsin: o'qishga xalaqit bermasin
function joy(v) { const q = (c) => v.querySelector(c), e = Math.max(q(".pn .t span").offsetWidth, q(".pn .u").scrollWidth); s.tw = Math.round((56 + Math.min(e, q(".pn").clientWidth)) / 3) + 3; s.rw = Math.floor(q(".pt").offsetLeft / 3) - 3; }
function almash(v) { // yangi qo'shiq yoki yangi manzara: nuqtalar tarqalib bo'lgan payt
  const o = v.o, d = document.createElement("div"); d.innerHTML = chiz(o); for (const q of [".pn", ".pt"]) v.querySelector(q).replaceWith(d.querySelector(q));
  v.dataset.qk = kalit(o); s.g = sahna(o.g); toldir(o); nom(v); joy(v); vaqt(v);
}
function toldir(o) { const k = kalit(o); if (k !== qk) tozala(k); s.on = o.m.on; const L = Math.round(9 + joyi(o) * 178) - 54, w = Math.floor(s.sx); for (let x = 0; x <= L; x++) if (bor[x] && !s.lev.has(w + x)) s.lev.set(w + x, s.h[x]); } // o'tgan qismi yozib borilganidan
const joyi = (o) => { const m = o.m; return m.d ? cl((sur ? sur.p : o.pos(m)) / m.d) : 0.5; };
// Sahifadagi manzarani shu holatga keltiradi; yangi chizilgan bo'lsa ham, eskisi bo'lsa ham
export function yangila(v, o) {
  const cv = v.querySelector(".mz"); if (!cv) return false; const old = v.dataset.qk, k = kalit(o); v.o = o;
  if (old === undefined) { v.dataset.qk = k; v.x = cv.getContext("2d"); v.x.nuqta = null; s.g = sahna(o.g); s.walk = o.m.on ? 1 : 0; s.tr = calm.matches ? 1 : 0.6; toldir(o); nom(v); joy(v); }
  else if (old !== k || s.g !== sahna(o.g)) { if (old !== k) sur = null; if (calm.matches) almash(v); else if (s.tr >= 0.5) s.tr = s.tr >= 1 ? 0 : Math.min(0.49, 1 - s.tr); }
  else { // o'sha qo'shiq: faqat o'zgargan yozuv va tugma almashadi
    const u = v.querySelector(".pn .u"); if (u.textContent !== o.src) { u.textContent = o.src; joy(v); } const b = v.querySelector(".pt .bq"); if (!!b !== !!o.boshqa) { const d = document.createElement("div"); d.innerHTML = chiz(o); v.querySelector(".pt").replaceWith(d.querySelector(".pt")); joy(v); }
  }
  const l = o.m.on ? "Pauza" : "Davom", pb = v.querySelector(".pt [data-a=mp]"); if (pb.title !== l) { pb.title = l; pb.setAttribute("aria-label", l); pb.innerHTML = o.ic(o.m.on ? "pause" : "play", 22); }
  s.on = o.m.on; vaqt(v); if (calm.matches) { s.walk = s.on ? 1 : 0; s.p = joyi(o); kadr(s, v.x); } else if (!raf) { t0 = 0; raf = requestAnimationFrame(aylan); } return true;
}
export function vaqt(v) {
  const o = v.o, m = o && o.m; if (!m) return; const p = sur ? sur.p : o.pos(m), n = v.querySelector(".vq"), t = m.d ? "-" + o.mm((m.d - p) / 1000) : ""; v.classList.toggle("jonli", !m.d); if (n.textContent !== t) { const boshi = !n.textContent !== !t; n.textContent = t; if (boshi) joy(v); }
  const e = v.querySelector(".sl"); e.setAttribute("aria-valuemax", Math.round(m.d / 1000)); e.setAttribute("aria-valuenow", Math.round(p / 1000)); e.setAttribute("aria-valuetext", o.mm(p / 1000)); if (calm.matches && v.x) { s.p = joyi(o); kadr(s, v.x); }
}
function aylan(t) {
  const v = document.querySelector(".v.manz:not(.out)"); if (!v || !v.o) { raf = 0; return; } raf = requestAnimationFrame(aylan); const q = Math.min(0.06, (t - t0) / 1000); if (q < 0.03) return; t0 = t;
  if (s.tr < 1) { const w = s.tr; s.tr = Math.min(1, s.tr + q / 1.15); if (w < 0.5 && s.tr >= 0.5) almash(v); } if (s.tr >= 0.5) s.p = joyi(v.o); // tarqalayotganda eski joyida turadi
  const yur = s.on || (s.g.land && (s.b / 2) % 1 < 0.58); s.t += q; if (yur) { const c = s.duz * Math.min(1, q * 7); s.duz -= c; s.b += Math.max(q * s.hz * 0.25, q * s.hz + c); } // qurbaqa sakrab turganda to'xtasa, avval qo'nib oladi
  const n = s.on ? nishon : 0; s.lv += (n - s.lv) * Math.min(1, q * (n > s.lv ? 18 : 6)); s.lq += ((s.on ? 0.25 + n : 0.3) - s.lq) * Math.min(1, q * 0.9);
  s.walk += ((s.on ? 1 : 0) - s.walk) * Math.min(1, q * 3.4); if (Math.abs(s.walk - (s.on ? 1 : 0)) < 0.004) s.walk = s.on ? 1 : 0;
  const o = Math.floor(s.sx), L = Math.round(9 + s.p * 178) - 52; s.sx += q * 9 * s.walk; s.ph += q * 4.6 * s.walk; s.q += q * (0.3 + 0.9 * s.walk); for (let w = o; w < Math.floor(s.sx); w++) { s.lev.set(w + 1 + L, s.lv * 1.05); if (s.lev.size > 900) s.lev.delete(s.lev.keys().next().value); }
  kadr(s, v.x);
}
// Surish. ushla(true): qo'yib yuborilguncha orolcha yopilmasin
export function surish(C, { ushla, yubor }) {
  const at = (e) => { const r = x2.e.getBoundingClientRect(), m = x2.v.o.m; sur = { p: cl(((e.clientX - r.left) / r.width * EN - 9) / 178, 0, 0.995) * m.d }; vaqt(x2.v); };
  C.addEventListener("pointerdown", (e) => { const l = e.target.closest(".sl"); if (!l || e.button) return; const v = l.closest(".v"); if (!v.o || !v.o.m.d) return; x2 = { e: l, v }; l.setPointerCapture(e.pointerId); ushla(true); at(e); });
  addEventListener("pointermove", (e) => x2 && at(e));
  const tugat = (e) => { if (!x2) return; const { v } = x2, p = sur && sur.p, m = v.o.m; x2 = null; ushla(false); sur = null; if (e.type === "pointerup" && p !== null) { m.pos = p; m.at = Date.now(); kutT = Date.now() + 1500; yubor(m, Math.round(p)); } vaqt(v); };
  addEventListener("pointerup", tugat); addEventListener("pointercancel", tugat);
}
export const eskirgan = () => Date.now() < kutT; // surilgandan keyin dastur bir zum eski vaqtini aytib turadi
export const holat = () => ({ id: s.g && s.g.id, tr: s.tr, p: s.p, lv: s.lv, b: s.b, walk: s.walk, raf: !!raf, bor: bor.reduce((a, b) => a + b, 0) }); // sinov uchun
