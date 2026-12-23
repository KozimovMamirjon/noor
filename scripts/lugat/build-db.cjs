// en/ru/uz.ndjson + forms.tsv + chastota ro'yxatlari → ooqi.db (SQLite)
// Ishlatish: node scripts/lugat/build-db.cjs <raw papka> <build papka> <chiqish.db>
const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const { norm, loose } = require("../../src/ooqi/normalize.cjs");

const [RAW, BUILD, DBFILE] = process.argv.slice(2);
const ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

const readNd = (f) => fs.readFileSync(path.join(BUILD, f), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
function freq(file) {
  const m = new Map();
  fs.readFileSync(path.join(RAW, file), "utf8").split("\n").forEach((l, i) => { const w = l.split(" ")[0]; if (w && !m.has(w)) m.set(w, i + 1); });
  return m;
}
const fEn = freq("freq_en.txt");
const WN = require("./wordnet.cjs").load(path.join(RAW, "oewn", "oewn.xml.gz"));
console.log("wordnet:", WN ? WN.size + " synset" : "yo'q");
// Wiktionary ma'nosiga eng mos WordNet synset'i (ta'rif so'zlari kesishuvi bo'yicha)
function wnFor(word, pos, s, i) {
  if (!WN) return null;
  const list = WN.senses(word, pos);
  if (!list.length) return null;
  const gt = tok(s.g + " " + (s.h || "") + " " + (s.syn || []).join(" "));
  let best = null, score = 0;
  for (const x of list) {
    const xt = tok(x.d + " " + x.members.join(" ") + " " + x.sim.map((id) => WN.synset(id).members.join(" ")).join(" "));
    let inter = 0; for (const t of gt) if (xt.has(t)) inter++;
    const sc = inter / Math.max(3, gt.size);
    if (sc > score) { score = sc; best = x; }
  }
  if (score >= 0.2) return best;
  return i === 0 ? list[0] : null; // birinchi ma'no odatda birinchi synset'ga to'g'ri keladi
}
const fRu = freq("freq_ru.txt");

// darajani chastotadan taxmin qilish (CEFR ro'yxatida yo'q so'zlar uchun)
function estLevel(rank) {
  if (!rank) return 5;
  if (rank <= 800) return 0;
  if (rank <= 2000) return 1;
  if (rank <= 4500) return 2;
  if (rank <= 9000) return 3;
  if (rank <= 20000) return 4;
  return 5;
}

console.log("o'qilmoqda…");
const EN = readNd("en.ndjson").filter((e) => !/^[a-z]+[A-Z]/.test(e.w)); // "useR" kabi axlat yozuvlarsiz
// rasmiy ro'yxatda bor, manbada yo'q so'zlar: qo'lda yozilganlari (extra.cjs) va -ise/-isation yozuvlari (organise → organize)
const EXTRA = new Map();
{
  const have = new Set(EN.map((e) => e.w.toLowerCase() + "|" + e.p)), words = new Set(EN.map((e) => e.w.toLowerCase()));
  const f = path.join(RAW, "..", "curated", "extra.cjs");
  if (fs.existsSync(f)) for (const [w, p, l, uz, g, ex, exuz] of require(path.resolve(f))) {
    const k = w.toLowerCase() + "|" + p;
    if (/^(I|a)$/.test(w)) { for (let i = EN.length - 1; i >= 0; i--) if (EN[i].w.toLowerCase() === w.toLowerCase() && !/^(adv|prep)$/.test(EN[i].p)) EN.splice(i, 1); } // harf nomlari o'rniga artikl/olmosh
    else if (have.has(k)) { if (/^(Mrs|Ms|PC|CD|CV|Dr)$/.test(w)) { const e = EN.find((x) => x.w.toLowerCase() === w.toLowerCase() && x.p === p); e.w = w; e.s = [{ g, ex: [{ t: ex }] }]; } EXTRA.set(k, { uz, ex, exuz, fill: 1 }); continue; } // sahifasi bor: faqat tarjimasi bo'sh bo'lsa to'ldiriladi
    have.add(k); words.add(w.toLowerCase()); EXTRA.set(k, { uz, ex, exuz });
    EN.unshift({ w, p, l, s: [{ g, ex: [{ t: ex }] }] });
  }
  let n = 0;
  for (const [k, l] of require("./cefr.cjs").load(RAW)) {
    const [w, p] = k.split("|"); if (!p || words.has(w) || !/is(e|er|ed|ation)$/.test(w)) continue;
    const z = w.replace(/is(e|er|ed|ation)$/, "iz$1"); if (!words.has(z)) continue;
    EN.push({ w, p, l, alt: z, s: [{ g: "British spelling of " + z + "." }] }); n++;
  }
  console.log("extra:", EXTRA.size, "ise:", n);
}
const RU = readNd("ru.ndjson");
const UZ = readNd("uz.ndjson");

// ---- yordamchi xaritalar ----
const enByNorm = new Map();
for (const e of EN) { const k = norm(e.w); if (!enByNorm.has(k)) enByNorm.set(k, []); enByNorm.get(k).push(e); }
// yuqori daraja (lugat-data/curated/adv/*.json): daraja, tarjima, kuchliroq/oddiyroq so'z, misol
const ADV = new Map();
const SKIP = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, "adv-skip.json"), "utf8")));
{
  const dir = path.join(RAW, "..", "curated", "adv");
  let bad = 0;
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).filter((f) => /^[a-d]-\d+\.json$/.test(f)).sort()) {
    try {
      for (const [w, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")))) {
        if (!v || typeof v !== "object" || /[А-Яа-яЁё]/.test(JSON.stringify(v))) { bad++; continue; }
        if (v.l && !ORDER.includes(v.l)) delete v.l;
        if (!SKIP.has(w.toLowerCase())) ADV.set(w.toLowerCase(), v);
      }
    } catch (err) { console.warn("adv xato:", f, err.message); }
  }
  console.log("adv:", ADV.size, "yaroqsiz:", bad);
}
const levelOf = (w) => {
  const list = enByNorm.get(norm(w));
  const cefr = list && list.map((e) => e.l).filter(Boolean).sort()[0];
  if (cefr) return { n: ORDER.indexOf(cefr), est: false };
  const a = ADV.get(String(w).toLowerCase());
  if (a && a.l) return { n: ORDER.indexOf(a.l), est: 2 };
  return { n: estLevel(fEn.get(norm(w))), est: true };
};

