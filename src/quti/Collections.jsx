// Kolleksiyalar: yon menyu, kolleksiyalar qatori, "kolleksiyaga qo'shish" tanlagichi, nom so'rash oynasi.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "../ui/icons.jsx";

export const ago = (t) => {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return "hozirgina";
  if (s < 3600) return Math.floor(s / 60) + " daq oldin";
  if (s < 86400) return Math.floor(s / 3600) + " soat oldin";
  if (s < 86400 * 30) return Math.floor(s / 86400) + " kun oldin";
  if (s < 86400 * 365) return Math.floor(s / 86400 / 30) + " oy oldin";
  return Math.floor(s / 86400 / 365) + " yil oldin";
};

// ☰ bosilganda chapdan chiqadigan menyu
// Yon menyu — setka ustida suzib chiqadi; bandni, bo'sh joyni bosish yoki Esc bilan yopiladi
export function SideNav({ open, view, filter, counts, cols, onGo, onFilter, onNewCol, onClose }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  const Item = ({ icon, label, active, count, onClick }) => (
    <button className={"nav-i" + (active ? " on" : "")} onClick={() => { onClick(); onClose(); }}>
      <Icon name={icon} size={15} /> <span>{label}</span>{count ? <em>{count}</em> : null}
    </button>
  );
  return (
    <div className="nav-layer" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <nav className="nav">
        <Item icon="home" label="Bosh sahifa" active={view === "home" && filter === "all"} onClick={() => onGo("home")} />
        <Item icon="collection" label="Kolleksiyalar" active={view === "collections"} onClick={() => onGo("collections")} />
        <Item icon="heart" label="Sevimlilar" active={view === "home" && filter === "fav"} count={counts.fav} onClick={() => onFilter("fav")} />
        <Item icon="video" label="Videolar" active={view === "home" && filter === "video"} count={counts.video} onClick={() => onFilter("video")} />
        <Item icon="untagged" label="Teglanmagan" active={view === "home" && filter === "untagged"} count={counts.untagged} onClick={() => onFilter("untagged")} />
        <div className="nav-h">Kolleksiyalar</div>
        {cols.map((c) => (
          <button key={c.id} className={"nav-i sub" + (view === "col:" + c.id ? " on" : "")} onClick={() => { onGo("col:" + c.id); onClose(); }}>
            <i /> <span>{c.name}</span><em>{c.count || ""}</em>
          </button>
        ))}
        <button className="nav-i sub add" onClick={() => { onNewCol(); onClose(); }}><Icon name="plus" size={13} /> <span>Yangi kolleksiya</span></button>
      </nav>
    </div>
  );
}

// Kolleksiya muqovasi: chapda katta, o'ngda ikki kichik rasm
function Cover({ cover }) {
  const src = (i) => (cover[i] ? `nur-media://${cover[i]}` : null);
  return (
    <div className="cc-cover">
      {[0, 1, 2].map((i) => (src(i) ? <img key={i} src={src(i)} alt="" draggable={false} loading="lazy" /> : <span key={i} />))}
    </div>
  );
}

