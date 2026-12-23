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
          <button className="btn btn-ghost no-drag" onClick={() => setShowSettings(true)}>
            <Icon name="settings" size={15} /> Sozlamalar
          </button>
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
          <button className="btn btn-ghost btn-icon" onClick={onClose}><Icon name="close" /></button>
        </div>
        {children}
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
    <div className="set-row">
      <div>
        <div className="set-label">Video yuklovchi</div>
        <div className="set-hint">
          YouTube, Instagram, Pinterest, TikTok videolarini asl sifatda saqlash uchun (yt-dlp ~18 MB va ffmpeg ~120 MB, rasmiy manbalaridan).
          {st && st.ytdlp && !st.ffmpeg && " Eng yuqori sifat uchun ffmpeg yetishmayapti: O'rnatish'ni bosing."}
        </div>
        {err && <div className="set-hint" style={{ color: "#ff8a8e" }}>{err}</div>}
      </div>
      <div className="set-actions">
        {st && st.ytdlp && st.ffmpeg ? <span className="set-ok">O'rnatilgan</span> : (
          <button className="btn btn-sm btn-accent" disabled={busy || !st} onClick={install}>{busy ? "Yuklanmoqda…" : "O'rnatish"}</button>
        )}
      </div>
    </div>
  );
}

function Settings({ info, onClose, onChange }) {
  const [s, setS] = useState(info.settings);
  const [ask, setAsk] = useState(null); // o'chirishni tasdiqlash kutilayotgan ilova
  const toopla = info.apps.some((a) => a.id === "quti" && a.installed);
  const removable = info.apps.filter((a) => a.installed && a.managed);
  const pick = async () => {
    setS(await window.nur.pickLibrary());
    onChange();
  };
  return (
    <Modal title="Sozlamalar" onClose={onClose}>
      {toopla && <>
      <div className="set-row">
        <div>
          <div className="set-label">toopla kutubxonasi</div>
          <div className="set-hint">Rasm va videolar shu papkada saqlanadi</div>
          <div className="set-path">{s.libraryDir}</div>
        </div>
        <div className="set-actions">
          <button className="btn btn-sm" onClick={() => window.nur.openPath(s.libraryDir)}>Ochish</button>
          <button className="btn btn-sm" onClick={pick}>O'zgartirish</button>
        </div>
      </div>
      <div className="set-row">
        <div>
          <div className="set-label">AI tahlil</div>
          <div className="set-hint">Rasmlardan teg taklif qiladi va ichidagi matnni o'qiydi (qidiruv uchun). Hammasi kompyuterning o'zida — rasmlar hech qayerga yuborilmaydi. Birinchi marta ~330 MB model yuklanadi.</div>
        </div>
        <div className="set-actions">
          <button className={"btn btn-sm" + (s.ai ? " btn-accent" : "")} onClick={async () => { setS(await window.nur.setSettings({ ai: !s.ai })); }}>
            {s.ai ? "Yoqilgan" : "O'chirilgan"}
          </button>
        </div>
      </div>
      <VideoTool />
      </>}
      {removable.map((a) => (
        <div className="set-row" key={a.id}>
          <div>
            <div className="set-label">{a.name}</div>
            <div className="set-hint">
              {ask === a.id
                ? (a.id === "quti" ? "Rasm va videolaringiz papkada qoladi." : "Saqlangan so'zlaringiz qoladi.") + " Keyin xohlasangiz qayta o'rnatasiz. noor yopilib, qayta ochiladi."
                : "O'rnatilgan. Kerak bo'lmasa, diskda joy bo'shatish uchun o'chiring."}
            </div>
          </div>
          <div className="set-actions">
            {ask === a.id ? <>
              <button className="btn btn-sm" onClick={() => setAsk(null)}>Qolsin</button>
              <button className="btn btn-sm btn-danger" onClick={() => window.nur.removeApp(a.id)}>O'chirilsin</button>
            </> : <button className="btn btn-sm" onClick={() => setAsk(a.id)}>O'chirish</button>}
          </div>
        </div>
      ))}
      <div className="set-row">
        <div>
          <div className="set-label">Versiya</div>
          <div className="set-hint">noor apps {info.version}</div>
        </div>
      </div>
      <div className="set-row">
        <div>
          <div className="set-label">Fonda ishlash</div>
          <div className="set-hint">Oynani yopsangiz ham noor soat yonida ishlab turadi, brauzer kengaytmasi uchun kerak. Butunlay chiqish: soat yonidagi noor belgisi → Chiqish.</div>
        </div>
      </div>
    </Modal>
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
