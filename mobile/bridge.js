// Telefon ko'prigi: kompyuterdagi window.nur.ooqi bilan bir xil chaqiruvlar, lekin baza Android qobig'idan (window.Droid) o'qiladi.
import { OoqiEngine } from "../src/ooqi/engine.cjs";

const D = window.Droid;
const rows = (sql, args) => {
  const r = JSON.parse(D.query(sql, JSON.stringify(args)));
  if (r.error) throw new Error(r.error);
  // ustunlar bir marta, qiymatlar massiv bo'lib keladi — JSON ancha kichik
  return r.rows.map((v) => { const o = {}; for (let i = 0; i < r.cols.length; i++) o[r.cols[i]] = v[i]; return o; });
};
const db = { prepare: (sql) => ({ all: (...a) => rows(sql, a), get: (...a) => rows(sql, a)[0] }) };

const engine = new OoqiEngine({
  openDb: () => (D.ready() ? db : null),
  store: { load: () => JSON.parse(D.loadUser() || "{}"), save: (u) => D.saveUser(JSON.stringify(u)) },
});
// og'ir ishdan oldin ekran yangilanib ulgursin (aylanma belgi ko'rinsin)
const later = (fn) => new Promise((ok, no) => setTimeout(() => { try { ok(fn()); } catch (e) { no(e); } }, 0));
const copy = (u) => ({ ...u, history: [...u.history], saved: [...u.saved] });

window.nur = {
  mobile: true,
  ooqi: {
    status: () => later(() => engine.status()),
    suggest: (q, pair, n) => later(() => engine.suggest(q, pair, n)),
    lookup: (q, pair, want) => later(() => engine.lookup(q, pair, want)),
    brief: (w) => later(() => engine.brief(w)),
    wod: () => later(() => engine.wordOfDay()),
    user: async () => copy(engine.user),
    history: async (item) => copy(engine.addHistory(item)),
    clearHistory: async () => copy(engine.clearHistory()),
    toggleSaved: async (item) => copy(engine.toggleSaved(item)),
    setPref: async (p) => copy(engine.setPref(p)),
    speak: (text, lang) => D.speak(text, lang),
    bars: (top, bottom, night) => D.bars(top, bottom, night),
    // birinchi ochilishda baza telefonga yoyiladi: 0…100, tayyor bo'lsa 100, xato bo'lsa -1
    progress: () => D.progress(),
    // boshqa ilovadan yuborilgan matn (bir marta olinadi)
    pending: () => D.pending(),
  },
};
