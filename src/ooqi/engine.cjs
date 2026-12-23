// ooqi mantig'i: qidiruv, so'z sahifasi, saqlanganlar va tarix. Kompyuter ham, telefon ham shu kodni ishlatadi.
// openDb() → { prepare(sql) → { all(...args), get(...args) } } yoki null; store → { load(), save(user) }
const { norm, loose, isCyr, isUzCyr, cyrToLat } = require("./normalize.cjs");

const BAD = new Set(["vulgar", "offensive", "derogatory", "slang"]);
const ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

class OoqiEngine {
  constructor({ openDb, store, dbFile }) {
    this.dbFile = dbFile;
    this.openDb = openDb;
    this.store = store;
    this.db = null;
    this.user = { history: [], saved: [] };
    try { Object.assign(this.user, store.load()); } catch {}
  }

  open() {
    if (this.db) return true;
    this.db = this.openDb();
    if (!this.db) return false;
    const p = (sql) => this.db.prepare(sql);
    this.q = {
      byNorm: p("SELECT * FROM entry WHERE lang=? AND norm=? ORDER BY id"),
      byLoose: p("SELECT * FROM entry WHERE lang=? AND loose=? ORDER BY id LIMIT 30"),
      byId: p("SELECT * FROM entry WHERE id=?"),
      form: p("SELECT lemma, tags FROM form WHERE lang=? AND form=? LIMIT 6"),
      xref: p("SELECT x.eid, x.src, e.lang, e.word, e.pos, e.level, e.est, e.rank, e.kind, e.data FROM xref x JOIN entry e ON e.id=x.eid WHERE x.lang=? AND x.key=? LIMIT 400"),
      prefix: p("SELECT word, lang, MIN(rank) AS rank, MIN(level) AS level, kind FROM entry WHERE lang=? AND norm>=? AND norm<? GROUP BY norm ORDER BY (rank IS NULL), rank, length(norm) LIMIT ?"),
      dataOf: p("SELECT data FROM entry WHERE lang=? AND norm=? ORDER BY id LIMIT 1"),
      xprefix: p("SELECT DISTINCT key FROM xref WHERE lang=? AND key>=? AND key<? LIMIT ?"),
      countsMeta: p("SELECT v FROM meta WHERE k='counts'"),
      wordOfDay: p("SELECT word FROM entry WHERE lang='en' AND kind IS NULL AND level IN ('B1','B2','C1') AND est=0 AND rank IS NOT NULL ORDER BY id LIMIT 1 OFFSET ?"),
      wodCount: p("SELECT count(*) c FROM entry WHERE lang='en' AND kind IS NULL AND level IN ('B1','B2','C1') AND est=0 AND rank IS NOT NULL"),
    };
    if (this.hasTable("wod")) { // telefon bazasi: tayyor ro'yxat
      this.q.wordOfDay = p("SELECT word FROM wod WHERE rowid=1+?");
      this.q.wodCount = p("SELECT max(rowid) c FROM wod");
    }
    return true;
  }

  status() {
    const ok = this.open();
    return { ok, dbFile: this.dbFile, counts: ok ? JSON.parse(this.q.countsMeta.get().v) : null };
  }

  // ---- kiritilgan matn tilini aniqlash ----
  // pair: "en" (EN ⇄ UZ) yoki "ru" (RU ⇄ UZ)
  detect(text, pair) {
    if (isCyr(text)) {
      if (pair === "ru" && !isUzCyr(text)) return { lang: "ru", key: norm(text) };
      return { lang: "uz", key: cyrToLat(text) }; // o'zbek kirill → lotin
    }
    return { lang: pair === "ru" ? "uz" : "auto", key: norm(text) };
  }

