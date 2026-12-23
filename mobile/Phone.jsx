// ooqi — telefon qobig'i, iOS odatlari bo'yicha: katta sarlavha, qidiruv, ro'yxatlar, pastda uchta bo'lim.
// So'z sahifasining bo'laklari va mantig'i kompyuter bilan umumiy (src/ooqi/Ooqi.jsx).
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Svg, Words, speak, Section, MultiList, Senses, RuBlock, UzPage, RuPage, upRows, mergePos, firstUz, hintOf, okSense, okItem } from "../src/ooqi/Ooqi.jsx";
import { OoqiLogo } from "../src/brand.jsx";
import { POS, LEVEL_INFO, formTag } from "../src/ooqi/labels.js";
import { cleanForms } from "../src/ooqi/forms.js";
import SKY from "./art/osmon.json";
import markArt from "./art/saqlangan.webp"; import markStill from "./art/saqlangan-0.webp";
import stairArt from "./art/mashq.webp"; import stairStill from "./art/mashq-0.webp";
import seekArt from "./art/izlash.webp"; import seekStill from "./art/izlash-0.webp";

const api = window.nur.ooqi;
const same = (a, b) => a.word.toLowerCase() === String(b.word).toLowerCase() && a.lang === b.lang;
const found = (r) => r.type === "en" || r.type === "uz" || r.type === "ru";
const open = (go, h) => go(h.word, { pair: h.pair || (h.lang === "ru" ? "ru" : "en"), want: h.lang });