const ruFirstUz = new Map(); // ruscha so'z → qisqa o'zbekcha tarjima
for (const r of RU) {
  const s = r.s.map((x) => (x.uz || "").replace(/\([^()]*\)/g, " ").replace(/^[\s;,.]+/, "")).find((x) => x && !/[А-Яа-я]/.test(x.split(/[;(]/)[0]));
  if (!s) continue;
  const short = s.split(/[;(]/)[0].split(",").map((x) => x.replace(/\s+/g, " ").replace(/[\s.:!]+$/, "").replace(/^-.*/, "").trim()).filter((x) => x && x.length < 40).slice(0, 3);
  if (short.length) ruFirstUz.set(norm(r.w), short);
}

const tok = (s) => new Set(norm(s || "").split(/[^a-z']+/).filter((x) => x.length > 2 && !STOP.has(x)));
const STOP = new Set(["the", "and", "for", "with", "that", "this", "from", "into", "something", "someone", "one", "out", "not", "are", "was", "has", "have", "its", "his", "her", "who", "which", "used", "use", "being", "make", "made", "act", "way", "other", "any"]);
function bestSense(senses, label) {
  if (!label) return -1;
  const lt = tok(label);
  if (!lt.size) return -1;
  let best = -1, score = 0;
  senses.forEach((s, i) => {
    const st = tok(s.g + " " + (s.h || ""));
    let inter = 0;
    for (const x of lt) if (st.has(x)) inter++;
    const sc = inter / lt.size;
    if (sc > score) { score = sc; best = i; }
  });
  return score >= 0.34 ? best : -1;
}

// o'zbek wiktionary: o'zbek so'z → inglizcha so'zlar
// ooqi muharrirlik tarjimalari (lugat-data/curated/uz-*.json): ko'p ishlatiladigan, lekin ochiq lug'atlarda o'zbekchasi yo'q so'zlar
const CUR = new Map();
const CURDIR = path.join(RAW, "..", "curated");
if (fs.existsSync(CURDIR)) for (const f of fs.readdirSync(CURDIR).filter((f) => /^uz-\d+\.json$/.test(f))) {
  try { for (const [w, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(CURDIR, f), "utf8")))) CUR.set(w.toLowerCase(), v); } catch (err) { console.warn("curated xato:", f, err.message); }
}
console.log("curated:", CUR.size);
// ooqi tanlovi: "kuchliroq so'zlar" (lugat-data/curated/up-*.json) — o'qituvchi tanlagandek, ma'no bo'yicha
const UPC = new Map();
if (fs.existsSync(CURDIR)) for (const f of fs.readdirSync(CURDIR).filter((f) => /^up-\d+\.json$/.test(f))) {
  try { for (const [w, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(CURDIR, f), "utf8")))) if (Array.isArray(v)) UPC.set(w.toLowerCase(), v); } catch (err) { console.warn("up xato:", f, err.message); }
}
console.log("curated up:", UPC.size);
// har bir kuchliroq so'zga AYNAN shu ma'nodagi misol: "maintain" → fikr ma'nosida, "maintain good posture" emas.
// upx.json: "so'z|turkum|ma'no|kuchliroq so'z" → [en, uz];  ex-uz.json: up-*.json dagi misol gap → uz
const rdJson = (f) => { try { return JSON.parse(fs.readFileSync(path.join(CURDIR, f), "utf8")); } catch { return {}; } };
const UPX = rdJson("upx.json"), EXUZ = rdJson("ex-uz.json"), EXFIX = rdJson("ex-fix.json");
const UPDROP = new Set(Object.values(rdJson("up-drop.json"))); // bu ma'noga to'g'ri kelmaydigan takliflar
const inText = (t, w) => (" " + t.toLowerCase()).includes(" " + w.toLowerCase().replace(/(e|y)$/, ""));
const GENERIC = new Set("bo'l qil ber ol qol tur chiq kel ket yubor qo'y ko'r tash bir juda yoki biror narsa narsani uchun bilan holda tarzda ravishda kishi odam emas kerak katta yaxshi yomon ega ham hech".split(" "));
const uzToks = (t) => t.toLowerCase().split(/[^a-z']+/).map((x) => x.replace(/(moq|lik|li)$/, "")).filter((x) => x.length > 2 && !GENERIC.has(x));
const EXPOOL = new Map(); // kuchliroq so'z → [ma'no so'zlari, misol] — boshqa sahifadagi shu ma'noli misol ham yaraydi
for (const L of UPC.values()) for (const m of L) if (m && m.ex && m.uz && Array.isArray(m.up)) for (const w of m.up) if (inText(m.ex, w)) { const k = w.toLowerCase(); if (!EXPOOL.has(k)) EXPOOL.set(k, []); EXPOOL.get(k).push([uzToks(m.uz), m.ex]); }
function upExample(word, pos, m, w) {
  const own = UPX[[word.toLowerCase(), pos, m.uz, w].join("|")];
  if (own) return own;
  let ex = m.ex && inText(m.ex, w) ? m.ex : null;
  if (!ex && m.uz) { const a = uzToks(m.uz); ex = ((EXPOOL.get(w.toLowerCase()) || []).find(([t]) => t.some((x) => a.includes(x))) || [])[1]; }
  return ex ? EXFIX[ex] || (EXUZ[ex] ? [ex, EXUZ[ex]] : [ex]) : undefined;
}
// misol gaplar (Tatoeba): so'z shakllari → asosiy so'z
const F2L = new Map();
for (const l of fs.readFileSync(path.join(BUILD, "forms.tsv"), "utf8").split("\n")) {
  const [f, lemma, tags] = l.split("\t");
  if (!f || !lemma || /dialect|obsolete|archaic|nonstandard|rare|misspell|England|Scotland|alternative|eye-dialect|pronunciation/i.test(tags || "")) continue;
  const k = norm(f); if (!F2L.has(k)) F2L.set(k, []); if (!F2L.get(k).includes(lemma.toLowerCase())) F2L.get(k).push(lemma.toLowerCase());
}
const TX = require("./tatoeba.cjs").load(path.join(RAW, "tatoeba"), (t) => F2L.get(t) || []);
console.log("tatoeba:", TX ? TX.count + " juft, " + TX.uz + " tasi o'zbekcha" : "yo'q");
// tekshiruvdan o'tgan tuzatishlar (lugat-data/curated/fix-*.json): shu so'z+turkum uchun eski tarjimalarning o'rnini bosadi
const FIX = new Map();
if (fs.existsSync(CURDIR)) for (const f of fs.readdirSync(CURDIR).filter((f) => /^fix-\d+\.json$/.test(f))) {
  try { for (const [w, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(CURDIR, f), "utf8")))) if (!/^[a-z]+[A-Z]/.test(w)) FIX.set(w.toLowerCase(), v); } catch (err) { console.warn("fix xato:", f, err.message); }
}
console.log("fix:", FIX.size);
const POSC = { article: "det", noun: "n", verb: "v", adj: "adj", adv: "adv", prep: "prep", pron: "pron", conj: "conj", det: "det", intj: "intj", num: "num", particle: "part" };
// bola uchun lug'at: qo'pol so'zlar sinonim/tavsiya sifatida chiqmaydi
const BLOCK = new Set(["ass", "arse", "bitch", "bastard", "damn", "hell", "crap", "shit", "fuck", "piss", "dick", "cock", "pussy", "sexy", "slut", "whore", "bloody", "bugger", "bum", "tits", "boobs", "horny", "porn", "wank", "screw", "turd", "jerk", "bodacious"]);
const uzToEn = new Map();
for (const u of UZ) for (const w of u.en || []) { const k = norm(w); if (!uzToEn.has(k)) uzToEn.set(k, new Set()); uzToEn.get(k).add(u.w); }

// ---- baza ----
if (fs.existsSync(DBFILE)) fs.unlinkSync(DBFILE);
const db = new DatabaseSync(DBFILE);
db.exec(`
PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; PRAGMA page_size=4096;
CREATE TABLE meta(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE entry(id INTEGER PRIMARY KEY, lang TEXT, word TEXT, norm TEXT, loose TEXT, pos TEXT, level TEXT, est INTEGER, rank INTEGER, kind TEXT, data TEXT);
CREATE TABLE form(lang TEXT, form TEXT, lemma TEXT, tags TEXT);
CREATE TABLE xref(lang TEXT, key TEXT, eid INTEGER, src TEXT, gloss TEXT);
`);
const insE = db.prepare("INSERT INTO entry(id,lang,word,norm,loose,pos,level,est,rank,kind,data) VALUES(?,?,?,?,?,?,?,?,?,?,?)");
const insF = db.prepare("INSERT INTO form(lang,form,lemma,tags) VALUES(?,?,?,?)");
const insX = db.prepare("INSERT INTO xref(lang,key,eid,src,gloss) VALUES(?,?,?,?,?)");
let id = 0;
db.exec("BEGIN");

// ---- EN ----
const PART = /^(up|down|out|off|in|on|away|back|over|through|about|around|round|along|across|by|after|into|for|with|to|forward|apart|aside|ahead|behind|together|upon|onto|at|of|from|under|past|without)$/;
function kindOf(e) {
  if (!/\s/.test(e.w)) return null;
  const p = e.w.split(" ");
  if (e.p === "verb" && p.length <= 3 && p.slice(1).every((x) => PART.test(x))) return "pv";
  return "id";
}
const exists = (w) => enByNorm.has(norm(w));
const BADUP = new Set(["slang", "vulgar", "derogatory", "offensive", "humorous", "rare", "dated"]);
const st = { en: 0, uzDirect: 0, uzChain: 0, upg: 0 };
for (const e of EN) {
  id++;
  e.id = id;
  const lv = e.l ? { n: ORDER.indexOf(e.l), est: false } : (/\s/.test(e.w) ? null : /^[a-z]/.test(e.w) ? levelOf(e.w) : { n: estLevel(fEn.get(norm(e.w))), est: true });
  const adv = /^[a-z]/.test(e.w) ? ADV.get(e.w.toLowerCase()) : null;
  // tarjimalarni ma'nolarga bog'lash
  const uzS = {}; const uzTop = [];
  const add = (idx, item) => { if (/[А-Яа-яЁё]/.test(item.w)) return; item.w = item.w.replace(/[ʻʼ’‘`´]/g, "'"); if (idx < 0) { if (!uzTop.some((x) => x.w === item.w)) uzTop.push(item); } else { (uzS[idx] ||= []); if (!uzS[idx].some((x) => x.w === item.w)) uzS[idx].push(item); } };
  for (const t of e.uz || []) { add(bestSense(e.s, t.s), { w: t.w }); st.uzDirect++; }
  for (const t of e.ru || []) {
    const c = ruFirstUz.get(norm(t.w));
    if (!c) continue;
    const idx = bestSense(e.s, t.s);
    for (const w of c) add(idx, { w, via: t.w });
    st.uzChain++;
  }
  // o'zbek wiktionary'dagi teskari bog'lanish
  for (const w of uzToEn.get(norm(e.w)) || []) add(-1, { w });
  { const c = CUR.get(e.w.toLowerCase()); for (const w of (c && c[POSC[e.p]]) || []) add(-1, { w, ed: 1 }); }
  for (const w of (adv && adv.uz && adv.uz[POSC[e.p]]) || []) if (typeof w === "string" && w) add(-1, { w, ed: 1 });
  for (const s of e.s) { if (s.syn) s.syn = s.syn.filter((w) => !BLOCK.has(norm(w))); if (s.ant) s.ant = s.ant.filter((w) => !BLOCK.has(norm(w))); }
  { const fx = (FIX.get(e.w.toLowerCase()) || {})[POSC[e.p]]; if (Array.isArray(fx)) { for (const k of Object.keys(uzS)) delete uzS[k]; uzTop.length = 0; for (const w of fx) if (typeof w === "string" && w) add(-1, { w, ed: 1 }); } }
  let xt = EXTRA.get(e.w.toLowerCase() + "|" + e.p);
  if (xt && xt.fill && (uzTop.length || Object.keys(uzS).length)) xt = null;
  if (xt) xt.uz.forEach((w) => add(-1, { w, ed: 1 }));
  const ruS = {}; const ruTop = [];
  for (const t of e.ru || []) { const idx = bestSense(e.s, t.s); const arr = idx < 0 ? ruTop : (ruS[idx] ||= []); if (!arr.includes(t.w) && arr.length < 6) arr.push(t.w); }

  // kuchliroq so'z (sinonimlardan darajasi yuqoriroqlari)
  e.k = kindOf(e);
  if (e.der) e.der = e.der.filter(exists);
  if (e.derS) e.derS = e.derS.filter((w) => exists(w) && fEn.get(norm(w)));
  const usedUp = new Set();
  if (lv) e.s.forEach((s, si) => {
    if ((s.t || []).some((t) => BADUP.has(t))) return;
    const c = [];
    const ws = wnFor(e.w, e.p, s, si);
    // WordNet nomzodi faqat shu ma'no uning O'ZI uchun asosiy (1-2-) ma'no bo'lsa olinadi: "burning" (yonayotgan) important'ning kuchlisi emas
    const near = ws ? new Set([ws.id, ...ws.sim]) : new Set();
    const primary = (w) => { const L = WN.senses(w, e.p); const k = L.findIndex((x) => near.has(x.id) || x.sim.includes(ws.id)); return k >= 0 && k <= 1; };
    const wnWords = ws ? [...ws.members, ...ws.sim.flatMap((id) => WN.synset(id).members)].filter((w) => !/[\s_]/.test(w) && norm(w) !== norm(e.w) && (fEn.get(norm(w)) || 1e9) < 25000 && primary(w)) : [];
    if (ws && (!s.syn || !s.syn.length) && wnWords.length) s.syn = [...new Set(wnWords)].slice(0, 8);
    const pool = [...wnWords.map((w) => [w, true]), ...(s.syn || []).map((w) => [w, false])];
    // sinonimlar: ko'p ishlatiladiganlari oldinda, juda kam uchraydiganlar (betimber, edify…) tushib qoladi
    if (s.syn && s.syn.length) {
      const fr = (w) => fEn.get(norm(w)) || (/\s/.test(w) ? 60000 : 1e9);
      const sorted = [...s.syn].sort((a, b) => fr(a) - fr(b));
      const common = sorted.filter((w) => fr(w) < 40000);
      s.syn = (common.length >= 3 ? common : sorted).slice(0, 10);
    }
    for (const [w, fromWn] of pool) {
      if (c.some((x) => x.w === w)) continue;
      if (/\s/.test(w) || !enByNorm.has(norm(w))) continue;
      const l2 = levelOf(w);
      if (norm(w) === norm(e.w) || usedUp.has(w) || BLOCK.has(norm(w))) continue;
      // o'sha turkumdagi asosiy ma'nosi jargon/so'zlashuv bo'lsa — "kuchliroq" deb tavsiya qilmaymiz
      const same = (enByNorm.get(norm(w)) || []).some((x) => x.p === e.p && x.s && x.s[0] && !(x.s[0].t || []).some((t) => BADUP.has(t) || t === "informal" || t === "colloquial"));
      // o'zaro bog'liqlik: nomzodning o'zi ham shu so'zga (yoki shu ma'nodagi sinonimga) ishora qilishi kerak
      const ring = new Set([norm(e.w)]);
      const recip = (enByNorm.get(norm(w)) || []).some((x) => x.p === e.p && x.s.some((y) => (y.syn || []).some((z) => ring.has(norm(z))) || new RegExp("\\b" + e.w.replace(/[^a-z]/gi, "") + "\\b", "i").test(y.g)));
      if (same && (fromWn || recip) && !(l2.est === true && l2.n === 5) && fEn.get(norm(w)) && l2.n >= lv.n + (lv.n <= 1 ? 2 : 1) && l2.n <= Math.min(5, lv.n + 3)) c.push({ w, l: ORDER[l2.n], est: l2.est || undefined, n: l2.n });
    }
    c.sort((a, b) => a.n - b.n);
    if (c.length) { s.up = c.slice(0, 3).map(({ n, ...x }) => x); for (const x of s.up) usedUp.add(x.w); st.upg++; }
  });
  const data = { ...e };
  delete data.id; delete data.uz; delete data.ru;
  if (Object.keys(uzS).length) data.uzS = uzS;
  if (TX && !/\s/.test(e.w)) { const tx = TX.by.get(norm(e.w)); if (tx) data.tx = tx; }
  if (xt) data.tx = [{ en: xt.ex, uz: xt.exuz, ed: 1 }, ...(data.tx || [])].slice(0, 4);
  if (adv && adv.ex && adv.exuz) data.tx = [{ en: adv.ex, uz: adv.exuz, ed: 1 }, ...(data.tx || [])].slice(0, 4);
  if (adv && Array.isArray(adv.easy)) { const z = adv.easy.filter((w) => typeof w === "string" && exists(w) && !BLOCK.has(norm(w)) && norm(w) !== norm(e.w) && (!lv || levelOf(w).n < Math.max(1, lv.n))); if (z.length) data.easy = z.slice(0, 2).map((w) => { const l = levelOf(w); return { w, l: ORDER[l.n], est: l.est || undefined }; }); }
  {
    const cu = (UPC.get(e.w.toLowerCase()) || (adv && Array.isArray(adv.up) ? adv.up : [])).filter((m) => m.pos === e.p && Array.isArray(m.up) && m.up.length);
    if (cu.length) data.cup = cu.map((m) => ({ uz: m.uz, ex: EXFIX[m.ex] ? EXFIX[m.ex][0] : m.ex, up: m.up.filter((w) => !BLOCK.has(norm(w)) && !UPDROP.has([e.w.toLowerCase(), e.p, m.uz, w].join("|"))).map((w) => { const l = /\s/.test(w) ? null : levelOf(w); const ok = l && !(l.est === true && l.n === 5); return { w, nx: exists(w) ? undefined : 1, l: ok ? ORDER[l.n] : undefined, est: (ok && l.est && Number(l.est)) || undefined, x: upExample(e.w, e.p, m, w) }; }) })).filter((m) => m.up.length);
  }
  if (uzTop.length) data.uzT = uzTop.slice(0, 8);
  if (Object.keys(ruS).length) data.ruS = ruS;
  if (ruTop.length) data.ruT = ruTop.slice(0, 8);
  const rank = fEn.get(norm(e.w)) || null;
  // faqat kam uchragani uchun "C2" deb taxmin qilingan so'zga daraja yozilmaydi
  const shown = lv && !(lv.est === true && lv.n === 5);
  insE.run(id, "en", e.w, norm(e.w), loose(e.w), e.p, shown ? ORDER[lv.n] : null, shown ? Number(lv.est) : 0, rank, e.k || null, JSON.stringify(data));
  st.en++;
  // teskari qidiruv: o'zbekcha va ruscha so'z → shu inglizcha maqola
  const seen = new Set();
  for (const arr of [uzTop, ...Object.values(uzS)]) for (const t of arr) {
    const k = norm(t.w);
    if (seen.has(k) || k.startsWith("(")) continue; seen.add(k);
    insX.run("uz", k, id, t.via ? "ru" : t.ed ? "ed" : "wk", null);
  }
  for (const t of e.ru || []) insX.run("ru", norm(t.w), id, "wk", null);
}
console.log("en", st);

// ---- shakllar ----
for (const l of fs.readFileSync(path.join(BUILD, "forms.tsv"), "utf8").split("\n")) {
  const [f, lemma, tags] = l.split("\t");
  if (!f || !lemma || norm(f) === norm(lemma)) continue;
  if (!enByNorm.has(norm(lemma))) continue;
  insF.run("en", norm(f), lemma, tags || "");
}

// ---- RU ----
const ruIds = new Map();
for (const r of RU) {
  id++;
  ruIds.set(norm(r.w), id);
  insE.run(id, "ru", r.w, norm(r.w), loose(r.w), null, null, 0, fRu.get(norm(r.w)) || null, null, JSON.stringify(r));
  const seen = new Set();
  for (const s of r.s) for (const piece of (s.uz || "").split(/[;,]/)) {
    const k = norm(piece.replace(/\(.*?\)/g, "").trim());
    if (!k || k.length > 40 || seen.has(k)) continue;
    seen.add(k);
    insX.run("uz", k, id, "ruuz", null);
  }
}

// ---- UZ ----
for (const u of UZ) {
  id++;
  insE.run(id, "uz", u.w, norm(u.w), loose(u.w), null, null, 0, null, null, JSON.stringify(u));
  for (const s of u.ruA || []) for (const piece of (s.ru || "").split(/[;,]/)) {
    const k = norm(piece.replace(/\/\/.*$/, "").replace(/\(.*?\)/g, "").trim());
    if (k && /[а-яё]/.test(k) && k.length < 40) insX.run("ru", k, id, "uzru", null);
  }
}

db.exec("COMMIT");
console.log("indekslar…");
db.exec(`
CREATE INDEX e_norm ON entry(lang, norm);
CREATE INDEX e_loose ON entry(lang, loose);
CREATE INDEX f_form ON form(lang, form);
CREATE INDEX x_key ON xref(lang, key);
`);
db.prepare("INSERT INTO meta VALUES('built', ?)").run(new Date().toISOString());
db.prepare("INSERT INTO meta VALUES('counts', ?)").run(JSON.stringify({ en: st.en, ru: RU.length, uz: UZ.length }));
db.exec("VACUUM");
db.close();
console.log("tayyor:", (fs.statSync(DBFILE).size / 1e6).toFixed(1), "MB");