  // ---- yozayotganda takliflar ----
  suggest(text, pair, limit = 8) {
    if (!this.open()) return [];
    const { lang, key } = this.detect(text, pair);
    if (!key) return [];
    const hi = key + "\uffff";
    const out = [];
    const push = (r) => { if (!out.some((x) => x.word.toLowerCase() === r.word.toLowerCase() && x.lang === r.lang)) out.push(r); };
    if (lang === "auto" || lang === "en") {
      // atoqli otlar (Beauceron…) faqat foydalanuvchi bosh harf bilan yozsa
      const cap = /^[A-Z]/.test(String(text).trim());
      const rows = this.q.prefix.all("en", key, hi, limit * 3).filter((r) => cap || !/^[A-Z]/.test(r.word));
      for (const r of rows.slice(0, limit)) {
        let uz;
        try {
          const d = JSON.parse(this.q.dataOf.get("en", norm(r.word)).data);
          // bola uchun: faqat qo'pol ma'noli so'zlar takliflarda chiqmaydi
          if (d.s.length && (d.s[0].t || []).some((t) => t === "vulgar" || t === "offensive" || t === "derogatory")) continue;
          uz = firstUz(d).slice(0, 2).join(", ");
        } catch {}
        push({ word: r.word, lang: "en", level: r.level, kind: r.kind, uz });
      }
    }
    if (lang === "ru") for (const r of this.q.prefix.all("ru", key, hi, limit)) push({ word: r.word, lang: "ru" });
    if (lang === "uz" || lang === "auto") {
      const room = Math.max(3, limit - out.length);
      for (const r of this.q.prefix.all("uz", key, hi, room)) push({ word: r.word, lang: "uz" });
      for (const r of this.q.xprefix.all("uz", key, hi, room)) push({ word: r.key, lang: "uz" });
    }
    // aniq moslik birinchi
    out.sort((a, b) => (norm(b.word) === key) - (norm(a.word) === key));
    return out.slice(0, limit);
  }

  // ---- asosiy qidiruv ----
  // want: "uz" | "en" — bir xil yoziladigan so'zda foydalanuvchi qaysi tilni bosgani aniq bo'lsa
  lookup(text, pair, want) {
    if (!this.open()) return { type: "nodb" };
    const raw = String(text || "").trim();
    if (!raw) return { type: "empty" };
    const { lang, key } = this.detect(raw, pair);

    if (lang === "ru") {
      const ru = this.ruResult(key);
      if (ru) return ru;
      return this.notFound(raw, ["ru"]);
    }
    if (lang === "auto") {
      const uzHas = !!(this.q.byNorm.all("uz", key).length || this.q.xref.all("uz", key).some((x) => x.lang === "en"));
      const en = want === "uz" && uzHas ? null : this.enResult(key);
      // "tish", "bola", "agar" — inglizchada juda kam uchraydigan, darajasiz so'z: o'zbekchasi nazarda tutilgan
      const rare = en && !en.formOf.length && !en.via && en.entries.every((e) => !e.level || e.est === 1 || e.est === true);
      // "ish" — inglizchada C1+, o'zbekchada esa eng oddiy so'z (work): bunda ham o'zbekchasi oldinga
      const easyUz = () => { const u = this.uzResult(key, pair); return !!(u && (u.en || []).slice(0, 2).some((x) => /^A/.test(x.level || "") && norm(x.word) !== key)); };
      // inglizchada aynan shu so'z yo'q, faqat o'xshashi yoki ko'pligi ("do'st" → dost, "dars" → dar): o'zbekchasi; "did", "hid" o'tgan zamon — inglizchada qoladi
      const loosely = en && !this.q.byNorm.all("en", key).length && !(en.via && /past/.test(en.via.tags));
      const uzFirst = en && uzHas && want !== "en" && (loosely || rare || (!en.formOf.length && !en.via && /^C/.test(en.entries[0].level || "") && easyUz()));
      if (en && !uzFirst) {
        // bir xil yoziladigan o'zbekcha so'z ham bo'lsa — ko'rsatib qo'yamiz
        if (uzHas) en.alsoUz = key;
        return en;
      }
      if (en) { const uz = this.uzResult(key, pair); if (uz) { if (!loosely || en.via) uz.alsoEn = key; return uz; } return en; }
    }
    if (lang === "uz" || lang === "auto") {
      const uz = this.uzResult(key, pair);
      if (uz) return uz;
    }
    return this.notFound(raw, pair === "ru" ? ["ru", "uz"] : ["en", "uz"]);
  }

  enRows(key) {
    let rows = this.q.byNorm.all("en", key);
    let via = null;
    if (!rows.length) {
      const f = this.q.form.all("en", key);
      if (f.length) {
        via = { form: key, lemma: f[0].lemma, tags: f[0].tags.replace("form-of", "").trim() };
        rows = this.q.byNorm.all("en", norm(f[0].lemma));
      }
    }
    if (!rows.length) {
      rows = this.q.byLoose.all("en", loose(key));
      if (rows.length) rows = rows.filter((r) => r.norm === rows[0].norm);
    }
    return { rows, via };
  }

