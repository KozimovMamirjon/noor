// iPhone'dagidek pleyer: ochiq musiqa bo'limi. Tepada muqova va nomi, o'rtada vaqt chizig'i, pastda katta tugmalar.
// Interfeysi manzara.js va plastinka.js niki bilan bir xil. Vaqt yangilanganda qayta chizilmaydi.
import { nom } from "./manzara.js";
export const YW = 400, YH = 136;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), kalit = (o) => o.m.app + "\n" + o.m.t;
let sur = null, x = null, kutT = 0;

// o: { m, esc, ic, mm, pos, src, muqova, boshqa, tg, wv } — main.js dagi yordamchilar
export function chiz(o) {
  const { m, esc, ic } = o, tug = (a, i, l, s) => `<button class="b" data-a="${a}" title="${l}" aria-label="${l}">${ic(i, s)}</button>`;
  return `<span class="yc"></span><div class="pn"><div class="t" title="${esc(m.t)}"><span>${esc(m.t)}</span></div><div class="u">${esc(o.src)}</div></div><div class="yr">${o.wv}${o.tg}</div>
<span class="num vo"></span><div class="ys" role="slider" aria-label="Qo‘shiq joyi" aria-valuemin="0"><div><i></i></div></div><span class="num vq"></span>
<div class="yt">${tug("mb", m.next ? "prev" : "b10", m.next ? "Oldingisi" : "10 soniya orqaga", 28)}${tug("mp", m.on ? "pause" : "play", m.on ? "Pauza" : "Davom", 34)}${tug("mn", m.next ? "next" : "f10", m.next ? "Keyingisi" : "10 soniya oldinga", 28)}</div><span class="yb">${o.boshqa}</span>`;
}
const kir = (e, k) => calm.matches || e.animate([{ opacity: 0, transform: k }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.22,1,.36,1)" });
function muqova(v, o, jim) { const c = v.querySelector(".yc"), s = o.muqova || ""; if (c.dataset.s === s) return; c.dataset.s = s; c.innerHTML = s ? `<img src="${s}" alt="">` : o.ic("music", 22); if (!jim) kir(c.firstChild, "scale(.8)"); }
// Sahifadagi pleyerni shu holatga keltiradi; yangi chizilgan bo'lsa ham, eskisi bo'lsa ham
export function yangila(v, o) {
  const pn = v.querySelector(".pn"); if (!v.querySelector(".yc")) return false; const k = kalit(o), old = v.dataset.qk, yangi = () => { const d = document.createElement("div"); d.innerHTML = chiz(o); return (q) => { const e = d.querySelector(q); v.querySelector(q).replaceWith(e); return e; }; }; v.o = o;
  if (old === undefined) { v.dataset.qk = k; nom(v); }
  else if (old !== k) { v.dataset.qk = k; if (x && x.v === v) x = null; sur = null; const al = yangi(); al(".yt"); al(".yb"); kir(al(".pn"), "translateX(14px)"); nom(v); }
  else { const u = pn.querySelector(".u"); if (u.textContent !== o.src) u.textContent = o.src; if (!!v.querySelector(".bq") !== !!o.boshqa) yangi()(".yb"); }
  muqova(v, o, old === undefined); v.classList.toggle("off", !o.m.on); v.querySelector(".wv").classList.toggle("off", !o.m.on);
  const l = o.m.on ? "Pauza" : "Davom", pb = v.querySelector(".yt [data-a=mp]"); if (pb.title !== l) { pb.title = l; pb.setAttribute("aria-label", l); pb.innerHTML = o.ic(o.m.on ? "pause" : "play", 34); kir(pb.firstChild, "scale(.6)"); }
  vaqt(v); return true;
}
export function vaqt(v) {
  const o = v.o, m = o && o.m; if (!m) return; const p = sur ? sur.p : o.pos(m), q = (s, t) => { const e = v.querySelector(s); if (e.textContent !== t) e.textContent = t; }, s = v.querySelector(".ys");
  v.classList.toggle("jonli", !m.d); q(".vo", m.d ? o.mm(p / 1000) : ""); q(".vq", m.d ? "-" + o.mm((m.d - p) / 1000) : ""); s.querySelector("i").style.width = (m.d ? Math.min(1, p / m.d) * 100 : 0) + "%";
  s.setAttribute("aria-valuemax", Math.round(m.d / 1000)); s.setAttribute("aria-valuenow", Math.round(p / 1000)); s.setAttribute("aria-valuetext", o.mm(p / 1000));
}
// Surish. ushla(true): qo'yib yuborilguncha orolcha yopilmasin
export function surish(C, { ushla, yubor }) {
  const at = (e) => { const r = x.e.getBoundingClientRect(); sur = { p: Math.max(0, Math.min(0.995, (e.clientX - r.left) / r.width)) * x.v.o.m.d }; vaqt(x.v); };
  C.addEventListener("pointerdown", (e) => { const l = e.target.closest(".ys"); if (!l || e.button) return; const v = l.closest(".v"); if (!v.o || !v.o.m.d) return; x = { e: l, v }; l.classList.add("d"); l.setPointerCapture(e.pointerId); ushla(true); at(e); });
  addEventListener("pointermove", (e) => x && at(e));
  const tugat = (e) => { const l = C.querySelector(".ys.d"); if (!l) return; l.classList.remove("d"); ushla(false); if (!x) return; const { v } = x, p = sur && sur.p, m = v.o.m; x = null; sur = null; if (e.type === "pointerup" && p !== null) { m.pos = p; m.at = Date.now(); kutT = Date.now() + 1500; yubor(m, Math.round(p)); } vaqt(v); };
  addEventListener("pointerup", tugat); addEventListener("pointercancel", tugat);
}
export const eskirgan = () => Date.now() < kutT; // surilgandan keyin dastur bir zum eski vaqtini aytib turadi
