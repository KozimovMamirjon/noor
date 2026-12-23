// ooqi — internetsiz lug'at. Bosh ekran: qidiruv, til juftligi, so'z sahifasi.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppIcon } from "../brand.jsx";
import { WinControls, onTitleDbl } from "../ui/WinControls.jsx";
import { useToast } from "../ui/toast.jsx";
import { POS, TAGS, HIDE_TAGS, LEVEL_INFO, formTag } from "./labels.js";
import { cleanForms } from "./forms.js";
import "./ooqi.css";

const api = window.nur.ooqi;
const MOBILE = !!window.nur.mobile; // telefonda bu bo'laklarni mobile/Phone.jsx ishlatadi

export default function Ooqi() {
  const [pair, setPair] = useState("en");
  const [theme, setTheme] = useState("day");
  const [user, setUser] = useState({ history: [], saved: [] });
  const [status, setStatus] = useState(null);
  const [page, setPage] = useState({ kind: "home" }); // home | result | saved
  const [stack, setStack] = useState([]); // orqaga qaytish uchun
  const [fwd, setFwd] = useState([]);
  const [busy, setBusy] = useState(false);
  const searchRef = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    api.status().then(setStatus);
    api.user().then((u) => {
      setUser(u);
      if (u.prefs) { u.prefs.pair && setPair(u.prefs.pair); u.prefs.theme && setTheme(u.prefs.theme); }
    });
  }, []);

  const go = useCallback(async (q, opts = {}) => {
    const text = String(q || "").trim();
    if (!text) return;
    const p = opts.pair || pair;
    if (opts.pair && opts.pair !== pair) setPair(opts.pair);
    setBusy(true);
    const res = await api.lookup(text, p, opts.want);
    setBusy(false);
    setStack((s) => (opts.replace ? s : [...s, page].slice(-60)));
    if (!opts.keepFwd) setFwd([]);
    setPage({ kind: "result", q: text, pair: p, res });
    searchRef.current && searchRef.current.set(res.word && res.type !== "none" ? res.word : text);
    if (res.type === "en" || res.type === "uz" || res.type === "ru") {
      api.history({ word: res.word, lang: res.type, pair: p, hint: hintOf(res) }).then(setUser);
    }
    scrollRef.current && (scrollRef.current.scrollTop = 0);
  }, [pair, page]);

  const back = useCallback(() => {
    setStack((s) => {
      if (!s.length) return s;
      const prev = s[s.length - 1];
      setFwd((f) => [page, ...f]);
      setPage(prev);
      searchRef.current && searchRef.current.set(prev.kind === "result" ? (prev.res.word || prev.q) : "");
      return s.slice(0, -1);
    });
  }, [page]);
  const forward = useCallback(() => {
    setFwd((f) => {
      if (!f.length) return f;
      const next = f[0];
      setStack((s) => [...s, page]);
      setPage(next);
      searchRef.current && searchRef.current.set(next.kind === "result" ? (next.res.word || next.q) : "");
      return f.slice(1);
    });
  }, [page]);
  const home = () => { setStack((s) => [...s, page]); setPage({ kind: "home" }); searchRef.current && searchRef.current.set(""); searchRef.current && searchRef.current.focus(); };

  const changePair = (p) => {
    setPair(p);
    api.setPref({ pair: p });
    if (page.kind === "result") go(page.q, { pair: p, replace: true });
    searchRef.current && searchRef.current.focus();
  };
  const changeTheme = () => { const t = theme === "day" ? "night" : "day"; setTheme(t); api.setPref({ theme: t }); };
  const toggleSaved = async (item) => setUser(await api.toggleSaved(item));
  const isSaved = (word, lang) => user.saved.some((x) => x.word.toLowerCase() === String(word).toLowerCase() && x.lang === lang);

  // Klaviatura: istalgan joyda yozishni boshlasa — qidiruvga; Alt+← orqaga
  useEffect(() => {
    const k = (e) => {
      if (e.altKey && e.key === "ArrowLeft") { e.preventDefault(); back(); return; }
      if (e.altKey && e.key === "ArrowRight") { e.preventDefault(); forward(); return; }
      if (e.key === "Escape" && document.activeElement !== searchRef.current?.el()) { home(); return; }
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length === 1 && /\S/.test(e.key)) searchRef.current && searchRef.current.focusWith(e.key, e);
      if (e.key === "/") { e.preventDefault(); searchRef.current && searchRef.current.focus(); }
    };
    window.addEventListener("keydown", k);
    const m = (e) => { if (e.button === 3) back(); if (e.button === 4) forward(); };
    window.addEventListener("mouseup", m);
    return () => { window.removeEventListener("keydown", k); window.removeEventListener("mouseup", m); };
  }, [back, forward]);

  const ctx = { go, pair, isSaved, toggleSaved };

  return (
    <div className={"oq oq-" + theme}>
      <div className="oq-winbar" onDoubleClick={onTitleDbl}>
        <span className="oq-winbar-t">ooqi</span>
        <WinControls />
      </div>
      <header className="oq-top">
        <div className="oq-nav no-drag">
          <button className="oq-ib" onClick={back} disabled={!stack.length} title="Orqaga (Alt+←)" aria-label="Orqaga"><Svg d="M15 6l-6 6 6 6" size={18} /></button>
          <button className="oq-ib" onClick={forward} disabled={!fwd.length} title="Oldinga (Alt+→)" aria-label="Oldinga"><Svg d="M9 6l6 6-6 6" /></button>
        </div>
        <button className="oq-brand no-drag" onClick={home} title="Bosh sahifa">
          <AppIcon app="ooqi" size={26} />
          <span>ooqi</span>
        </button>
        <SearchBox ref={searchRef} pair={pair} onGo={(q, p, want) => go(q, { pair: p, want })} busy={busy} />
        <PairSwitch pair={pair} onChange={changePair} />
        <div className="oq-actions no-drag">
          <button className={"oq-ib" + (page.kind === "saved" ? " on" : "")} onClick={() => { setStack((s) => [...s, page]); setPage({ kind: "saved" }); }} title="Saqlangan so'zlar" aria-label="Saqlangan so'zlar">
            <Svg d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.8L6 20V5.5a1 1 0 0 1 1-1Z" />
            {user.saved.length > 0 && <i className="oq-badge">{user.saved.length}</i>}
          </button>
          <button className="oq-ib" onClick={changeTheme} title={theme === "day" ? "Tungi rejim" : "Kunduzgi rejim"} aria-label="Rejimni almashtirish">
            {theme === "day" ? <Svg d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /> : <Svg d="M12 4v1.5M12 18.5V20M4 12h1.5M18.5 12H20M6.3 6.3l1 1M16.7 16.7l1 1M6.3 17.7l1-1M16.7 7.3l1-1M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />}
          </button>
          <button className="oq-train" onClick={() => setPage({ kind: "train" })} title="Mashg'ulotlar — alohida oyna">
            <Svg d="M4.5 18.5V9M9.5 18.5V5.5M14.5 18.5v-6M19.5 18.5V8" /> Mashg'ulotlar
          </button>
        </div>
      </header>

      <main className="oq-main" ref={scrollRef}>
        <div className="oq-page">
          {status && !status.ok && <NoDb status={status} />}
          {status && status.ok && page.kind === "home" && <Home user={user} ctx={ctx} onClear={async () => setUser(await api.clearHistory())} />}
          {page.kind === "saved" && <Saved user={user} ctx={ctx} />}
          {page.kind === "train" && <Train />}
          {page.kind === "result" && <Result res={page.res} q={page.q} ctx={ctx} />}
        </div>
      </main>
    </div>
  );
}

