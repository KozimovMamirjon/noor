import React, { useEffect, useState } from "react";
import { NurLogo, AppIcon } from "../brand.jsx";
import { Icon } from "../ui/icons.jsx";
import { useToast } from "../ui/toast.jsx";
import { WinBar } from "../ui/WinControls.jsx";
import "./hub.css";

export default function Hub() {
  const [info, setInfo] = useState(null);
  const [count, setCount] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showExt, setShowExt] = useState(false);
  const [progress, setProgress] = useState({}); // { ilova: 0..1 }
  const yangi = useYangilash();
  const toast = useToast();

  const refresh = () => {
    window.nur.info().then(setInfo);
    window.nur.lib.list().then((l) => setCount(l.length));
  };
  useEffect(() => {
    refresh();
    const off = [
      window.nur.onLibraryChanged(refresh),
      window.nur.onAppChanged(refresh),
      window.nur.onAppProgress(({ id, progress: p }) => setProgress((all) => (id in all ? { ...all, [id]: p } : all))),
    ];
    return () => off.forEach((f) => f());
  }, []);

  // orool oyna ochmaydi: ekran tepasida yoqiladi yoki o'chiriladi
  const toggle = async (a) => {
    const on = await window.nur.orool.toggle(!a.on);
    toast(on ? "orool yoqildi. Sichqonchani ekran tepasining o'rtasiga olib boring" : "orool o'chirildi", { ms: 4000 });
    refresh();
  };
  const open = (a) => {
    window.nur.openApp(a.id);
    toast(a.name + " ochilmoqda…", { ms: 1400 });
  };
  const install = async (a) => {
    setProgress((p) => ({ ...p, [a.id]: 0 }));
    const r = await window.nur.installApp(a.id);
    setProgress(({ [a.id]: _, ...rest }) => rest);
    if (r && r.ok) toast(a.name + " o'rnatildi");
    else if (r) toast(a.name + " o'rnatilmadi: " + r.error, { kind: "err", ms: 6000 });
    refresh();
  };

  if (!info) return <div className="hub" />;
  const extra = { quti: count != null ? ` · ${count} ta` : "", ooqi: " · internetsiz" };
  // Kartaning pastki qismi: yuklanmoqda / o'rnatilmagan / yangilash bor / tayyor
  const cardState = (a) => {
    if (a.id in progress) {
      const p = progress[a.id];
      return {
        meta: p < 1 ? `Yuklanmoqda · ${Math.floor(p * 100)}%` : "O'rnatilmoqda…",
        progress: p,
        action: <button className="btn btn-sm" disabled>Kuting</button>,
      };
    }
    if (!a.installed) return {
      meta: mb(a.size) + " yuklanadi",
      action: <button className="btn btn-accent btn-sm" onClick={() => install(a)}>O'rnatish</button>,
    };
    if (a.id === "orool") return {
      meta: a.on ? "Yoqilgan" : `Versiya ${a.version}`,
      action: (
        <span className="app-actions">
          {a.update && <button className="btn btn-sm" onClick={() => install(a)}>Yangilash</button>}
          <button className={"btn btn-sm" + (a.on ? "" : " btn-primary")} onClick={() => toggle(a)}>{a.on ? "O'chirish" : "Yoqish"}</button>
        </span>
      ),
    };
    return {
      meta: `Versiya ${a.version}${extra[a.id] || ""}`,
      action: (
        <span className="app-actions">
          {a.update && <button className="btn btn-sm" onClick={() => install(a)}>Yangilash</button>}
          <button className="btn btn-primary btn-sm" onClick={() => open(a)}>Ochish</button>
        </span>
      ),
      onClick: () => open(a),
    };
  };

  return (
    <div className="hub">
      <WinBar title="noor apps" />
      <div className="hub-body">
        <header className="hub-head">
          <NurLogo size={22} />
          <span className="hub-acts no-drag">
            {yangi.s === "tayyor" && <button className="hub-yangi" onClick={() => window.nur.yangilash.ornat()}>{yangi.v} ga yangilash</button>}
            <button className="btn btn-ghost" onClick={() => setShowSettings(true)}>
              <Icon name="settings" size={15} /> Sozlamalar
            </button>
          </span>
        </header>

        <section className="hub-hero">
          <div className="hero-copy">
            <h1>Xush kelibsiz</h1>
            <p>Kundalik ishlaringizni osonlashtiradigan ilovalar — hammasi bir joyda, hammasi sizniki.</p>
          </div>
          <div className="hero-dots" aria-hidden>noor</div>
        </section>

        <div className="hub-grid">
          {info.apps.map((a) => (
            <React.Fragment key={a.id}>
              <AppCard
                icon={<AppIcon app={a.id} size={30} />}
                name={a.name}
                platform={a.platform}
                description={a.description}
                {...cardState(a)}
              />
              {/* Kengaytma toopla'ga saqlaydi — usiz foydasi yo'q */}
              {a.id === "quti" && a.installed && (
                <AppCard
                  icon={<ExtIcon />}
                  name="toopla kengaytmasi"
                  platform="Chrome / Edge / Yandex uchun"
                  description="Pinterest, Behance yoki istalgan saytdan bir bosishda toopla'ga saqlang."
                  meta="Versiya 0.1.0"
                  action={<button className="btn btn-sm" onClick={() => setShowExt(true)}>O'rnatish</button>}
                  onClick={() => setShowExt(true)}
                />
              )}
            </React.Fragment>
          ))}
          <div className="app-card app-card-soon">
            <AppIcon app="soon" size={30} />
            <div className="app-name">Keyingi ilova</div>
            <div className="app-platform">Tez orada</div>
            <p className="app-desc">Navbatdagi ehtiyojingizni ayting — shu yerda paydo bo'ladi.</p>
          </div>
        </div>

        <footer className="hub-foot">
          <span>noor · v{info.version}</span>
          {info.apps.some((a) => a.id === "quti" && a.installed) && <span>Kutubxona: {info.settings.libraryDir}</span>}
        </footer>
      </div>

      {showSettings && <Settings info={info} onClose={() => setShowSettings(false)} onChange={refresh} />}
      {showExt && <ExtensionGuide info={info} onClose={() => setShowExt(false)} />}
    </div>
  );
}

