// orool interfeysi: bitta orolcha, bir vaqtda bitta holat. S — holat, V — har holatning ko'rinishi, draw() ikkalasini bog'laydi.
import "./orool.css";
import { ic, face } from "./belgi.js";
import { qr } from "./qr.js";
import { run, qachon } from "./buyruq.js";
import * as PL from "./plastinka.js";
import * as MZ from "./manzara.js";
import * as YP from "./pleyer.js";
import { G as SAHNA, belgi as shakl } from "./sahnalar.js";
import { sozdan, tovushdan, kalit, raqam } from "./tur.js";

const os = window.orool, H = 76, A = 44, W = 560, MAX = 640, P = 32;
document.body.innerHTML = `<svg width="0" height="0" style="position:absolute"><filter id="goo" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="4"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 24 -11"/></filter></svg>
<div id="o" class="idle"><div id="sh"><i class="ear"></i><i class="ear r"></i><i id="gb"></i><i id="m"></i></div><div id="c"><i id="vb"></i><button id="door" aria-label="Bo‘limlar" title="Bo‘limlar">${ic("menu", 20)}</button></div><button id="bub"></button></div>`;
const $ = (s) => document.querySelector(s), O = $("#o"), C = $("#c"), DR = $("#door"), BUB = $("#bub");
{ const z = 0.76, w = 11, d = w * Math.sqrt(1 - z * z), a = []; for (let i = 0; i <= 40; i++) { const t = (i / 40) * 0.95; a.push((1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t))).toFixed(4)); } a[40] = 1; O.style.setProperty("--sp", `linear(${a.join(",")})`); }

const SEC = [["work", "Ish"], ["music", "Media"], ["files", "Fayllar"], ["clip", "Nusxalar"], ["color", "Rang"], ["word", "Tarjimon"], ["day", "Bugun"], ["cmd", "Buyruq"]], SK = SEC.map((x) => x[0]);
const S = { work: null, music: null, other: null, files: [], rec: [], clips: [], open: null, alert: null, list: false, drop: false, last: "work", adding: null, hid: {}, dir: 0, fs: false, big: false, projects: [], log: {}, tasks: [], cols: [], pr: [], apps: [], rates: {}, vol: null, asks: [], miss: [], manz: {}, hamma: "", tovush: {}, tan: false };
let cur = "", lives = "", tA, tO, tL, hold = false, mx = 0, my = 999, busy = false, lineMode = false, toopla = false, yandex = false, phoneQR = null;
const covers = {}, tints = {}, icons = {};

const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";"), mm = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const dur = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (h ? h + " soat " : "") + m + " daqiqa"; }, day = () => new Date().toLocaleDateString("sv");
const today = () => Object.values(S.log[day()] || {}).reduce((a, b) => a + b, 0) + (S.work ? S.work.pend : 0), on = () => !!(S.music && S.music.on);
// noor jim yangilanmoqchi: hozir orolchada yo'qoladigan yoki ko'rinib turgan narsa bormi
window.band = () => !!(S.work || S.files.length || S.asks.length || S.alert || S.open || on());
const live = () => ["work", "music", "files"].filter((k) => !S.hid[k] && (k === "files" ? S.files.length : k === "music" ? S.music && (S.music.on || Date.now() - S.music.off < 6e4) : S[k]));
const nextPr = () => S.pr.find((p) => p.at > Date.now() && p.n !== "Quyosh");

// ---- mayda qismlar ----
const b = (a, i, l, c = "", s = 18, x = "") => `<button class="b ${c}" data-a="${a}" title="${l}" aria-label="${l}" ${x}>${ic(i, s)}</button>`;
const wv = (c = "") => `<span class="wv ${c} ${on() ? "" : "off"}">${"<i></i>".repeat(5)}</span>`;
const cover = (m, z, f) => `<span class="cv" style="width:${z}px;height:${z}px">${m && covers[m.app] ? `<img src="${covers[m.app]}" alt="">` : ic("music", z * 0.42)}${f || ""}</span>`;
const pic = (f, c = "") => `<span class="pic ${c} ${f.icon ? "ic" : ""}" style="${f.img ? `background-image:url(${f.img})` : ""}"></span>`;
const pos = (m) => (m.d ? Math.min(m.d, m.pos + (m.on ? Date.now() - m.at : 0)) : 0);
const CLAUDE = "Claude_pzs8sxrjxfjjc!Claude", belgi = (i, n, c = "") => icons[i] ? `<img class="ai ${c}" src="${icons[i]}" alt="${esc(n)}" title="${esc(n)}">` : `<span class="ai ${c}" title="${esc(n)}">${ic("bell", 16)}</span>`;
const input = (id, ph, l) => `<input id="${id}" class="in1" placeholder="${ph}" aria-label="${l}" autocomplete="off" spellcheck="false">`;

const vaqti = () => new Date().toTimeString().slice(0, 5), SOAT = () => `<span class="num st" data-soat>${vaqti()}</span>`;
const plas = () => { const m = S.music, x = S.other; return { m, esc, ic, mm, pos, src: m.src, muqova: covers[m.app], boshqa: x ? `<button class="bq" data-a="msw" title="${esc(x.t)}" aria-label="${esc(x.src)}">${cover(x, 28)}</button>` : "" }; };
// ---- musiqa joyi: qo'shiqqa mos manzara yoki plastinka. Qo'lda tanlangani shu ijrochi uchun eslab qolinadi; S.hamma bo'lsa, hamma qo'shiqda o'sha turadi (ijrochilarniki o'chmaydi, qaytarilsa yana ishlaydi) ----
const USTA = [...SAHNA.map((g) => [g.id, g.n, g.j]), ["plastinka", "Plastinka", "aylanib turadi, qo‘lda burasa bo‘ladi"], ["pleyer", "Pleyer", "iPhone’dagidek, katta tugmalar bilan"]], egasi = (m) => kalit(m.a) || kalit(m.t);
const manzara = (m) => { const q = S.hamma || S.manz[egasi(m)] || sozdan(m) || S.tovush[raqam(m)]; return USTA.some((x) => x[0] === q) ? q : "karvon"; };
const shk = (id) => `<img class="shk" src="${shakl(id).src}" alt="">`, tgm = (id) => `<button class="b mzb" data-a="mzo" title="Manzarani almashtirish" aria-label="Manzarani almashtirish">${shk(id)}</button>`;
const mzo = () => { const g = manzara(S.music); return { ...plas(), g, tg: tgm(g), wv: wv("yw") }; }, KOR = { plas: PL, manz: MZ, pley: YP }; // ochiq musiqaning uch ko'rinishi
const tanlov = () => { const m = S.music, id = manzara(m), u = USTA.find((x) => x[0] === id), qol = !S.hamma && S.manz[egasi(m)], kimga = (h, l, t) => `<button data-a="mzh" data-h="${h}" class="${!S.hamma === !h ? "on" : ""}" aria-pressed="${!S.hamma === !h}" title="${t}"><span>${l}</span></button>`;
  return { w: MZ.MW, h: MZ.MH, c: "tnl", x: `<div class="mn"><span class="t">${u[1]}</span><span class="u">${u[2]}</span></div><div class="kim">${qol ? '<button class="p" data-a="mza">O‘zi tanlasin</button>' : ""}<div class="sg">${kimga("", esc(m.a || m.t), `Faqat ${esc(m.a || m.t)} uchun`)}${kimga(1, "Hamma qo‘shiqlar", "Hamma qo‘shiqda shu tursin")}</div>${b("mzx", "x", "Yopish")}</div><div class="mr">${USTA.map(([k, n, j]) => `<button data-a="mzt" data-mz="${k}" class="${k === id ? "on" : ""}" aria-label="${n}: ${j}" aria-pressed="${k === id}">${shk(k)}</button>`).join("")}</div>` }; };