function hintOf(res) {
  if (res.type === "en") { const e = res.entries[0]; const uz = firstUz(e.data); return uz.length ? uz.slice(0, 2).join(", ") : e.data.s[0].g.slice(0, 60); }
  if (res.type === "uz") return (res.en || []).slice(0, 2).map((x) => x.word).join(", ") || (res.ru || []).slice(0, 2).map((x) => x.word).join(", ");
  if (res.type === "ru") { const s = res.entries[0] && res.entries[0].data.s[0]; return s ? s.uz.split(/[;(]/)[0] : ""; }
  return "";
}
function firstUz(d) {
  // tartib: tahrirlangan (ed) → to'g'ridan-to'g'ri → qolgan; ruscha orqali olingani (via) tahrirlangani bo'lsa ko'rsatilmaydi
  const all = [];
  for (const k of Object.keys(d.uzS || {}).sort((a, b) => a - b)) all.push(...d.uzS[k]);
  all.push(...(d.uzT || []));
  const ed = all.some((t) => t.ed);
  const rank = (t) => (t.ed ? 0 : t.via ? 2 : 1);
  const list = all.filter((t) => !CYR.test(t.w) && !(ed && t.via));
  return [...new Set(list.map((t, i) => [rank(t), i, t.w]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]))].slice(0, 4);
}

const CYR = /[А-Яа-яЁё]/;
// bola uchun lug'at: belgilanmagan bo'lsa ham kattalarga oid ma'nolarni yashiramiz
const ADULT = /\b(penis|breast|sexual|sex|sexually|genital|vagina|testic|erection|orgasm|masturbat|prostitut|nude|naked|copulat|intercourse|condom|porn|homosexual|lesbian|buttocks|anus|semen|ejaculat|well-endowed|big-breasted|bastard|acab|whore|slut|drunk|shit|fuck|piss|crap|cunt|faeces|feces|excrement|defecat|fart)/i;
const adult = (s) => ADULT.test((s.g || "") + " " + (s.h || ""));

