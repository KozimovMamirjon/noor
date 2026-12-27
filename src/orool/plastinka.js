// Osilgan plastinka: ochiq musiqa bo'limi. Bosilsa ham pauza, aylantirilsa qo'shiq suriladi, yoy qayergacha kelganini ko'rsatadi.
// Qo'shiq vaqti yangilanganda qayta chizilmaydi, faqat o'zgargan joyi almashadi: plastinka to'xtab-to'xtab aylanmasin.
const R = 66, CX = 300, CY = 14, YOY = `M${CX - R} ${CY}A${R} ${R} 0 0 0 ${CX + R} ${CY}`; // yoy radiusi, plastinka o'rtasi; plastinkaning o'zi orool.css dagi .rc
export const PW = 600, PH = 58, PB = CY + R + 4, BW = 2 * R + 8; // eni, ikki yonining bo'yi, do'mboqning pastki cheti va eni
// Do'mboq: panel tagidan chiqib turgan doira, ikki yonida silliq qayrilma
const Q = 20, KR = R + 4, qx = Math.sqrt((KR + Q) ** 2 - (PH + Q - CY) ** 2), kx = (qx * KR) / (KR + Q), ky = CY + ((PH + Q - CY) * KR) / (KR + Q), DW = Math.ceil(qx) + 2;
export const DUM = `<svg id="dum" style="left:${CX - DW + 80}px" width="${DW * 2}" height="${PB - PH + 2}" viewBox="${-DW} ${PH - 1} ${DW * 2} ${PB - PH + 2}" aria-hidden="true"><path d="M${qx} ${PH}A${Q} ${Q} 0 0 0 ${kx} ${ky}A${KR} ${KR} 0 0 1 ${-kx} ${ky}A${Q} ${Q} 0 0 0 ${-qx} ${PH}V${PH - 1}H${qx}Z"/></svg>`;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let burchak = 0, tez = 0, kadr = 0, t0 = 0, sur = null, kutT = 0, almash = 0;