const usul = () => (S.tan ? "tan" + egasi(S.music) : { plastinka: "pl", pleyer: "py" }[manzara(S.music)] || "mz");
// ---- holatlar: { w: eni, max: matn sig'masa shungacha cho'ziladi, h: bo'yi, c: turi, x: ichi } ----
const pill = (w, x) => ({ w, h: P, c: "pill", x }), row = (x, max = 540) => ({ w: 260, max, h: A, c: "row", x }), sec = (x) => ({ w: W, max: MAX, h: H, c: "sec", x });
const daraja = (i, p) => ({ w: 220, h: 36, c: "pill hud", x: `${ic(i, 17)}<div class="bar"><div><i style="width:${p}%"></i></div></div><span class="num" style="width:22px;text-align:right">${p}</span>` });
const V = {
  idle: () => pill(80, ""),
  soat: () => ({ ...pill(70, SOAT()), c: "pill soat" }), // hech narsa chalinmayotganda ham tepada soat turadi
  line: () => ({ w: 116, h: 5, c: "", x: `<span class="line" style="width:116px;height:5px"><i style="width:${S.work ? 100 - (S.work.left / S.work.all) * 100 : live().includes("music") ? (pos(S.music) / (S.music.d || 1)) * 100 : 0}%"></i></span>` }),
  // chapda qahramon, o'ngda jonli narsa
  music: () => ({ ...pill(168, `${face(22, on() ? "happy" : "sleep", on())}${SOAT()}${wv()}`), c: "pill uch" }),
  work: () => pill(150, `${face(22, on() ? "happy" : S.work.on ? "open" : "sleep", on())}<span class="num" data-t style="color:var(--vaqt)">${mm(S.work.left)}</span>`),
  files: () => pill(120, `${pic(S.files.at(-1), "s")}<span class="num">${S.files.length}</span>`),
  xwork: () => S.adding ? sec(`${face(44, "happy")}<div class="g">${input("np", "Loyiha nomi", "Loyiha nomi")}</div>${S.adding.dir ? `<span class="u" title="${esc(S.adding.dir)}">papka bor</span>` : b("pf", "files", "Papkasini tanlash", "f")}${b("padd", "ok", "Qo‘shish", "f")}`)
    : !S.work ? sec(`${face(46, on() ? "happy" : "open", on())}<div class="g" style="display:flex;gap:7px">${S.projects.length ? S.projects.slice(0, 3).map((p) => `<button class="p" data-a="go" data-n="${esc(p.n)}" title="${esc(p.n)}: ishni boshlash">${ic("play", 11)}<span>${esc(p.n)}</span></button>`).join("") : `<button class="k2 yoz" data-a="pnew"><span class="t">Loyiha qo‘shing</span><span class="u">yoki papkani shu yerga tashlang</span></button>`}</div>${S.projects.length ? "" : `<button class="p" data-a="go" data-n="Ish">${ic("play", 11)}25 daqiqa</button>`}${b("pnew", "plus", "Loyiha qo‘shish", "f")}`)
    : sec(`${face(46, on() ? "happy" : S.work.on ? "open" : "sleep", on())}<span class="num time" data-t>${mm(S.work.left)}</span><div class="g k2"><span class="t">${esc(S.work.n)}</span><span class="u">bugun ${dur(today())}</span></div><div style="display:flex;gap:8px">${b("wp", S.work.on ? "pause" : "play", S.work.on ? "Tanaffus" : "Davom", "vq")}${b("wend", "x", "Tugatish", "f")}</div>`),
  xmusic: () => { const m = S.music; if (!m) return sec(`${cover(null, 50)}<div class="g k2"><span class="t">Hozir hech narsa chalinmayapti</span><span class="u">musiqa yoki video yoqilsa, shu yerda chiqadi</span></div>${yandex ? `<button class="p" data-a="yandex">${ic("play", 11)}Yandex Music</button>` : ""}`);
    if (S.tan) return tanlov(); const o = mzo(); return o.g === "plastinka" ? { w: PL.PW, h: PL.PH, c: "plas", x: PL.chiz(o) } : o.g === "pleyer" ? { w: YP.YW, h: YP.YH, c: "pley", x: YP.chiz(o) } : { w: MZ.MW, h: MZ.MH, c: "manz", x: MZ.chiz(o) }; },
  xfiles: () => { const l = S.files.length ? S.files : S.rec; return sec(l.length ? `<div class="ths">${l.slice(0, 4).map((f, i) => `<span data-out="${i}" title="${esc(f.n)}">${pic(f)}</span>`).join("")}</div><div class="g k2" ${S.files.length ? "data-out" : ""}><span class="t">${S.files.length ? S.files.length + " ta fayl" : "Oxirgi yuklanganlar"}</span><span class="u">${S.files.length > 1 ? "hammasini birga sudrang" : "sudrab oling"}</span></div>${S.files.length ? `<button class="p" data-a="zip">Zip</button>${S.files.some((f) => f.rasm) ? '<button class="p" data-a="small">Kichraytir</button>' : ""}${b("fclr", "x", "Orolchadan olib tashlash", "f")}` : `<button class="p" data-a="phone">${ic("phone", 15)}Telefondan</button>`}`
    : `<div class="g k2"><span class="t">Fayl yo‘q</span><span class="u">faylni sudrab shu yerga tashlang</span></div><button class="p" data-a="phone">${ic("phone", 15)}Telefondan</button>`); },
  xclip: () => ({ ...sec(S.clips.length ? `<div class="g" style="display:flex;gap:7px">${S.clips.slice(0, 4).map((c, i) => c.img ? `<button class="card im" data-a="cp" data-i="${i}" aria-label="Rasmni nusxalash" style="background-image:url(${c.img})"></button>` : `<button class="card" data-a="cp" data-i="${i}" title="${esc(c.text)}"><span>${esc(c.text.trim())}</span></button>`).join("")}</div>` : `<div class="g k2"><span class="t">Hali nusxa yo‘q</span><span class="u">Ctrl+C bilan olganlaringiz shu yerda turadi</span></div>`), max: 0 }),
  xcolor: () => sec(`<div class="g" style="display:flex;gap:4px">${S.cols.length ? S.cols.slice(0, 6).map((c) => `<button class="cc num" data-a="cpt" data-t="${c}" title="${c} nusxalash"><i style="background:${c}"></i>${c.slice(1)}</button>`).join("") : `<div class="k2"><span class="t">Ekrandagi istalgan rang</span><span class="u">olganlaringiz shu yerda yig‘iladi</span></div>`}</div><button class="p" data-a="pick">${ic("color", 15)}Rang olish</button>`),
  xword: () => sec(`<div class="g" style="align-self:flex-start;padding-top:7px"><div class="r1"><textarea id="q" class="in1" rows="1" placeholder="${S.dir ? "O‘zbekcha yozing" : "Inglizcha yozing"}" aria-label="Tarjima matni" spellcheck="false"></textarea>${b("scan", "scan", "Ekrandagi yozuvni tarjima qilish", "f", 17)}<button class="p" data-a="dir" title="Yo‘nalishni almashtirish">${S.dir ? "UZ → EN" : "EN → UZ"}</button></div><div id="qr"></div></div>`),
  xday: () => { const t = [...S.tasks].sort((a, c) => a.at - c.at)[0], p = nextPr(); return sec(`${t ? b("tdone", "ok", "Bajarildi", "f") + `<div class="g k2"><span class="t">${esc(t.t)}</span><span class="u num">${qachon(t.at)}${S.tasks.length > 1 ? `, yana ${S.tasks.length - 1} ta` : ""}</span></div>` : `<div class="g k2"><span class="t">Ish yozilmagan</span><span class="u">eslataman, vaqtini ayting</span></div>`}${b("tnew", "plus", "Eslatma qo‘shish", "f")}${p ? `<div style="display:flex;gap:10px;align-items:center;margin-left:8px">${face(40, "calm")}<div class="k2"><span class="t">${p.n}</span><span class="u num">${qachon(p.at)}</span></div></div>` : ""}`); },
  xcmd: () => sec(`<div class="g" style="align-self:flex-start;padding-top:7px"><div class="r1">${input("cq", S.ph || "Nima qilay?", "Buyruq")}</div><div id="cr" class="r2"></div></div>`),
  xphone: () => ({ w: W, h: 136, c: "sec", x: phoneQR && phoneQR.url ? `<svg class="qr" viewBox="0 0 29 29" shape-rendering="crispEdges" aria-label="QR kod"><path d="${qr(phoneQR.url)}"/></svg><div class="g" style="white-space:normal"><div class="t">Telefon kamerasini shunga tuting</div><div class="u" style="margin-top:4px">Rasm va fayllar shu yerga tushadi. Telefon va kompyuter bitta Wi-Fi’da bo‘lsin.</div></div>${b("close", "x", "Yopish", "f")}` : `<div class="g k2"><span class="t">${esc(phoneQR && phoneQR.error || "Tayyorlanyapti")}</span></div>${b("close", "x", "Yopish", "f")}` }),
  list: () => { const l = live(); return { w: W, h: H, c: "lst", x: SEC.map(([k, n]) => `<button data-k="${k}" class="${k === S.open ? "on" : ""} ${l.includes(k) ? "lv" : ""}" ${k === "cmd" && S.key ? `title="${S.key}"` : ""}>${ic(k, 22)}${n}</button>`).join("") }; },
  // xabarlar
  drop: () => ({ w: 230, h: H, c: "row", x: `${face(48, "eat")}<div class="t" style="font-size:16px">Menga tashlang</div>` }),
  done: () => ({ w: 110, max: 420, h: 36, c: "pill", x: `${face(22, "happy")}<span style="margin:0 3px 0 9px">${esc(S.alert.m)}</span>` }),
  kirdi: () => row(`${face(28, "calm")}<div class="g ln"><span class="t">${esc(S.alert.w)}</span></div>`),
  offer: () => row(`${face(28, "happy")}<div class="g ln"><span class="t" style="font-size:13px">Ish boshlandi</span><span class="u">${esc(S.work ? S.work.n : "")}</span></div><button class="p" data-a="yandex" style="margin-left:12px">${ic("play", 11)}Yandex Music</button>`),
  over: () => row(`${face(28, "happy")}<div class="g ln"><span class="t">${esc(S.alert.w)}</span><span class="u">vaqt tugadi</span></div><button class="p" data-a="go" data-n="${esc(S.alert.w)}" style="margin-left:12px">Yana 25 daqiqa</button>`),
  remind: () => row(`${face(28, "happy")}<div class="g ln"><span class="t">${esc(S.alert.w)}</span></div><button class="p" data-a="snooze" style="margin-left:12px">10 daqiqadan keyin</button><button class="p oq" data-a="rdone">Bajarildi</button>`, 620),
  pray: () => row(`${face(28, "calm")}<div class="g ln"><span class="t">${S.alert.w}ga ${S.alert.m} daqiqa</span><span class="u num">${qachon(S.alert.at)}</span></div>${S.work || on() ? '<button class="p" data-a="stop" style="margin-left:12px">Hammasini to‘xtat</button>' : ""}`),
  down: () => { const f = S.alert.f, p = proj(); return row(`<span data-out="d">${pic(f, "s")}</span><div class="g ln"><span class="t" title="${esc(f.n)}" style="max-width:210px">${esc(f.n)}</span></div>${p ? `<button class="p" data-a="toP" title="${esc(p.n)} papkasiga ko‘chirish">${ic("files", 15)}<span>${esc(p.n)}</span></button>` : ""}${toopla && f.media ? '<button class="p" data-a="toT">toopla</button>' : ""}<button class="p" data-a="fopen">Ochish</button>`, 620); },
  came: () => row(`${pic(S.files.at(-1) || {}, "s")}<div class="g ln"><span class="t">${S.alert.m} ta fayl keldi</span><span class="u">telefondan</span></div><button class="p" data-a="see" style="margin-left:12px">Ko‘rish</button>`),
  padded: () => row(`${face(28, "happy")}<div class="g ln"><span class="t">${esc(S.alert.w)}</span><span class="u">loyihaga qo‘shildi</span></div><button class="p oq" data-a="go" data-n="${esc(S.alert.w)}" style="margin-left:12px">Boshlash</button>`),
  hide: () => row(`<div class="g ln" style="padding-left:6px"><span class="t">${{ work: "Taymer", music: "Musiqa", files: "Fayllar" }[S.alert.w]} tepadan ketsinmi?</span><span class="u">o‘zi ishlayveradi</span></div><button class="p" data-a="hid" data-n="${S.alert.w}" style="margin-left:12px">Yashirish</button>`),
  vol: () => daraja(S.vol && S.vol[1] ? "mute" : "vol", S.vol ? S.vol[0] : 0), yor: () => daraja("sun", S.yor), kyor: () => daraja("kb", S.kyor),
  hud: () => ({ w: 120, max: 420, h: 36, c: "pill hud", x: `${ic(S.alert.i, 17)}<span>${esc(S.alert.m)}</span>` }),
  song: () => { const m = S.music || {}; return row(`${cover(m, 30)}<div class="g k2"><span class="t">${esc(m.t)}</span><span class="u">${esc(m.a || nom(m.app || ""))}</span></div>${wv()}`, 460); },
  // har xabarda o'z dasturining belgisi va nomi turadi: nimadan kelgani bir qarashda bilinsin
  note: () => { const x = S.alert.x, c = x.cl, t = c === "kut" ? "Javobingizni kutyapti" : x.t[0], u = c === "kut" ? x.t.slice(1).join(" ") || x.t[0] : (c ? "Tugatdi. " : "") + x.t.slice(1).join(" "), n = c ? "Claude" : x.n;
    return row(`${belgi(x.ic || x.app, n)}<div class="g k2 nt"><span class="t">${esc(t)}${n && n !== t ? `<span class="an">${esc(n)}</span>` : ""}</span>${u.trim() ? `<span class="u">${esc(u)}</span>` : ""}</div><button class="p" data-a="nopen" style="margin-left:12px">Ochish</button>`, MAX); },
  miss: () => row(`<span class="ais">${S.alert.l.slice(0, 3).map(([i, n]) => belgi(i, n)).join("")}</span><div class="g ln"><span class="t">${S.alert.m} ta xabar keldi</span></div><button class="p" data-a="center" style="margin-left:12px">Ko‘rish</button>`),
  // Claude ruxsat so'rayapti: buyruq to'liq ko'rinadi (uzuni aylantiriladi), o'zi hech qachon ruxsat bermaydi
  ask: () => { const a = S.asks[0], och = a.sid ? '<button class="p" data-a="skip">Ochish</button>' : ""; if (a.savollar) return savolV(a, och); return { w: MAX, h: H, auto: 1, c: "ask", x: `${belgi(CLAUDE, "Claude", "k")}<div class="g"><div class="ln"><span class="t">Claude ruxsat so‘rayapti</span><span class="u">${esc([a.loyiha, S.asks.length > 1 ? `yana ${S.asks.length - 1} ta` : ""].filter(Boolean).join(", "))}</span></div><div class="u iz">${esc(a.nima)}${a.izoh ? ": " + esc(a.izoh) : ""}</div><pre class="kod">${esc(a.text)}</pre></div><div class="tg">${a.uzun ? "" : och}<button class="p" data-a="no">Rad etish</button>${a.uzun ? '<button class="p oq" data-a="skip">Claude’da ko‘rish</button>' : '<button class="p oq" data-a="yes">Ruxsat</button>'}</div>` }; },
};
// Claude savol berdi: taklif qilgan variantlari tugma bo'lib chiqadi. Izohli yoki uzun bo'lsa pastda, qisqa bo'lsa yonida
function savolV(a, och) {
  const n = a.n || 0, q = a.savollar[n], izoh = q.opts.some((o) => o.d), past = izoh || q.multi || q.opts.reduce((s, o) => s + o.l.length, 0) > 30, bor = (a.tan || [])[n] || [];
  const T = q.opts.map((o, i) => `<button class="${izoh ? "vr" : q.multi ? "p kt" : "p oq"} ${bor.includes(i) ? "on" : ""}" data-a="tan" data-i="${i}"${q.multi ? ` aria-pressed="${bor.includes(i)}"` : ""}>${izoh ? `<b>${esc(o.l)}</b>${o.d ? `<span>${esc(o.d)}</span>` : ""}` : esc(o.l)}</button>`).join("") + (q.multi ? `<button class="p oq" data-a="tanok" ${bor.length ? "" : "disabled"}>Tayyor</button>` : "");
  return { w: MAX, h: H, auto: 1, c: "ask sv", x: `${belgi(CLAUDE, "Claude", "k")}<div class="g"><div class="ln"><span class="t">Claude so‘rayapti</span><span class="u">${esc([a.loyiha, a.savollar.length > 1 ? `${n + 1}/${a.savollar.length}` : "", S.asks.length > 1 ? `yana ${S.asks.length - 1} ta` : ""].filter(Boolean).join(", "))}</span></div><div class="sm">${esc(q.savol)}</div>${past ? `<div class="tg past ${izoh ? "ik" : ""}">${T}</div>` : ""}</div><div class="tg">${past ? "" : T}${och}</div>` };
}
const proj = () => (S.work && S.projects.find((p) => p.n === S.work.n && p.dir)) || S.projects.find((p) => p.dir);

