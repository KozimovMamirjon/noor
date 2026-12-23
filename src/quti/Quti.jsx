import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { QutiLogo } from "../brand.jsx";
import { Icon } from "../ui/icons.jsx";
import { useToast } from "../ui/toast.jsx";
import { extractColors, palScore, queryLab, colorName, COLOR_FAMILIES } from "./colors.js";
import Detail from "./Detail.jsx";
import { SideNav, CollectionsRow, CollectPicker, NamePrompt } from "./Collections.jsx";
import { WinBar, onTitleDbl } from "../ui/WinControls.jsx";
import "./quti.css";

export const thumbUrl = (it) => (it.thumb ? `nur-media://thumb/${it.thumb}` : `nur-media://media/${it.file}`);
export const mediaUrl = (it) => `nur-media://media/${it.file}`;
const isUrl = (s) => /^https?:\/\/\S+$/i.test(s.trim());
// AI taklif qilgan, lekin hali qo'shilmagan va rad etilmagan teglar
// Element teglari: AI aniqlagan tur + foydalanuvchi teglari (hammasi bir xil teg)
export const tagsOf = (it) => { const c = catOf(it); const t = it.tags || []; return c && !t.includes(c) ? [c, ...t] : t; };
export const suggestions = (it) => ((it.ai && it.ai.tags) || []).map((x) => x.t).filter((t) => !(it.tags || []).includes(t) && !(it.aiNo || []).includes(t));
const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ");
// Qidiruv so'zi rasmdagi matndan topilsa — atrofidagi parchani qaytaradi
function snippet(text, words) {
  const t = String(text || "").replace(/\s+/g, " ");
  const i = words.length ? t.toLowerCase().indexOf(words[0]) : -1;
  if (i < 0) return t.slice(0, 50);
  const a = Math.max(0, i - 22), b = Math.min(t.length, i + words[0].length + 28);
  return (a > 0 ? "…" : "") + t.slice(a, b) + (b < t.length ? "…" : "");
}

// AI turlari — tepadagi pillar (tartibi shu). Har rasm bittasiga tushadi.
export const CATS = ["ui", "social media", "poster", "typography", "logo", "branding", "illustration", "3d", "photo", "collage", "icons", "infographic"];
export const catOf = (it) => (it.cat !== undefined ? it.cat : (it.ai && it.ai.cat && it.ai.cat.c) || null);