// noor o'zini yangilaydi: holati asosiy jarayondan keladi (electron/yangilash.cjs)
function useYangilash() {
  const [h, setH] = useState({ s: "" });
  useEffect(() => { window.nur.yangilash.holat().then(setH); return window.nur.yangilash.onHolat(setH); }, []);
  return h;
}
function Yangilanish({ versiya }) {
  const h = useYangilash(), band = h.s === "qidirilmoqda" || h.s === "yuklanmoqda";
  const hint = {
    qidirilmoqda: "Tekshirilmoqda…", yangi: `Eng yangi versiya turibdi: ${versiya}.`, xato: "Tekshirib bo'lmadi. Internetni ko'rib, qayta bosing.",
    yuklanmoqda: `${h.v} yuklanmoqda · ${Math.floor((h.p || 0) * 100)}%`, tayyor: `${h.v} tayyor. Kompyuter bo'sh turganda o'zi o'rnatiladi.`,
  }[h.s] || "Yangi versiyani noor o'zi topib o'rnatadi.";
  return (
    <Row label="Yangilanish" hint={hint}>
      {h.s === "tayyor" ? <button className="btn btn-sm btn-primary" onClick={() => window.nur.yangilash.ornat()}>Hozir yangilash</button>
        : <button className="btn btn-sm" disabled={band} onClick={() => window.nur.yangilash.tekshir()}>Tekshirish</button>}
    </Row>
  );
}

const mb = (n) => Math.max(1, Math.round(n / 1e6)) + " MB";

function AppCard({ icon, name, platform, description, meta, action, progress, onClick }) {
  return (
    <div className="app-card" onDoubleClick={onClick}>
      {icon}
      <div className="app-name">{name}</div>
      <div className="app-platform">{platform}</div>
      <p className="app-desc">{description}</p>
      <div className="app-foot">
        <span className="app-meta">{meta}</span>
        {action}
      </div>
      {progress != null && <div className="app-bar"><i style={{ transform: `scaleX(${progress})` }} /></div>}
    </div>
  );
}

function ExtIcon() {
  return (
    <div className="ext-icon">
      <AppIcon app="quti" size={30} />
      <span className="ext-badge"><Icon name="puzzle" size={10} stroke={2} /></span>
    </div>
  );
}