// ---- chizish ----
const TWO = { music: () => wv("sm"), work: () => `<span class="num" style="font-size:9px;font-weight:700;color:var(--vaqt)">${Math.ceil(S.work.left / 60)}</span>`, files: () => `<span class="num" style="font-size:12px;font-weight:700">${S.files.length}</span>` };
function size(v) {
  if (v.auto) { const d = document.createElement("div"); d.className = "v " + v.c; d.style.cssText = `width:${v.w}px;visibility:hidden;animation:none`; d.innerHTML = v.x; C.append(d); v.h = Math.max(v.h, d.offsetHeight); d.remove(); return v; }
  if (!v.max) return v;
  const d = document.createElement("div"); d.className = "v " + v.c; d.style.cssText = "width:max-content;visibility:hidden;animation:none"; d.innerHTML = v.x; C.append(d);
  const lim = Math.min(v.max, MAX), n = Math.ceil([...d.children].reduce((a, e) => a + (e.classList.contains("g") ? Math.max(e.scrollWidth, ...[...e.children].map((c) => c.scrollWidth)) + parseFloat(getComputedStyle(e).paddingLeft) : e.getBoundingClientRect().width) + parseFloat(getComputedStyle(e).marginLeft || 0), 0) + parseFloat(getComputedStyle(d).paddingLeft) + parseFloat(getComputedStyle(d).paddingRight) + (parseFloat(getComputedStyle(d).columnGap) || 0) * (d.children.length - 1)) + 2;
  v.w = Math.max(v.w, Math.min(lim, n)); if (n > lim) { v.c += " wrap"; d.className = "v " + v.c; d.style.width = v.w + "px"; v.h = Math.max(v.h, d.offsetHeight); } d.remove(); return v;
}
function shape(w, h) {
  O.classList.toggle("in", h < (+O.dataset.h || 0)); O.dataset.h = h; O.dataset.w = w;
  O.style.setProperty("--w", w + "px"); O.style.setProperty("--h", h + "px"); O.style.setProperty("--r", (h < 10 ? 3 : h < 50 ? h * 0.44 : 28) + "px"); tell();
}
let ushlab = false; const tell = () => os.rect({ idle: cur === "idle" || cur === "line", soat: cur === "soat", w: +O.dataset.w || 0, h: (+O.dataset.h || 0) + 1, x: O.classList.contains("two") ? 38 : 0, b: O.classList.contains("plas") ? { w: PL.BW, h: PL.PB } : null, ushla: ushlab });
const view = () => [...C.querySelectorAll(".v:not(.out)")].at(-1);
function draw(force) {
  const l = live(); let k; if (!S.open) S.list = false;
  if (S.drop) k = "drop"; else if (S.alert) k = S.alert.k; else if (S.open) k = S.list ? "list" : "x" + S.open; else if (S.asks.length && !S.fs) k = "ask"; else k = S.fs ? "idle" : S.big && lineMode ? "line" : l[0] || "soat";
  if (!S.music) S.tan = false; const key = k + (k === "xmusic" && S.music ? "|" + usul() : S.alert ? "|" + (S.alert.w || S.alert.m || "") : k === "ask" ? "|" + S.asks[0].id + "." + (S.asks[0].n || 0) : ""), isSec = !!S.open && !S.alert && !S.drop && !S.list;
  O.classList.toggle("idle", k === "idle"); O.classList.toggle("thin", k === "line"); O.classList.toggle("open", !["idle", "line", "soat", "work", "music", "files"].includes(k)); O.classList.toggle("hassec", isSec); DR.classList.toggle("lv", isSec && l.some((x) => x !== S.open));
  if (key !== cur || force) {
    const same = key === cur, old = view(); if (!same) $("#vb").classList.remove("on"); if (same && old && k === "xmusic" && S.music && (S.tan || KOR[old.classList[1]].yangila(old, mzo()))) return; const v = size(V[k]());
    O.classList.toggle("plas", v.c === "plas"); O.classList.toggle("pley", v.c === "pley"); O.classList.toggle("manz", v.c === "manz" || v.c === "tnl");
    if (same && old) { old.style.animation = "none"; old.className = "v " + v.c; old.style.width = v.w + "px"; old.style.height = v.h + "px"; old.innerHTML = v.x; }
    else {
      C.querySelectorAll(".v").forEach((e) => { e.classList.add("out"); setTimeout(() => e.remove(), 160); });
      const d = document.createElement("div"); d.className = "v " + v.c; d.style.cssText = `width:${v.w}px;height:${v.h}px`; d.innerHTML = v.x; C.append(d);
    }
    if (k === "ask" && !same) askAt = Date.now(); cur = key; lives = l.join(); const two = ["work", "music", "files"].includes(k) ? l.find((x) => x !== k) : null; bubble(two); shape(v.w, v.h);
    if (k === "xcmd") drawC(); if (k === "xword") ans(); if (KOR[v.c]) KOR[v.c].yangila(view(), mzo());
    const f = $("#q,#np,#cq"); os.focus(!!f); if (f && !same) setTimeout(() => f.focus({ preventScroll: true }), 60);
  }
}
// yonidagi tomchi: ikkinchi ishlab turgan narsa. Suyuqday ajralishi uchun filtr faqat harakat paytida yoqiladi
let tG, bubK = null;
function bubble(k) {
  if (k) { BUB.innerHTML = TWO[k](); BUB.setAttribute("aria-label", k); }
  if (k !== bubK) { if (!k !== !bubK) { $("#sh").classList.add("goo"); clearTimeout(tG); tG = setTimeout(() => $("#sh").classList.remove("goo"), 650); } bubK = k; }
  O.classList.toggle("two", !!k);
}
let askAt = 0;
const DEP = { music: ["music", "xmusic", "song", "work", "files"], work: ["work", "xwork", "files"], files: ["files", "xfiles"], clip: ["xclip"], color: ["xcolor"], day: ["xday"] };
const touch = (k) => { const c = cur.split("|")[0]; draw(DEP[k].includes(c) || (c === "list" && live().join() !== lives) || (k === "music" && (c === "xwork" && !S.adding))); };