export default function Quti() {
  const [items, setItems] = useState([]);
  const [cols, setCols] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [view, setView] = useState("home"); // home | collections | col:<id>
  const [filter, setFilter] = useState("all"); // all | video | untagged | fav | cat:<c> | tag:<t>
  const [colorFilter, setColorFilter] = useState(null);
  const [tagSel, setTagSel] = useState([]); // qidiruv filtri: tanlangan teglar (hammasi bo'lishi kerak)
  const [searchPop, setSearchPop] = useState(null); // "color" | "tags" | null
  const [selected, setSelected] = useState(() => new Set());
  const [detailId, setDetailId] = useState(null);
  const [dropping, setDropping] = useState(false);
  const [menu, setMenu] = useState(null); // {x,y,id}
  const [picker, setPicker] = useState(null); // {x,y,ids}
  const [confirm, setConfirm] = useState(null);
  const [tagPrompt, setTagPrompt] = useState(null);
  const [namePrompt, setNamePrompt] = useState(null);
  const [navOpen, setNavOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);
  const [marquee, setMarquee] = useState(null);
  const [colW, setColW] = useState(() => +localStorage.getItem("quti.colW2") || 190);
  const searchRef = useRef(null);
  const mainRef = useRef(null);
  const toast = useToast();

  const reload = useCallback(() => Promise.all([window.nur.lib.list(), window.nur.col.list()]).then(([l, c]) => { setItems(l); setCols(c); setLoaded(true); }), []);
  useEffect(() => {
    reload();
    const off1 = window.nur.onLibraryChanged(reload);
    const off2 = window.nur.onBridgeSaved((r) => {
      if (r && r.error) toast("Saqlanmadi: " + r.error, { kind: "err", ms: 4500 });
      else if (r && r.added && r.added.length) toast("Brauzerdan saqlandi: " + (r.added[0].title || "yangi element"));
      else if (r && r.duplicates) toast("Bu allaqachon toopla'da bor");
    });
    // Kengaytmadagi "quti'da ko'rish" — shu elementni ochamiz
    const off3 = window.nur.onFocusItem((id) => { setQuery(""); setView("home"); setFilter("all"); setColorFilter(null); reload().then(() => setDetailId(id)); });
    window.nur.ai.status().then(setAiStatus);
    const off4 = window.nur.ai.onStatus(setAiStatus);
    return () => { off1(); off2(); off3(); off4(); };
  }, [reload, toast]);

  useEffect(() => localStorage.setItem("quti.colW2", String(colW)), [colW]);
  useEffect(() => { if (detailId && loaded && !items.some((i) => i.id === detailId)) setDetailId(null); }, [items, detailId, loaded]);
  const curCol = view.startsWith("col:") ? cols.find((c) => c.id === view.slice(4)) : null;
  useEffect(() => { if (loaded && view.startsWith("col:") && !curCol) setView("collections"); }, [loaded, view, curCol]);

  const go = (v) => { setView(v); setFilter("all"); setColorFilter(null); setTagSel([]); setSelected(new Set()); mainRef.current && (mainRef.current.scrollTop = 0); };

  // ---- Turlar, teglar, filtrlash ----
  const tagCounts = useMemo(() => {
    const m = new Map();
    for (const it of items) for (const t of tagsOf(it)) m.set(t, (m.get(t) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [items]);
  const navCounts = useMemo(() => ({
    fav: items.filter((i) => i.fav).length,
    video: items.filter((i) => i.kind === "video" || i.kind === "gif").length,
    untagged: items.filter((i) => !(i.tags || []).length).length,
  }), [items]);

  const { visible, textHits } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const words = isUrl(q) ? [] : q.split(/\s+/).filter(Boolean);
    const cq = colorFilter ? queryLab(colorFilter) : null; // tanlangan rang (Lab)
    const score = new Map();
    const textHits = new Map(); // id -> rasmdagi matndan parcha (qidiruv faqat matn orqali topganda)
    const colId = view.startsWith("col:") ? view.slice(4) : null;
    const visible = items.filter((it) => {
      if (colId && !(it.cols || []).includes(colId)) return false;
      if (view === "collections" && (it.cols || []).length) return false; // "kolleksiyada emas"
      if (filter === "video" && it.kind !== "video" && it.kind !== "gif") return false;
      if (filter === "untagged" && (it.tags || []).length) return false;
      if (filter === "fav" && !it.fav) return false;
      if (filter.startsWith("cat:") && catOf(it) !== filter.slice(4)) return false;
      if (filter.startsWith("tag:") && !tagsOf(it).includes(filter.slice(4))) return false;
      if (tagSel.length) { const own = tagsOf(it); if (!tagSel.every((t) => own.includes(t))) return false; }
      if (cq && (score.set(it.id, palScore(it.pal, cq)), score.get(it.id) < 0.07)) return false;
      if (words.length) {
        const meta = norm([it.title, it.source, catOf(it), ...(it.tags || [])].join(" "));
        const text = norm(it.ai && it.ai.text);
        const tight = text.replace(/ /g, ""); // "every thing" ham "everything" bilan topilsin
        const inText = (w) => text.includes(w) || tight.includes(w);
        if (!words.every((w) => meta.includes(w) || inText(w))) return false;
        if (!words.every((w) => meta.includes(w))) textHits.set(it.id, snippet(it.ai.text, words.filter(inText)));
        return true;
      }
      return true;
    });
    // Rang tanlanganda: shu rang eng ko'p bo'lgan rasmlar birinchi
    if (cq) visible.sort((a, b) => score.get(b.id) - score.get(a.id));
    return { visible, textHits };
  }, [items, query, filter, colorFilter, view, tagSel]);

  // ---- Import ----
  const report = (r, label) => {
    if (!r) return;
    if (r.error) return toast(r.error, { kind: "err", id: "imp", ms: 4500 });
    const parts = [];
    if (r.added && r.added.length) parts.push(`${r.added.length} ta qo'shildi`);
    if (r.duplicates) parts.push(`${r.duplicates} ta oldin bor edi`);
    if (r.skipped) parts.push(`${r.skipped} ta qo'llab-quvvatlanmaydi`);
    toast(parts.join(" · ") || label || "Hech narsa qo'shilmadi", { id: "imp", kind: r.added && r.added.length ? "ok" : "err" });
    // Kolleksiya ichida turib qo'shilganlar shu kolleksiyaga tushadi
    if (curCol && r.added && r.added.length) window.nur.col.collect(r.added.map((a) => a.id), curCol.id, true);
  };
  const importUrl = async (url) => {
    toast("Yuklanmoqda…", { kind: "busy", id: "imp" });
    report(await window.nur.lib.importUrl(url.trim()));
    setQuery("");
  };
  const importDialog = async () => report(await window.nur.lib.importDialog());
  const reportRef = useRef(report);
  reportRef.current = report;

  // Fayllarni sudrab tashlash
  useEffect(() => {
    let depth = 0;
    // Tashqi sudrash tugagach (boshqa dasturga tashlangach) bayroqni tozalaymiz
    const clearSelf = () => { if (selfDrag.current && Date.now() - selfDrag.current > 400) selfDrag.current = 0; };
    window.addEventListener("focus", clearSelf);
    window.addEventListener("mousemove", clearSelf);
    const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
    const enter = (e) => { if (!hasFiles(e) || selfDrag.current) return; depth++; setDropping(true); };
    const leave = () => { depth = Math.max(0, depth - 1); if (!depth) setDropping(false); };
    const over = (e) => e.preventDefault();
    const drop = async (e) => {
      e.preventDefault();
      if (selfDrag.current) { selfDrag.current = 0; depth = 0; setDropping(false); return; }
      depth = 0; setDropping(false);
      const files = [...(e.dataTransfer?.files || [])].map((f) => window.nur.pathForFile(f)).filter(Boolean);
      if (files.length) {
        toast("Import qilinmoqda…", { kind: "busy", id: "imp" });
        return reportRef.current(await window.nur.lib.importPaths(files));
      }
      const url = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain");
      if (url && isUrl(url)) importUrl(url);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, []); // eslint-disable-line

  // Ctrl+V — rasm yoki havola
  useEffect(() => {
    const paste = async (e) => {
      if ((e.target instanceof Element && e.target.closest("input, textarea"))) return;
      const text = e.clipboardData.getData("text/plain");
      if (text && isUrl(text)) { e.preventDefault(); return importUrl(text); }
      const r = await window.nur.lib.importClipboard();
      if (r) reportRef.current(r);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, []); // eslint-disable-line

  // ---- Tanlash ----
  const lastClicked = useRef(null);
  const toggleSelect = (id, e) => {
    setSelected((prev) => {
      const s = new Set(prev);
      if (e && e.shiftKey && lastClicked.current) {
        const a = visible.findIndex((i) => i.id === lastClicked.current);
        const b = visible.findIndex((i) => i.id === id);
        if (a >= 0 && b >= 0) for (const it of visible.slice(Math.min(a, b), Math.max(a, b) + 1)) s.add(it.id);
      } else if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });
    lastClicked.current = id;
  };
  const clearSel = () => setSelected(new Set());

  // Sichqonchani bosib turib sudrash — ramka ichidagilar tanlanadi (Ctrl/Shift bilan — qo'shib boriladi)
  const onMainDown = (e) => {
    if (e.button !== 0 || !(e.target instanceof Element) || e.target.closest(".card, button, input, a, .cc-sec .cc, .q-selbar")) return;
    const main = mainRef.current;
    let mr = main.getBoundingClientRect();
    const sx = e.clientX - mr.left, sy = e.clientY - mr.top + main.scrollTop;
    const add = e.ctrlKey || e.shiftKey || e.metaKey;
    const base = add ? new Set(selected) : new Set();
    let moved = false, lx = e.clientX, ly = e.clientY, raf = 0;
    const update = () => {
      mr = main.getBoundingClientRect();
      const cx = lx - mr.left, cy = Math.max(0, ly - mr.top) + main.scrollTop;
      const r = { x: Math.min(sx, cx), y: Math.min(sy, cy), w: Math.abs(cx - sx), h: Math.abs(cy - sy) };
      setMarquee(r);
      const s = new Set(base);
      for (const el of main.querySelectorAll(".card[data-id]")) {
        const b = el.getBoundingClientRect();
        const bx = b.left - mr.left, by = b.top - mr.top + main.scrollTop;
        if (bx < r.x + r.w && bx + b.width > r.x && by < r.y + r.h && by + b.height > r.y) s.add(el.dataset.id);
      }
      setSelected(s);
    };
    const move = (ev) => {
      lx = ev.clientX; ly = ev.clientY;
      if (!moved && Math.hypot(lx - e.clientX, ly - e.clientY) < 5) return;
      moved = true;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(update);
    };
    // Chetga yetganda o'zi aylantiradi
    const tick = setInterval(() => {
      if (!moved) return;
      const b = main.getBoundingClientRect();
      const d = ly > b.bottom - 36 ? 22 : ly < b.top + 36 ? -22 : 0;
      if (d) { main.scrollTop += d; update(); }
    }, 30);
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      clearInterval(tick); cancelAnimationFrame(raf);
      setMarquee(null);
      if (!moved && !add) clearSel();
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    e.preventDefault();
  };

  // Kartalar qayta chizilmasligi uchun barqaror funksiyalar
  // ---- Ilova ichida sudrash: rasm(lar)ni kolleksiyaga tashlash ----
  // Oynadan tashqariga chiqsa — tizim sudrashiga o'tadi (Telegram, Figma, papkaga fayl bo'lib tushadi).
  const [drag, setDrag] = useState(null); // {ids, x, y, over}
  const selfDrag = useRef(0);
  const justDragged = useRef(false);
  const grabRef = useRef(null);
  grabRef.current = (e, id) => {
    if (e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey) return;
    if (e.target instanceof Element && e.target.closest("button")) return;
    e.preventDefault();
    selfDrag.current = 0;
    const sx = e.clientX, sy = e.clientY;
    let ids = null;
    const target = (x, y) => { const el = document.elementFromPoint(x, y); const t = el && el.closest("[data-drop]"); return t ? t.dataset.drop : null; };
    const move = (ev) => {
      if (!ids) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        ids = selected.has(id) ? [...selected] : [id];
      }
      const out = ev.clientX <= 1 || ev.clientY <= 1 || ev.clientX >= innerWidth - 2 || ev.clientY >= innerHeight - 2;
      if (out) {
        stop(); setDrag(null);
        selfDrag.current = Date.now();
        window.nur.lib.startDrag(ids);
        return;
      }
      setDrag({ ids, x: ev.clientX, y: ev.clientY, over: target(ev.clientX, ev.clientY) });
    };
    const up = (ev) => {
      stop();
      if (!ids) return;
      justDragged.current = true;
      setTimeout(() => (justDragged.current = false), 0);
      const t = target(ev.clientX, ev.clientY);
      setDrag(null);
      if (t === "new") setNamePrompt({ title: ids.length > 1 ? `${ids.length} ta elementdan yangi kolleksiya` : "Yangi kolleksiya", action: "Yaratish", run: (n) => createCol(n, ids) });
      else if (t) toggleCol(ids, t, true);
    };
    const stop = () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  const selRef = useRef(toggleSelect);
  selRef.current = toggleSelect;
  const onSelectStable = useCallback((id, e) => selRef.current(id, e), []);
  const onOpenStable = useCallback((id) => { if (!justDragged.current) setDetailId(id); }, []);
  const onGrabStable = useCallback((e, id) => grabRef.current(e, id), []);
  const addTagStable = useCallback((id, t) => {
    window.nur.lib.tagMany([id], [t], []);
    toast(`#${t} qo'shildi`, { id: "aitag", ms: 1400 });
  }, [toast]);
  const onMenuStable = useCallback((e, id) => { e.preventDefault(); e.stopPropagation(); setMenu({ x: e.clientX, y: e.clientY, id }); }, []);

  const askDelete = (ids) => {
    setConfirm({
      title: ids.length > 1 ? `${ids.length} ta elementni o'chirasizmi?` : "Bu elementni o'chirasizmi?",
      body: "Fayllar toopla papkasidan butunlay o'chiriladi. Buni qaytarib bo'lmaydi.",
      action: "O'chirish",
      run: async () => {
        const n = await window.nur.lib.remove(ids);
        toast(`${n} ta o'chirildi`);
        setSelected((s) => { const x = new Set(s); ids.forEach((i) => x.delete(i)); return x; });
        if (ids.includes(detailId)) setDetailId(null);
      },
    });
  };
  const copyItem = async (id) => {
    const r = await window.nur.lib.copy(id);
    toast(r === "image" ? "Rasm nusxalandi — istalgan joyga qo'ying" : "Fayl nusxalandi");
  };

  // ---- Kolleksiyalar ----
  const colName = (id) => (cols.find((c) => c.id === id) || {}).name || "kolleksiya";
  const toggleCol = async (ids, colId, on) => {
    await window.nur.col.collect(ids, colId, on);
    toast(on ? `${ids.length > 1 ? ids.length + " ta element " : ""}«${colName(colId)}» ga qo'shildi` : `«${colName(colId)}» dan olindi`, { id: "col" });
  };
  const createCol = async (name, ids = []) => {
    const c = await window.nur.col.create(name, ids);
    if (c) toast(ids.length ? `«${c.name}» yaratildi · ${ids.length} ta qo'shildi` : `«${c.name}» yaratildi`, { id: "col" });
    return c;
  };
  const openPicker = (x, y, ids) => setPicker({ x, y, ids });
  const pickerIn = useMemo(() => {
    if (!picker) return new Set();
    // Hammasi shu kolleksiyada bo'lsa — belgilangan
    const s = new Set();
    for (const c of cols) if (picker.ids.every((id) => (items.find((i) => i.id === id)?.cols || []).includes(c.id))) s.add(c.id);
    return s;
  }, [picker, cols, items]);
  const exportCol = async (c) => {
    const r = await window.nur.col.exportTo(c.id);
    if (r) toast(`${r.n} ta fayl asl sifatda eksport qilindi`);
  };
  const deleteCol = (c) => setConfirm({
    title: `«${c.name}» kolleksiyasini o'chirasizmi?`,
    body: "Faqat kolleksiya o'chadi — rasmlar kutubxonada qoladi.",
    action: "O'chirish",
    run: async () => { await window.nur.col.remove(c.id); toast("Kolleksiya o'chirildi"); if (view === "col:" + c.id) go("collections"); },
  });

  // Esc va bo'sh joyni bosish bir xil: tanlov bekor, ochiq menyu va qalqib chiquvchi oynalar yopiladi
  const dismiss = () => { clearSel(); setMenu(null); setSearchPop(null); setNavOpen(false); };
  const onBlankDown = (e) => {
    if (e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey) return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest("button, a, input, textarea, select, label, .card, .cc, .spop, .dock, .q-selbar, .ctx, .picker, .overlay, .dv-overlay, .winbar")) return;
    dismiss();
  };

  // ---- Klaviatura ----
  useEffect(() => {
    const key = (e) => {
      const inField = (e.target instanceof Element && e.target.closest("input, textarea"));
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") || (!inField && e.key === "/")) {
        e.preventDefault(); searchRef.current?.focus(); searchRef.current?.select(); return;
      }
      if (inField || detailId || confirm || tagPrompt || namePrompt || picker) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") { e.preventDefault(); setSelected(new Set(visible.map((i) => i.id))); }
      if (e.key === "Escape") dismiss();
      if ((e.key === "Delete" || (e.metaKey && e.key === "Backspace")) && selected.size) askDelete([...selected]);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [visible, selected, detailId, confirm, tagPrompt, namePrompt, picker, navOpen]); // eslint-disable-line

  // Ranglarni fonda to'ldirish (eski elementlar uchun)
  const backfill = useCallback((it, img) => {
    if ((it.colors && it.colors.length) || !img.naturalWidth) return;
    try {
      const colors = extractColors(img);
      const patch = { colors };
      if (it.w <= 1 || it.h <= 1) { patch.w = img.naturalWidth; patch.h = img.naturalHeight; }
      it.colors = colors;
      window.nur.lib.update(it.id, patch, true);
    } catch (_) {}
  }, []);

  const detailItem = detailId ? items.find((i) => i.id === detailId) : null;
  const detailIndex = visible.findIndex((i) => i.id === detailId);
  const filterLabel = filter === "video" ? "Videolar" : filter === "untagged" ? "Teglanmagan" : filter === "fav" ? "Sevimlilar" : null;
  const isCollections = view === "collections";
  const setChip = (f) => setFilter(filter === f ? "all" : f);

  return (
    <div className={"quti" + (detailItem ? " has-detail" : "") + (drag ? " dragging" : "")} onClick={() => setMenu(null)} onMouseDown={onBlankDown}>
      <WinBar title="toopla" />
      <header className="q-top titlebar" onDoubleClick={onTitleDbl}>
        <button className="btn btn-ghost btn-icon no-drag q-menu-btn" title="Menyu" onClick={() => setNavOpen((v) => !v)}>
          <Icon name="menu" size={16} />
        </button>
        <button className="q-logo no-drag" title="Bosh sahifa" onClick={() => { go("home"); setQuery(""); }}><QutiLogo size={19} /></button>
        <button className="btn btn-ghost btn-icon no-drag" title="noor hub" onClick={() => window.nur.openHub()}><Icon name="grid" size={14} /></button>
        {isCollections ? (
          <div className="q-title">Kolleksiyalar</div>
        ) : (
          <div className="q-search no-drag">
            <Icon name={isUrl(query) ? "link" : "search"} size={14} className="q-search-ic" />
            <input
              ref={searchRef}
              className="input"
              placeholder={curCol ? `«${curCol.name}» ichidan qidiring…` : "Qidiring yoki yuklash uchun havola qo'ying…"}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && isUrl(query)) importUrl(query);
                if (e.key === "Escape") { setQuery(""); e.target.blur(); }
              }}
            />
            {isUrl(query) ? (
              <button className="btn btn-accent btn-sm q-search-go" onClick={() => importUrl(query)}>Yuklash</button>
            ) : (
              <div className="q-sf">
                <button className={"q-sf-b color" + (colorFilter ? " on" : "")} title="Rang bo'yicha" onClick={() => setSearchPop(searchPop === "color" ? null : "color")}>
                  {colorFilter ? <span className="q-sf-dot" style={{ background: colorFilter }} /> : <span className="q-sf-wheel" />}
                </button>
                <button className={"q-sf-b" + (tagSel.length ? " on" : "")} title="Teg bo'yicha" onClick={() => setSearchPop(searchPop === "tags" ? null : "tags")}>
                  <Icon name="filter" size={14} />{tagSel.length > 0 && <em>{tagSel.length}</em>}
                </button>
              </div>
            )}
            {searchPop && (
              <SearchPop kind={searchPop} onClose={() => setSearchPop(null)} color={colorFilter} setColor={setColorFilter}
                tags={tagCounts} sel={tagSel} setSel={setTagSel} />
            )}
          </div>
        )}
        <div className="q-top-right no-drag">
          <AiPill st={aiStatus} />
          {isCollections ? (
            <button data-drop="new" className={"btn btn-primary btn-sm" + (drag && drag.over === "new" ? " drop" : "")} onClick={() => setNamePrompt({ title: "Yangi kolleksiya", action: "Yaratish", run: (n) => createCol(n) })}>
              <Icon name="plus" size={14} /> Yangi kolleksiya
            </button>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={importDialog}><Icon name="import" size={14} /> Import</button>
          )}
        </div>
      </header>

      {curCol ? (
        <div className="q-crumb">
          <button className="btn btn-ghost btn-sm" onClick={() => go("collections")}><Icon name="arrowL" size={14} /> Kolleksiyalar</button>
          <span className="q-crumb-sep">/</span>
          <b>{curCol.name}</b>
          <span className="q-crumb-n">{curCol.count} ta</span>
          <span className="q-crumb-gap" />
          <button className="btn btn-ghost btn-sm" onClick={() => exportCol(curCol)}><Icon name="external" size={13} /> Eksport</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setNamePrompt({ title: "Kolleksiya nomi", initial: curCol.name, action: "Saqlash", run: (n) => window.nur.col.rename(curCol.id, n) })}><Icon name="edit" size={13} /> Nomi</button>
          <button className="btn btn-ghost btn-sm danger-text" onClick={() => deleteCol(curCol)}><Icon name="trash" size={13} /></button>
        </div>
      ) : !isCollections && (
        <nav className="q-chips">
          <Chip active={filter === "all"} onClick={() => setFilter("all")} label="Hammasi" />
          {tagCounts.map(([t, n]) => (
            <Chip key={t} active={filter === "tag:" + t} onClick={() => setChip("tag:" + t)} label={t} count={n} />
          ))}
        </nav>
      )}

      {(colorFilter || filterLabel || tagSel.length > 0 || query.trim()) && loaded && (
        <div className="q-status">
          <span>{visible.length} ta natija</span>
          {filterLabel && <button className="chip active" onClick={() => setFilter("all")}>{filterLabel} <Icon name="close" size={11} /></button>}
          {query.trim() && !isUrl(query) && (
            <span className="q-status-hint">nom, tur, teg va rasm ichidagi matn bo'yicha{textHits.size ? ` · ${textHits.size} tasi rasmdagi matndan` : ""}</span>
          )}
          {tagSel.map((t) => (
            <button key={t} className="chip active" onClick={() => setTagSel(tagSel.filter((x) => x !== t))}>{t} <Icon name="close" size={11} /></button>
          ))}
          {colorFilter && (
            <button className="chip active" onClick={() => setColorFilter(null)}>
              <span className="swatch-dot" style={{ background: colorFilter }} /> {colorName(colorFilter)} <Icon name="close" size={11} />
            </button>
          )}
        </div>
      )}

      <main className="q-main" ref={mainRef} onMouseDown={onMainDown}>
        {isCollections && (
          <CollectionsRow cols={cols} onOpen={(id) => go("col:" + id)} onExport={exportCol}
            onRename={(c) => setNamePrompt({ title: "Kolleksiya nomi", initial: c.name, action: "Saqlash", run: (n) => window.nur.col.rename(c.id, n) })}
            dropOver={drag && drag.over} onDelete={deleteCol} onNew={() => setNamePrompt({ title: "Yangi kolleksiya", action: "Yaratish", run: (n) => createCol(n) })} />
        )}
        {isCollections && loaded && <div className="cc-head sub"><b>Kolleksiyada emas</b><span>{visible.length} ta</span></div>}
        {loaded && items.length === 0 && !isCollections ? (
          <Empty onImport={importDialog} />
        ) : loaded && visible.length === 0 ? (
          <div className="q-empty small"><p>{curCol ? "Bu kolleksiya hali bo'sh — rasmlarni tanlab, «Kolleksiyaga» tugmasini bosing" : isCollections ? "Hamma rasmlar kolleksiyalarda" : "Hech narsa topilmadi"}</p></div>
        ) : (
          <Masonry
            items={visible}
            colW={colW}
            setColW={setColW}
            selected={selected}
            onOpen={onOpenStable}
            onSelect={onSelectStable}
            selecting={selected.size > 0}
            onMenu={onMenuStable}
            onCopy={copyItem}
            onThumbLoad={backfill}
            textHits={textHits}
            onAddTag={addTagStable}
            onGrab={onGrabStable}
          />
        )}
        {drag && <DragGhost drag={drag} items={items} />}
        {marquee && <div className="marquee" style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }} />}
      </main>

      {drag && !isCollections && (
        <aside className="dock">
          <div className="dock-h">{drag.ids.length > 1 ? `${drag.ids.length} ta elementni` : "Rasmni"} kolleksiyaga tashlang</div>
          <div className="dock-list">
            {cols.filter((c) => !curCol || c.id !== curCol.id).map((c) => (
              <div key={c.id} data-drop={c.id} className={"dock-i" + (drag.over === c.id ? " over" : "")}>
                <Icon name="folder" size={15} /> <span>{c.name}</span><em>{c.count}</em>
              </div>
            ))}
          </div>
          <div data-drop="new" className={"dock-i new" + (drag.over === "new" ? " over" : "")}><Icon name="plus" size={14} /> <span>Yangi kolleksiya</span></div>
          <div className="dock-hint">Oynadan tashqariga olib chiqsangiz — fayl bo'lib boshqa dasturga tushadi</div>
        </aside>
      )}

      {selected.size > 0 && (
        <div className="q-selbar" onMouseDown={(e) => e.stopPropagation()}>
          <span><b>{selected.size}</b> ta tanlandi</span>
          <button className="btn btn-sm" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); openPicker(r.left, r.top - 290, [...selected]); }}><Icon name="collection" size={13} /> Kolleksiyaga</button>
          {curCol && <button className="btn btn-sm" onClick={() => { toggleCol([...selected], curCol.id, false); clearSel(); }}>Kolleksiyadan olish</button>}
          <button className="btn btn-sm" onClick={() => setTagPrompt({ ids: [...selected] })}><Icon name="tag" size={13} /> Teg</button>
          <button className="btn btn-sm btn-danger" onClick={() => askDelete([...selected])}><Icon name="trash" size={13} /> O'chirish</button>
          <button className="btn btn-sm btn-ghost" onClick={clearSel}>Bekor qilish</button>
        </div>
      )}

      {menu && (() => {
        const it = items.find((i) => i.id === menu.id);
        const ids = selected.has(menu.id) ? [...selected] : [menu.id];
        return (
          <ContextMenu
            x={menu.x} y={menu.y}
            items={[
              { label: "Ochish", icon: "external", run: () => setDetailId(menu.id) },
              { label: "Nusxalash", icon: "copy", run: () => copyItem(menu.id) },
              { label: "Kolleksiyaga qo'shish", icon: "collection", run: () => openPicker(menu.x, menu.y, ids) },
              { label: it && it.fav ? "Sevimlilardan olish" : "Sevimlilarga", icon: "heart", run: () => window.nur.lib.update(menu.id, { fav: !(it && it.fav) }) },
              { label: "Teg qo'shish", icon: "tag", run: () => setTagPrompt({ ids }) },
              { label: "Papkada ko'rsatish", icon: "folder", run: () => window.nur.lib.reveal(menu.id) },
              { label: selected.has(menu.id) ? "Tanlovdan olish" : "Tanlash", icon: "select", run: () => toggleSelect(menu.id) },
              { sep: true },
              { label: "O'chirish", icon: "trash", danger: true, run: () => askDelete(ids) },
            ]}
            onClose={() => setMenu(null)}
          />
        );
      })()}

      {picker && (
        <CollectPicker x={picker.x} y={picker.y} cols={cols} inCols={pickerIn}
          onToggle={(colId, on) => toggleCol(picker.ids, colId, on)}
          onCreate={(name) => createCol(name, picker.ids)}
          onClose={() => setPicker(null)} />
      )}

      <SideNav open={navOpen} view={view} filter={filter} counts={navCounts} cols={cols}
        onGo={(v) => { go(v); setQuery(""); }} onFilter={(f) => { go("home"); setFilter(f); }}
        onNewCol={() => setNamePrompt({ title: "Yangi kolleksiya", action: "Yaratish", run: (n) => createCol(n) })}
        onClose={() => setNavOpen(false)} />

      {detailItem && (
        <Detail
          item={detailItem}
          blocked={!!confirm || !!picker || !!namePrompt}
          allTags={tagCounts.map(([t]) => t)}
          cols={cols}
          hasPrev={detailIndex > 0}
          hasNext={detailIndex >= 0 && detailIndex < visible.length - 1}
          onPrev={() => setDetailId(visible[detailIndex - 1].id)}
          onNext={() => setDetailId(visible[detailIndex + 1].id)}
          onClose={() => setDetailId(null)}
          onDelete={() => askDelete([detailId])}
          onCopy={() => copyItem(detailId)}
          onColor={(c) => { setColorFilter(c); setDetailId(null); }}
          onTag={(t) => { go("home"); setFilter("tag:" + t); setDetailId(null); }}
          onCat={(c) => { go("home"); setFilter("tag:" + c); setDetailId(null); }}
          onPickCol={(x, y) => openPicker(x, y, [detailId])}
          onRemoveCol={(colId) => toggleCol([detailId], colId, false)}
          onOpenCol={(colId) => { setDetailId(null); go("col:" + colId); }}
        />
      )}

      {tagPrompt && <TagPrompt ids={tagPrompt.ids} allTags={tagCounts.map(([t]) => t)} onClose={() => setTagPrompt(null)} onDone={(n) => toast(`${n} ta elementga teg qo'shildi`)} />}
      {namePrompt && <NamePrompt {...namePrompt} onSubmit={namePrompt.run} onClose={() => setNamePrompt(null)} />}
      {confirm && <Confirm {...confirm} onClose={() => setConfirm(null)} />}

      {dropping && (
        <div className="q-drop">
          <div className="q-drop-box">
            <Icon name="import" size={26} />
            <div>Qo'yib yuboring — toopla'ga qo'shiladi{curCol ? ` («${curCol.name}» ga)` : ""}</div>
          </div>
        </div>
      )}
    </div>
  );
}