  enResult(key) {
    const { rows: own, via } = this.enRows(key);
    if (!own.length) return null;
    let rows = own, altOf = null;
    // "organise", "inhumane" — boshqa yozilishi: ma'no va tarjima asosiy shakldan (organize, inhuman) olinadi
    const alt = own.map((r) => JSON.parse(r.data).alt);
    if (alt.every(Boolean)) {
      const base = this.q.byNorm.all("en", norm(alt[0]));
      if (base.length && !base.every((r) => JSON.parse(r.data).alt)) { rows = base; altOf = { form: own[0].word, lemma: base[0].word }; }
    }
    const entries = rows.map((r) => this.hydrateEn(r));
    if (altOf) for (const e of entries) if (!e.level) { const m = own.find((r) => r.pos === e.pos) || own[0]; e.level = m.level; e.est = m.est; }
    // ibora va frazali fe'llar — qisqa ma'no bilan
    const multi = new Set();
    for (const e of entries) for (const w of e.data.der || []) multi.add(w);
    // so'z (yoki uning shakllari) ishtirok etgan barcha frazali fe'l va iboralar
    const toks = new Set([norm(entries[0].word)]);
    for (const e of entries) for (const f of e.data.fm || []) if (!/\s/.test(f.f)) toks.add(norm(f.f));
    for (const t of toks) for (const w of this.multiWords(t)) multi.add(w);
    const pv = [], id = [];
    const multiRows = this.firstRows("en", [...multi]);
    for (const w of multi) {
      const r = multiRows.get(norm(w));
      if (!r) continue;
      const d = JSON.parse(r.data);
      if (d.s.some((s) => (s.t || []).some((t) => BAD.has(t)))) continue; // bola uchun qo'pol iboralar yo'q
      const item = { word: r.word, gloss: d.s[0] && d.s[0].g, uz: firstUz(d), n: r.word.split(" ").length, rank: d.s.length };
      (r.kind === "pv" ? pv : id).push(item);
    }
    // qisqa va ko'p ma'noli (ya'ni keng ishlatiladigan) iboralar tepada
    const ord = (a, b) => a.n - b.n || b.rank - a.rank || a.word.localeCompare(b.word);
    pv.sort(ord); id.sort(ord);
    // so'z oilasi
    const fam = [];
    const famRows = this.firstRows("en", entries.flatMap((e) => e.data.derS || []));
    for (const e of entries) for (const w of e.data.derS || []) if (!fam.some((x) => x.word === w)) {
      const r = famRows.get(norm(w));
      if (r) fam.push({ word: r.word, pos: r.pos, level: r.level });
    }
    const word = altOf ? altOf.form : entries[0].word;
    // "felt" — o'z sahifasi (kigiz) bor, lekin ko'pincha "feel"ning o'tgan zamoni: buni ham aytamiz
    const formOf = [];
    if (!via) for (const f of this.q.form.all("en", key)) {
      if (!/past|participle|comparative|superlative/.test(f.tags) || /colloquial|dialect|nonstandard|England|Scotland|Ireland|UK|US|rare|dated|humorous/.test(f.tags)) continue;
      const l = norm(f.lemma);
      if (l === norm(word)) continue;
      const old = formOf.find((x) => x.lemma === f.lemma);
      if (old) { if (/participle/.test(f.tags) && !/participle/.test(old.tags)) old.tags += " participle"; continue; }
      const r = this.q.byNorm.all("en", l)[0];
      if (r) formOf.push({ lemma: r.word, tags: f.tags.replace("form-of", "").trim(), uz: firstUz(JSON.parse(r.data)).slice(0, 2).join(", ") });
    }
    return { type: "en", altOf, formOf: formOf.slice(0, 2), word, via, entries, pv: pv.slice(0, 40), idioms: id.slice(0, 40), family: fam.slice(0, 12) };
  }

  // kuchliroq so'z kartasi ochilganda: so'zning o'zbekchasi
  brief(word) {
    if (!this.open()) return null;
    const r = this.q.dataOf.get("en", norm(word));
    return r ? { uz: firstUz(JSON.parse(r.data)).slice(0, 3).join(", ") } : null;
  }

  hydrateEn(r) {
    return { id: r.id, word: r.word, pos: r.pos, level: r.level, est: r.est, rank: r.rank, kind: r.kind, data: JSON.parse(r.data) };
  }

  ruResult(key) {
    let rows = this.q.byNorm.all("ru", key);
    if (!rows.length) rows = this.q.byLoose.all("ru", loose(key)).slice(0, 1);
    // ruscha → inglizcha bog'lanish (kerak bo'lsa)
    if (!rows.length) {
      const back = this.q.xref.all("ru", key).filter((x) => x.lang === "uz");
      if (!back.length) return null;
      return { type: "ru", word: key, entries: [], fromUz: back.slice(0, 20).map((x) => ({ word: x.word, ...pickRuA(JSON.parse(x.data), key) })) };
    }
    const entries = rows.map((r) => ({ id: r.id, word: r.word, data: JSON.parse(r.data) }));
    return { type: "ru", word: entries[0].word, entries };
  }