// ---- ochilish va yig'ilish ----
const go = (k) => {
  clearTimeout(tO); clearTimeout(tL); if (S.alert) { clearTimeout(tA); S.alert = null; } if (S.open === "phone" && k !== "phone") { os.phone(false); phoneQR = null; }
  if (S.list) { S.list = false; hold = true; setTimeout(() => (hold = false), 500); } if (k !== "work") S.adding = null; if (k !== "cmd") S.ph = "";
  S.tan = false; S.open = k; if (!["cmd", "phone"].includes(k)) S.last = k; if (k === "files" && !S.files.length) os.recent().then((r) => { S.rec = r; if (S.open === "files") touch("files"); });
  if (k === "cmd" && !S.apps.length) os.apps().then((a) => (S.apps = a)); draw();
};
const close = () => { clearTimeout(tO); clearTimeout(tL); if (S.open === "phone") { os.phone(false); phoneQR = null; } S.open = null; S.adding = null; S.tan = false; draw(); };
const SOFT = ["vol", "yor", "kyor", "hud", "song"], MUHIM = ["remind", "over", "pray", "came", "kirdi"]; let navbat = [];
function alertIt(a, ms) {
  if (S.fs) { if (MUHIM.includes(a.k)) navbat.push([a, ms]); return; } // chiqmaydigan joyda: muhimi keyinga qoladi
  if (a.k === "remind" || a.k === "over") chime();
  if (S.alert && SOFT.includes(a.k) && !SOFT.includes(S.alert.k)) return; if (SOFT.includes(a.k) && (S.open || S.fs || S.drop)) return;
  if (S.open === "phone" || S.adding) { if (a.k !== "came" && a.k !== "done") return; } if (S.open === "phone") { os.phone(false); phoneQR = null; }
  clearTimeout(tA); clearTimeout(tO); const same = S.alert && S.alert.k === a.k; S.alert = a; S.open = null; S.adding = null; S.tan = false; draw(same); tA = setTimeout(() => { S.alert = null; draw(); }, ms);
}
const say = (m) => alertIt({ k: "done", m }, 2000);
let sabr = 0; // tanlagach orolcha torayib, sichqoncha chetda qolsa, darrov yopilmasin
const enter = (k) => { sabr = 0; clearTimeout(tO); if (S.alert) { if (S.alert.k === "song") tO = setTimeout(() => go("music"), 160); else if (!SOFT.includes(S.alert.k)) clearTimeout(tA); return; } if (!S.open) tO = setTimeout(() => go(k || live()[0] || S.last), 110); };
const busyInput = () => { const f = $("#q,#np,#cq"); return f && f.value; };
const leave = () => { clearTimeout(tO); clearTimeout(tL); tO = setTimeout(() => { if (busy || S.drop || S.open === "phone" || S.adding || busyInput()) return; if (S.alert) { S.alert = null; return draw(); } if (S.open) close(); }, Math.max(340, sabr - Date.now())); };
let royT = -1e9; // ro'yxat sichqoncha borishi bilan ochiladi: ketidan kelgan bosish ostidan chiqib qolgan bo'limni tanlab yubormasin
const list = () => { if (S.open && !S.list) { S.list = true; royT = performance.now(); draw(); } };
O.querySelector("#sh").insertAdjacentHTML("beforeend", PL.DUM);
os.on.mouse((inn, x, y) => { if (inn) { mx = x; my = y; if (!cur.startsWith("ask")) enter(O.classList.contains("two") && x > innerWidth / 2 + O.dataset.w / 2 ? bubK : null); } else { my = 999; O.style.setProperty("--ex", 0); leave(); } });
os.on.blur(() => { if (!busy && ["cmd", "word"].includes(S.open)) close(); });
os.on.open((k) => S.fs || (k && S.open !== k ? go(k) : k ? close() : go(live()[0] || S.last)));
DR.addEventListener("pointerenter", () => { if (!hold) tL = setTimeout(list, 140); }); DR.addEventListener("pointerleave", () => clearTimeout(tL)); DR.addEventListener("click", (e) => { e.stopPropagation(); list(); });
BUB.addEventListener("click", () => bubK && go(bubK));
C.addEventListener("contextmenu", (e) => { e.preventDefault(); const w = S.alert || S.drop || cur.startsWith("ask") ? null : S.open ? live().includes(S.open) && S.open : live()[0]; if (w) alertIt({ k: "hide", w }, 5000); });
let wt = 0; C.addEventListener("wheel", (e) => { if (e.target.closest(".kod")) return; e.preventDefault(); if (!S.open || S.list || S.adding || S.open === "phone" || busyInput() || e.timeStamp - wt < 260 || !e.deltaY) return; wt = e.timeStamp; go(SK[(SK.indexOf(S.open) + (e.deltaY > 0 ? 1 : SK.length - 1)) % SK.length]); }, { passive: false });
addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; O.style.setProperty("--ex", (((mx - innerWidth / 2) / innerWidth) * 7).toFixed(2) + "px"); O.style.setProperty("--ey", ((my / innerHeight) * 4 - 1).toFixed(2) + "px"); });