// Kursor yonidagi "ko'chirilayotgan" rasmlar to'plami
function DragGhost({ drag, items }) {
  const list = drag.ids.slice(0, 3).map((id) => items.find((i) => i.id === id)).filter(Boolean);
  return (
    <div className="ghost" style={{ left: drag.over ? Math.max(drag.x + 18, 262) : drag.x + 18, top: drag.y + 10 }}>
      {list.map((it, i) => <img key={it.id} src={thumbUrl(it)} alt="" style={{ transform: `rotate(${(i - (list.length - 1) / 2) * 6}deg)`, zIndex: 3 - i }} />)}
      {drag.ids.length > 1 && <b>{drag.ids.length}</b>}
    </div>
  );
}

// Qidiruv filtrlari: rang palitrasi yoki teglar ro'yxati
function SearchPop({ kind, onClose, color, setColor, tags, sel, setSel }) {
  const ref = useRef(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    const down = (e) => { if (ref.current && !ref.current.contains(e.target) && !e.target.closest(".q-sf")) onClose(); };
    const key = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("mousedown", down); window.addEventListener("keydown", key);
    return () => { window.removeEventListener("mousedown", down); window.removeEventListener("keydown", key); };
  }, [onClose]);
  if (kind === "color") return (
    <div className="spop" ref={ref}>
      <div className="spop-h">Rang bo'yicha <span>{color && <button onClick={() => setColor(null)}>Tozalash</button>}</span></div>
      <div className="spop-pal">
        {COLOR_FAMILIES.map(([c, n]) => <button key={c} className={color === c ? "on" : ""} style={{ background: c }} title={n} onClick={() => { setColor(color === c ? null : c); onClose(); }} />)}
      </div>
      <div className="spop-hue-l">Aniqroq tus</div>
      <input type="range" className="spop-hue" min="0" max="359" defaultValue="210"
        onChange={(e) => setColor(`hsl(${e.target.value}, 85%, 52%)`)} />
      <div className="spop-note">Tanlangan rang va unga yaqin tuslar bor rasmlar — rangi ko'pidan boshlab chiqadi</div>
    </div>
  );
  const list = tags.filter(([t]) => !q || t.includes(q.toLowerCase()));
  const tog = (t) => setSel(sel.includes(t) ? sel.filter((x) => x !== t) : [...sel, t]);
  return (
    <div className="spop" ref={ref}>
      <div className="spop-h">Teg bo'yicha <span>{sel.length > 0 && <button onClick={() => setSel([])}>Tozalash</button>}</span></div>
      <input className="input spop-q" autoFocus placeholder="Tegni qidiring…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="spop-list">
        {list.map(([t, n]) => (
          <button key={t} className={"spop-i" + (sel.includes(t) ? " on" : "")} onClick={() => tog(t)}>
            <span className="spop-ck">{sel.includes(t) && <Icon name="check" size={11} />}</span>{t}<em>{n}</em>
          </button>
        ))}
        {!list.length && <div className="spop-empty">Teg topilmadi</div>}
      </div>
    </div>
  );
}

