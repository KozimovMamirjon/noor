// Buyruq qatori: yozuvni tushunish. run(matn, muhit) → [{ i: belgi, t: yozuv, f: bajarish }] (ko'pi bilan 3 ta)
export const nm = (t) => t.trim().toLowerCase().replace(/[‘’`ʻʼ]/g, "'").replace(/[.!?]+$/, "").replace(/\s+/g, " ");
export const num = (n) => { const [a, b] = String(Math.round(n * 100) / 100).split("."); return a.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (b ? "," + b : ""); };
const cap = (t) => t[0].toUpperCase() + t.slice(1);
// Oddiy hisob: + - × / va qavs
export function hisob(s) {
  s = s.replace(/ /g, "").replace(/[x×*]/g, "*").replace(/[:÷]/g, "/").replace(/,/g, "."); let i = 0;
  const son = () => { if (s[i] === "-") { i++; return -son(); } if (s[i] === "(") { i++; const v = qosh(); if (s[i++] !== ")") throw 0; return v; } const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; if (s[i] === "%") { i++; return m[0] / 100; } return +m[0]; };
  const kop = () => { let v = son(); while (s[i] === "*" || s[i] === "/") v = s[i++] === "*" ? v * son() : v / son(); return v; };
  const qosh = () => { let v = kop(); while (s[i] === "+" || s[i] === "-") v = s[i++] === "+" ? v + kop() : v - kop(); return v; };
  try { const v = qosh(); return i === s.length && isFinite(v) ? v : null; } catch { return null; }
}
// "ertaga 9 da onamga qo'ng'iroq" → { t, at }
export function eslatma(q, hozir = new Date()) {
  const n = nm(q), m = n.match(/^(?:eslat\w* )?(?:(bugun|ertaga|indinga) )?(?:soat )?(\d{1,2})(?:[:.](\d\d))? ?(?:da|ga) (.{2,})/); if (!m || +m[2] > 23 || +(m[3] || 0) > 59) return null;
  const o = q.trim(), d = new Date(hozir); d.setHours(+m[2], +(m[3] || 0), 0, 0); d.setDate(d.getDate() + (m[1] === "ertaga" ? 1 : m[1] === "indinga" ? 2 : 0));
  if (!m[1] && d <= hozir) d.setDate(d.getDate() + 1); if (d <= hozir) return null;
  return { t: cap(o.slice(o.length - m[4].length).trim()), at: d.getTime() };
}
export const qachon = (at, h = new Date()) => { const d = new Date(at), k = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(h).setHours(0, 0, 0, 0)) / 864e5), s = d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); return k === 0 ? s : k === 1 ? "ertaga " + s : k === 2 ? "indinga " + s : d.getDate() + "." + String(d.getMonth() + 1).padStart(2, "0") + " " + s; };
const PUL = [["USD", /^(\$|usd|dol\w*)$/], ["EUR", /^(€|eur|evro\w*|yevro\w*)$/], ["RUB", /^(₽|rub\w*)$/]];

export function run(q, e) {
  const n = nm(q), R = [], add = (i, t, f, key) => R.length < 3 && !R.some((x) => x.t === t) && R.push({ i, t, f, key }); let m; if (!n) return R;
  if ((m = n.match(/^(?:taymer )?(\d{1,3}) ?(d|da|daq\w*|m|min\w*|s|so|soat\w*)$/) || n.match(/^taymer (\d{1,3})()$/)) && +m[1]) { const h = m[2][0] === "s"; add("work", m[1] + (h ? " soatlik" : " daqiqalik") + " taymer", () => e.timer(h ? m[1] * 60 : +m[1])); }
  if (/\d ?[%)]? ?[+*x×/:÷-] ?[\d(]/.test(n) && /^[\d ().,+*x×/:÷%-]+$/.test(n) && !/^\d{1,2}:\d*$/.test(n)) { const v = hisob(n); if (v !== null) add("ok", "= " + num(v), () => e.copy(num(v))); }
  if ((m = n.match(/^([\d ]+(?:[.,]\d+)?) ?([$€₽]|[a-z]+)/)) || (m = n.match(/^([$€₽]) ?([\d ]+)/)) && (m = [0, m[2], m[1]])) { const c = PUL.find((p) => p[1].test(m[2])), k = c && e.rate(c[0]); if (k) { const v = num(Math.round(m[1].replace(/ /g, "").replace(",", ".") * k)); add("ok", v + " so‘m", () => e.copy(v)); } }
  const r = eslatma(q); if (r) add("bell", "Eslatma, " + qachon(r.at), () => e.remind(r));
  if (n.length > 1) {
    for (const p of e.projects) if (nm(p.n).split(" ").some((w) => w.startsWith(n)) || nm(p.n).startsWith(n)) add("play", p.n, () => e.start(p.n));
    if ("musiqa".startsWith(n)) add("music", e.music ? "Davom ettirish" : "Musiqa qo‘yish", e.play);
    if (e.music) { if ("pauza".startsWith(n)) add("pause", "Pauza", () => e.media("pause")); if ("keyingi".startsWith(n)) add("next", "Keyingisi", () => e.media("next")); }
    const a = e.apps.filter((x) => nm(x.n).split(/[ -]/).some((w) => w.startsWith(n)) || nm(x.n).startsWith(n)).sort((x, y) => nm(y.n).startsWith(n) - nm(x.n).startsWith(n) || x.n.length - y.n.length);
    for (const [k, s] of e.sections) if (nm(s).startsWith(n)) add(k, s, () => e.go(k));
    for (const x of a.slice(0, 3)) add("app", x.n, () => e.openApp(x));
  }
  if (!R.length && /[a-zа-я]{2}/i.test(n)) add("word", "Tarjima qilish", () => e.translate(q));
  return R;
}