  uzResult(key, pair) {
    const own = this.q.byNorm.all("uz", key).map((r) => ({ id: r.id, word: r.word, data: JSON.parse(r.data) }));
    const refs = this.q.xref.all("uz", key);
    if (!own.length && !refs.length) {
      const l = this.q.byLoose.all("uz", loose(key));
      if (l.length) return this.uzResult(l[0].norm, pair);
      return null;
    }
    const res = { type: "uz", word: own[0] ? own[0].word : key, pair, uz: own[0] || null };
    if (pair !== "ru") {
      // o'zbekcha → inglizcha: to'g'ridan-to'g'ri tarjimalar birinchi, keyin rus orqali; keng tarqalganlari tepada
      const seen = new Map();
      for (const x of refs) {
        if (x.lang !== "en") continue;
        const d = JSON.parse(x.data);
        const k = x.word.toLowerCase();
        // tahrirlangan tarjima eng ishonchli; so'zning birinchi tarjimasi bo'lsa — yana yuqoriroq (ona → mother, "ma" emas)
        const fu = firstUz(d);
        const at = fu.findIndex((w) => norm(w) === key);
        const score = (x.src === "ru" ? 1e6 : 0) + (at < 0 ? 2e4 : at * 4000) + (x.level && x.est === 0 ? 0 : 5000) + (x.rank || 9e5) + (x.kind ? 5e5 : 0);
        const prev = seen.get(k);
        if (prev && prev.score <= score) continue;
        seen.set(k, { word: x.word, pos: x.pos, level: x.level, est: x.est, kind: x.kind, gloss: at >= 0 && (d.uzT || []).some((t) => norm(t.w) === key) && d.s[0] ? d.s[0].g : senseFor(d, key), uz: fu, via: x.src === "ru", score });
      }
      // o'zbek wiktionary'dagi inglizcha tarjimalar
      if (own[0] && own[0].data.en) for (const w of own[0].data.en) {
        const r = this.q.byNorm.all("en", norm(w))[0];
        if (!r || seen.has(r.word.toLowerCase())) continue;
        const d = JSON.parse(r.data);
        seen.set(r.word.toLowerCase(), { word: r.word, pos: r.pos, level: r.level, est: r.est, kind: r.kind, gloss: d.s[0] && d.s[0].g, uz: firstUz(d), via: false, score: r.rank || 9e5 });
      }
      res.en = [...seen.values()].sort((a, b) => a.score - b.score).slice(0, 24);
    } else {
      // o'zbekcha → ruscha: ruscha maqolalar ichida shu so'z tarjima bo'lganlar
      const ru = [];
      for (const x of refs) {
        if (x.lang !== "ru") continue;
        const d = JSON.parse(x.data);
        const s = d.s.find((s) => norm(s.uz).includes(key)) || d.s[0];
        ru.push({ word: x.word, uz: s && s.uz, rank: x.rank || 9e5 });
      }
      res.ru = ru.sort((a, b) => a.rank - b.rank).slice(0, 24);
    }
    if (!res.uz && !(res.en || res.ru || []).length) return null;
    return res;
  }

