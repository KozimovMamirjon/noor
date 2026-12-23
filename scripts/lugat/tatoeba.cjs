// Tatoeba (CC BY 2.0 FR) — inglizcha gaplar va ularning o'zbekcha/ruscha tarjimalari.
// load(dir, formToLemma) → Map(lemma → [{en, uz?, ru?}]) — har so'zga qisqa, tushunarli misollar.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

function tsv(dir, name) {
  const plain = path.join(dir, name);
  if (!fs.existsSync(plain) && fs.existsSync(plain + ".bz2")) {
    try { execFileSync("bzip2", ["-dk", plain + ".bz2"], { stdio: "ignore" }); } catch (e) { console.warn("bzip2 ishlamadi:", name); try { fs.unlinkSync(plain); } catch {} }
  }
  if (!fs.existsSync(plain)) return [];
  return fs.readFileSync(plain, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t"));
}

function load(dir, lemmaOf) {
  if (!fs.existsSync(dir)) return null;
  const en = new Map();
  for (const [id, , t] of tsv(dir, "eng_sentences.tsv")) en.set(id, t);
  if (!en.size) return null;
  const pairs = []; // {en, uz|ru}
  // o'zbekcha tarjimalar tahrirdan o'tgan bo'lsa (lugat-data/curated/tx-uz.json) faqat shular ishlatiladi
  const fixFile = path.join(dir, "..", "..", "curated", "tx-uz.json");
  const FIX = fs.existsSync(fixFile) ? JSON.parse(fs.readFileSync(fixFile, "utf8")) : null;
  for (const [lang, sents, links] of [["uz", "uzb_sentences.tsv", "eng-uzb_links.tsv"], ["ru", "rus_sentences.tsv", "eng-rus_links.tsv"]]) {
    const other = new Map();
    for (const [id, , t] of tsv(dir, sents)) other.set(id, t);
    const seen = new Set();
    for (const [a, b] of tsv(dir, links)) {
      const e = en.get(a);
      let o = other.get(b);
      if (lang === "uz" && FIX) o = FIX[a];
      if (!e || !o || seen.has(a)) continue;
      const n = e.split(/\s+/).length;
      if (n < 3 || n > 14) continue; // juda qisqa yoki uzun gaplar misol uchun noqulay
      if (/\b(sex|sexy|naked|nude|porn|penis|breast|drunk|kill|killed|suicide|rape|murder|fuck|shit|damn|hell|bitch|ass|condom|pregnant|gun|drugs?|beer|vodka|wine|cigarette)\b/i.test(e)) continue; // bola uchun

      seen.add(a);
      pairs.push({ en: e, [lang]: o, n });
    }
  }
  // o'zbekcha tarjimalilar oldinda, keyin qisqaroqlari
  pairs.sort((x, y) => (y.uz ? 1 : 0) - (x.uz ? 1 : 0) || Math.abs(x.n - 7) - Math.abs(y.n - 7));
  const by = new Map();
  for (const p of pairs) {
    const lemmas = new Set();
    for (const t of p.en.toLowerCase().match(/[a-z']+/g) || []) {
      lemmas.add(t);
      for (const l of lemmaOf(t)) lemmas.add(l);
    }
    for (const l of lemmas) {
      const arr = by.get(l) || [];
      if (arr.length >= 4) continue;
      if (!p.uz && arr.filter((x) => !x.uz).length >= 2) continue;
      arr.push({ en: p.en, uz: p.uz, ru: p.ru });
      by.set(l, arr);
    }
  }
  return { by, count: pairs.length, uz: pairs.filter((p) => p.uz).length };
}

module.exports = { load };