function Modal({ title, onClose, children, width = 520 }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet modal" style={{ width }}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Yopish"><Icon name="close" /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// YouTube, Instagram, Pinterest videolarini asl sifatda olish uchun yt-dlp
function VideoTool() {
  const [st, setSt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { window.nur.tools.status().then(setSt); }, []);
  const install = async () => {
    setBusy(true); setErr("");
    const r = await window.nur.tools.installYtDlp();
    setBusy(false);
    if (!r.ok) setErr(r.error);
    setSt(await window.nur.tools.status());
  };
  return (
    <Row label="Video yuklovchi" hint={<>
      YouTube, Instagram, Pinterest va TikTok videolarini asl sifatda saqlaydi. {st && st.ytdlp && !st.ffmpeg ? "Eng yuqori sifat uchun ffmpeg (~120 MB) yetishmayapti." : !(st && st.ytdlp) && "yt-dlp (~18 MB) va ffmpeg (~120 MB) rasmiy manbadan yuklanadi."}
      {err && <span className="set-err">{err}</span>}
    </>}>
      {st && st.ytdlp && st.ffmpeg ? <span className="set-ok">O'rnatilgan</span> : (
        <button className="btn btn-sm" disabled={busy || !st} onClick={install}>{busy ? "Yuklanmoqda…" : "O'rnatish"}</button>
      )}
    </Row>
  );
}

function Settings({ info, onClose, onChange }) {
  const [s, setS] = useState(info.settings);
  const [ask, setAsk] = useState(null); // o'chirishni tasdiqlash kutilayotgan ilova
  const toopla = info.apps.some((a) => a.id === "quti" && a.installed);
  const [o, setO] = useState(info.orool);
  const [auto, setAuto] = useState(info.autostart);
  const hasOrool = info.apps.some((a) => a.id === "orool" && a.installed);
  const setOrool = async (patch) => setO(await window.nur.orool.set(patch));
  const removable = info.apps.filter((a) => a.installed && a.managed);
  const pick = async () => {
    setS(await window.nur.pickLibrary());
    onChange();
  };
  const KEEP = { quti: "Rasm va videolaringiz papkada qoladi.", orool: "Loyihalar va ish vaqtingiz qoladi.", ooqi: "Saqlangan so'zlaringiz qoladi." };
  return (
    <Modal title="Sozlamalar" onClose={onClose} width={560}>
      <Group>
        <Switch label="Kompyuter bilan birga ochilsin" hint="noor fonda ishga tushadi, oynasi chiqmaydi." on={auto} set={async (v) => setAuto(await window.nur.setAutostart(v))} />
        <Yangilanish versiya={info.version} />
      </Group>
      {hasOrool && (
        <Group app="orool" title="orool">
          <Switch label="Namoz vaqti" hint="10 daqiqa oldin eslatadi, vaqti kirganda musiqa va taymerni to'xtatadi." on={o.prayer} set={(v) => setOrool({ prayer: v })} />
          <Row label="Shahar" off={!o.prayer}>
            <span className="set-select">
              <select value={o.city} disabled={!o.prayer} aria-label="Shahar" onChange={(e) => setOrool({ city: e.target.value })}>{o.cities.map((c) => <option key={c}>{c}</option>)}</select>
              <Icon name="chevD" size={13} />
            </span>
          </Row>
          <Switch label="Katta oynada ingichka chiziq" hint="Oyna butun ekranga yoyilsa, orolcha varaqlarni to'smaydi." on={o.line} set={(v) => setOrool({ line: v })} />
          <Switch label="Bildirishnomalar orolchada" hint="Windows burchakdagi oynachasini chiqarmaydi. orool o'chsa, hammasi avvalgidek qaytadi." on={o.note} set={(v) => setOrool({ note: v })} />
          {o.claudeBor && <Switch label="Claude'ga orolchadan javob berish" hint={o.claudeErr || "Claude Code ruxsat so'rasa yoki savol bersa, javob tugmalari orolchada chiqadi. Buning uchun Claude sozlamasiga ikkita yozuv qo'shiladi."} on={o.claude} set={(v) => setOrool({ claude: v })} />}
          <HideIn list={o.yoq} set={(yoq) => setOrool({ yoq })} />
        </Group>
      )}
      {toopla && (
        <Group app="quti" title="toopla">
          <Row label="Kutubxona papkasi" hint={<span className="set-path" title={s.libraryDir}>{s.libraryDir}</span>}>
            <button className="btn btn-sm" onClick={() => window.nur.openPath(s.libraryDir)}>Ochish</button>
            <button className="btn btn-sm" onClick={pick}>O'zgartirish</button>
          </Row>
          <Switch label="AI tahlil" hint="Rasmlarga teg taklif qiladi, ichidagi matnni o'qiydi. Hammasi kompyuterning o'zida. Birinchi marta ~330 MB yuklanadi." on={s.ai} set={async (v) => setS(await window.nur.setSettings({ ai: v }))} />
          <VideoTool />
        </Group>
      )}
      {removable.length > 0 && (
        <Group title="O'rnatilgan ilovalar">
          {removable.map((a) => (
            <Row key={a.id} icon={<AppIcon app={a.id} size={26} />} label={a.name} hint={ask === a.id && `${KEEP[a.id] || ""} noor yopilib, qayta ochiladi.`}>
              {ask === a.id ? <>
                <button className="btn btn-sm" onClick={() => setAsk(null)}>Qolsin</button>
                <button className="btn btn-sm btn-danger" onClick={() => window.nur.removeApp(a.id)}>Olib tashlansin</button>
              </> : <button className="btn btn-sm btn-ghost" onClick={() => setAsk(a.id)}>Olib tashlash</button>}
            </Row>
          ))}
        </Group>
      )}
      <p className="set-foot">noor {info.version}. Oynani yopsangiz ham soat yonida ishlab turadi. Butunlay chiqish: soat yonidagi noor belgisi, keyin Chiqish.</p>
    </Modal>
  );
}