  // ---- topilmadi: xato yozilgan bo'lsa, eng yaqin so'zlarni taklif qilamiz ----
  notFound(raw, langs) {
    const key = norm(raw);
    const sugg = [];
    for (const lang of langs) {
      const k = lang === "uz" && isCyr(raw) ? cyrToLat(raw) : key;
      const max = k.length <= 4 ? 1 : 2;
      const words = this.wordList(lang, k.length - max, k.length + max);
      for (const w of words) {
        if (Math.abs(w.length - k.length) > max) continue;
        const d = lev(k, w, max);
        if (d <= max) sugg.push({ word: w, lang, d });
      }
    }
    sugg.sort((a, b) => a.d - b.d || (this.rankOf(a) - this.rankOf(b)));
    return { type: "none", word: raw, suggestions: sugg.slice(0, 10) };
  }
  // bir nechta so'zning birinchi yozuvi — bitta so'rovda (telefonda yuzlab alohida so'rov sekin)
  firstRows(lang, words) {
    const keys = [...new Set(words.map(norm))], out = new Map(), N = 50;
    this.q.many ||= this.db.prepare(`SELECT * FROM entry WHERE lang=? AND norm IN (${Array(N).fill("?").join(",")})`);
    for (let i = 0; i < keys.length; i += N) {
      const part = keys.slice(i, i + N);
      while (part.length < N) part.push(part[0]);
      for (const r of this.q.many.all(lang, ...part)) { const o = out.get(r.norm); if (!o || r.id < o.id) out.set(r.norm, r); }
    }
    return out;
  }
  hasTable(name) {
    this._tables ||= new Set(this.db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name));
    return this._tables.has(name);
  }
  // shu so'z ishtirok etgan iboralar: telefon bazasida tayyor jadval bor, kompyuterda xotirada yig'iladi
  multiWords(tok) {
    if (!this.hasTable("multi")) return this.multiIndex().get(tok) || [];
    this.q.multi ||= this.db.prepare("SELECT word FROM multi WHERE tok=? ORDER BY rowid");
    return this.q.multi.all(tok).map((r) => r.word);
  }
  multiIndex() {
    if (!this._mi) {
      this._mi = new Map();
      for (const r of this.db.prepare("SELECT word, rank FROM entry WHERE lang='en' AND kind IS NOT NULL").all()) {
        for (const t of new Set(norm(r.word).split(" "))) {
          if (!this._mi.has(t)) this._mi.set(t, []);
          this._mi.get(t).push(r.word);
        }
      }
    }
    return this._mi;
  }
  // faqat uzunligi yaqin so'zlar olinadi — telefonda ancha tez
  wordList(lang, lo, hi) {
    this.q.words ||= this.db.prepare("SELECT norm, MIN(rank) r FROM entry WHERE lang=? AND length(norm) BETWEEN ? AND ? GROUP BY norm");
    const rows = this.q.words.all(lang, lo, hi);
    this._rank = this._rank && this._rank.size < 1e5 ? this._rank : new Map();
    for (const r of rows) if (r.r) this._rank.set(lang + r.norm, r.r);
    return rows.map((r) => r.norm);
  }
  rankOf(s) { return (this._rank && this._rank.get(s.lang + s.word)) || 9e5; }

  wordOfDay() {
    if (!this.open()) return null;
    const n = this.q.wodCount.get().c;
    const day = Math.floor(Date.now() / 864e5);
    const off = (day * 7919) % n;
    const w = this.q.wordOfDay.get(off).word;
    const r = this.enResult(norm(w));
    return r ? { word: w, pos: r.entries[0].pos, level: r.entries[0].level, gloss: r.entries[0].data.s[0].g, uz: firstUz(r.entries[0].data) } : null;
  }

  // ---- foydalanuvchi ma'lumotlari: tarix va saqlanganlar ----
  saveUser() { this.store.save(this.user); }
  setPref(patch) { this.user.prefs = { ...(this.user.prefs || {}), ...patch }; this.saveUser(); return this.user; }
  addHistory(item) {
    const h = this.user.history.filter((x) => !(x.word.toLowerCase() === item.word.toLowerCase() && x.lang === item.lang));
    h.unshift({ ...item, at: Date.now() });
    this.user.history = h.slice(0, 200);
    this.saveUser();
    return this.user;
  }
  toggleSaved(item) {
    const i = this.user.saved.findIndex((x) => x.word.toLowerCase() === item.word.toLowerCase() && x.lang === item.lang);
    if (i >= 0) this.user.saved.splice(i, 1);
    else this.user.saved.unshift({ ...item, at: Date.now() });
    this.saveUser();
    return this.user;
  }
  clearHistory() { this.user.history = []; this.saveUser(); return this.user; }
}

function firstUz(d) {
  // tartib: tahrirlangan (ed) → to'g'ridan-to'g'ri → qolgan; ruscha orqali olingani (via) tahrirlangani bo'lsa ko'rsatilmaydi
  const all = [];
  for (const k of Object.keys(d.uzS || {}).sort((a, b) => a - b)) all.push(...d.uzS[k]);
  all.push(...(d.uzT || []));
  const ed = all.some((t) => t.ed);
  const rank = (t) => (t.ed ? 0 : t.via ? 2 : 1);
  const list = all.filter((t) => !/[А-Яа-яЁё]/.test(t.w) && !(ed && t.via));
  return [...new Set(list.map((t, i) => [rank(t), i, t.w]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]))].slice(0, 4);
}
function senseFor(d, uzKey) {
  for (const k of Object.keys(d.uzS || {})) if (d.uzS[k].some((t) => norm(t.w) === uzKey)) return d.s[+k] && d.s[+k].g;
  return d.s[0] && d.s[0].g;
}
function pickRuA(d, ruKey) {
  const s = (d.ruA || []).find((s) => norm(s.ru).includes(ruKey));
  return { ru: s ? s.ru : "" };
}
// Levenshtein, chegaradan oshsa erta to'xtaydi
function lev(a, b, max) {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

module.exports = { OoqiEngine, ORDER };