// ---- media ----
const NOM = [[/yandex.*music|музыка/i, "Yandex Music"], [/yandex/i, "Yandex Browser"], [/msedge/i, "Edge"], [/chrome/i, "Chrome"], [/firefox|308046B0AF4A39CB/i, "Firefox"], [/opera/i, "Opera"], [/spotify/i, "Spotify"], [/zune/i, "Media Player"], [/telegram/i, "Telegram"]];
const nom = (a) => (NOM.find((x) => x[0].test(a)) || [0, a.replace(/\.exe$/i, "").split(/[!_.\\]/)[0]])[1];
let picked = null;
function media(l) {
  l = l.map((m) => ({ ...m, src: (m.a ? m.a + ", " : "") + nom(m.app), off: m.on ? 0 : m.at }));
  const now = l.find((m) => m.app === picked), a = now && (now.on || !l.some((m) => m.on)) ? now : l.find((m) => m.on) || l[0] || null, was = S.music;
  if (a && was && was.app === a.app && was.t === a.t && Object.values(KOR).some((q) => q.eskirgan())) { a.pos = was.pos; a.at = was.at; }
  if (a) picked = a.app; if (a && !a.on && was && was.app === a.app) a.off = was.on ? Date.now() : was.off;
  if (a && a.on && !(was && was.on)) S.hid.music = 0; S.music = a; songIt(a); eshit(a); S.other = l.find((m) => m !== a) || null; tint(); touch("music");
}
const tint = () => O.style.setProperty("--rang", (S.music && tints[S.music.app]) || "#cbb8ff");
os.on.cover((app, src) => { covers[app] = src; const im = new Image(); im.onload = () => { tints[app] = rang(im); tint(); }; im.src = src; touch("music"); });
// To'lqin rangi muqovadan: eng to'yingan rang, qora fonda ko'rinadigan darajada ochiq
function rang(im) {
  const c = document.createElement("canvas"); c.width = c.height = 24; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data, h = Array.from({ length: 12 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < d.length; i += 4) { const [r, g, u] = [d[i], d[i + 1], d[i + 2]], M = Math.max(r, g, u), m = Math.min(r, g, u), s = M - m; if (s < 24 || M < 40) continue; const a = (M === r ? ((g - u) / s + 6) % 6 : M === g ? (u - r) / s + 2 : (r - g) / s + 4) * 60, q = h[Math.floor(a / 30) % 12]; q[0] += s; q[1] += a * s; q[2] += (s / M) * s; }
  const t = h.sort((a, z) => z[0] - a[0])[0]; return t[0] < 400 ? "#f2f2f7" : `hsl(${Math.round(t[1] / t[0])} ${Math.round(Math.min(0.85, t[2] / t[0] + 0.15) * 100)}% 74%)`;
}
// Haqiqiy ovoz sathi: har ustun o'zicha javob beradi, o'rtadagilari balandroq
// Ko'tarilishi tez, tushishi sekin. Qiymat o'zgarmasa, sahifaga tegilmaydi (protsessor bekorga ishlamasin)
let top = 0.1; const VAZN = [0.62, 0.95, 0.78, 1, 0.55], ust = [0, 0, 0, 0, 0];
function level(v) {
  v /= 100; MZ.ovoz(v, S.music, S.music ? pos(S.music) : 0); top = Math.max(v, top * 0.995, 0.03); const k = v / top;
  ust.forEach((u, i) => { ust[i] = Math.max(k * VAZN[i] * (0.62 + Math.random() * 0.5), u * 0.84); });
  for (const w of document.querySelectorAll(".wv:not(.off)")) [...w.children].forEach((e, i) => { const t = `scaleY(${Math.max(0.17, Math.min(1, ust[i])).toFixed(2)})`; if (e.style.transform !== t) e.style.transform = t; });
}
// Qo'shiq almashsa bir zum ochilib, nomini ko'rsatadi. Brauzerdagi qisqa videolar (Reels, reklama) bunga kirmaydi
let songK, tS, ready = false; const BRAUZER = /chrome|msedge|firefox|opera|308046B0AF4A39CB|yandex(?!.*music)/i;
function songIt(m) {
  if (!m || !m.on) return; const k = m.app + m.t; if (k === songK) return; songK = k; clearTimeout(tS); if (!ready) return;
  tS = setTimeout(() => { const x = S.music; if (!x || !x.on || x.app + x.t !== k || S.hid.music || (BRAUZER.test(x.app) && !(x.d >= 6e4))) return; alertIt({ k: "song", w: k }, 3800); }, 700); // muqova kelib olsin
}
// So'zlaridan turi bilinmasa, 15 soniyasidan keyin ovozi 10 soniya tinglanadi. Har qo'shiq uchun bir marta
let eT, eK = "", eN = 0;
function eshit(m) {
  const k = m && m.on ? raqam(m) : ""; if (k !== eK) { clearTimeout(eT); eT = 0; eK = k; eN = 0; } if (!k || eT || eN > 2 || S.fs || S.hamma || S.manz[egasi(m)] || sozdan(m) || S.tovush[k]) return;
  eT = setTimeout(async () => { const q = await os.tur(); eT = 0; eN++; if (k !== eK || !S.music || raqam(S.music) !== k) return; const id = tovushdan(q); if (!id) return eshit(S.music); S.tovush[k] = id; qisqart(S.tovush, 800); store("tovush"); touch("music"); }, eN ? 20000 : Math.max(1500, 15000 - pos(m)));
}
const qisqart = (o, n) => { const l = Object.keys(o); for (const k of l.slice(0, Math.max(0, l.length - n))) delete o[k]; };
const mcmd = (c) => S.music && os.media(S.music.app, c);

{ const f = { ushla: (u) => { busy = ushlab = u; tell(); if (!u && my === 999) leave(); }, yubor: (m, p) => os.media(m.app, "seek:" + p) }; for (const q of Object.values(KOR)) q.surish(C, f); }
C.addEventListener("pointerover", (e) => { const l = e.target.closest(".tnl"); if (!l || !S.music) return; const x = e.target.closest("[data-mz]"), u = USTA.find((q) => q[0] === (x ? x.dataset.mz : manzara(S.music))), [t, j] = l.querySelector(".mn").children; if (t.textContent !== u[1]) { t.textContent = u[1]; j.textContent = u[2]; } });

// ---- tizim xabarlari ----
const TIL = { "0409": "English", "0809": "English", "0419": "Русский", "0443": "O‘zbekcha", "0843": "Ўзбекча", "041f": "Türkçe", "0407": "Deutsch" };
const hud = (i, m, ms = 1600) => ready && alertIt({ k: "hud", i, m }, ms);
// Bo'lim ochiq yoki so'rov turgan bo'lsa, ovoz va yorug'lik ularni yopmaydi: pastda ingichka chiziq bo'lib ko'rinadi
let tV; const balIt = (k, p, ms) => {
  if (S.fs) return; if (!(S.open || S.drop || S.asks.length || (S.alert && !SOFT.includes(S.alert.k)))) return alertIt({ k }, ms);
  const e = $("#vb"); e.style.width = p + "%"; e.classList.toggle("yor", k === "yor"); e.classList.add("on"); clearTimeout(tV); tV = setTimeout(() => e.classList.remove("on"), ms);
};
const qurilma = (n) => { const m = n.match(/^(.+?) \((.+)\)$/); return !m ? n : /realtek|high definition|intel|amd|nvidia|usb audio/i.test(m[2]) ? m[1] : m[2]; };
let tN, samolyot = 0; const net = (on) => { clearTimeout(tN); tN = setTimeout(() => navigator.onLine === on && Date.now() - samolyot > 15000 && hud(on ? "net" : "nonet", on ? "Internet qaytdi" : "Internet uzildi", 2600), 2500); };
addEventListener("offline", () => net(false)); addEventListener("online", () => net(true));
const sys = { M: media, L: level, V: (v) => { const was = S.vol; S.vol = v.slice(0, 2); if (was && (v[2] || was.join() !== S.vol.join())) balIt("vol", S.vol[1] ? 0 : S.vol[0], 1300); }, Y: (p) => { S.yor = p; ready && balIt("yor", p, 1800); }, T: (p) => { S.kyor = p; ready && balIt("kyor", p, 1800); },
  S: (v) => { samolyot = Date.now(); hud("plane", v ? "Samolyot rejimi yoqildi" : "Samolyot rejimi o‘chdi", 2400); }, I: (v) => hud(v ? "nomic" : "mic", v ? "Mikrofon o‘chdi" : "Mikrofon yoqildi", 1800), K: (k) => hud("kb", TIL[k] || "Til almashdi", 1300),
  U: (v) => { if (S.caps !== undefined && S.caps !== v) hud("caps", v ? "Caps Lock yoqildi" : "Caps Lock o‘chdi", 1300); S.caps = v; }, E: ([a, p]) => { if (S.ac !== undefined && S.ac !== a) hud("bolt", a ? `Quvvat olyapti, ${p}%` : `Batareyada, ${p}%`, 2400); S.ac = a; }, D: (n) => hud("head", qurilma(n) || "Ovoz qurilmasi almashdi", 2400), F: (v) => { if (v && S.alert && MUHIM.includes(S.alert.k)) navbat.push([S.alert, 12000]); S.fs = !!v; if (!v) missed(); if (v) { xabar = []; S.asks = []; clearTimeout(tA); S.alert = null; S.drop = false; close(); } else draw(); }, B: (v) => { S.big = !!v; draw(); } };
os.on.sys((k, v) => sys[k] && sys[k](v));
os.on.clip((c) => { S.clips = [c, ...S.clips.filter((x) => x.id !== c.id)].slice(0, 9); touch("clip"); if (S.open === "word" && !busyInput()) ans(); });
os.on.download((f) => { if (!S.files.some((x) => x.path === f.path)) alertIt({ k: "down", f, w: f.path }, 7000); });
// ---- bildirishnomalar: birin-ketin chiqadi, ochiq bo'limni yopmaydi ----
let xabar = []; os.on.icon((a, src) => { icons[a] = src; if (/^(note|ask|miss)/.test(cur)) draw(1); });
// ko'rsatilmay qolganlari: nechta va qaysi dasturlardan
function missed() { if (!S.miss.length) return; const l = [...new Map(S.miss.map((x) => [x.ic || x.app, x.n || "Claude"]))]; navbat.push([{ k: "miss", m: S.miss.length, l }, 7000]); S.miss = []; }
os.on.note((x) => {
  if (/^Claude_/.test(x.app)) { x.cl = /waiting for you/i.test(x.t[0]) ? "kut" : "ok"; if (x.cl === "kut" && S.asks.length) return; }
  if (S.fs) return void S.miss.push(x);
  const a = S.alert; if (a && a.k === "note" && a.x.app === x.app && a.x.t[0] === x.t[0]) { xabar = xabar.filter((y) => y.app !== x.app || y.t[0] !== x.t[0]); return alertIt({ k: "note", x, w: x.id }, 6500); }
  xabar.push(x); if (xabar.length > 4) { S.miss.push(...xabar); xabar = []; missed(); } keyingi();
});
function keyingi() { if (!xabar.length || S.fs || S.open || S.drop || S.asks.length || (S.alert && !SOFT.includes(S.alert.k))) return; const x = xabar.shift(); alertIt({ k: "note", x, w: x.id }, xabar.length ? 3800 : 6500); }

// ---- Claude so'rovlari ----
os.on.ask((x) => { S.asks.push(x); chime(); if (S.open && S.open !== "phone" && !S.adding && !busyInput() && !busy) S.open = null; draw(cur.startsWith("ask")); });
os.on.askEnd((id) => { S.asks = S.asks.filter((x) => x.id !== id); draw(cur.startsWith("ask")); });
const answer = (ha) => { const a = S.asks[0]; if (!a || !cur.startsWith("ask") || (ha && Date.now() - askAt < 700)) return; os.answer(a.id, ha); }; // endi chiqqan kartaga bilmay bosib qo'yilmasin
function tanla(i) {
  const a = S.asks[0]; if (!a || !a.savollar || !cur.startsWith("ask") || Date.now() - askAt < 700) return; const n = a.n || 0, q = a.savollar[n]; a.tan ||= [];
  if (q.multi && i !== null) { const t = (a.tan[n] ||= []); const l = (a.tan[n] = t.includes(i) ? t.filter((x) => x !== i) : [...t, i].sort((x, y) => x - y)), v = view(); // qayta chizilmaydi: tugmalar xiralashib-yorishmasin
    v.querySelectorAll("[data-a=tan]").forEach((e, j) => { e.classList.toggle("on", l.includes(j)); e.setAttribute("aria-pressed", l.includes(j)); }); v.querySelector("[data-a=tanok]").disabled = !l.length; return; }
  if (q.multi ? !(a.tan[n] || []).length : i === null) return; if (!q.multi) a.tan[n] = [i];
  if (n + 1 < a.savollar.length) { a.n = n + 1; return draw(); } os.answer(a.id, a.tan);
}

let came = 0; os.on.phoneFile((f) => { S.files.push(f); S.hid.files = 0; came = S.alert && S.alert.k === "came" ? came + 1 : 1; alertIt({ k: "came", m: came }, 7000); });
os.on.settings((d) => { lineMode = !!d.line; S.prayer = d.prayer; toopla = !!d.toopla; if (d.city) prayers(); draw(); });

// ---- ish va vaqt ----
const store = (...k) => os.save(Object.fromEntries(k.map((x) => [x, S[x]])));
function start(n, min = 25) {
  bank(); n = n.trim() || "Ish"; const p = S.projects.find((x) => x.n === n); if (p) { S.projects = [p, ...S.projects.filter((x) => x !== p)]; store("projects"); }
  S.work = { n, left: min * 60, all: min * 60, on: true, pend: 0 }; S.hid.work = 0; S.open = null; S.adding = null; clearTimeout(tA); S.alert = null; if (!on() && yandex) alertIt({ k: "offer" }, 6500); else { draw(); if (S.big && lineMode) hud("work", `${n}, ${min} daqiqa`, 2200); }
}
function bank() { const w = S.work; if (!w || w.pend < 1) return; const d = (S.log[day()] ||= {}); d[w.n] = Math.round((d[w.n] || 0) + w.pend); w.pend = 0; const k = Object.keys(S.log).sort(); if (k.length > 400) delete S.log[k[0]]; store("log"); }
function addProject(n, dir) { n = n.trim(); if (!n) return; const e = S.projects.find((x) => x.n.toLowerCase() === n.toLowerCase()); const p = { n: e ? e.n : n, dir: dir || (e && e.dir) || null }; S.projects = [p, ...S.projects.filter((x) => x !== e)]; store("projects"); return p; }
let ac; const chime = () => { try { ac ||= new AudioContext(); [660, 880].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.16; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.6); }); } catch {} };
const prayers = () => os.prayers().then((l) => { S.pr = l; touch("day"); });
let lastT = Date.now(), said = "", prDay = day();
setInterval(() => {
  const n = Date.now(), dt = Math.min(5, (n - lastT) / 1000), w = S.work; lastT = n; // kompyuter uxlab qolsa, u vaqt ishga yozilmaydi
  if (w && w.on) {
    w.left -= dt; w.pend += dt; if (w.pend > 60) bank();
    if (w.left <= 0) { bank(); S.work = null; alertIt({ k: "over", w: w.n }, 12000); } else { const t = mm(w.left); document.querySelectorAll("[data-t]").forEach((e) => e.textContent !== t && (e.textContent = t)); if (cur === "line") draw(1); }
  }
  const st = $("[data-soat]"), sv = st && vaqti(); if (st && st.textContent !== sv) st.textContent = sv;
  const m = S.music; if (m && cur === "xmusic|pl") PL.vaqt(view()); if (m && cur === "xmusic|mz") MZ.vaqt(view()); if (m && cur === "xmusic|py") YP.vaqt(view());
  if (m && !m.on && /^(music|line)$/.test(cur) && !live().includes("music")) draw();
  const r = S.tasks.find((t) => t.at <= n && !t.said); if (r) { r.said = 1; store("tasks"); alertIt({ k: "remind", w: r.t, id: r.at }, 45000); }
  if (day() !== prDay) { prDay = day(); prayers(); }
  if (S.prayer) for (const p of S.pr) { if (p.n === "Quyosh") continue; const q = p.at - n, id = p.n + p.at; if (q > 0 && q <= 6e5 && said !== id + "a") { said = id + "a"; if (q > 3e4) alertIt({ k: "pray", w: p.n, m: Math.ceil(q / 6e4), at: p.at }, 15000); } else if (q <= 0 && q > -6e4 && said === id + "a") { said = id + "b"; S.fs ? alertIt({ k: "kirdi", w: p.n + " vaqti kirdi" }, 8000) : stopAll(p.n + " vaqti kirdi"); } }
  keyingi(); if (navbat.length && !S.asks.length && !S.fs && !S.alert && !S.open && !S.drop) { const [a, ms] = navbat.shift(); if (a.k !== "pray") alertIt(a, ms); else if (a.at - n > 3e4) alertIt({ ...a, m: Math.ceil((a.at - n) / 6e4) }, ms); }
}, 1000);
const stopAll = (m) => { os.pauseAll(); if (S.work) S.work.on = false; alertIt({ k: "done", m }, 6000); };

