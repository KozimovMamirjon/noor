import React, { useEffect, useRef, useState } from "react";
import { Icon } from "../ui/icons.jsx";
import { useToast } from "../ui/toast.jsx";
import { extractColors } from "./colors.js";
import { mediaUrl, thumbUrl, suggestions, CATS, catOf } from "./Quti.jsx";

const fmtSize = (b) => (b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1e3)) + " KB");
const OYLAR = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
const fmtDate = (t) => { const d = new Date(t); return `${d.getDate()} ${OYLAR[d.getMonth()]} ${d.getFullYear()}`; };
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

// Yengil ko'rish oynasi: orqada setka xiralashib ko'rinadi, rasm — chapda, ma'lumot — o'ngda ixcham ustunda
export default function Detail({ item, blocked, allTags, cols, hasPrev, hasNext, onPrev, onNext, onClose, onDelete, onCopy, onColor, onTag, onCat, onPickCol, onRemoveCol, onOpenCol }) {
  const [title, setTitle] = useState(item.title);
  const [tagInput, setTagInput] = useState("");
  const [addingTag, setAddingTag] = useState(false);
  const [colors, setColors] = useState(item.colors || []);
  const [dims, setDims] = useState(null);
  const [catMenu, setCatMenu] = useState(false);
  const toast = useToast();
  const tagRef = useRef(null);

  useEffect(() => { setTitle(item.title); setColors(item.colors || []); setTagInput(""); setAddingTag(false); setDims(null); setCatMenu(false); }, [item.id]); // eslint-disable-line

  useEffect(() => {
    const k = (e) => {
      if (blocked) return;
      const inField = (e.target instanceof Element && e.target.closest("input, textarea"));
      if (e.key === "Escape") { if (inField) e.target.blur(); else if (catMenu) setCatMenu(false); else onClose(); }
      if (inField) return;
      if (e.key === "ArrowLeft" && hasPrev) onPrev();
      if (e.key === "ArrowRight" && hasNext) onNext();
      if (e.key === "Delete" || (e.metaKey && e.key === "Backspace")) onDelete();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") onCopy();
      if (e.key.toLowerCase() === "t") { e.preventDefault(); setAddingTag(true); setTimeout(() => tagRef.current?.focus(), 0); }
      if (e.key.toLowerCase() === "f") window.nur.lib.update(item.id, { fav: !item.fav });
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [blocked, hasPrev, hasNext, onPrev, onNext, onClose, onDelete, onCopy, catMenu, item.id, item.fav]);

  const saveTitle = () => {
    const t = title.trim();
    if (t && t !== item.title) window.nur.lib.update(item.id, { title: t });
  };
  // Oyna fon bosilib yopilsa ham nom saqlansin
  const titleRef = useRef({ id: item.id, title: item.title, orig: item.title });
  titleRef.current = { id: item.id, title, orig: item.title };
  useEffect(() => () => {
    const { id, title: t, orig } = titleRef.current;
    if (t.trim() && t.trim() !== orig) window.nur.lib.update(id, { title: t.trim() });
  }, [item.id]);

  const tags = item.tags || [];
  const addTag = (raw) => {
    const add = raw.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
    if (!add.length) return;
    window.nur.lib.tagMany([item.id], add, []);
    setTagInput("");
  };
  const removeTag = (t) => window.nur.lib.tagMany([item.id], [], [t]);
  // AI takliflari: qo'shish yoki "kerak emas" (qayta taklif qilinmaydi)
  const aiSug = suggestions(item);
  const dismiss = (t) => window.nur.lib.update(item.id, { aiNo: [...new Set([...(item.aiNo || []), t])] });
  const sugg = tagInput.trim() ? allTags.filter((t) => t.startsWith(tagInput.trim().toLowerCase()) && !tags.includes(t)).slice(0, 5) : [];

  const cat = catOf(item);
  const catByAi = item.cat === undefined && !!cat;
  const setCat = (c) => { window.nur.lib.update(item.id, { cat: c }); setCatMenu(false); };
  const myCols = (item.cols || []).map((id) => cols.find((c) => c.id === id)).filter(Boolean);

  const onMediaLoad = (el, w, h) => {
    setDims([w, h]);
    if (!colors.length) {
      try {
        const c = extractColors(el);
        setColors(c);
        window.nur.lib.update(item.id, { colors: c }, true);
      } catch (_) {}
    }
  };
  const copyHex = (c) => { navigator.clipboard.writeText(c); toast(c + " nusxalandi"); };

  const isVideo = item.kind === "video";
  const kindLabel = isVideo ? "Video" : item.kind === "gif" ? "GIF" : "Rasm";
  const src = item.source && /^https?:/.test(item.source) ? item.source : null;
  return (
    <div className="overlay dv-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dv sheet">
        <div className="dv-media">
          {isVideo ? (
            <video key={item.id} src={mediaUrl(item)} controls autoPlay loop poster={item.thumb ? thumbUrl(item) : undefined}
              onLoadedMetadata={(e) => { const v = e.currentTarget; setDims([v.videoWidth, v.videoHeight]); if (item.duration == null && isFinite(v.duration)) window.nur.lib.update(item.id, { duration: v.duration }, true); }} />
          ) : (
            <img key={item.id} src={mediaUrl(item)} crossOrigin="anonymous" alt="" draggable={false}
              onLoad={(e) => onMediaLoad(e.currentTarget, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)} />
          )}
          {isVideo && !colors.length && item.thumb && (
            <img className="hidden-probe" src={thumbUrl(item)} crossOrigin="anonymous" alt="" onLoad={(e) => onMediaLoad(e.currentTarget, dims?.[0], dims?.[1])} />
          )}
          <button className="dv-nav l" disabled={!hasPrev} onClick={onPrev} title="Oldingi (←)"><Icon name="chevL" size={18} stroke={2} /></button>
          <button className="dv-nav r" disabled={!hasNext} onClick={onNext} title="Keyingi (→)"><Icon name="chevR" size={18} stroke={2} /></button>
          <button className="dv-tool" title="Dasturda ochish" onClick={() => window.nur.lib.openFile(item.id)}><Icon name="external" size={14} /></button>
        </div>

        <aside className="dv-side">
          <div className="dv-top">
            {src ? (
              <button className="dv-src" onClick={() => window.nur.openExternal(src)} title={src}>
                <i /> <span>{host(src)}</span> <Icon name="external" size={11} />
              </button>
            ) : <span className="dv-src plain"><i /> {kindLabel}</span>}
            <button className="dv-x" onClick={onClose} title="Yopish (Esc)"><Icon name="close" size={14} /></button>
          </div>

          <div className="dv-title-row">
            <textarea
              className="dv-title"
              value={title}
              rows={2}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
              spellCheck={false}
            />
            <button className={"dv-fav" + (item.fav ? " on" : "")} title={item.fav ? "Sevimlilardan olish (F)" : "Sevimlilarga (F)"}
              onClick={() => window.nur.lib.update(item.id, { fav: !item.fav })}>
              <Icon name={item.fav ? "heartFill" : "heart"} size={15} />
            </button>
          </div>
          <div className="dv-meta">{src ? kindLabel + " · " : ""}{fmtDate(item.createdAt)} · {fmtSize(item.size)}{dims && dims[0] ? ` · ${dims[0]}×${dims[1]}` : ""}</div>

          <Section title="Turi">
            <div className="dv-cat-wrap">
              <button className={"dv-cat" + (cat ? "" : " none")} onClick={() => setCatMenu((v) => !v)} title={catByAi ? "AI aniqlagan tur — o'zgartirish uchun bosing" : "Turini o'zgartirish"}>
                {catByAi && <Icon name="spark" size={11} />}
                <span>{cat || "Tanlanmagan"}</span>
                <Icon name="chevD" size={12} />
              </button>
              {cat && <button className="dv-link" onClick={() => onCat(cat)}>Hammasini ko'rish</button>}
              {catMenu && (
                <div className="dv-cat-menu sheet">
                  {CATS.map((c) => (
                    <button key={c} className={c === cat ? "on" : ""} onClick={() => setCat(c)}>{c}{c === cat && <Icon name="check" size={12} stroke={2.4} />}</button>
                  ))}
                  <button className="muted" onClick={() => setCat(null)}>Turi yo'q</button>
                </div>
              )}
            </div>
          </Section>

          <Section title="Kolleksiyalar">
            <div className="dv-chips">
              {myCols.map((c) => (
                <span key={c.id} className="dv-chip">
                  <button onClick={() => onOpenCol(c.id)}>{c.name}</button>
                  <button className="x" onClick={() => onRemoveCol(c.id)} title="Kolleksiyadan olish"><Icon name="close" size={9} stroke={2.2} /></button>
                </span>
              ))}
              <button className="dv-add" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onPickCol(r.left, r.bottom + 6); }}>
                <Icon name="plus" size={11} stroke={2.2} /> {myCols.length ? "" : "Kolleksiyaga qo'shish"}
              </button>
            </div>
          </Section>

          <Section title="Teglar">
            <div className="dv-chips">
              {tags.map((t) => (
                <span key={t} className="dv-chip">
                  <button onClick={() => onTag(t)}>{t}</button>
                  <button className="x" onClick={() => removeTag(t)} title="Olib tashlash"><Icon name="close" size={9} stroke={2.2} /></button>
                </span>
              ))}
              {addingTag ? (
                <input
                  ref={tagRef}
                  className="dv-tag-in"
                  autoFocus
                  placeholder="teg…"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onBlur={() => { if (tagInput.trim()) addTag(tagInput); setAddingTag(false); }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(tagInput); }
                    if (e.key === "Escape") { setTagInput(""); setAddingTag(false); }
                    if (e.key === "Backspace" && !tagInput && tags.length) removeTag(tags[tags.length - 1]);
                  }}
                />
              ) : (
                <button className="dv-add" title="Teg qo'shish (T)" onClick={() => { setAddingTag(true); }}><Icon name="plus" size={11} stroke={2.2} /></button>
              )}
            </div>
            {sugg.length > 0 && <div className="tag-sugg">{sugg.map((t) => <button key={t} className="chip" onMouseDown={(e) => e.preventDefault()} onClick={() => addTag(t)}>{t}</button>)}</div>}
            {aiSug.length > 0 && (
              <div className="d-ai">
                <div className="d-ai-head"><Icon name="spark" size={11} /> AI taklifi</div>
                <div className="d-ai-chips">
                  {aiSug.map((t) => (
                    <span key={t} className="d-ai-chip">
                      <button onClick={() => addTag(t)} title="Qo'shish"><Icon name="plus" size={10} stroke={2.6} />{t}</button>
                      <button className="x" onClick={() => dismiss(t)} title="Kerak emas"><Icon name="close" size={9} stroke={2.2} /></button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </Section>

          {item.ai && item.ai.text && (
            <Section title="Rasmdagi matn" action={<button className="dv-link" onClick={() => { navigator.clipboard.writeText(item.ai.text); toast("Matn nusxalandi"); }}>Nusxalash</button>}>
              <div className="d-ocr">{item.ai.text}</div>
            </Section>
          )}

          {colors.length > 0 && (
            <Section title="Ranglar">
              <div className="dv-colors">
                {colors.map((c) => (
                  <button key={c} className="dv-sw" style={{ background: c }} title={c + " — bosing: nusxalash · o'ng tugma: shu rangdagilar"} onClick={() => copyHex(c)}
                    onContextMenu={(e) => { e.preventDefault(); onColor(c); }} />
                ))}
              </div>
            </Section>
          )}

          <div className="dv-actions">
            <button className="btn btn-primary" onClick={onCopy}><Icon name="copy" size={13} /> Nusxalash</button>
            <button className="btn btn-icon" title="Papkada ko'rsatish" onClick={() => window.nur.lib.reveal(item.id)}><Icon name="folder" size={14} /></button>
            <button className="btn btn-icon btn-danger" title="O'chirish (Del)" onClick={onDelete}><Icon name="trash" size={14} /></button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Section({ title, action, children }) {
  return (
    <div className="dv-sec">
      <div className="dv-sec-title"><span>{title}</span>{action}</div>
      {children}
    </div>
  );
}
