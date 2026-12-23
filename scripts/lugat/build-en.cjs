// Ingliz Wiktionary (kaikki.org JSONL.gz) → ixcham en.ndjson + forms.tsv
// Ishlatish: node scripts/lugat/build-en.cjs <raw papka> <build papka>
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const readline = require("readline");
const { load: loadCefr, normPos } = require("./cefr.cjs");

const RAW = process.argv[2];
const OUT = process.argv[3];
const cefr = loadCefr(RAW);
// tarjimasi bo'lmasa ham saqlanadigan so'zlar: chastota ro'yxati + WordNet ("reliant", "inhumane" kabilar yo'qolmasin)
const FREQ = new Set(fs.readFileSync(path.join(RAW, "freq_en.txt"), "utf8").split("\n").map((l) => l.split(" ")[0]));
const WN = require("./wordnet.cjs").load(path.join(RAW, "oewn", "oewn.xml.gz"));

const DROP_SENSE = new Set(["obsolete", "archaic", "misspelling", "nonstandard", "error-lua-exec", "pronunciation-spelling", "eye-dialect", "abbreviation-of", "dialectal"]);
const KEEP_TAGS = new Set(["informal", "formal", "slang", "colloquial", "literary", "figuratively", "idiomatic", "countable", "uncountable", "transitive", "intransitive", "British", "US", "UK", "humorous", "derogatory", "offensive", "dated", "rare", "vulgar", "euphemistic", "ambitransitive", "plural-only", "singular-only", "usually", "with-on", "ergative"]);
const POS_OK = new Set(["noun", "verb", "adj", "adv", "prep", "pron", "conj", "det", "intj", "num", "phrase", "prep_phrase", "proverb", "particle", "article", "contraction", "name"]);

const out = fs.createWriteStream(path.join(OUT, "en.ndjson"));
const forms = fs.createWriteStream(path.join(OUT, "forms.tsv"));
const st = { lines: 0, kept: 0, multi: 0, formsOf: 0, withRu: 0, withUz: 0, leveled: 0 };

const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
const isMulti = (w) => /\s/.test(w);

function pickExamples(exs = []) {
  const ex = [], col = [];
  for (const e of exs) {
    const t = clean(e.text);
    if (!t) continue;
    if ((e.tags || []).includes("collocation")) { col.push(...t.split(/,\s*/).filter((x) => x.length < 60)); continue; }
    if (e.type === "quotation" || e.ref) continue; // iqtiboslar (kitob, qo'shiq) emas, faqat lug'at misollari
    if (t.length > 220) continue;
    // ingliz tilidagi misol bo'lishi kerak (tarjimali misollarda english bo'ladi)
    ex.push(e.english ? { t, tr: clean(e.english) } : { t });
  }
  // oddiy misollar avval, keyin qisqa iqtiboslar
  return { ex: ex.slice(0, 3), col: [...new Set(col)].slice(0, 8) };
}

function words(list) {
  return [...new Set((list || []).map((x) => clean(x.word)).filter((w) => w && !w.startsWith("Thesaurus:")))];
}

function translations(o) {
  const all = [...(o.translations || [])];
  for (const s of o.senses || []) for (const t of s.translations || []) all.push(t);
  const tr = { uz: [], ru: [] };
  for (const t of all) {
    if (t.code !== "uz" && t.code !== "ru") continue;
    const w = clean(t.word);
    if (!w || w.length > 60) continue;
    const arr = tr[t.code];
    if (arr.length >= 40 || arr.some((x) => x.w === w && x.s === clean(t.sense))) continue;
    arr.push({ w, s: clean(t.sense).slice(0, 80) || undefined });
  }
  return tr;
}

function ipa(o) {
  const res = {};
  for (const s of o.sounds || []) {
    if (!s.ipa) continue;
    const tags = s.tags || [];
    if (!res.uk && tags.some((t) => /Received-Pronunciation|UK|British/.test(t))) res.uk = s.ipa;
    if (!res.us && tags.some((t) => /General-American|US/.test(t))) res.us = s.ipa;
    if (!res.any) res.any = s.ipa;
  }
  if (!res.uk && !res.us && res.any) res.uk = res.any;
  delete res.any;
  return Object.keys(res).length ? res : undefined;
}