// Sozlamalar: har ilova o'z guruhida, ichida qatorlar
function Group({ app, title, children }) {
  return (
    <section className="set-group">
      {title && <h4>{app && <AppIcon app={app} size={18} />}{title}</h4>}
      <div className="set-card">{children}</div>
    </section>
  );
}
function Row({ icon, label, hint, off, children, as: Tag = "div" }) {
  return (
    <Tag className={"set-row" + (off ? " off" : "")}>
      {icon}
      <div className="set-text">
        <div className="set-label">{label}</div>
        {hint && <div className="set-hint">{hint}</div>}
      </div>
      <div className="set-actions">{children}</div>
    </Tag>
  );
}
// orool chiqmaydigan dasturlar: hozir ochiq turganlaridan tanlanadi
function HideIn({ list, set }) {
  const [open, setOpen] = useState([]);
  const load = () => window.nur.orool.apps().then(setOpen);
  useEffect(() => { load(); window.addEventListener("focus", load); return () => window.removeEventListener("focus", load); }, []);
  const rest = open.filter((a) => !list.some((x) => x.exe === a.exe));
  return (
    <Row label="Chiqmaydigan dasturlar" hint={<>
      To'liq ekrandagi video, o'yin va taqdimotda o'zi yashirinadi. Boshqa dasturni qo'shish uchun avval uni oching.
      {list.length > 0 && <span className="set-chips">{list.map((a) => <button key={a.exe} className="set-chip" title="Ro'yxatdan olish" onClick={() => set(list.filter((x) => x !== a))}>{a.n}<Icon name="close" size={11} /></button>)}</span>}
    </>}>
      <span className="set-select">
        <select value="" disabled={!rest.length} aria-label="Dastur qo'shish" onChange={(e) => set([...list, rest.find((a) => a.exe === e.target.value)])}>
          <option value="" hidden>Qo'shish</option>
          {rest.map((a) => <option key={a.exe} value={a.exe}>{a.n}</option>)}
        </select>
        <Icon name="chevD" size={13} />
      </span>
    </Row>
  );
}
// Butun qator bosiladi
function Switch({ label, hint, on, set }) {
  return (
    <Row as="label" label={label} hint={hint}>
      <input type="checkbox" role="switch" className="set-switch" checked={!!on} onChange={(e) => set(e.target.checked)} />
    </Row>
  );
}

function ExtensionGuide({ info, onClose }) {
  const toast = useToast();
  const copy = () => {
    navigator.clipboard.writeText(info.extensionDir);
    toast("Papka manzili nusxalandi");
  };
  return (
    <Modal title="toopla kengaytmasini o'rnatish" onClose={onClose} width={560}>
      <ol className="steps">
        <li>Chrome'da <code>chrome://extensions</code> sahifasini oching (Edge'da <code>edge://extensions</code>).</li>
        <li>O'ng yuqoridagi <b>Developer mode</b> tugmasini yoqing.</li>
        <li><b>Load unpacked</b> ni bosing va quyidagi papkani tanlang:</li>
      </ol>
      <div className="path-box">
        <code>{info.extensionDir}</code>
        <div className="path-actions">
          <button className="btn btn-sm" onClick={copy}><Icon name="copy" size={13} /> Nusxalash</button>
          <button className="btn btn-sm" onClick={() => window.nur.openPath(info.extensionDir)}><Icon name="folder" size={13} /> Ochish</button>
        </div>
      </div>
      <p className="set-hint" style={{ marginTop: 14 }}>
        Tayyor! Endi istalgan rasm ustiga sichqonchani olib borsangiz <b>toopla</b> tugmasi chiqadi. O'ng tugma menyusida ham "toopla'ga saqlash" bor.
        Kengaytma ishlashi uchun noor ochiq (yoki tray'da) bo'lishi kerak.
      </p>
    </Modal>
  );
}
