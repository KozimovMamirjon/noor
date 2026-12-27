// nur brendi: belgi, so'z-belgi va ilova ikonkalari.
// Hammasi SVG — istalgan o'lchamda tiniq ko'rinadi.

// Asosiy belgi: yorug' "nur" — yumaloq shakl, ustidan yorug'lik tushgan.
export function NurMark({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <defs>
        <linearGradient id="nurm-g" x1="6" y1="4" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#c9ccff" />
        </linearGradient>
      </defs>
      <path d="M7.5 21.5a8.5 8.5 0 0 1 17 0Z" fill="url(#nurm-g)"/><g stroke="url(#nurm-g)" strokeWidth="2.2" strokeLinecap="round"><path d="M16 5.2v3"/><path d="m8.3 8.6 2 2"/><path d="m23.7 8.6-2 2"/><path d="M4.4 15.2h2.6" opacity=".7"/><path d="M25 15.2h2.6" opacity=".7"/><path d="M4.5 25.5h23"/></g>
    </svg>
  );
}

export function NurLogo({ size = 22 }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <NurMark size={size} />
      <span style={{ fontWeight: 650, fontSize: size * 0.82, letterSpacing: "-0.03em", lineHeight: 1 }}>noor</span>
    </span>
  );
}

// Ilova ikonkasi: gradient kvadrat + oq glif. Har ilovaning o'z rangi bor.
const APP_THEMES = {
  quti: ["#4f7cff", "#2a2fb8"],
  hub: ["#2b2b30", "#18181b"],
  ooqi: ["#8a7cf6", "#4a2fa8"],
  orool: ["#c052dc", "#642090"],
  soon: ["#26262b", "#1b1b1f"],
};

const GLYPHS = {
  // toopla — yelpig'ich: uchta kartochka bitta qo'lga to'plangan, oldingisida ilhom yulduzi
  quti: (
    <g transform="scale(.5)">
      <rect x="21" y="15" width="22" height="30" rx="5.5" fill="#fff" fillOpacity=".4" transform="rotate(-24 32 52)" />
      <rect x="21" y="15" width="22" height="30" rx="5.5" fill="#fff" fillOpacity=".65" transform="rotate(24 32 52)" />
      <rect x="21" y="13" width="22" height="30" rx="5.5" fill="#fff" />
      <path fill="#3346d6" d="M32 19.5C32.9 24 34 25.1 39.5 27C34 28.9 32.9 30 32 34.5C31.1 30 30 28.9 24.5 27C30 25.1 31.1 24 32 19.5Z" />
    </g>
  ),
  // ooqi — ochiq kitob, o'ng sahifasida ilhom yulduzi
  ooqi: (
    <g transform="scale(.5)">
      <path d="M32 21c-5-4.5-12-5.5-19-4v29c7-1.5 14-.5 19 4Z" fill="#fff" fillOpacity=".65" />
      <path d="M32 21c5-4.5 12-5.5 19-4v29c-7-1.5-14-.5-19 4Z" fill="#fff" />
      <path fill="#4a2fa8" d="M41.5 27C41.6 30 42.3 32.3 47.5 33C42.3 33.7 41.6 36 41.5 39C41.4 36 40.7 33.7 35.5 33C40.7 32.3 41.4 30 41.5 27Z" />
    </g>
  ),
  // orool — nur sochayotgan orolcha: ichida ilhom yulduzi va xabar chizig'i
  orool: (
    <g transform="scale(.5)">
      <rect x="9" y="16" width="46" height="32" rx="16" fill="#fff" fillOpacity=".4" />
      <rect x="15" y="22" width="34" height="20" rx="10" fill="#fff" />
      <path fill="#642090" transform="translate(25.500 32) scale(.827)" d="M0-7.500C.9-3 2-1.900 7.500 0C2 1.900 .9 3 0 7.500C-.9 3-2 1.900-7.500 0C-2-1.900-.9-3 0-7.500Z" />
      <rect x="35" y="30" width="8" height="4" rx="2" fill="#642090" fillOpacity=".4" />
    </g>
  ),
  // orool'ning 20 px va undan kichik ko'rinishi: chiziqcha bilinmaydi, faqat yulduz
  "orool-kichik": (
    <g transform="scale(.5)">
      <rect x="7" y="14" width="50" height="36" rx="18" fill="#fff" fillOpacity=".4" />
      <rect x="13" y="20" width="38" height="24" rx="12" fill="#fff" />
      <path fill="#642090" transform="translate(32 32) scale(1.200)" d="M0-7.500C.9-3 2-1.900 7.500 0C2 1.900 .9 3 0 7.500C-.9 3-2 1.900-7.500 0C-2-1.900-.9-3 0-7.500Z" />
    </g>
  ),
  soon: (
    <g stroke="#7c7c86" strokeWidth="1.9" strokeLinecap="round" fill="none">
      <path d="M16 10v12M10 16h12" />
    </g>
  ),
};

export function AppIcon({ app = "quti", size = 30, radius }) {
  const [a, b] = APP_THEMES[app] || APP_THEMES.soon;
  const id = `ai-${app}`;
  const r = radius ?? Math.round(size * 0.27);
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden style={{ borderRadius: r, display: "block", flexShrink: 0 }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <linearGradient id={`${id}-shine`} x1="16" y1="0" x2="16" y2="16" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity=".22" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx={(r / size) * 32} fill={`url(#${id})`} />
      <rect width="32" height="32" rx={(r / size) * 32} fill={`url(#${id}-shine)`} />
      <rect x=".5" y=".5" width="31" height="31" rx={(r / size) * 32 - 0.5} fill="none" stroke="#fff" strokeOpacity=".12" />
      {(size <= 20 && GLYPHS[`${app}-kichik`]) || GLYPHS[app] || GLYPHS.soon}
    </svg>
  );
}

export function QutiLogo({ size = 22 }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <AppIcon app="quti" size={size} />
      <span style={{ fontWeight: 650, fontSize: size * 0.72, letterSpacing: "-0.02em" }}>toopla</span>
    </span>
  );
}

export function OoqiLogo({ size = 22, color }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <AppIcon app="ooqi" size={size} />
      <span style={{ fontWeight: 700, fontSize: size * 0.78, letterSpacing: "-0.03em", color }}>ooqi</span>
    </span>
  );
}
