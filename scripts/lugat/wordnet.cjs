// Open English WordNet (CC BY 4.0) — sinonim to'plamlari (synset), ta'rif, misol va "o'xshash" bog'lanishlar.
// load(file) → { senses(word, pos) → [synset], synset(id) }
const fs = require("fs");
const zlib = require("zlib");

const POS = { n: "noun", v: "verb", a: "adj", s: "adj", r: "adv" };
const unesc = (t) => t.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

function load(file) {
  if (!fs.existsSync(file)) return null;
  const xml = zlib.gunzipSync(fs.readFileSync(file)).toString("utf8");
  const lemmaOf = new Map(); // entry id → so'z
  const byWord = new Map(); // "word|pos" → [synset id] (ma'no tartibida)
  const reE = /<LexicalEntry id="([^"]+)">([\s\S]*?)<\/LexicalEntry>/g;
  let m;
  while ((m = reE.exec(xml))) {
    const lm = /<Lemma writtenForm="([^"]+)" partOfSpeech="(\w)"/.exec(m[2]);
    if (!lm) continue;
    const w = unesc(lm[1]);
    lemmaOf.set(m[1], w);
    const key = w.toLowerCase() + "|" + POS[lm[2]];
    const list = byWord.get(key) || [];
    for (const s of m[2].matchAll(/<Sense [^>]*synset="([^"]+)"/g)) if (!list.includes(s[1])) list.push(s[1]);
    byWord.set(key, list);
  }
  const syn = new Map();
  const reS = /<Synset id="([^"]+)"[^>]*members="([^"]*)" partOfSpeech="(\w)"[^>]*>([\s\S]*?)<\/Synset>/g;
  while ((m = reS.exec(xml))) {
    const body = m[4];
    const d = /<Definition>([\s\S]*?)<\/Definition>/.exec(body);
    syn.set(m[1], {
      pos: POS[m[3]],
      d: d ? unesc(d[1]) : "",
      members: m[2].split(/\s+/).map((id) => lemmaOf.get(id)).filter(Boolean),
      ex: [...body.matchAll(/<Example>([\s\S]*?)<\/Example>/g)].map((x) => unesc(x[1])),
      sim: [...body.matchAll(/<SynsetRelation relType="similar" target="([^"]+)"/g)].map((x) => x[1]),
    });
  }
  return {
    senses: (w, pos) => (byWord.get(String(w).toLowerCase() + "|" + pos) || []).map((id) => ({ id, ...syn.get(id) })).filter((x) => x.pos),
    synset: (id) => syn.get(id),
    size: syn.size,
  };
}

module.exports = { load };