function Chip({ active, onClick, label, count, icon, cat }) {
  return (
    <button className={"chip" + (active ? " active" : "") + (cat ? " cat" : "")} onClick={onClick}>
      {icon && <Icon name={icon} size={13} />}
      {label}
      {count != null && <span className="count">{count}</span>}
    </button>
  );
}

// ---- Masonry setka: har elementni eng qisqa ustunga joylaymiz (chapdan o'ngga tartib saqlanadi) ----
function Masonry({ items, colW, setColW, selected, onOpen, onSelect, selecting, onMenu, onCopy, onThumbLoad, textHits, onAddTag, onGrab }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // Ctrl + g'ildirak — o'lchamni o'zgartirish
  useEffect(() => {
    const el = ref.current;
    const wheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setColW((w) => Math.max(120, Math.min(420, w + (e.deltaY > 0 ? -20 : 20))));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [setColW]);

  const GAP = 8;
  const cols = Math.max(2, Math.floor((width + GAP) / (colW + GAP)));
  const cw = width ? (width - GAP * (cols - 1)) / cols : colW;
  const columns = useMemo(() => {
    const c = Array.from({ length: cols }, () => ({ h: 0, list: [] }));
    for (const it of items) {
      const ratio = Math.min(2.4, Math.max(0.4, (it.h || 1) / (it.w || 1)));
      let min = c[0];
      for (const col of c) if (col.h < min.h - 1) min = col;
      min.list.push(it);
      min.h += ratio * cw + GAP;
    }
    return c;
  }, [items, cols, cw]);

  return (
    <div className="masonry" ref={ref}>
      {width > 0 && columns.map((col, i) => (
        <div className="m-col" key={i} style={{ width: cw }}>
          {col.list.map((it) => (
            <Card key={it.id} it={it} width={cw} selected={selected.has(it.id)} selecting={selecting}
              onOpen={onOpen} onSelect={onSelect} onMenu={onMenu} onCopy={onCopy} onThumbLoad={onThumbLoad}
              hit={textHits.get(it.id) || null} sug={suggestions(it).slice(0, 3).join("|")} onAddTag={onAddTag} onGrab={onGrab} />
          ))}
        </div>
      ))}
    </div>
  );
}

const fmtDur = (s) => (s == null ? "" : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`);

const Card = React.memo(function Card({ it, width, selected, selecting, onOpen, onSelect, onMenu, onCopy, onThumbLoad, hit, sug, onAddTag, onGrab }) {
  const [hover, setHover] = useState(false);
  const [dur, setDur] = useState(it.duration);
  const ratio = Math.min(2.4, Math.max(0.4, (it.h || 1) / (it.w || 1)));
  const isVideo = it.kind === "video";

  const click = (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || selecting) return onSelect(it.id, e);
    onOpen(it.id);
  };

  return (
    <div
      className={"card" + (selected ? " selected" : "")}
      data-id={it.id}
      style={{ height: Math.round(ratio * width) }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={click}
      onContextMenu={(e) => onMenu(e, it.id)}
      onMouseDown={(e) => onGrab(e, it.id)}
    >
      <img
        src={thumbUrl(it)}
        crossOrigin="anonymous"
        loading="lazy"
        decoding="async"
        draggable={false}
        alt=""
        onLoad={(e) => onThumbLoad(it, e.currentTarget)}
      />
      {isVideo && hover && (
        <video
          src={mediaUrl(it)}
          autoPlay muted loop playsInline
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (isFinite(d)) { setDur(d); if (it.duration == null) { it.duration = d; window.nur.lib.update(it.id, { duration: d }, true); } }
          }}
        />
      )}
      {(isVideo || it.kind === "gif") && (
        <span className="badge">{isVideo ? (dur != null ? fmtDur(dur) : <Icon name="play" size={10} />) : "GIF"}</span>
      )}
      <div className="card-shade" />
      <button className={"card-check" + (selected ? " on" : "")} onClick={(e) => { e.stopPropagation(); onSelect(it.id, e); }} title="Tanlash">
        {selected && <Icon name="check" size={12} stroke={2.4} />}
      </button>
      <button className="card-quick" title="Nusxalash" onClick={(e) => { e.stopPropagation(); onCopy(it.id); }}>
        <Icon name="copy" size={13} />
      </button>
      {hover && sug && !selecting ? (
        // AI takliflari: kursor kelganda chiqadi, bosilsa teg qo'shiladi
        <div className="card-sug" onClick={(e) => e.stopPropagation()}>
          <span className="sug-ic" title="AI taklifi"><Icon name="spark" size={11} /></span>
          {sug.split("|").map((t) => (
            <button key={t} className="sug-chip" title={"#" + t + " tegini qo'shish"} onClick={(e) => { e.stopPropagation(); onAddTag(it.id, t); }}>
              <Icon name="plus" size={10} stroke={2.6} />{t}
            </button>
          ))}
        </div>
      ) : hit ? (
        <div className="card-hit" title="Rasm ichidagi matndan topildi"><Icon name="text" size={11} /><span>{hit}</span></div>
      ) : (
        <div className="card-title">{it.title}</div>
      )}
    </div>
  );
}, (a, b) => a.it.id === b.it.id && a.it.title === b.it.title && a.it.thumb === b.it.thumb && a.it.w === b.it.w && a.it.h === b.it.h
  && a.width === b.width && a.selected === b.selected && a.selecting === b.selecting && a.hit === b.hit && a.sug === b.sug);

// Yuqoridagi AI holati (tayyor bo'lsa ko'rinmaydi — xalaqit bermasin)
function AiPill({ st }) {
  if (!st || st.state === "off" || st.state === "ready") return null;
  const label = st.state === "download" ? `AI modeli yuklanmoqda · ${Math.round((st.progress || 0) * 100)}%`
    : st.state === "loading" ? "AI ishga tushmoqda…"
    : st.state === "working" ? `AI tahlil qilmoqda · ${st.pending}`
    : "AI ishlamadi";
  return (
    <button className={"ai-pill " + st.state} title={st.error || "Rasmlar kompyuterning o'zida tahlil qilinadi: teg takliflari va rasmdagi matn"}
      onClick={() => st.state === "error" && window.nur.ai.retry()}>
      <Icon name="spark" size={13} />
      <span>{label}</span>
      {st.state === "error" && <u>qayta urinish</u>}
    </button>
  );
}

function ContextMenu({ x, y, items, onClose }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ left: x, top: y });
  useLayoutEffect(() => {
    const r = ref.current.getBoundingClientRect();
    setPos({ left: Math.min(x, innerWidth - r.width - 8), top: Math.min(y, innerHeight - r.height - 8) });
  }, [x, y]);
  return (
    <div className="ctx sheet" ref={ref} style={pos} onClick={(e) => e.stopPropagation()}>
      {items.map((m, i) => m.sep ? <div key={i} className="ctx-sep" /> : (
        <button key={i} className={"ctx-item" + (m.danger ? " danger" : "")} onClick={() => { onClose(); m.run(); }}>
          <Icon name={m.icon} size={14} /> <span>{m.label}</span>
          {m.hint && <kbd>{m.hint}</kbd>}
        </button>
      ))}
    </div>
  );
}

function Confirm({ title, body, action, run, onClose }) {
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose(); if (e.key === "Enter") { run(); onClose(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [run, onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet dialog">
        <h3>{title}</h3>
        <p>{body}</p>
        <div className="dialog-actions">
          <button className="btn" onClick={onClose}>Bekor qilish</button>
          <button className="btn btn-danger-solid" onClick={() => { run(); onClose(); }} autoFocus>{action}</button>
        </div>
      </div>
    </div>
  );
}

function TagPrompt({ ids, allTags, onClose, onDone }) {
  const [v, setV] = useState("");
  const tags = v.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
  const last = v.split(",").pop().trim().toLowerCase();
  const sugg = last ? allTags.filter((t) => t.startsWith(last) && !tags.slice(0, -1).includes(t)).slice(0, 6) : allTags.slice(0, 8);
  const submit = async () => {
    if (!tags.length) return;
    await window.nur.lib.tagMany(ids, tags, []);
    onDone(ids.length);
    onClose();
  };
  const pick = (t) => {
    const parts = v.split(",");
    parts[parts.length - 1] = " " + t;
    setV(parts.join(",").replace(/^ /, "") + ", ");
  };
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet dialog">
        <h3>{ids.length} ta elementga teg qo'shish</h3>
        <input className="input" style={{ width: "100%" }} autoFocus placeholder="masalan: logo, ui, qizil"
          value={v} onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") onClose(); }} />
        {sugg.length > 0 && (
          <div className="tag-sugg">{sugg.map((t) => <button key={t} className="chip" onClick={() => pick(t)}>{t}</button>)}</div>
        )}
        <p className="hint">Bir nechta tegni vergul bilan ajrating.</p>
        <div className="dialog-actions">
          <button className="btn" onClick={onClose}>Bekor qilish</button>
          <button className="btn btn-primary" onClick={submit} disabled={!tags.length}>Qo'shish</button>
        </div>
      </div>
    </div>
  );
}

function Empty({ onImport }) {
  return (
    <div className="q-empty">
      <div className="q-empty-art">
        <span /><span /><span><svg viewBox="0 0 16 16" aria-hidden><path fill="currentColor" d="M8 0C8.6 5 9.9 6.5 16 8C9.9 9.5 8.6 11 8 16C7.4 11 6.1 9.5 0 8C6.1 6.5 7.4 5 8 0Z" /></svg></span>
      </div>
      <h2>toopla hali bo'sh</h2>
      <p>Ilhom beradigan rasm va videolarni shu yerga yig'ing.</p>
      <div className="q-empty-ways">
        <div><kbd>Sudrab tashlang</kbd> fayl yoki papkani oynaga</div>
        <div><kbd>{/Mac/.test(navigator.userAgent) ? "⌘ V" : "Ctrl V"}</kbd> rasm yoki havolani qo'ying</div>
        <div><kbd>Havola</kbd> qidiruv qatoriga qo'yib Enter bosing</div>
        <div><kbd>Kengaytma</kbd> brauzerdan bir bosishda</div>
      </div>
      <button className="btn btn-primary" onClick={onImport}><Icon name="import" size={14} /> Fayllarni tanlash</button>
    </div>
  );
}