const rl = readline.createInterface({ input: fs.createReadStream(path.join(RAW, "en.jsonl.gz")).pipe(zlib.createGunzip()), crlfDelay: Infinity });
rl.on("line", (line) => {
  st.lines++;
  if (st.lines % 200000 === 0) process.stderr.write(`.. ${st.lines} qator, ${st.kept} saqlandi\n`);
  let o;
  try { o = JSON.parse(line); } catch { return; }
  if (o.lang_code !== "en" || !o.word || !o.senses) return;
  const w = clean(o.word);
  const pos = normPos(o.pos);
  if (!POS_OK.has(pos) && !POS_OK.has(o.pos)) return;
  if (o.pos === "name") return; // atoqli otlar kerak emas

  // shakl yozuvlari: went → go
  let real = 0;
  for (const s of o.senses) {
    if (s.form_of && s.form_of.length) {
      for (const f of s.form_of) if (f.word && !isMulti(w)) { forms.write(`${w.toLowerCase()}\t${clean(f.word)}\t${(s.tags || []).filter((t) => !DROP_SENSE.has(t)).join(" ")}\n`); st.formsOf++; }
    } else real++;
  }
  if (!real) return;

  let altBase = null;
  const senses = [], alts = [];
  for (const s of o.senses) {
    if (s.form_of && s.form_of.length) continue;
    const tags = s.tags || [];
    if (tags.some((t) => DROP_SENSE.has(t))) continue;
    // "inhumane", "colour", "organise" — boshqa yozilish shakli: o'z ma'nosi bo'lmasa shu izoh saqlanadi
    if (s.alt_of) { const ag = clean((s.glosses || []).slice(-1)[0]); if (ag && !tags.some((t) => /^(abbreviation|initialism|acronym|clipping|obsolete|archaic|misspelling|nonstandard|dialectal|rare)$/.test(t))) alts.push({ g: ag, a: clean((s.alt_of[0] || {}).word) }); continue; }
    const g = (s.glosses || []).map(clean).filter(Boolean);
    if (!g.length) continue;
    const gloss = g[g.length - 1];
    if (/^(Alternative|Obsolete|Archaic) (form|spelling) of/i.test(gloss) || /^Misspelling of/i.test(gloss)) continue;
    const { ex, col } = pickExamples(s.examples);
    const sense = { g: gloss };
    if (g.length > 1) sense.h = g[0].slice(0, 120); // umumiy ma'no (yo'naltiruvchi so'z)
    const kt = tags.filter((t) => KEEP_TAGS.has(t));
    if (kt.length) sense.t = kt;
    if (s.topics && s.topics.length) sense.top = s.topics.slice(0, 3);
    if (ex.length) sense.ex = ex;
    if (col.length) sense.col = col;
    const syn = words(s.synonyms), ant = words(s.antonyms);
    if (syn.length) sense.syn = syn.slice(0, 12);
    if (ant.length) sense.ant = ant.slice(0, 8);
    senses.push(sense);
    if (senses.length >= 30) break;
  }
  if (!senses.length && alts.length && /^[a-z][a-z'-]+$/.test(w) && (FREQ.has(w) || WN.senses(w, pos).length || cefr.get(w))) { altBase = alts[0].a; senses.push(...alts.slice(0, 2).map((x) => ({ g: x.g }))); }
  if (!senses.length) return;

  const tr = translations(o);
  const lvl = cefr.get(w.toLowerCase() + "|" + pos) || cefr.get(w.toLowerCase());
  const multi = isMulti(w);
  const idiomatic = senses.some((s) => (s.t || []).includes("idiomatic")) || o.pos === "phrase" || o.pos === "proverb" || o.pos === "prep_phrase";
  const phrasal = multi && pos === "verb" && w.split(" ").length <= 3;

  // tanlash qoidasi
  if (multi) {
    if (!(idiomatic || phrasal)) return;
    if (w.split(" ").length > 6) return;
  } else {
    if (!lvl && !tr.ru.length && !tr.uz.length && !(/^[a-z]/.test(w) && (FREQ.has(w) || WN.senses(w, pos).length))) return;
    if (/[^a-zA-Z'\-.]/.test(w)) return;
  }

  const rec = { w, p: pos };
  if (altBase) rec.alt = altBase;
  if (o.etymology_number) rec.e = o.etymology_number;
  if (lvl) { rec.l = lvl; st.leveled++; }
  const i = ipa(o);
  if (i) rec.ipa = i;
  const fm = (o.forms || []).filter((f) => f.form && !(f.tags || []).some((t) => /table-tags|inflection-template|romanization|obsolete|archaic/.test(t)) && f.form !== w).map((f) => ({ f: clean(f.form), t: (f.tags || []).filter((t) => !/person|singular|nonstandard|colloquial/.test(t)).join(" ") })).filter((f, i, a) => a.findIndex((x) => x.f === f.f) === i).slice(0, 6);
  if (fm.length) rec.fm = fm;
  rec.s = senses;
  if (tr.uz.length) { rec.uz = tr.uz; st.withUz++; }
  if (tr.ru.length) { rec.ru = tr.ru; st.withRu++; }
  const derAll = words(o.derived);
  const der = derAll.filter(isMulti).slice(0, 80);
  if (der.length) rec.der = der;
  const derS = derAll.filter((x) => !isMulti(x) && /^[a-zA-Z-]+$/.test(x)).slice(0, 30);
  if (derS.length) rec.derS = derS;
  const rel = words(o.related).slice(0, 20);
  if (rel.length) rec.rel = rel;
  if (multi) { rec.k = phrasal && !idiomatic ? "pv" : phrasal ? "pv" : "id"; st.multi++; }
  out.write(JSON.stringify(rec) + "\n");
  st.kept++;
});
rl.on("close", () => {
  out.end(); forms.end();
  console.log(JSON.stringify(st));
});