export function CollectionsRow({ cols, onOpen, onExport, onRename, onDelete, onNew, dropOver }) {
  const [menu, setMenu] = useState(null); // kolleksiya id
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!(e.target instanceof Element && e.target.closest(".cc-menu"))) setMenu(null); };
    const k = (e) => e.key === "Escape" && setMenu(null);
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("mousedown", close); window.removeEventListener("keydown", k); };
  }, [menu]);
  return (
    <section className="cc-sec">
      <div className="cc-head">
        <span>{cols.length} ta kolleksiya</span>
      </div>
      {cols.length === 0 ? (
        <button className="cc-empty" onClick={onNew}>
          <Icon name="plus" size={18} />
          <b>Birinchi kolleksiyani yarating</b>
          <span>Rasmlarni loyiha yoki mavzu bo'yicha guruhlang. Pastdagi rasmlarni tanlab, kolleksiyaga qo'shing.</span>
        </button>
      ) : (
        <div className={"cc-row" + (menu ? " focusing" : "")}>
          {cols.map((c) => (
            <div key={c.id} data-drop={c.id} className={"cc" + (menu === c.id ? " focus" : "") + (dropOver === c.id ? " drop" : "")}>
              <button className="cc-open" onClick={() => onOpen(c.id)} onContextMenu={(e) => { e.preventDefault(); setMenu(c.id); }}>
                <Cover cover={c.cover} />
              </button>
              <div className="cc-info">
                <div>
                  <b>{c.name}</b>
                  <span>{c.count} ta · {ago(c.updated || c.created)}</span>
                </div>
                <button className="cc-more" title="Amallar" onClick={() => setMenu(menu === c.id ? null : c.id)}><Icon name="more" size={15} /></button>
              </div>
              {menu === c.id && (
                <div className="cc-menu">
                  <button onClick={() => { setMenu(null); onExport(c); }}><Icon name="external" size={13} /> Eksport</button>
                  <button onClick={() => { setMenu(null); onRename(c); }}><Icon name="edit" size={13} /> Nomi</button>
                  <button className="danger" onClick={() => { setMenu(null); onDelete(c); }}><Icon name="trash" size={13} /> O'chirish</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// "Kolleksiyaga qo'shish" — ro'yxat (belgilangani ✓), qidirish va yangi yaratish bir joyda
export function CollectPicker({ x, y, cols, inCols, onToggle, onCreate, onClose }) {
  const ref = useRef(null);
  const [q, setQ] = useState("");
  const [pos, setPos] = useState({ left: x, top: y });
  useLayoutEffect(() => {
    const r = ref.current.getBoundingClientRect();
    setPos({ left: Math.max(8, Math.min(x, innerWidth - r.width - 8)), top: Math.max(8, Math.min(y, innerHeight - r.height - 8)) });
  }, [x, y]);
  useEffect(() => {
    const close = (e) => { if (!ref.current.contains(e.target)) onClose(); };
    setTimeout(() => window.addEventListener("mousedown", close), 0);
    return () => window.removeEventListener("mousedown", close);
  }, [onClose]);
  const list = cols.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()));
  const exact = cols.some((c) => c.name.toLowerCase() === q.trim().toLowerCase());
  return (
    <div className="picker sheet" ref={ref} style={pos} onClick={(e) => e.stopPropagation()}>
      <input className="picker-in" autoFocus placeholder="Kolleksiya qidiring yoki yarating…" value={q} onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          if (e.key === "Enter" && q.trim()) { if (!exact) onCreate(q.trim()); else onToggle(list[0].id, !inCols.has(list[0].id)); onClose(); }
        }} />
      <div className="picker-list">
        {list.map((c) => (
          <button key={c.id} className="picker-i" onClick={() => onToggle(c.id, !inCols.has(c.id))}>
            <span className={"picker-box" + (inCols.has(c.id) ? " on" : "")}>{inCols.has(c.id) && <Icon name="check" size={11} stroke={2.6} />}</span>
            <span className="picker-n">{c.name}</span><em>{c.count}</em>
          </button>
        ))}
        {!list.length && !q.trim() && <div className="picker-none">Hali kolleksiya yo'q</div>}
      </div>
      {q.trim() && !exact && (
        <button className="picker-new" onClick={() => { onCreate(q.trim()); onClose(); }}><Icon name="plus" size={13} /> "{q.trim()}" kolleksiyasini yaratish</button>
      )}
    </div>
  );
}

export function NamePrompt({ title, initial = "", action, onSubmit, onClose }) {
  const [v, setV] = useState(initial);
  const submit = () => { if (v.trim()) { onSubmit(v.trim()); onClose(); } };
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet dialog">
        <h3>{title}</h3>
        <input className="input" style={{ width: "100%", marginTop: 8 }} autoFocus placeholder="masalan: Neptun loyihasi" value={v}
          onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") onClose(); }} />
        <div className="dialog-actions">
          <button className="btn" onClick={onClose}>Bekor qilish</button>
          <button className="btn btn-primary" disabled={!v.trim()} onClick={submit}>{action}</button>
        </div>
      </div>
    </div>
  );
}