const I = {
  back: "M14.5 5l-7 7 7 7", next: "M9.5 6.5l5.5 5.5-5.5 5.5",
  search: "M10.8 4.3a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM20 20l-4.5-4.5",
  mark: "M7.2 4h9.6c.7 0 1.2.5 1.2 1.2V20l-6-4.2L6 20V5.200c0-.7.5-1.200 1.200-1.200Z",
  say: "M4.500 9.700h3l4.200-3.600v11.800l-4.200-3.600h-3ZM15 9.200a4 4 0 0 1 0 5.600M17.600 6.700a7.500 7.500 0 0 1 0 10.600",
  train: "M5 19v-6M12 19V5M19 19v-9",
  moon: "M20 14.300A8 8 0 0 1 9.700 4a8 8 0 1 0 10.300 10.300Z",
  sun: "M12 3.500v1.700M12 18.800v1.700M3.500 12h1.700M18.800 12h1.700M6 6l1.200 1.200M16.800 16.800 18 18M6 18l1.200-1.200M16.800 7.200 18 6M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
};
// tab belgilari: tanlangani to'la, qolgani chiziqli
function TabIcon({ k, on }) {
  if (k === "saved") return <Mark on={on} size={25} />;
  const p = { width: 25, height: 25, viewBox: "0 0 24 24", fill: on ? "currentColor" : "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  return k === "search"
    ? <svg {...p}><circle cx="10.7" cy="10.7" r="6.6" /><path d="M16.2 16.2 20 20" strokeWidth={on ? 3 : 1.8} />{on && <path className="cut" d="M7.7 10.6a3 3 0 0 1 3-3" fill="none" strokeWidth="1.7" />}</svg>
    : <svg {...p}><path d="M8 4.7 16.6 3.500a2.200 2.200 0 0 1 2.500 1.900l1.300 9.200a2.200 2.200 0 0 1-1.600 2.400" fill="none" /><rect x="3.700" y="7.200" width="11.800" height="13.300" rx="2.600" />{on ? <path className="cut" d="M7.200 12h4.800M7.200 15.600h2.800" fill="none" strokeWidth="1.700" /> : <path d="M7.400 12h4.400M7.400 15.600h2.400" strokeWidth="1.600" />}</svg>;
}
const Mark = ({ on, size = 24 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden><path d={I.mark} /></svg>;
// Daraja logodagi to'rt qirrali yulduz bilan ko'rsatiladi
const Star = ({ size = 13 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 0c1.300 7.600 4.400 10.700 12 12-7.600 1.300-10.700 4.400-12 12-1.300-7.600-4.400-10.700-12-12C7.600 10.700 10.700 7.600 12 0Z" /></svg>;
const LV = ["A1", "A2", "B1", "B2", "C1", "C2"];
const Kuch = ({ l }) => (l ? <span className="ph-kuch" aria-label={"Daraja " + l}><Star />{l}</span> : null);
// so'z kartaning butun enini egallaydi, uzuni kichrayadi
function BigWord({ children, max = 78 }) {
  const el = useRef(null);
  useLayoutEffect(() => {
    const fit = () => { const n = el.current; if (!n) return; n.style.fontSize = max + "px"; n.style.whiteSpace = "nowrap"; const k = n.clientWidth / n.scrollWidth; const px = Math.floor(max * Math.min(1, k)); n.style.fontSize = Math.max(34, px) + "px"; if (px < 34) n.style.whiteSpace = "normal"; };
    fit(); document.fonts.ready.then(fit); window.addEventListener("resize", fit); return () => window.removeEventListener("resize", fit);
  }, [children]);
  return <h1 className="ph-big" ref={el}>{children}</h1>;
}
const Chevron = () => <span className="ph-chev"><Svg d={I.next} size={18} /></span>;

// Shisha panel orqasini har kadrda xiralashtiradi. Telefon ulgurmasa (aylantirish uzilsa), panel oddiy rangga o'tadi.
// Shisha linzasi: o'rtada orqa fon yumshoq xira, chetga yaqin joyda tiniq va ichkariga egilgan (haqiqiy qalin shishadek).
// Uchala rang bir xil siljiydi, shuning uchun kamalak chiqmaydi. Xarita: R,G siljish yo'nalishi, B chetga yaqinlik.
// Siljish chetga qarab silliq o'sadi va EDGE/2 dan oshmaydi: oshsa, matn oynadagidek teskari qaytadi va iflos ko'rinadi.
const EDGE = 32, BEND = 31;
function useLens(ref) {
  const [html, setHtml] = useState("");
  useEffect(() => {
    let size = "";
    const draw = () => {
      const n = ref.current, w = n ? n.offsetWidth : 0, h = n ? n.offsetHeight : 0;
      if (!w || !h || size === w + "x" + h) return; size = w + "x" + h;
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const g = c.getContext("2d"), m = g.createImageData(w, h), r = h / 2;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const px = x + 0.5, dx = px - Math.min(Math.max(px, r), w - r), dy = y + 0.5 - r, l = Math.hypot(dx, dy) || 1;
        const t = Math.min(1, Math.max(0, 1 - (r - l) / EDGE)), k = t * t * 127, i = (y * w + x) * 4;
        m.data[i] = 128 - (dx / l) * k; m.data[i + 1] = 128 - (dy / l) * k; m.data[i + 2] = 255 * t * t * (3 - 2 * t); m.data[i + 3] = 255;
      }
      g.putImageData(m, 0, 0);
      // Qirra: oq chiziq emas, orqadagi rangning o'zi sal yorug'roq (to'q joyda xira, oq joyda oqaradi)
      const q = Math.min(3, window.devicePixelRatio || 1), e = document.createElement("canvas"); e.width = w * q; e.height = h * q;
      const o = e.getContext("2d"), v = o.createLinearGradient(0, 0, w, h * 2); o.scale(q, q);
      v.addColorStop(0, "#fff"); v.addColorStop(0.3, "rgba(255,255,255,.6)"); v.addColorStop(0.7, "rgba(255,255,255,.5)"); v.addColorStop(1, "rgba(255,255,255,.9)");
      o.strokeStyle = v; o.lineWidth = 1; o.beginPath(); o.arc(r, r, r - 0.5, Math.PI / 2, Math.PI * 1.5); o.arc(w - r, r, r - 0.5, -Math.PI / 2, Math.PI / 2); o.closePath(); o.stroke();
      const box = `x="0" y="0" width="${w}" height="${h}"`;
      setHtml(`<filter id="ph-lens" ${box} filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" ${box} result="m"/><feGaussianBlur in="SourceGraphic" stdDeviation="9" result="soft"/><feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="b"/><feDisplacementMap in="b" in2="m" scale="${BEND}" xChannelSelector="R" yChannelSelector="G" result="bent"/><feColorMatrix in="m" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0" result="rim"/><feComposite in="bent" in2="rim" operator="in" result="edge"/><feImage href="${e.toDataURL()}" ${box} result="line"/><feColorMatrix in="bent" values="1.12 0 0 0 .09 0 1.12 0 0 .09 0 0 1.12 0 .1 0 0 0 1 0" result="lit"/><feComposite in="lit" in2="line" operator="in" result="stroke"/><feMerge><feMergeNode in="soft"/><feMergeNode in="edge"/><feMergeNode in="stroke"/></feMerge></filter>`);
    };
    draw(); window.addEventListener("resize", draw); return () => window.removeEventListener("resize", draw);
  }, []);
  return html;
}

function useGlass() {
  const [on, setOn] = useState(2); // 2: egadigan shisha, 1: oddiy xiralik, 0: shaffofsiz
  useEffect(() => {
    if (!on) return;
    let busy = false, slow = 0;
    const watch = () => {
      if (busy) return; busy = true;
      const d = []; let last = 0;
      const tick = (t) => {
        if (last) d.push(t - last); last = t;
        if (d.length < 24) return requestAnimationFrame(tick);
        busy = false; d.sort((a, b) => a - b);
        slow = d[12] > 26 ? slow + 1 : 0; // yarmidan ko'p kadr 38 fps dan sekin
        if (slow >= 3) { slow = 0; setOn(on - 1); }
      };
      requestAnimationFrame(tick);
    };
    window.addEventListener("scroll", watch, { capture: true, passive: true }); window.addEventListener("touchmove", watch, { passive: true });
    return () => { window.removeEventListener("scroll", watch, { capture: true }); window.removeEventListener("touchmove", watch); };
  }, [on]);
  return on;
}

// yuqori chet ranglari fon rasmining o'zidan olinadi (scripts/3d/osmon.cjs)
const BARS = {
  day: { home: SKY.day, word: SKY.day, find: "#ffffff,#ffffff", flat: "#eeedf1", cell: "#ffffff" },
  night: { home: SKY.night, word: SKY.night, find: "#393856,#393856", flat: "#17171c", cell: "#393856" },
};

// Ekranni chapga yoki o'ngga surib bo'lim almashtirish. Yon bo'lim surish boshlanganda yoniga qo'yiladi va barmoqqa ergashadi.
const TABS = ["search", "saved", "train"];
const EASE = "transform .32s cubic-bezier(.22, 1, .36, 1)";
function useSwipe({ tab, setTab, setPeek, peek, free, screen, bar }) {
  const now = useRef({}); now.current = { tab, free };
  const off = useRef(0), settle = useRef(0);
  // off — barmoq siljishi (px); har bo'lim o'z tartibi bo'yicha yonma-yon turadi
  const place = (x, ease) => {
    off.current = x;
    const at = TABS.indexOf(now.current.tab), n = screen.current;
    n.querySelectorAll(".ph-pane").forEach((p) => { p.style.transition = ease ? EASE : "none"; p.style.transform = `translate3d(calc(${(TABS.indexOf(p.dataset.tab) - at) * 100}% + ${x}px), 0, 0)`; });
    const lens = bar.current.querySelector(".ph-lens");
    lens.style.transition = ease ? "" : "none";
    lens.style.transform = ease || !x ? "" : `translateX(${(at - x / n.clientWidth) * 100}%)`;
  };
  const glide = () => { place(off.current, false); void screen.current.offsetWidth; place(0, true); clearTimeout(settle.current); settle.current = setTimeout(() => { settle.current = 0; setPeek(null); }, 340); };
  useLayoutEffect(() => { if (!free) { clearTimeout(settle.current); settle.current = 0; off.current = 0; bar.current.querySelector(".ph-lens").style.cssText = ""; if (peek) setPeek(null); return; } if (settle.current === -1) glide(); else if (!settle.current) place(off.current, false); }, [tab, peek, free]);
  useEffect(() => {
    const n = screen.current; let t = null, held = null;
    // barmoq tushgan element sahifadan olib tashlansa ham harakat yo'qolmasin: hodisalar o'sha elementning o'zidan tinglanadi
    const hold = (el) => {
      if (held) { held.removeEventListener("touchmove", move); held.removeEventListener("touchend", up); held.removeEventListener("touchcancel", up); }
      held = el;
      if (el) { el.addEventListener("touchmove", move, { passive: true }); el.addEventListener("touchend", up); el.addEventListener("touchcancel", up); }
    };
    const down = (e) => {
      if (!now.current.free || e.touches.length > 1) { if (t && t.on) up(); t = null; return; }
      hold(e.target);
      if (settle.current) { clearTimeout(settle.current); settle.current = 0; place(0, false); }
      const a = e.touches[0]; t = { x: a.clientX, y: a.clientY, px: a.clientX, pt: e.timeStamp, x0: a.clientX, t0: e.timeStamp, v: 0, on: false, side: 0 };
    };
    const move = (e) => {
      if (!t) return;
      const a = e.touches[0], dx = a.clientX - t.x, dy = a.clientY - t.y;
      if (!t.on) { if (Math.hypot(dx, dy) < 10) return; if (Math.abs(dx) < Math.abs(dy) * 1.2) { t = null; return; } t.on = true; t.x = a.clientX; t.px = a.clientX; t.pt = e.timeStamp; return; }
      const dt = e.timeStamp - t.pt; if (dt > 0) { t.v = 0.6 * ((a.clientX - t.px) / dt) + 0.4 * t.v; t.px = a.clientX; t.pt = e.timeStamp; }
      const side = dx < 0 ? 1 : -1, next = TABS[TABS.indexOf(now.current.tab) + side];
      if (side !== t.side) { t.side = side; t.next = next; setPeek(next || null); }
      place(next ? dx : dx * 0.22, false); // chetdagi bo'limdan nariga: rezinkadek qarshilik
    };
    const up = (e) => {
      if (!t || !t.on) { t = null; if (!settle.current) setPeek(null); return; }
      const x = off.current, w = n.clientWidth, held = !e || e.timeStamp - t.pt > 160; // qo'yib yuborishdan oldin to'xtab turgan
      const last = held ? 0 : -t.v * t.side, mean = held ? 0 : (-(t.px - t.x0) * t.side) / Math.max(1, e.timeStamp - t.t0);
      // yarmiga yaqin surilgan yoki tez silkilgan; oxirida orqaga qaytarilgan bo'lsa almashmaydi
      const go = t.next && e && e.type === "touchend" && x * t.side < 0 && last > -0.2 && (Math.abs(x) > w * 0.3 || last > 0.3 || (mean > 0.2 && Math.abs(x) > 20));
      const from = now.current.tab, next = t.next, side = t.side; t = null;
      if (!go) return glide();
      off.current = x + side * w; settle.current = -1; setPeek(from); setTab(next); // silliq davom etadi: useLayoutEffect
    };
    n.addEventListener("touchstart", down, { passive: true });
    return () => { clearTimeout(settle.current); hold(null); n.removeEventListener("touchstart", down); };
  }, []);
}

export default function Phone() {
  const [tab, setTab] = useState("search");
  const [stack, setStack] = useState([]); // ochilgan so'zlar; oxirgisi ekranda
  const [searching, setSearching] = useState(false);
  const [pair, setPair] = useState("en");
  const [theme, setTheme] = useState("day");
  const [user, setUser] = useState({ history: [], saved: [] });
  const [busy, setBusy] = useState(false);
  const [kb, setKb] = useState(false);
  const scroll = useRef(null);
  const seq = useRef(0);
  const page = stack[stack.length - 1];
  const glass = useGlass();
  const bar = useRef(null), lens = useLens(bar);
  const screen = useRef(null), [peek, setPeek] = useState(null); // peek: surilayotganda yonida ko'rinadigan bo'lim
  useSwipe({ tab, setTab, peek, setPeek, free: !page && !searching && !kb, screen, bar });

  useEffect(() => {
    api.status();
    api.user().then((u) => { setUser(u); if (u.prefs) { u.prefs.pair && setPair(u.prefs.pair); u.prefs.theme && setTheme(u.prefs.theme); } });
  }, []);
  // telefonning holat qatori sahifaning yuqori chetini davom ettiradi
  const [low, setLow] = useState(false); // so'z sahifasi pastga aylantirilgan
  const look = page ? (low ? "flat" : "word") : tab === "search" && searching ? "find" : "home";
  useEffect(() => { const b = BARS[theme]; api.bars(look === "flat" ? b.flat + "," + b.flat : b[look], kb && look === "find" ? b.cell : b.flat, theme === "night"); }, [theme, look, kb]);

  const go = useCallback(async (q, opts = {}) => {
    const text = String(q || "").trim();
    if (!text) return;
    let p = opts.pair || (page ? page.pair : pair); const my = ++seq.current;
    if (document.activeElement) document.activeElement.blur();
    setBusy(true);
    let res = await api.lookup(text, p, opts.want);
    // tanlangan lug'atda yo'q bo'lsa, ikkinchisidan ham qaraladi
    if (!found(res)) { const p2 = p === "ru" ? "en" : "ru", r2 = await api.lookup(text, p2); if (found(r2)) { res = r2; p = p2; } }
    if (my !== seq.current) return;
    setBusy(false);
    const y = scroll.current ? scroll.current.scrollTop : 0;
    setStack((s) => [...s.map((x, i) => (i === s.length - 1 ? { ...x, y } : x)), { id: my, q: text, pair: p, res }].slice(-60));
    setSearching(false);
    if (found(res)) api.history({ word: res.word, lang: res.type, pair: p, hint: hintOf(res) }).then(setUser);
  }, [pair, page && page.pair]);

  const back = useCallback(() => { seq.current++; setBusy(false); setStack((s) => s.slice(0, -1).map((x, i, a) => (i === a.length - 1 ? { ...x, seen: true } : x))); }, []);
  const toTab = (t) => { setStack([]); setSearching(false); setPeek(null); setTab(t); };
  const startSearch = () => { setStack([]); setTab("search"); setSearching(true); };
  // orqaga qaytganda o'sha joydan davom etadi
  useLayoutEffect(() => { if (scroll.current) scroll.current.scrollTop = page && page.seen ? page.y || 0 : 0; }, [page && page.id, tab]);

  // tizimning "orqaga" tugmasi: true — ilova o'zi hal qildi
  useEffect(() => {
    window.ooqiBack = () => {
      if (stack.length) { back(); return true; }
      if (searching) { setSearching(false); return true; }
      if (tab !== "search") { setTab("search"); return true; }
      return false;
    };
  }, [stack, searching, tab, back]);
  // boshqa ilovadan yuborilgan so'z
  useEffect(() => { window.ooqiOpen = (t) => go(t, { pair: /[а-яё]/i.test(t) ? "ru" : "en" }); }, [go]);
  useEffect(() => { const t = api.pending(); if (t) window.ooqiOpen(t); }, []);
  // klaviatura ochiq paytda pastki bo'limlar joy egallamasin
  useEffect(() => {
    let full = window.innerHeight, w = window.innerWidth;
    const r = () => { if (Math.abs(window.innerWidth - w) > 50) { w = window.innerWidth; full = window.innerHeight; } full = Math.max(full, window.innerHeight); setKb(window.innerHeight < full - 140); };
    window.addEventListener("resize", r);
    return () => window.removeEventListener("resize", r);
  }, []);

  const changePair = (p) => { setPair(p); api.setPref({ pair: p }); };
  const flipTheme = () => { const t = theme === "day" ? "night" : "day"; setTheme(t); api.setPref({ theme: t }); };
  const toggle = async (item) => setUser(await api.toggleSaved(item));

  return (
    <div className={"oq ph oq-" + theme + (kb ? " ph-kb" : "") + (glass ? "" : " ph-solid") + (glass === 2 && lens ? " ph-lq" : "")}>
      <div className="ph-screen" ref={screen}><i className={"ph-wash" + (look === "flat" || look === "find" ? " off" : "")} />
      {page
        ? <WordScreen key={page.id} page={page} from={stack.length > 1 ? stack[stack.length - 2].res.word : tab === "saved" ? "Saqlangan" : "Lug'at"} {...{ back, startSearch, user, toggle, go, scroll, setLow }} />
        : TABS.filter((k) => k === tab || k === peek).map((k) => { const at = k === tab ? scroll : null; return (
          <div key={k} data-tab={k} className="ph-pane" aria-hidden={k !== tab || undefined}>
            {k === "search" ? <SearchScreen {...{ pair, changePair, user, go, busy, searching, setSearching, theme, flipTheme }} scroll={at} onClear={async () => setUser(await api.clearHistory())} />
              : k === "saved" ? <SavedScreen {...{ user, go, toggle, startSearch }} scroll={at} />
              : <TrainScreen scroll={at} />}
          </div>); })}
      </div>
      <div className="ph-mist" />
      {lens && <svg width="0" height="0" className="ph-optic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: lens }} />}
      <nav ref={bar} className={"ph-tabs at-" + tab} aria-label="Bo'limlar"><i className="ph-lens" />
        {[["search", "Lug'at"], ["saved", "Saqlangan"], ["train", "Mashqlar"]].map(([k, label]) => (
          <button key={k} className={tab === k ? "on" : ""} aria-current={tab === k ? "page" : undefined} onClick={() => toTab(k)}>
            <TabIcon k={k} on={tab === k} /><span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

// ---- Lug'at bo'limi ----
function SearchScreen({ pair, changePair, user, go, busy, searching, setSearching, scroll, theme, flipTheme, onClear }) {
  const [v, setV] = useState("");
  const [sug, setSug] = useState([]);
  const [wod, setWod] = useState(null);
  const inp = useRef(null), seq = useRef(0);
  useEffect(() => { api.wod().then(setWod); }, []);
  useEffect(() => { if (searching) inp.current.focus(); else { seq.current++; setV(""); setSug([]); inp.current.blur(); } }, [searching]);
  const load = async (t, p = pair) => { const my = ++seq.current; if (!t.trim()) return setSug([]); const s = await api.suggest(t, p, 12); if (my === seq.current) setSug(s); };
  const type = (t) => { setV(t); load(t); };
  const Row = ({ h, uz }) => (
    <button className="ph-row" onMouseDown={(e) => e.preventDefault()} onClick={() => open(go, { ...h, pair: h.pair || pair })}>
      <span className="ph-row-w">{h.word}</span><span className="ph-row-v">{uz}</span>{h.level && !h.kind ? <Kuch l={h.level} /> : null}
    </button>
  );
  return (
    <main className={"ph-main" + (searching ? " ph-find" : "")} ref={scroll}>
      {!searching && <header className="ph-large"><span className="ph-brand"><OoqiLogo size={30} /></span><button className="ph-ib" onClick={flipTheme} aria-label={theme === "day" ? "Tungi rejim" : "Kunduzgi rejim"}><Svg d={theme === "day" ? I.moon : I.sun} size={23} /></button></header>}
      {!searching && <h1 className="ph-hello"><span>Bugun</span><br />qaysi so'zni<br />o'rganamiz?</h1>}
      <div className="ph-sticky">
        <div className="ph-searchrow">
          <label className="ph-search">
            <Svg d={I.search} size={19} />
            <input ref={inp} value={v} placeholder={pair === "ru" ? "Ruscha yoki o'zbekcha" : "Inglizcha yoki o'zbekcha"} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" enterKeyHint="search" aria-label="Qidiruv"
              onFocus={() => setSearching(true)} onChange={(e) => { setSearching(true); type(e.target.value); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); go(v, { pair }); } }} />
            {busy ? <i className="oq-spin" /> : v && <button className="ph-x" onMouseDown={(e) => e.preventDefault()} onClick={() => { type(""); inp.current.focus(); }} aria-label="Tozalash"><i><Svg d="M7.500 7.500l9 9M16.500 7.500l-9 9" size={14} /></i></button>}
          </label>
          {searching && <button className="ph-text" onClick={() => setSearching(false)}>Bekor</button>}
        </div>
        <div className="ph-seg" role="tablist" aria-label="Til juftligi" onMouseDown={(e) => e.preventDefault()}>
          {[["en", "Inglizcha"], ["ru", "Ruscha"]].map(([p, t]) => <button key={p} role="tab" aria-selected={pair === p} className={pair === p ? "on" : ""} onClick={() => { changePair(p); load(v, p); }}>{t}</button>)}
        </div>
      </div>

      {searching ? (
        v.trim() ? <div className="ph-plain">{sug.map((s) => <Row key={s.lang + s.word} h={s} uz={s.uz || (s.kind === "pv" ? "frazali fe'l" : s.kind === "id" ? "ibora" : s.lang === "uz" ? "o'zbekcha" : "")} />)}</div>
          : user.history.length > 0 && <div className="ph-plain">{user.history.slice(0, 12).map((h) => <Row key={h.lang + h.word} h={h} uz={h.hint} />)}</div>
      ) : (
        <>
          {wod && (
            <section className="ph-sec">
              <div className="ph-card"><div className="ph-card-t"><span>Kunning so'zi</span><button className="ph-round" onClick={() => speak(wod.word, "en-GB")} aria-label="Eshitish"><Svg d={I.say} size={21} /></button></div><button className="ph-card-w" onClick={() => go(wod.word, { pair: "en" })}><BigWord>{wod.word}</BigWord></button></div>
              <button className="ph-under" onClick={() => go(wod.word, { pair: "en" })}><b>{(wod.uz || []).slice(0, 3).join(", ")}</b><span>{wod.gloss}</span></button>
            </section>
          )}
          {user.history.length > 0 && (
            <section className="ph-sec">
              <div className="ph-sec-h"><h2>Oxirgi qidiruvlar</h2><button className="ph-text" onClick={onClear}>Tozalash</button></div>
              <div className="ph-pills">{user.history.slice(0, 12).map((h) => <button key={h.lang + h.word} onClick={() => open(go, h)}>{h.word}</button>)}</div>
            </section>
          )}
        </>
      )}
    </main>
  );
}

// ---- Saqlangan ----
function SavedScreen({ user, go, toggle, scroll, startSearch }) {
  const [edit, setEdit] = useState(false);
  const list = user.saved;
  return (
    <main className="ph-main" ref={scroll}>
      <header className="ph-large"><h1>Saqlangan</h1>{list.length > 0 && <button className="ph-text" onClick={() => setEdit(!edit)}>{edit ? "Tayyor" : "Tahrirlash"}</button>}</header>
      {list.length === 0 ? <Empty art={markArt} still={markStill} title="Birinchi so'zni ilib qo'ying" text="So'z sahifasining tepasidagi xatcho'pni bosing. Yoqqan so'zlaringiz shu yerda yig'iladi."><button className="ph-cta" onClick={startSearch}>So'z qidirish</button></Empty> : (
        <div className="ph-group">
          {list.map((h) => (
            <div key={h.lang + h.word} className="ph-edit">
              {edit && <button className="ph-del" onClick={() => toggle(h)} aria-label={h.word + " — olib tashlash"}><i /></button>}
              <button className="ph-row two" onClick={() => !edit && open(go, h)}><span className="ph-row-t"><b>{h.word}</b><small>{h.hint}</small></span>{!edit && <Chevron />}</button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

function TrainScreen({ scroll }) {
  return (
    <main className="ph-main" ref={scroll}>
      <header className="ph-large"><h1>Mashqlar</h1></header>
      <Empty art={stairArt} still={stairStill} tag="Tez orada" title="Har kuni bir zina yuqoriga" text="Kartochkalar, grammatika, gapirish va olimpiada mashqlari shu yerda bo'ladi. Hozir saqlagan so'zlaringiz keyin mashqqa aylanadi." />
    </main>
  );
}
// 3D rasm: tegilsa sakraydi; harakat o'chirilgan telefonda qimirlamaydi
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function Art({ art, still }) {
  const el = useRef(null);
  const hop = () => { const n = el.current; n.classList.remove("hop"); void n.offsetWidth; n.classList.add("hop"); };
  return <div className="ph-art" ref={el} onClick={hop}><img src={calm ? still : art} alt="" width="300" height="300" /></div>;
}
const Empty = ({ art, still, tag, title, text, children }) => <div className="ph-empty"><Art art={art} still={still} />{tag && <span className="ph-tag">{tag}</span>}<h2>{title}</h2><p>{text}</p>{children}</div>;

// ---- So'z sahifasi ----
function WordScreen({ page, from, back, startSearch, user, toggle, go, scroll, setLow }) {
  const { res } = page;
  const [small, setSmall] = useState(false); // katta so'z yuqoriga chiqib ketsa, nomi panelda ko'rinadi
  useEffect(() => { setLow(small); return () => setLow(false); }, [small]);
  const real = found(res);
  const item = { word: res.word, lang: res.type, pair: page.pair, hint: real ? hintOf(res) : "" };
  const on = user.saved.some((x) => same(x, item));
  const ctx = { go, pair: page.pair, isSaved: () => on, toggleSaved: toggle };
  return (
    <>
      <header className={"ph-nav" + (small ? " line" : "")}>
        <button className="ph-back" onClick={back} aria-label={"Orqaga: " + from}><Svg d={I.back} size={24} /></button>
        <b className={small ? "on" : ""}>{res.word}</b>
        <div>
          <button className="ph-ib tint" onClick={startSearch} aria-label="Yangi qidiruv"><Svg d={I.search} size={23} /></button>
          {real && <button className="ph-ib tint" onClick={() => toggle(item)} aria-pressed={on} aria-label={on ? "Saqlanganlardan olib tashlash" : "Saqlash"}><Mark on={on} /></button>}
        </div>
      </header>
      <main className={"ph-main ph-word" + (page.seen ? "" : " ph-push")} ref={scroll} onScroll={(e) => setSmall(e.currentTarget.scrollTop > 46)}>
        {res.type === "en" && <EnPhone res={res} go={go} />}
        {res.type === "uz" && <UzPage res={res} ctx={ctx} />}
        {res.type === "ru" && <RuPage res={res} ctx={ctx} />}
        {!real && <NotFound res={res} pair={page.pair} go={go} />}
      </main>
    </>
  );
}

function NotFound({ res, pair, go }) {
  const other = pair === "ru" ? "en" : "ru";
  return (
    <>
      <h1 className="ph-hw">{res.word}</h1>
      <p className="ph-sub">Bu so'z topilmadi.{res.suggestions && res.suggestions.length > 0 ? " Balki shulardan biridir:" : " Yozilishini tekshiring."}</p>
      {!(res.suggestions && res.suggestions.length) && <Art art={seekArt} still={seekStill} />}
      {res.suggestions && res.suggestions.length > 0 && <div className="ph-group">{res.suggestions.map((s) => <button key={s.lang + s.word} className="ph-row" onClick={() => go(s.word, { pair, want: s.lang })}><span className="ph-row-w">{s.word}</span><span className="ph-row-v" /><Chevron /></button>)}</div>}
      <div className="ph-group"><button className="ph-row link" onClick={() => go(res.word, { pair: other })}>{other === "ru" ? "Ruscha" : "Inglizcha"} lug'atdan qidirish</button></div>
    </>
  );
}

const ofForm = (t) => { const k = formTag(t); return /shakli$/.test(k) ? k : /shakl/.test(k) ? k.replace("shakl", "shakli") : /daraja$/.test(k) ? k + "si" : k + " shakli"; };

function EnPhone({ res, go }) {
  const entries = useMemo(() => mergePos(res.entries), [res]);
  const [tab, setTab] = useState(0);
  const e = entries[tab], head = entries[0];
  // tarjima so'z turkumi bo'yicha ajratiladi: fe'l bilan ot aralashmaydi
  const uz = useMemo(() => {
    const seen = new Set(), out = [];
    for (const x of entries) { const l = firstUz(x.data).filter((w) => !seen.has(w)); l.forEach((w) => seen.add(w)); if (l.length && out.length < 4) out.push({ pos: x.pos, l }); }
    return out;
  }, [entries]);
  const ipa = (entries.find((x) => x.data.ipa) || { data: {} }).data.ipa || {};
  const easy = [...new Map(entries.flatMap((x) => x.data.easy || []).map((u) => [u.w, u])).values()];
  const up = useMemo(() => upRows(entries, head.level), [entries]);
  const tx = useMemo(() => { const x = entries.find((y) => y.data.tx); return x ? [...x.data.tx].sort((p, q) => !!q.uz - !!p.uz) : []; }, [entries]);
  const forms = useMemo(() => { const seen = new Set(), known = entries.filter((x) => firstUz(x.data).length); return (known.length ? known : [head]).flatMap((x) => cleanForms(res.word, x.pos, x.data.fm)).filter((r) => !seen.has(r.f) && seen.add(r.f)); }, [entries]);
  const top = head.rank > 0 && head.rank <= 3000 && !/\s/.test(res.word) ? Math.ceil(head.rank / 1000) * 1000 : 0;
  const fact = head.kind === "pv" ? "frazali fe'l" : head.kind === "id" ? "ibora" : top ? `eng kerakli ${top} so'zdan` : "";
  const sound = (lang, label) => <button className="ph-say ph-round" onClick={() => speak(res.word, lang)} aria-label={label + " talaffuzini eshitish"}><Svg d={I.say} size={20} />{label}</button>;
  const parts = [
    up.rows.length > 0 && ["kuch", up.strong ? "Muqobil" : "Kuchliroq", up.rows.reduce((n, r) => n + r.ups.length, 0)],
    tx.length > 0 && ["misol", "Misollar", tx.length],
    ["mano", "Ma'nolari", entries.reduce((n, x) => n + x.data.s.filter(okSense).length, 0)],
    forms.length > 0 && ["shakl", "Shakllari", forms.length],
    (res.pv.length > 0 || res.idioms.length > 0) && ["ibora", "Iboralar", res.pv.filter(okItem).length + res.idioms.filter(okItem).length],
  ].filter(Boolean);
  return (
    <>
      <div className="ph-card">
        <div className="ph-card-t"><span>{ipa.uk || ipa.us || POS[head.pos] || head.pos}</span><div>{sound("en-GB", "UK")}{sound("en-US", "US")}</div></div>
        <BigWord>{res.word}</BigWord>
        {(head.level || fact) && <p className="ph-facts"><Kuch l={head.level} /><span>{[LEVEL_INFO[head.level], fact].filter(Boolean).join(" · ")}</span></p>}
      </div>
      <div className={"ph-under" + (uz.length > 2 ? " many" : "")}>
        {uz.length === 0 && <b>Tarjimasi hali yo'q</b>}
        {uz.map(({ pos, l }) => (
          <div key={pos} className="ph-tr">
            <b onClick={() => go(l[0], { pair: "en", want: "uz" })}>{l[0]}</b><small>{POS[pos] || pos}</small>
            {l.length > 1 && <p>{l.slice(1).map((w, i) => <React.Fragment key={w}>{i > 0 && ", "}<span onClick={() => go(w, { pair: "en", want: "uz" })}>{w}</span></React.Fragment>)}</p>}
          </div>
        ))}
      </div>

      {(res.via || res.altOf || (res.formOf || []).length > 0 || res.alsoUz) && (
        <div className="ph-group ph-notes">
          {res.via && <p><b>{res.via.form}</b> — “{res.word}” so'zining {ofForm(res.via.tags)}</p>}
          {res.altOf && <p><b>{res.altOf.form}</b> — “{res.altOf.lemma}” so'zining boshqa yozilishi</p>}
          {(res.formOf || []).map((f) => <button key={f.lemma} className="ph-row two" onClick={() => go(f.lemma)}><span className="ph-row-t"><b>{f.lemma}</b><small>“{res.word}” uning {/past/.test(f.tags) ? "o'tgan zamon" : formTag(f.tags).replace(/ shakli$/, "")} shakli ham</small></span><Chevron /></button>)}
          {res.alsoUz && <button className="ph-row two" onClick={() => go(res.alsoUz, { pair: "en", want: "uz" })}><span className="ph-row-t"><b>{res.alsoUz}</b><small>O'zbekcha so'z sifatida ham bor</small></span><Chevron /></button>}
        </div>
      )}

      {parts.length > 1 && <Jump parts={parts} />}

      <Stronger rows={up.rows} strong={up.strong} go={go} />
      {easy.length > 0 && <section className="ph-sec"><h2>Oddiyroq so'z</h2><div className="ph-group">{easy.map((u) => <WordRow key={u.w} u={u} go={go} />)}</div></section>}

      {tx.length > 0 && <Examples list={tx} word={res.word} go={go} fm={head.data.fm} />}

      <section className="ph-sec" id="p-mano">
        <h2>Ma'nolari</h2>
        {entries.length > 1 && <div className={"ph-seg" + (entries.length > 4 ? " many" : "")} role="tablist">{entries.map((x, i) => <button key={x.id} role="tab" aria-selected={i === tab} className={i === tab ? "on" : ""} onClick={() => setTab(i)}>{POS[x.pos] || x.pos}</button>)}</div>}
        <Senses e={e} go={go} word={res.word} hideUp={entries.some((x) => x.data.cup)} limit={4} exs={1} />
      </section>

      {forms.length > 0 && <section className="ph-sec" id="p-shakl"><h2>Shakllari</h2><div className="ph-group">{forms.map((r) => <div key={r.f + r.t} className="ph-row ph-form"><small>{r.t}</small><b>{r.f}</b></div>)}</div></section>}
      {res.family.length > 0 && <Section title="So'z oilasi"><div className="ph-group">{res.family.map((f) => <WordRow key={f.word} u={{ w: f.word, l: f.level }} note={POS[f.pos] || f.pos} go={go} />)}</div></Section>}
      <div id="p-ibora">
        {res.pv.length > 0 && <MultiList title="Frazali fe'llar" items={res.pv} go={go} />}
        {res.idioms.length > 0 && <MultiList title="Iboralar" items={res.idioms} go={go} />}
      </div>
      <RuBlock e={e} go={go} />
    </>
  );
}

// Sahifa ichidagi yo'l ko'rsatkich: nima borligini ko'rsatadi, bosilsa o'sha joyga olib boradi
const J = {
  kuch: "M4 20h4v-5h4v-5h4V5h4", // zinapoya
  misol: "M20 11.500a7.500 7.500 0 0 1-11 6.600L4.500 19.500l1.300-4.300A7.500 7.500 0 1 1 20 11.500Z",
  mano: "M12 6.500C10 5 7 4.700 4 5v13c3-.3 6 0 8 1.500 2-1.500 5-1.800 8-1.500V5c-3-.3-6 0-8 1.500ZM12 6.500v13",
  shakl: "M4.500 8.500h12l-3-3M19.500 15.500h-12l3 3",
  ibora: "M9.500 14.500l5-5M8 11l-2.200 2.200a3.500 3.500 0 0 0 5 5L13 16M16 13l2.200-2.200a3.500 3.500 0 0 0-5-5L11 8",
};
const SLIM = 74; // tepaga yopishgandagi balandligi (mobile.css bilan bir xil)
function Jump({ parts }) {
  const el = useRef(null), hold = useRef(0);
  const [at, setAt] = useState(parts[0][0]);
  const [stuck, setStuck] = useState(false);
  const key = parts.map((p) => p[0]).join();
  useEffect(() => {
    const main = el.current.closest(".ph-main");
    const on = () => {
      const box = main.getBoundingClientRect().top;
      setStuck(el.current.getBoundingClientRect().top - box < 2 && main.scrollTop > 0);
      // bosilgan bo'limga yetib borguncha belgi sakramaydi: har siljish kutishni uzaytiradi
      if (Date.now() < hold.current) { hold.current = Date.now() + 250; return; }
      let cur = parts[0][0];
      for (const [id] of parts) { const n = document.getElementById("p-" + id); if (n && n.getBoundingClientRect().top - box < SLIM + 80) cur = id; }
      if (main.scrollTop > 0 && main.scrollTop + main.clientHeight >= main.scrollHeight - 4) cur = parts[parts.length - 1][0];
      setAt(cur);
    };
    main.addEventListener("scroll", on, { passive: true });
    return () => main.removeEventListener("scroll", on);
  }, [key]);
  const jump = (id) => {
    const main = el.current.closest(".ph-main"), n = document.getElementById("p-" + id);
    hold.current = Date.now() + 500; setAt(id);
    main.scrollTo({ top: main.scrollTop + n.getBoundingClientRect().top - main.getBoundingClientRect().top - SLIM - 14, behavior: "smooth" });
  };
  return <nav ref={el} className={"ph-jump" + (stuck ? " stuck" : "")} aria-label="Sahifa bo'limlari">{parts.map(([id, t, n]) => <button key={id} className={at === id ? "on" : ""} aria-label={t} aria-current={at === id || undefined} onClick={() => jump(id)}><Svg d={J[id]} size={21} /><b>{t}</b><small>{n}</small></button>)}</nav>;
}

function Examples({ list, word, go, fm }) {
  const [all, setAll] = useState(false);
  const forms = [word.toLowerCase(), ...(fm || []).map((f) => String(f.f).toLowerCase())];
  return (
    <section className="ph-sec" id="p-misol">
      <h2>Misollar</h2>
      <div className="ph-group">{(all ? list : list.slice(0, 3)).map((x, k) => <div key={k} className="ph-ex"><p><Words text={x.en} go={go} mark={word} forms={forms} /></p><small>{x.uz || x.ru}</small></div>)}
        {list.length > 3 && <button className="oq-more" onClick={() => setAll(!all)}>{all ? "Kamroq ko'rsatish" : `Yana ${list.length - 3} ta misol`}</button>}</div>
    </section>
  );
}

const WordRow = ({ u, note, go }) => <button className="ph-row" onClick={() => go(u.w)}><span className="ph-row-w">{u.w}</span><span className="ph-row-v">{note}</span><Kuch l={u.l} /></button>;

// Eng kerakli bo'lim: har ma'no uchun alohida ro'yxat, so'zlar darajasi bilan
// misol qaysi so'zga tegishli bo'lsa, o'sha kartada turadi ("ponder" → "She pondered…")
const exampleAt = (r) => { const t = " " + String(r.ex || "").toLowerCase(); const i = r.ups.findIndex((u) => t.includes(" " + u.w.toLowerCase().replace(/(e|y)$/, ""))); return i < 0 ? r.ups.length - 1 : i; };
// Kartani bossa joyida ochiladi (misol, tarjima); so'z sahifasiga ichidagi tugma olib kiradi
function Climb({ r, go }) {
  const [open, setOpen] = useState(() => exampleAt(r));
  const names = r.ups.map((x) => x.w.toLowerCase());
  return (
    <div className="ph-climb">{r.ups.map((u, i) => {
      const far = Math.min(r.ups.length - 1 - i, 4), on = open === i;
      const x = u.x || (r.ex && i === exampleAt(r) ? [r.ex] : null);
      return (
        <div key={u.w} className={"ph-step" + (far ? "" : " top") + (on ? " open" : "") + " f" + far}>
          <button className="ph-step-b" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)}><span>{u.w}</span><Kuch l={u.l} /><Down /></button>
          <div className="ph-fold"><div><StepBody u={u} x={x} on={on} names={names} go={go} /></div></div>
        </div>
      );
    })}</div>
  );
}
const Down = () => <svg className="ph-down" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
function StepBody({ u, x, on, names, go }) {
  const [uz, setUz] = useState(null);
  // misoli yo'q so'zda hech bo'lmasa o'zbekchasi chiqadi
  useEffect(() => { if (on && !x && !u.nx && uz === null) api.brief(u.w).then((b) => setUz((b && b.uz) || "")).catch(() => setUz("")); }, [on]);
  return (
    <div className="ph-in">
      {x && <p><Words text={x[0]} go={go} mark={u.w} forms={names} /></p>}
      {x && x[1] && <small>{x[1]}</small>}
      {!x && uz && <p>Asosiy ma'nosi: {uz}</p>}
      <div className="ph-in-a">
        <button onClick={() => speak(u.w, "en-GB")} aria-label={u.w + " talaffuzi"}><Svg d={I.say} size={18} />Eshitish</button>
        {!u.nx && <button className="go" onClick={() => go(u.w)}>So'zni ochish<Down /></button>}
      </div>
    </div>
  );
}
function Stronger({ rows: list, strong, go }) {
  const [all, setAll] = useState(false);
  // darajasi noma'lum so'z orqada turadi: oldingi karta — aniq eng kuchlisi
  const rows = useMemo(() => list.map((r) => ({ ...r, ups: [...r.ups].sort((a, b) => LV.indexOf(a.l) - LV.indexOf(b.l)) })), [list]);
  if (!rows.length) return null;
  const shown = all ? rows : rows.slice(0, 3);
  return (
    <section className="ph-sec" id="p-kuch">
      <h2>{strong ? "Muqobil so'zlar" : "Kuchliroq so'zlar"}</h2>
      <p className="ph-lead">{strong ? "Shu darajaga yaqin boshqa so'zlar" : "Oddiydan kuchliga qarab terilgan"}</p>
      {shown.map((r) => (
        <div key={r.key} className="ph-up">
          <h3>{r.uz || r.g}</h3>
          <Climb r={r} go={go} />
        </div>
      ))}
      {rows.length > 3 && <button className="ph-text wide" onClick={() => setAll(!all)}>{all ? "Kamroq ko'rsatish" : `Yana ${rows.length - 3} ta ma'no`}</button>}
    </section>
  );
}