function Svg({ d, size = 18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
}

// ---- Qidiruv maydoni: yozayotganda takliflar, ↑↓ tanlash, Enter ----
const SearchBox = React.forwardRef(function SearchBox({ pair, onGo, busy }, ref) {
  const [v, setV] = useState("");
  const [sug, setSug] = useState([]);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const inp = useRef(null);
  const seq = useRef(0);
  React.useImperativeHandle(ref, () => ({
    set: (t) => { seq.current++; setV(t); setOpen(false); },
    focus: () => { inp.current.focus(); inp.current.select(); },
    focusWith: (ch, e) => { e.preventDefault(); inp.current.focus(); setV(ch); fetchSug(ch); },
    el: () => inp.current,
  }));
  const fetchSug = async (t) => {
    const my = ++seq.current;
    if (!t.trim()) { setSug([]); return; }
    const s = await api.suggest(t, pair);
    if (my === seq.current) { setSug(s); setOpen(true); setHi(-1); }
  };
  useEffect(() => { inp.current && inp.current.focus(); }, []);
  const submit = (w, want) => { const q = w ?? v; setOpen(false); if (q.trim()) onGo(q, pair, want); };
  const key = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setHi((h) => Math.min(sug.length - 1, h + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(-1, h - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); if (hi >= 0 && sug[hi]) submit(sug[hi].word, sug[hi].lang); else submit(); }
    else if (e.key === "Escape") { if (open) { e.stopPropagation(); setOpen(false); } else { setV(""); } }
  };
  const ph = pair === "ru" ? "Ruscha yoki o'zbekcha so'z yozing…" : "Inglizcha yoki o'zbekcha so'z yozing…";
  return (
    <div className="oq-search no-drag">
      <Svg d="M11 4.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM20 20l-4.2-4.2" />
      <input
        ref={inp}
        value={v}
        placeholder={ph}
        spellCheck={false}
        autoCapitalize="off" autoCorrect="off" autoComplete="off" enterKeyHint="search"
        onChange={(e) => { setV(e.target.value); fetchSug(e.target.value); }}
        onKeyDown={key}
        onFocus={() => sug.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        aria-label="Qidiruv"
      />
      {busy ? <span className="oq-spin" /> : v && <button className="oq-clear" onMouseDown={(e) => e.preventDefault()} onClick={() => { setV(""); setSug([]); inp.current.focus(); }} aria-label="Tozalash"><Svg d="M7 7l10 10M17 7 7 17" size={14} /></button>}
      {open && sug.length > 0 && (
        <div className="oq-sug" role="listbox">
          {sug.map((s, i) => (
            <button key={s.lang + s.word} className={"oq-sug-i" + (i === hi ? " hi" : "")} onMouseDown={(e) => e.preventDefault()} onClick={() => submit(s.word, s.lang)} onMouseEnter={() => setHi(i)}>
              <span className="oq-sug-w">{s.word}</span>
              <span className="oq-sug-m">
                {s.kind === "pv" && <em>frazali fe'l</em>}
                {s.kind === "id" && <em>ibora</em>}
                {s.uz && <span className="oq-sug-uz">{s.uz}</span>}
                {s.level && !s.kind && <Level l={s.level} small />}
                {s.lang !== pair && <span className="oq-lang">{s.lang === "en" ? "EN" : s.lang === "ru" ? "RU" : "UZ"}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

function PairSwitch({ pair, onChange }) {
  return (
    <div className="oq-pair no-drag" role="tablist" aria-label="Til juftligi">
      <button role="tab" aria-selected={pair === "en"} className={pair === "en" ? "on" : ""} onClick={() => onChange("en")}>EN <span>⇄</span> UZ</button>
      <button role="tab" aria-selected={pair === "ru"} className={pair === "ru" ? "on" : ""} onClick={() => onChange("ru")}>RU <span>⇄</span> UZ</button>
    </div>
  );
}

function Level({ l, est, small }) {
  const toast = useToast();
  if (!l) return null;
  const info = (est === 2 ? "ooqi muharriri bahosi: " : est ? "Taxminiy daraja (so'z chastotasi bo'yicha): " : "Daraja: ") + l + " — " + LEVEL_INFO[l];
  return (
    <span className={"oq-lvl lv-" + l[0] + (small ? " sm" : "") + (est && est !== 2 ? " est" : "")} title={info} onClick={MOBILE && !small ? (e) => { e.stopPropagation(); toast(info, { id: "lvl" }); } : undefined}>
      {l}
    </span>
  );
}

// Matndagi har bir so'z bosiladigan: bossangiz o'sha so'z ochiladi
function Words({ text, go, lang = "en", mark, forms }) {
  const parts = String(text).split(/([A-Za-zÀ-ÿ'’-]+|[А-Яа-яЁё-]+)/);
  const m = mark && mark.toLowerCase();
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return p;
        const pl = p.toLowerCase(); const stem = m && m.length > 4 ? m.slice(0, -1) : m; const hit = m && (pl === m || (forms && forms.includes(pl)) || pl.startsWith(stem) && p.length - m.length <= 4);
        return <span key={i} className={"oq-w" + (hit ? " mk" : "")} onClick={(e) => { e.stopPropagation(); go(p.replace(/[’']s$/, ""), lang === "ru" ? { pair: "ru" } : undefined); }}>{p}</span>;
      })}
    </>
  );
}

function speak(text, lang = "en-GB") {
  if (api.speak) { api.speak(text, lang); return; }
  try {
    const s = window.speechSynthesis;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const v = s.getVoices().find((v) => v.lang === lang) || s.getVoices().find((v) => v.lang.startsWith(lang.slice(0, 2)));
    if (v) u.voice = v;
    u.rate = 0.92;
    s.speak(u);
  } catch {}
}

function SpeakBtn({ text, lang, label }) {
  return (
    <button className="oq-say" onClick={() => speak(text, lang)} title={"Eshitish" + (label ? " (" + label + ")" : "")} aria-label="Eshitish">
      <Svg d="M5 9.5h3l4-3.5v12l-4-3.5H5ZM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" size={16} />
      {label && <span>{label}</span>}
    </button>
  );
}

function SaveBtn({ ctx, word, lang, hint }) {
  const on = ctx.isSaved(word, lang);
  return (
    <button className={"oq-save" + (on ? " on" : "")} onClick={() => ctx.toggleSaved({ word, lang, pair: ctx.pair, hint })} title={on ? "Saqlanganlardan olib tashlash" : "Saqlash"} aria-pressed={on}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden><path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.8L6 20V5.5a1 1 0 0 1 1-1Z" /></svg>
      {on ? "Saqlangan" : "Saqlash"}
    </button>
  );
}

// ---- Bosh sahifa ----
function Home({ user, ctx, onClear }) {
  const [wod, setWod] = useState(null);
  useEffect(() => { api.wod().then(setWod); }, []);
  const hello = useMemo(() => { const h = new Date().getHours(); return h < 5 ? "Xayrli tun" : h < 12 ? "Xayrli tong" : h < 18 ? "Xayrli kun" : "Xayrli kech"; }, []);
  return (
    <div className="oq-home">
      <section className="oq-hero">
        <h1>{hello}!</h1>
        <p>Qaysi so'zni o'rganamiz?</p>
        <div className="oq-hints">
          <span><kbd>/</kbd> qidiruv</span>
          <span><kbd>↑</kbd><kbd>↓</kbd> tanlash</span>
          <span><kbd>Alt</kbd>+<kbd>←</kbd> orqaga</span>
          <span>Misoldagi istalgan so'zni bosing — u ham ochiladi</span>
        </div>
      </section>

      {wod && (
        <section className="oq-card oq-wod" onClick={() => ctx.go(wod.word, { pair: "en" })} role="button" tabIndex={0}>
          <div className="oq-eyebrow">Kunning so'zi</div>
          <div className="oq-wod-row">
            <span className="oq-wod-w">{wod.word}</span>
            <Level l={wod.level} />
            <span onClick={(e) => e.stopPropagation()}><SpeakBtn text={wod.word} lang="en-GB" /></span>
          </div>
          {wod.uz && wod.uz.length > 0 && <div className="oq-wod-uz">{wod.uz.slice(0, 3).join(", ")}</div>}
          <div className="oq-wod-g">{wod.gloss}</div>
        </section>
      )}

      <div className="oq-cols">
        <section className="oq-card">
          <div className="oq-card-h">
            <h3>Oxirgi qidiruvlar</h3>
            {user.history.length > 0 && <button className="oq-link" onClick={onClear}>Tozalash</button>}
          </div>
          {user.history.length === 0 ? <p className="oq-empty">Hali hech narsa qidirilmagan.</p> : (
            <div className="oq-list">
              {user.history.slice(0, 12).map((h) => (
                <button key={h.lang + h.word} className="oq-li" onClick={() => ctx.go(h.word, { pair: h.pair || (h.lang === "ru" ? "ru" : "en"), want: h.lang })}>
                  <span className="oq-li-w">{h.word}</span>
                  <span className="oq-li-h">{h.hint}</span>
                </button>
              ))}
            </div>
          )}
        </section>
        <section className="oq-card">
          <div className="oq-card-h"><h3>Saqlangan so'zlar</h3>{user.saved.length > 0 && <span className="oq-count">{user.saved.length}</span>}</div>
          {user.saved.length === 0 ? <p className="oq-empty">So'z sahifasidagi <b>Saqlash</b> tugmasini bosing — so'z shu yerda turadi va keyin mashqlarga tushadi.</p> : (
            <div className="oq-list">
              {user.saved.slice(0, 12).map((h) => (
                <button key={h.lang + h.word} className="oq-li" onClick={() => ctx.go(h.word, { pair: h.pair || (h.lang === "ru" ? "ru" : "en"), want: h.lang })}>
                  <span className="oq-li-w">{h.word}</span>
                  <span className="oq-li-h">{h.hint}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Saved({ user, ctx }) {
  return (
    <div>
      <h2 className="oq-h2">Saqlangan so'zlar <span className="oq-count">{user.saved.length}</span></h2>
      {user.saved.length === 0 ? <p className="oq-empty">Hali saqlangan so'z yo'q.</p> : (
        <div className="oq-grid">
          {user.saved.map((h) => (
            <div key={h.lang + h.word} className="oq-card oq-tile" role="button" tabIndex={0} onClick={() => ctx.go(h.word, { pair: h.pair || (h.lang === "ru" ? "ru" : "en"), want: h.lang })}>
              <div className="oq-tile-w">{h.word}</div>
              <div className="oq-tile-h">{h.hint}</div>
              <button className="oq-x" onClick={(e) => { e.stopPropagation(); ctx.toggleSaved(h); }} title="Olib tashlash" aria-label="Olib tashlash"><Svg d="M7 7l10 10M17 7 7 17" size={13} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Train() {
  return (
    <div className="oq-card oq-train-card">
      <div className="oq-eyebrow">Tez orada</div>
      <h2>Mashg'ulotlar</h2>
      <p>Bu yerda alohida oynada kunlik reja, so'z kartochkalari, grammatika, gapirish, yozish va olimpiadaga tayyorgarlik bo'ladi. Har bir mashqni alohida ham, hammasini birga ham bajarish mumkin bo'ladi.</p>
      <p>Hozircha lug'atda saqlagan so'zlaringiz to'planib boradi — mashqlar ochilganda ular kartochkaga aylanadi.</p>
    </div>
  );
}

function NoDb({ status }) {
  return (
    <div className="oq-card">
      <h2>Lug'at bazasi topilmadi</h2>
      <p className="oq-empty">Kutilgan joy: <code>{status.dbFile}</code></p>
    </div>
  );
}

// ---- Natija ----
function Result({ res, q, ctx }) {
  if (res.type === "en") return <EnPage res={res} ctx={ctx} />;
  if (res.type === "uz") return <UzPage res={res} ctx={ctx} />;
  if (res.type === "ru") return <RuPage res={res} ctx={ctx} />;
  if (res.type === "none") return (
    <div className="oq-none">
      <h2>“{res.word}” topilmadi</h2>
      {res.suggestions.length > 0 ? (
        <>
          <p>Balki shuni nazarda tutgandirsiz:</p>
          <div className="oq-chips big">
            {res.suggestions.map((s) => <button key={s.lang + s.word} className="oq-chip" onClick={() => ctx.go(s.word)}>{s.word}</button>)}
          </div>
        </>
      ) : <p>Yozilishini tekshiring yoki boshqa til juftligini tanlang.</p>}
      <div className="oq-chips" style={{ marginTop: 18 }}>
        <button className="oq-chip" onClick={() => ctx.go(res.word, { pair: ctx.pair === "ru" ? "en" : "ru" })}>{ctx.pair === "ru" ? "EN ⇄ UZ" : "RU ⇄ UZ"}'da qidirish</button>
      </div>
    </div>
  );
  return null;
}

function EnPage({ res, ctx }) {
  const go = ctx.go;
  const [tab, setTab] = useState(0);
  useEffect(() => setTab(0), [res]);
  // asosiy turkumlar (ot, fe'l, sifat…) birinchi
  const entries = useMemo(() => mergePos(res.entries), [res]);
  const e = entries[Math.min(tab, entries.length - 1)];
  const allUz = useMemo(() => { const out = []; for (const x of entries) for (const w of firstUz(x.data)) if (!out.includes(w) && out.length < 8) out.push(w); return out; }, [entries]);
  const ipa = entries.find((x) => x.data.ipa)?.data.ipa;
  const head = entries[0];
  const hint = allUz.slice(0, 2).join(", ") || head.data.s[0].g.slice(0, 60);
  const isMulti = /\s/.test(res.word);

  return (
    <article className="oq-entry">
      {res.via && (
        <div className="oq-via">
          <b>{res.via.form}</b> — <Words text={res.word} go={go} /> so'zining {formTag(res.via.tags)}
        </div>
      )}
      {res.altOf && <div className="oq-via"><b>{res.altOf.form}</b> — <Words text={res.altOf.lemma} go={go} /> so'zining boshqa yozilishi, ma'nosi bir xil</div>}
      {(res.formOf || []).map((f) => (
        <button key={f.lemma} className="oq-via oq-via-btn" onClick={() => go(f.lemma)}>
          <span><b>{res.word}</b> — <b>{f.lemma}</b>{f.uz && ` (${f.uz})`} so'zining {/past/.test(f.tags) ? "o'tgan zamon shakli" : formTag(f.tags).replace(/ shakli$/, "") + " shakli"} ham</span><i>{f.lemma} →</i>
        </button>
      ))}
      <header className="oq-head">
        <div className="oq-head-l">
          <h1 className="oq-hw">{res.word}</h1>
          <div className="oq-meta">
            {head.kind === "pv" && <span className="oq-tag strong">frazali fe'l</span>}
            {head.kind === "id" && <span className="oq-tag strong">ibora</span>}
            <Level l={head.level} est={head.est} />
            {ipa && ipa.uk && <span className="oq-ipa">UK {ipa.uk}</span>}
            {ipa && ipa.us && ipa.us !== ipa.uk && <span className="oq-ipa">US {ipa.us}</span>}
            <SpeakBtn text={res.word} lang="en-GB" label="UK" />
            <SpeakBtn text={res.word} lang="en-US" label="US" />
            {head.rank > 0 && head.rank <= 3000 && !isMulti && <span className="oq-freq" title={"Eng ko'p ishlatiladigan so'zlar ichida " + head.rank + "-o'rinda"}>Top {head.rank <= 1000 ? "1000" : head.rank <= 2000 ? "2000" : "3000"}</span>}
          </div>
        </div>
        <SaveBtn ctx={ctx} word={res.word} lang="en" hint={hint} />
      </header>

      <div className="oq-quick">
        <span className="oq-quick-l">O'zbekcha</span>
        {allUz.length > 0
          ? <span className="oq-quick-v">{allUz.map((w, i) => <React.Fragment key={w}>{i > 0 && ", "}{w.startsWith("(") ? <span className="oq-note">{w}</span> : <span className="oq-uzw" onClick={() => go(w, { pair: "en", want: "uz" })}>{w}</span>}</React.Fragment>)}</span>
          : <span className="oq-quick-v none">tarjima hali yo'q — pastdagi ma'nolar va misollarga qarang</span>}
      </div>
      {(() => { const z = [...new Map(entries.flatMap((x) => x.data.easy || []).map((u) => [u.w, u])).values()]; return z.length > 0 && (
        <div className="oq-easy"><span>Oddiyroq qilib aytganda</span>{z.map((u) => <button key={u.w} className="oq-chip" onClick={() => go(u.w)}>{u.w}<Level l={u.l} est={u.est} small /></button>)}</div>
      ); })()}
      <UpBox entries={entries} word={res.word} level={head.level} go={go} onSense={(ti, si) => { setTab(ti); if (si < 0) return; setTimeout(() => document.getElementById("s-" + si)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60); }} />

      {res.alsoUz && (
        <button className="oq-also" onClick={() => go(res.alsoUz, { pair: "en", want: "uz" })}>“{res.alsoUz}” o'zbekcha so'z sifatida ham bor →</button>
      )}

      {entries.length > 1 && (
        <div className="oq-tabs" role="tablist">
          {entries.map((x, i) => (
            <button key={x.id} role="tab" aria-selected={i === tab} className={i === tab ? "on" : ""} onClick={() => setTab(i)}>
              {POS[x.pos] || x.pos}<span>{x.data.s.length}</span>
            </button>
          ))}
        </div>
      )}

      <Senses e={e} go={go} word={res.word} hideUp={entries.some((x) => x.data.cup)} />

      {cleanForms(res.word, e.pos, e.data.fm).length > 0 && (
        <Section title="Shakllari">
          <div className="oq-forms">
            {cleanForms(res.word, e.pos, e.data.fm).map((f) => <span key={f.f + f.t} className="oq-form"><b className="oq-w" onClick={() => go(f.w)}>{f.f}</b><small>{f.t}</small></span>)}
          </div>
        </Section>
      )}

      {entries.find((x) => x.data.tx) && (
        <Section title="Tarjimali misollar" hint={entries.find((x) => x.data.tx).data.tx.every((x) => x.ed) ? undefined : "Tatoeba to'plamidan"}>
          <ul className="oq-tx">
            {entries.find((x) => x.data.tx).data.tx.map((x, k) => (
              <li key={k}>
                <div className="oq-tx-en"><Words text={x.en} go={go} mark={res.word} forms={[res.word.toLowerCase(), ...(head.data.fm || []).map((f) => String(f.f).toLowerCase())]} /></div>
                {x.uz ? <div className="oq-tx-uz">{x.uz}</div> : <div className="oq-tx-ru">{x.ru}</div>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {res.family.length > 0 && (
        <Section title="So'z oilasi" hint="Bitta o'zakdan yasalgan so'zlar — so'z yasash topshiriqlari uchun foydali">
          <div className="oq-chips">
            {res.family.map((f) => <button key={f.word} className="oq-chip" onClick={() => go(f.word)}>{f.word}<small>{POS[f.pos] || f.pos}</small>{f.level && <Level l={f.level} small />}</button>)}
          </div>
        </Section>
      )}

      {res.pv.length > 0 && <MultiList title="Frazali fe'llar" items={res.pv} go={go} />}
      {res.idioms.length > 0 && <MultiList title="Iboralar va turg'un birikmalar" items={res.idioms} go={go} />}

      <RuBlock e={e} go={go} />
    </article>
  );
}

// Kuchliroq so'zlar — sahifaning eng tepasida, har bir ma'no uchun alohida qator.
// Foydalanuvchining eng ko'p ishlatadigani: oddiy so'z o'rniga darajasi yuqoriroq so'z topish.
// kuchliroq so'zlar ro'yxati (kompyuter va telefon uchun bitta qoida)
function upRows(entries, level) {
  const rows = [];
  const used = new Set();
  const curated = entries.some((e) => e.data.cup);
  // C1/C2 so'zning o'zi kuchli: undan "kuchliroq" emas, teng muqobillar (B2 va yuqori) ko'rsatiladi
  const strong = level === "C1" || level === "C2";
  // o'qituvchi tanlovi bo'lsa — faqat u (aniqroq); bo'lmasa avtomatik topilganlar
  if (curated) entries.forEach((e, ti) => (e.data.cup || []).forEach((m, mi) => {
    // zinapoya: "kuchliroq" — faqat darajasi haqiqatan yuqori so'zlar (A1 "feel" → A1 "think" emas), A→C tartibida
    const LV = ["A1", "A2", "B1", "B2", "C1", "C2"];
    const base = strong ? 3 : LV.indexOf(level);
    const rank = (u) => (u.l ? LV.indexOf(u.l) : 3.5);
    const ups = m.up.filter((u) => !used.has(u.w) && (base < 0 || (strong ? rank(u) >= base : rank(u) > base))).sort((a, b) => rank(a) - rank(b));
    ups.forEach((u) => used.add(u.w));
    if (ups.length) rows.push({ ti, si: -1, key: "c" + ti + "-" + mi, pos: POS[e.pos] || e.pos, uz: m.uz, ex: m.ex, ups });
  }));
  else entries.forEach((e, ti) => e.data.s.forEach((s, si) => {
    const ups = (s.up || []).filter((u) => !used.has(u.w));
    if (!ups.length) return;
    ups.forEach((u) => used.add(u.w));
    const uz = (((e.data.uzS || {})[si]) || []).filter((t) => !CYR.test(t.w)).map((t) => t.w).slice(0, 2).join(", ");
    rows.push({ ti, si, key: ti + "-" + si, pos: POS[e.pos] || e.pos, uz, g: shortGloss(s.g), ups });
  }));
  return { rows, strong };
}

function UpBox({ entries, word, level, go, onSense }) {
  const [all, setAll] = useState(false);
  const { rows, strong } = upRows(entries, level);
  if (!rows.length) return null;
  const shown = all ? rows : rows.slice(0, 4);
  return (
    <section className="oq-upbox">
      <div className="oq-upbox-h">
        <span className="oq-upbox-t"><Svg d="M12 19V5M6 11l6-6 6 6" size={16} /> {strong ? "Muqobil so'zlar" : "Kuchliroq so'zlar"}</span>
        <small>{strong ? `“${word}” o'zi kuchli so'z — takrorlamaslik uchun shularni ham ishlating` : `Insho va gapirishda “${word}” o'rniga ishlating`}</small>
      </div>
      {shown.map((r) => (
        <div key={r.key} className="oq-uprow">
          <button className="oq-uprow-m" onClick={() => onSense(r.ti, r.si)} title={r.si >= 0 ? "Shu ma'noni ko'rsatish" : undefined}>
            <span className="oq-uprow-pos">{r.pos}</span>
            <span className="oq-uprow-g">{r.uz || r.g}</span>
          </button>
          <div className="oq-ladder">
            <span className="oq-ladder-base">{word}{level && <Level l={level} small />}</span>
            <span className="oq-ladder-arr">→</span>
            {r.ups.map((u) => u.nx ? <span key={u.w} className="oq-chip up nx">{u.w}</span> : <button key={u.w} className="oq-chip up" onClick={() => go(u.w)}>{u.w}<Level l={u.l} est={u.est} small /></button>)}
          </div>
          {r.ex && <div className="oq-uprow-ex"><Words text={r.ex} go={go} mark={r.ups[r.ups.length - 1]?.w} forms={r.ups.map((u) => u.w.toLowerCase())} /></div>}
        </div>
      ))}
      {rows.length > 4 && <button className="oq-more" onClick={() => setAll(!all)}>{all ? "Kamroq" : `Yana ${rows.length - 4} ta ma'no uchun`}</button>}
    </section>
  );
}
const shortGloss = (g) => { const t = String(g || "").replace(/\(.*?\)/g, "").replace(/\s+/g, " ").replace(/[.;:]\s*$/, "").trim(); return t.length > 48 ? t.slice(0, 48).replace(/\s\S*$/, "") + "…" : t; };

// "go" kabi so'zlarda bir nechta "ot" yozuvi bo'ladi (turli etimologiya) — bitta tabga qo'shamiz
function mergePos(list) {
  const out = [];
  for (const e of list) {
    const m = out.find((x) => x.pos === e.pos);
    if (!m) { out.push({ ...e, data: { ...e.data, s: [...e.data.s], uzS: { ...(e.data.uzS || {}) }, ruS: { ...(e.data.ruS || {}) }, fm: [...(e.data.fm || [])] } }); continue; }
    const off = m.data.s.length;
    m.data.s.push(...e.data.s);
    for (const [k, v] of Object.entries(e.data.uzS || {})) m.data.uzS[+k + off] = v;
    for (const [k, v] of Object.entries(e.data.ruS || {})) m.data.ruS[+k + off] = v;
    for (const f of e.data.fm || []) if (!m.data.fm.some((x) => x.f === f.f)) m.data.fm.push(f);
    m.data.uzT = [...(m.data.uzT || []), ...(e.data.uzT || [])];
    m.data.ruT = [...(m.data.ruT || []), ...(e.data.ruT || [])];
    if (!m.data.ipa && e.data.ipa) m.data.ipa = e.data.ipa;
  }
  return out;
}

function Section({ title, hint, children, id }) {
  return (
    <section className="oq-sec" id={id}>
      <h3>{title}{hint && <small>{hint}</small>}</h3>
      {children}
    </section>
  );
}

function MultiList({ title, items, go }) {
  const [all, setAll] = useState(false);
  items = items.filter(okItem);
  const shown = all ? items : items.slice(0, 8);
  return (
    <Section title={title}>
      <div className="oq-multi">
        {shown.map((x) => (
          <button key={x.word} className="oq-multi-i" onClick={() => go(x.word)}>
            <span className="oq-multi-w">{x.word}</span>
            {x.uz && x.uz.length > 0 && <span className="oq-multi-uz">{x.uz.slice(0, 2).join(", ")}</span>}
            <span className="oq-multi-g">{x.gloss}</span>
          </button>
        ))}
      </div>
      {items.length > 8 && <button className="oq-more" onClick={() => setAll(!all)}>{all ? "Kamroq" : `Yana ${items.length - 8} ta`}</button>}
    </Section>
  );
}

// qo'pol/haqoratli ma'nolar ko'rsatilmaydi
const okSense = (s) => !adult(s) && !(s.t || []).some((t) => t === "vulgar" || t === "offensive" || t === "derogatory");
const okItem = (x) => !ADULT.test(x.gloss || "");
function Senses({ e, go, word, hideUp, limit = 8, exs = 9 }) {
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [e]);
  // qo'pol/haqoratli ma'nolar ko'rsatilmaydi (asl tartib raqami uzS/ruS uchun saqlanadi)
  const senses = e.data.s;
  const vis = senses.map((s, i) => [s, i]).filter(([s]) => okSense(s));
  const forms = useMemo(() => [word.toLowerCase(), ...(e.data.fm || []).map((f) => String(f.f).toLowerCase())], [e, word]);
  const LIMIT = limit;
  const shown = (all ? vis : vis.slice(0, LIMIT)).map((p, n) => [...p, n]);
  // yo'naltiruvchi so'zlar (guideword) bo'yicha guruhlash
  const groups = [];
  shown.forEach(([s, i, n]) => {
    const g = s.h || "";
    const last = groups[groups.length - 1];
    if (last && last.h === g) last.items.push([s, i, n]);
    else groups.push({ h: g, items: [[s, i, n]] });
  });
  const menu = vis.length > 6 ? [...new Set(vis.map(([s]) => s.h).filter(Boolean))] : [];
  return (
    <div className="oq-senses">
      {menu.length > 2 && (
        <div className="oq-menu">
          <span>Ma'nolar:</span>
          {menu.slice(0, 10).map((h) => (
            <button key={h} className="oq-chip sm" onClick={() => {
              const pos = vis.findIndex(([s]) => s.h === h);
              const idx = vis[pos][1];
              if (pos >= LIMIT) setAll(true);
              setTimeout(() => document.getElementById("s-" + idx)?.scrollIntoView({ behavior: "smooth", block: "center" }), 30);
            }}>{shortGuide(h)}</button>
          ))}
        </div>
      )}
      {groups.map((g, gi) => (
        <div key={gi} className="oq-group">
          {g.h && <div className="oq-guide">{shortGuide(g.h)}</div>}
          {g.items.map(([s, i, n]) => <Sense key={i} s={s} i={i} n={n} e={e} go={go} word={word} forms={forms} hideUp={hideUp} exs={exs} />)}
        </div>
      ))}
      {vis.length > LIMIT && <button className="oq-more" onClick={() => setAll(!all)}>{all ? "Kamroq ko'rsatish" : `Yana ${vis.length - LIMIT} ta ma'no`}</button>}
    </div>
  );
}
const shortGuide = (h) => { const t = h.replace(/[.:;,]+\s*$/, "").replace(/^To /, ""); if (t.length <= 34) return t; const c = t.slice(0, 34); return c.slice(0, c.lastIndexOf(" ") > 15 ? c.lastIndexOf(" ") : 34).replace(/[,;]$/, "") + "…"; };

function Sense({ s, i, n, e, go, word, forms, hideUp, exs }) {
  const uz = ((e.data.uzS || {})[i] || []).filter((t) => !CYR.test(t.w));
  const ru = (e.data.ruS || {})[i] || [];
  let tags = (s.t || []).filter((t) => !HIDE_TAGS.has(t) && TAGS[t]);
  if (tags.includes("countable") && tags.includes("uncountable")) tags = tags.filter((t) => t !== "countable" && t !== "uncountable");
  const syn = (s.syn || []).map((w) => w.replace(/[,;]?\s*\bsee (also )?Thesaurus:.*$/i, "").trim()).filter((w) => w &&  w.toLowerCase() !== word.toLowerCase() && !(s.up || []).some((u) => u.w === w));
  if (tags.includes("transitive") && tags.includes("intransitive")) tags = ["ambitransitive", ...tags.filter((t) => t !== "transitive" && t !== "intransitive")];
  return (
    <div className="oq-sense" id={"s-" + i}>
      <div className="oq-num">{(n ?? i) + 1}</div>
      <div className="oq-sense-b">
        <div className="oq-gloss"><Words text={s.g} go={go} />{tags.length > 0 && <span className="oq-tags">{tags.map((t) => <span key={t} className="oq-tag">{TAGS[t]}</span>)}</span>}</div>
        {uz.length > 0 && (
          <div className="oq-uz">
            {uz.map((t, k) => (
              <React.Fragment key={t.w}>
                {k > 0 && ", "}
                <span className="oq-uzw" onClick={() => go(t.w, { pair: "en", want: "uz" })} title={t.via ? "Rus tili orqali taxminiy tarjima (" + t.via + ")" : undefined}>{t.w}{t.via && <sup>≈</sup>}</span>
              </React.Fragment>
            ))}
            {ru.length > 0 && <span className="oq-ru-s"> · {ru.slice(0, 3).join(", ")}</span>}
          </div>
        )}
        {s.ex && s.ex.length > 0 && (
          <ul className="oq-ex">
            {s.ex.slice(0, exs).map((x, k) => <li key={k}><Words text={x.t} go={go} mark={word} forms={forms} />{x.tr && <span className="oq-ex-tr">{x.tr}</span>}</li>)}
          </ul>
        )}
        {s.col && s.col.length > 0 && (
          <div className="oq-row"><span className="oq-row-l">Birikmalar</span><div className="oq-chips">{s.col.map((c) => <span key={c} className="oq-chip plain">{c}</span>)}</div></div>
        )}
        {!hideUp && s.up && s.up.length > 0 && (
          <div className="oq-row oq-up">
            <span className="oq-row-l">Kuchliroq so'z</span>
            <div className="oq-chips">{s.up.map((u) => <button key={u.w} className="oq-chip up" onClick={() => go(u.w)}>{u.w}<Level l={u.l} est={u.est} small /></button>)}</div>
          </div>
        )}
        {syn.length > 0 && (
          <div className="oq-row"><span className="oq-row-l">Sinonim</span><div className="oq-chips">{syn.slice(0, 8).map((w) => <button key={w} className="oq-chip" onClick={() => go(w)}>{w}</button>)}</div></div>
        )}
        {s.ant && s.ant.length > 0 && (
          <div className="oq-row"><span className="oq-row-l">Antonim</span><div className="oq-chips">{s.ant.slice(0, 6).map((w) => <button key={w} className="oq-chip" onClick={() => go(w)}>{w}</button>)}</div></div>
        )}
      </div>
    </div>
  );
}

function RuBlock({ e, go }) {
  const ru = [...(e.data.ruT || [])];
  for (const k of Object.keys(e.data.ruS || {})) for (const w of e.data.ruS[k]) if (!ru.includes(w)) ru.push(w);
  if (!ru.length) return null;
  return (
    <Section title="Ruscha">
      <div className="oq-chips">{ru.slice(0, 14).map((w) => <button key={w} className="oq-chip" onClick={() => go(w, { pair: "ru" })}>{w}</button>)}</div>
    </Section>
  );
}

// manba lug'atning texnik belgilari: "//" va qo'sh qavslar
const tidyRu = (t) => String(t || "").replace(/\s*;?\s*\/\/\s*/g, "; ").replace(/^; /, "").replace(/\(\(([^()]*)\)([^()]*)\)/g, "($1$2)");

function UzPage({ res, ctx }) {
  const go = ctx.go;
  const u = res.uz && res.uz.data;
  const hint = (res.en || []).slice(0, 2).map((x) => x.word).join(", ") || (res.ru || []).slice(0, 2).map((x) => x.word).join(", ");
  return (
    <article className="oq-entry">
      <header className="oq-head">
        <div className="oq-head-l">
          <h1 className="oq-hw">{res.word}</h1>
          <div className="oq-meta"><span className="oq-tag strong">o'zbekcha</span></div>
        </div>
        <SaveBtn ctx={ctx} word={res.word} lang="uz" hint={hint} />
      </header>
      {res.alsoEn && <button className="oq-also" onClick={() => go(res.alsoEn, { pair: "en", want: "en" })}>“{res.alsoEn}” inglizcha so'z sifatida ham bor →</button>}

      {res.en && res.en.length > 0 && (
        <Section title="Inglizchasi">
          <div className="oq-cands">
            {res.en.map((x) => (
              <button key={x.word + x.pos} className="oq-cand" onClick={() => go(x.word, { pair: "en", want: "en" })}>
                <div className="oq-cand-t">
                  <span className="oq-cand-w">{x.word}</span>
                  {x.kind === "pv" ? <span className="oq-tag">frazali fe'l</span> : x.kind === "id" ? <span className="oq-tag">ibora</span> : <span className="oq-pos">{POS[x.pos] || x.pos}</span>}
                  <Level l={x.level} est={x.est} small />
                  {x.via && <span className="oq-approx" title="Rus tili orqali topilgan, taxminiy">≈</span>}
                </div>
                {x.gloss && <div className="oq-cand-g">{x.gloss}</div>}
              </button>
            ))}
          </div>
        </Section>
      )}

      {res.ru && res.ru.length > 0 && (
        <Section title="Ruschasi">
          <div className="oq-cands">
            {res.ru.map((x) => (
              <button key={x.word} className="oq-cand" onClick={() => go(x.word, { pair: "ru" })}>
                <div className="oq-cand-t"><span className="oq-cand-w">{x.word}</span></div>
                {x.uz && <div className="oq-cand-g">{x.uz}</div>}
              </button>
            ))}
          </div>
        </Section>
      )}

      {u && u.ruA && (
        <Section title="Ruschasi" hint="O'zbekcha-ruscha lug'at">
          {u.ruA.map((s, i) => (
            <div key={i} className="oq-sense">
              <div className="oq-num">{i + 1}</div>
              <div className="oq-sense-b">
                <div className="oq-gloss"><Words text={tidyRu(s.ru)} go={go} lang="ru" /></div>
                {s.ex.length > 0 && <ul className="oq-ex pairs">{s.ex.map((x, k) => <li key={k}><b>{x.uz}</b> — <Words text={tidyRu(x.ru)} go={go} lang="ru" /></li>)}</ul>}
              </div>
            </div>
          ))}
        </Section>
      )}

      {u && u.def && (
        <Section title="Izohli lug'atda" hint="O'zbek tilining izohli lug'ati bo'yicha">
          {u.def.filter((d) => d.d).map((d, i, arr) => (
            <div key={i} className={"oq-sense" + (d.sub ? " sub" : "")}>
              {d.sub ? <div className="oq-dot" /> : <div className="oq-num">{arr.slice(0, i + 1).filter((x) => !x.sub).length}</div>}
              <div className="oq-sense-b">
                <div className="oq-gloss">{d.d}</div>
                {d.ex.length > 0 && <ul className="oq-ex">{d.ex.map((x, k) => <li key={k}>{x}</li>)}</ul>}
              </div>
            </div>
          ))}
        </Section>
      )}
    </article>
  );
}

function RuPage({ res, ctx }) {
  const go = ctx.go;
  const e = res.entries[0];
  const hint = e ? (e.data.s[0].uz || "").split(/[;(]/)[0] : "";
  return (
    <article className="oq-entry">
      <header className="oq-head">
        <div className="oq-head-l">
          <h1 className="oq-hw">{res.word}</h1>
          <div className="oq-meta">
            <span className="oq-tag strong">ruscha</span>
            {e && e.data.gram && <span className="oq-ipa">{e.data.gram}</span>}
            <SpeakBtn text={res.word} lang="ru-RU" />
          </div>
        </div>
        <SaveBtn ctx={ctx} word={res.word} lang="ru" hint={hint} />
      </header>
      {e && (
        <div className="oq-senses">
          {e.data.s.map((s, i) => (
            <div key={i} className="oq-sense">
              <div className="oq-num">{i + 1}</div>
              <div className="oq-sense-b">
                <div className="oq-uz big">{s.uz.split(/([;,])/).map((p, k) => /[;,]/.test(p) ? p : <span key={k} className="oq-uzw" onClick={() => go(p.replace(/\(.*?\)/g, "").trim(), { pair: "ru" })}>{p}</span>)}</div>
                {s.ex.length > 0 && <ul className="oq-ex pairs">{s.ex.map((x, k) => <li key={k}><Words text={x.ru} go={go} lang="ru" mark={res.word} /> — <b>{x.uz}</b></li>)}</ul>}
              </div>
            </div>
          ))}
        </div>
      )}
      {res.fromUz && (
        <Section title="O'zbekcha so'zlar">
          <div className="oq-cands">{res.fromUz.map((x) => <button key={x.word} className="oq-cand" onClick={() => go(x.word, { pair: "ru" })}><div className="oq-cand-t"><span className="oq-cand-w">{x.word}</span></div>{x.ru && <div className="oq-cand-g">{x.ru}</div>}</button>)}</div>
        </Section>
      )}
    </article>
  );
}

export { Svg, Words, Level, speak, Section, MultiList, Senses, RuBlock, UzPage, RuPage, upRows, mergePos, firstUz, hintOf, okSense, okItem };