// ---- tarjimon ----
const cx = document.createElement("canvas").getContext("2d"), tw = (t, f = "400 14px Inter") => { cx.font = f; return cx.measureText(t).width; };
let tT, seq = 0, res = null;
function ans() {
  const q = $("#q"); if (!q) return; const v = q.value, r = $("#qr"); clearTimeout(tT); res = v.trim() ? res : null;
  if (!v.trim()) { const c = S.clips.find((x) => x.text); r.innerHTML = `<div class="r2">${c ? `<button class="p" data-a="tcp">${ic("clip", 13)}Oxirgi nusxani tarjima qilish</button>` : '<span class="u">Enter bossangiz, tarjimasi nusxalanadi</span>'}</div>`; return wsize(); }
  if (!res) r.innerHTML = '<span class="u">Tarjima qilinyapti</span>'; const id = ++seq;
  tT = setTimeout(async () => { const x = await os.translate(v, !!S.dir); if (id !== seq || !$("#qr")) return; res = x.text || null; $("#qr").innerHTML = x.text ? `<span class="t g">${esc(x.text)}</span>${b("cpq", "clip", "Nusxalash", "", 15)}` : `<span class="u">${esc(x.error)}</span>`; wsize(); }, 420); wsize();
}
function wsize() {
  const q = $("#q"), t = $("#qr .t"), d = view(); if (!q || !d) return; const side = [...q.parentNode.children].slice(1).reduce((a, e) => a + e.offsetWidth + 6, 0);
  const w = Math.ceil(Math.min(MAX, Math.max(W, 68 + side + 28 + Math.max(...q.value.split("\n").map((l) => tw(l))), t ? 68 + 50 + tw(t.textContent, "700 14px Inter") : 0))); d.style.width = w + "px";
  q.style.height = "32px"; q.style.height = Math.min(104, Math.max(32, q.scrollHeight)) + "px"; q.style.overflowY = q.scrollHeight > 104 ? "auto" : "hidden"; const h = Math.max(H, 14 + q.offsetHeight + $("#qr").offsetHeight + 2); d.style.height = h + "px"; if (h !== +O.dataset.h || w !== +O.dataset.w) shape(w, h);
}
const setQ = (t) => { if (S.open !== "word") go("word"); setTimeout(() => { const q = $("#q"); if (!q) return; q.value = t; q.focus(); ans(); }, S.open === "word" && $("#q") ? 0 : 80); };