// o: { m, esc, ic, mm, pos, src } — main.js dagi yordamchilar
export function chiz(o) {
  const { m, esc, ic } = o, tug = (a, i, l) => `<button class="b" data-a="${a}" title="${l}" aria-label="${l}" style="width:36px;height:36px">${ic(i, 22)}</button>`;
  return `<div class="pn"><div class="t" title="${esc(m.t)}"><span>${esc(m.t)}</span></div><div class="u">${esc(o.src)}</div></div>
<button class="rc" data-a="mp" aria-label="Pauza yoki davom"><i class="gr"></i><i class="sh"></i><i class="lb"></i><i class="ho"></i></button>
<svg class="yo" width="${PW}" height="${PB}" fill="none" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="${YOY}" stroke="#ffffff2b"/><path class="ya" d="${YOY}" pathLength="100"/><circle r="4.500" fill="#fff" stroke="none"/></svg>
<div class="pt"><span class="num vq"></span>${o.boshqa}${o.tg}${tug("mb", m.next ? "prev" : "b10", m.next ? "Oldingisi" : "10 soniya orqaga")}${tug("mp", m.on ? "pause" : "play", m.on ? "Pauza" : "Davom")}${tug("mn", m.next ? "next" : "f10", m.next ? "Keyingisi" : "10 soniya oldinga")}</div>`;
}
const kalit = (o) => o.m.app + "\n" + o.m.t;
function yorliq(v, o) { const l = v.querySelector(".lb"), s = o.muqova || ""; if (l.dataset.s !== s) { l.dataset.s = s; l.innerHTML = s ? `<img src="${s}" alt="">` : o.ic("music", 26); } }
function nom(v, o) {
  const t = v.querySelector(".pn .t"), n = t.firstChild; n.getAnimations().forEach((a) => a.cancel()); const x = n.offsetWidth - t.clientWidth; t.classList.toggle("lg", x > 0);
  if (x > 0 && !calm.matches) n.animate([{ transform: "none" }, { transform: "none", offset: 0.25 }, { transform: `translateX(${-x - 28}px)`, offset: 0.75 }, { transform: `translateX(${-x - 28}px)` }], { duration: 3000 + x * 45, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
}
// Sahifadagi plastinkani shu holatga keltiradi; yangi chizilgan bo'lsa ham, eskisi bo'lsa ham
export function yangila(v, o) {
  const rc = v.querySelector(".rc"); if (!rc) return false; const k = kalit(o), old = v.dataset.qk; v.classList.toggle("off", !o.m.on);
  const l = o.m.on ? "Pauza" : "Davom", pb = v.querySelector(".pt [data-a=mp]"); if (pb.title !== l) { pb.title = l; pb.setAttribute("aria-label", l); pb.innerHTML = o.ic(o.m.on ? "pause" : "play", 24); } rc.title = l; v.o = o;
  if (old === undefined) { v.dataset.qk = k; yorliq(v, o); nom(v, o); }
  else if (old !== k) { // yangi qo'shiq: plastinka tepaga chiqib ketadi, yangisi tushadi
    v.dataset.qk = k; sur = null; const id = ++almash, joyla = () => { const d = document.createElement("div"); d.innerHTML = chiz(v.o); for (const q of [".pn", ".pt"]) v.querySelector(q).replaceWith(d.querySelector(q)); yorliq(v, v.o); nom(v, v.o); vaqt(v); };
    if (calm.matches) joyla(); else rc.animate([{ transform: "none" }, { transform: "translateY(-98px)" }], { duration: 200, easing: "cubic-bezier(.5,0,.9,.4)", fill: "forwards" }).onfinish = (e) => setTimeout(() => { // muqova kelib olsin
      if (id !== almash) return e.target.cancel(); joyla(); tez = 0; rc.animate([{ transform: "translateY(-98px)" }, { transform: "translateY(5px)", offset: 0.6 }, { transform: "translateY(-2px)", offset: 0.82 }, { transform: "none" }], { duration: 480, easing: "ease-out" }); e.target.cancel();
    }, 220);
  } else if (!rc.getAnimations().length) { yorliq(v, o); const b = v.querySelector(".pt .bq"); if (!!b !== !!o.boshqa) { const d = document.createElement("div"); d.innerHTML = chiz(o); v.querySelector(".pt").replaceWith(d.querySelector(".pt")); } }
  vaqt(v); if (!kadr) { t0 = 0; kadr = requestAnimationFrame(aylan); } return true;
}
export function vaqt(v) {
  const o = v.o, m = o && o.m; if (!m) return; const p = sur ? sur.p : o.pos(m), f = m.d ? Math.min(1, p / m.d) : 0, th = Math.PI * (1 - f), c = v.querySelector(".yo circle"), a = v.querySelector(".ya"), n = v.querySelector(".vq");
  v.classList.toggle("jonli", !m.d); a.setAttribute("stroke-dasharray", f * 100 + " 200"); c.setAttribute("cx", CX + R * Math.cos(th)); c.setAttribute("cy", CY + R * Math.sin(th)); const t = m.d ? "-" + o.mm((m.d - p) / 1000) : ""; if (n.textContent !== t) n.textContent = t;
}
// Faqat bo'lim ochiq va plastinka aylanayotganda ishlaydi, keyin butunlay to'xtaydi
function aylan(t) {
  const v = document.querySelector(".v.plas:not(.out)"); if (!v || !v.o) { kadr = 0; return; } const dt = Math.min(0.05, (t - (t0 || t)) / 1000), yur = v.o.m.on && !sur && !calm.matches; t0 = t;
  tez += ((yur ? 1 : 0) - tez) * Math.min(1, dt * (yur ? 2.5 : 4)); if (tez < 0.004 && !yur) tez = 0; burchak = (burchak + tez * 110 * dt) % 360; const l = v.querySelector(".lb"); if (l) l.style.transform = `rotate(${burchak.toFixed(2)}deg)`;
  kadr = yur || tez || sur ? requestAnimationFrame(aylan) : 0;
}
// Aylantirish. ushla(true): qo'yib yuborilguncha orolcha yopilmasin
export function surish(C, { ushla, yubor }) {
  let x = null, bosildi = 0;
  C.addEventListener("pointerdown", (e) => { const rc = e.target.closest(".rc"); if (!rc || e.button) return; x = { rc, v: rc.closest(".v"), a: e.clientX, b: e.clientY }; bosildi = 0; });
  addEventListener("pointermove", (e) => {
    if (!x) return; const m = x.v.o.m; if (!bosildi) { if (!m.d || Math.hypot(e.clientX - x.a, e.clientY - x.b) < 5) return; bosildi = 1; x.rc.setPointerCapture(e.pointerId); ushla(true); sur = { p: 0 }; if (!kadr) { t0 = 0; kadr = requestAnimationFrame(aylan); } }
    const r = x.rc.getBoundingClientRect(), q = Math.atan2(Math.max(0, e.clientY - r.top - r.height / 2), e.clientX - r.left - r.width / 2), p = Math.max(0, Math.min(0.995, 1 - q / Math.PI)) * m.d; if (sur.p) burchak -= ((p - sur.p) / m.d) * 180; sur.p = p; vaqt(x.v);
  });
  const tugat = (e) => { if (!x) return; const { v } = x, p = sur && sur.p; x = null; if (!bosildi) return; ushla(false); sur = null; if (e.type === "pointerup" && p !== null) { const m = v.o.m; m.pos = p; m.at = Date.now(); kutT = Date.now() + 1500; yubor(m, Math.round(p)); } vaqt(v); setTimeout(() => (bosildi = 0), 0); };
  addEventListener("pointerup", tugat); addEventListener("pointercancel", tugat);
  C.addEventListener("click", (e) => { if (bosildi && e.target.closest(".rc")) { e.stopImmediatePropagation(); bosildi = 0; } }, true);
}
// Surilgandan keyin dastur bir zum eski vaqtini aytib turadi: plastinka orqaga sakramasin
export const eskirgan = () => Date.now() < kutT;