// ---- buyruqlar ----
let CM = [], ci = 0; const EX = ["10 daqiqa", "150×12", "100 dollar", "ertaga 9 da onamga qo‘ng‘iroq"];
const copyT = (t) => { os.copy({ text: t }); say(t.length < 14 ? t + " nusxalandi" : "Nusxalandi"); };
const env = { get projects() { return S.projects; }, get music() { return S.music; }, get apps() { return S.apps; }, sections: SEC.filter((x) => x[0] !== "cmd"), timer: (m) => start("Taymer", m), copy: copyT, start, go, media: (c) => { mcmd(c); close(); }, play: () => { close(); S.music ? mcmd("play") : playY(); }, translate: setQ, openApp: (a) => { os.openApp(a.id); say(a.n + " ochilyapti"); },
  remind: (r) => { S.tasks.push(r); store("tasks"); say("Eslataman, " + qachon(r.at)); }, rate: (c) => { if (!(c in S.rates)) { S.rates[c] = null; os.rate(c).then((r) => { S.rates[c] = r; if (!r) setTimeout(() => delete S.rates[c], 3e4); if ($("#cq")) drawC(); }); } return S.rates[c]; } };
function drawC() {
  const q = $("#cq"), c = $("#cr"), d = view(); if (!q || !c) return; const v = q.value; CM = run(v, env); ci = Math.min(ci, Math.max(0, CM.length - 1));
  c.innerHTML = !v.trim() ? EX.map((t) => `<button class="p" data-a="ex">${t}</button>`).join("") : CM.length ? CM.map((x, i) => `<button class="p ${i === ci ? "on" : ""}" data-a="cr" data-i="${i}">${ic(x.i, 13)}<span>${esc(x.t)}</span></button>`).join("") : '<span class="u">Buni tushunmadim</span>';
  const w = Math.ceil(Math.min(MAX, Math.max(W, 68 + [...c.children].reduce((a, e) => a + e.offsetWidth + 6, 0), 68 + 28 + tw(v)))); d.style.width = w + "px"; if (w !== +O.dataset.w) shape(w, H);
}
const playY = async () => { clearTimeout(tA); S.alert = null; draw(); if ((await os.yandex()) !== true) say("Yandex Music yoqilmadi"); };

// ---- bosishlar ----
C.addEventListener("mousedown", (e) => { if (!e.target.closest("input,textarea,#qr .t,.kod")) e.preventDefault(); });
const ish = {
  go: (n) => start(n.n), pnew: () => { S.adding = {}; cur = ""; draw(); }, pf: async () => { busy = true; const d = await os.folder(); busy = false; if (d && S.adding) { const v = $("#np") ? $("#np").value : ""; S.adding.dir = d; draw(1); $("#np").value = v || d.split(/[\\/]/).pop(); $("#np").focus(); } },
  padd: () => { const p = addProject($("#np").value, S.adding.dir); if (p) { S.adding = null; return draw(1); } const f = $("#np"); f.placeholder = "Avval nomini yozing"; f.classList.remove("yoq"); void f.offsetWidth; f.classList.add("yoq"); f.focus(); }, wp: () => { S.work.on = !S.work.on; if (!S.work.on) bank(); touch("work"); }, wend: () => { bank(); S.work = null; say("Bugun " + dur(today())); },
  mp: () => mcmd(S.music.on ? "pause" : "play"), mn: () => mcmd(S.music.next ? "next" : "fwd"), mb: () => mcmd(S.music.next ? "prev" : "back"), msw: () => { picked = S.other.app; [S.music, S.other] = [S.other, S.music]; tint(); touch("music"); }, yandex: playY,
  mzo: () => { S.tan = true; draw(); }, mzx: () => { sabr = Date.now() + 2500; S.tan = false; draw(); }, mza: () => { sabr = Date.now() + 2500; delete S.manz[egasi(S.music)]; store("manz"); S.tan = false; draw(); eshit(S.music); },
  mzh: (d) => { S.hamma = d.h ? manzara(S.music) : ""; store("hamma"); view().innerHTML = tanlov().x; eshit(S.music); },
  mzt: (d) => { sabr = Date.now() + 2500; if (S.hamma) { S.hamma = d.mz; store("hamma"); S.tan = false; return draw(); } const k = egasi(S.music); delete S.manz[k]; S.manz[k] = d.mz; qisqart(S.manz, 500); store("manz"); S.tan = false; draw(); },
  zip: async () => { const l = S.files.map((f) => f.path); say("Yig‘ilyapti"); try { S.files = [await os.zip(l)]; go("files"); } catch { say("Zip bo‘lmadi"); } }, small: async () => { const r = await os.small(S.files.map((f) => f.path)); S.files = r.files; r.from ? say((r.from / 1e6).toFixed(1) + " MB edi, " + (r.to / 1e6).toFixed(1) + " MB bo‘ldi") : say("Bundan kichraymaydi"); }, fclr: () => { S.files = []; go("files"); },
  phone: async () => { go("phone"); phoneQR = await os.phone(true); if (S.open === "phone") draw(1); else os.phone(false); }, close, see: () => go("files"), cp: (d) => { const c = S.clips[d.i]; os.copy(c); say("Nusxalandi"); }, cpt: (d) => copyT(d.t), cpq: () => res && copyT(res),
  pick: async () => { close(); busy = true; const c = await os.pick(); busy = false; if (c) { S.cols = [c, ...S.cols.filter((x) => x !== c)].slice(0, 12); store("cols"); copyT(c); } }, scan: async () => { close(); busy = true; const r = await os.scan(); busy = false; if (r) r.text ? ((S.dir = 0), setQ(r.text)) : say("U yerda yozuv topilmadi"); },
  dir: () => { const v = $("#q").value; S.dir = 1 - S.dir; res = null; draw(1); setQ(v); }, tcp: () => setQ(S.clips.find((x) => x.text).text), ex: (_d, el) => { $("#cq").value = el.textContent; ci = 0; drawC(); $("#cq").focus(); }, cr: (d) => CM[d.i] && CM[d.i].f(),
  tdone: () => { const t = [...S.tasks].sort((a, c) => a.at - c.at)[0]; S.tasks = S.tasks.filter((x) => x !== t); store("tasks"); touch("day"); }, tnew: () => { S.ph = "Masalan: 15:30 da mijozga qo‘ng‘iroq"; go("cmd"); S.ph = ""; }, rdone: () => { S.tasks = S.tasks.filter((t) => t.at !== S.alert.id); store("tasks"); say("Bajarildi"); }, snooze: () => { const t = S.tasks.find((x) => x.at === S.alert.id); if (t) { t.at = Date.now() + 6e5; t.said = 0; store("tasks"); } say("10 daqiqadan keyin eslataman"); },
  yes: () => answer(true), no: () => answer(false), tan: (d) => tanla(+d.i), tanok: () => tanla(null), skip: () => { const a = S.asks[0]; if (!a) return; answer(null); a.sid ? os.chat(a.sid) : os.openApp(CLAUDE); }, nopen: () => { os.noteOpen(S.alert.x); clearTimeout(tA); S.alert = null; draw(); }, center: () => { os.center(); clearTimeout(tA); S.alert = null; draw(); },
  stop: () => stopAll("Hammasi to‘xtadi"), hid: (d) => { S.hid[d.n] = 1; clearTimeout(tA); S.alert = null; draw(); }, fopen: () => { os.openPath(S.alert.f.path); clearTimeout(tA); S.alert = null; draw(); },
  toP: async () => { const f = S.alert.f, p = proj(); try { await os.toProject([f.path], p.dir); say(p.n + " papkasida"); } catch { say("Ko‘chmadi, fayl band"); } }, toT: async () => { const f = S.alert.f; say((await os.toToopla([f.path])) ? "toopla’ga saqlandi" : "toopla yopiq"); },
};
C.addEventListener("click", (e) => { const k = e.target.closest("[data-k]"); if (k && S.list && e.detail && performance.now() - royT < 600) return; if (k) return go(k.dataset.k); const x = e.target.closest("[data-a]"); if (x) return ish[x.dataset.a](x.dataset, x); if (S.alert && S.alert.k === "song") return go("music"); if (!S.open && !S.alert && !S.drop && !S.asks.length) go(live()[0] || S.last); });
C.addEventListener("input", (e) => { if (e.target.id === "q") { res = null; ans(); } if (e.target.id === "cq") { ci = 0; drawC(); } });
addEventListener("keydown", (e) => {
  if (e.key === "Escape") return close(); const id = e.target.id;
  if (id === "np" && e.key === "Enter") ish.padd(); if (id === "q" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (res) copyT(res); }
  if (id === "cq") { const n = CM.length; if (e.key === "Enter" && n) CM[ci].f(); if (n && ["Tab", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); ci = (ci + (e.key === "ArrowUp" || e.shiftKey ? n - 1 : 1)) % n; [...$("#cr").children].forEach((x, i) => x.classList.toggle("on", i === ci)); } }
});

// ---- fayllarni tashlash va sudrab olish ----
let tD; const dragEnd = () => { if (S.drop) { S.drop = false; draw(); } };
document.addEventListener("dragenter", (e) => { e.preventDefault(); if (!S.drop && [...e.dataTransfer.types].includes("Files")) { S.drop = true; S.alert = null; clearTimeout(tA); clearTimeout(tO); draw(); } });
document.addEventListener("dragover", (e) => { e.preventDefault(); e.dataTransfer.dropEffect = S.drop ? "copy" : "none"; clearTimeout(tD); tD = setTimeout(dragEnd, 400); });
document.addEventListener("drop", async (e) => { e.preventDefault(); clearTimeout(tD); S.drop = false; const p = [...e.dataTransfer.files].map((f) => os.pathOf(f)).filter(Boolean); if (!p.length) return draw(); take(await os.info(p)); });
function take(l) { const d = l.filter((f) => f.dir); for (const f of l) if (!f.dir && !S.files.some((x) => x.path === f.path)) { S.files.push(f); S.hid.files = 0; } if (d.length) { const p = addProject(d[0].n, d[0].path); return alertIt({ k: "padded", w: p.n }, 7000); } S.open = null; S.last = "files"; draw(cur === "files"); }
C.addEventListener("pointerdown", async (e) => {
  const o = e.target.closest("[data-out]"); if (!o || e.button) return; e.preventDefault(); const i = o.dataset.out, a = S.alert && S.alert.f, l = i === "d" ? [a] : i === "" ? S.files : [(S.files.length ? S.files : S.rec)[i]]; const x0 = e.clientX, y0 = e.clientY;
  const mv = (v) => { if (Math.hypot(v.clientX - x0, v.clientY - y0) < 5) return; off(); busy = true; os.drag(l.map((f) => f.path)).then((ok) => { busy = false; if (ok) { S.files = S.files.filter((f) => !l.includes(f)); if (S.alert) S.alert = null; clearTimeout(tA); S.open = null; draw(1); } else leave(); }); }, off = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", off); };
  addEventListener("pointermove", mv); addEventListener("pointerup", off);
});

// shrift yuklanmasdan o'lchansa, matn oxiri kesilib qoladi
Promise.all(["400 14px Inter", "700 14px Inter"].map((f) => document.fonts.load(f, "Oʻ"))).catch(() => {}).then(() => os.init()).then(({ data, sys: s, toopla: t, yandex: y, key, icons: ics, sinov }) => {
  Object.assign(icons, ics);
  Object.assign(S, { projects: data.projects, log: data.log, tasks: data.tasks, cols: data.cols, manz: data.manz || {}, hamma: data.hamma || "", tovush: data.tovush || {}, prayer: data.prayer, key: key.replace("Control", "Ctrl") }); lineMode = !!data.line; toopla = t; yandex = y;
  for (const k in s) if (sys[k] && s[k] !== undefined) sys[k](s[k]); prayers(); draw(1); setTimeout(() => (ready = true), sinov ? 0 : 4000); if (sinov) window.T = { S, V, MZ, sys, go, close, draw, start, take, alertIt, setQ, enter, leave, get cur() { return cur; }, covers, icons, set pr(v) { S.pr = v; } };
});
addEventListener("beforeunload", bank);
