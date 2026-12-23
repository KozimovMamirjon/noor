// Lug'at qamrovi hisoboti: node scripts/lugat/audit.cjs [db]
const { DatabaseSync } = require("node:sqlite");
const db = new DatabaseSync(process.argv[2] || "lugat-data/ooqi.db", { readOnly: true });
const L = ["A1", "A2", "B1", "B2", "C1", "C2"];
const by = new Map();
for (const r of db.prepare("SELECT word,norm,pos,level,est,rank,data FROM entry WHERE lang='en' AND (kind IS NULL OR kind='')").all()) {
  if (!/^[a-z][a-z'-]*$/.test(r.word)) continue;
  const d = JSON.parse(r.data);
  const o = by.get(r.norm) || { w: r.word, rank: r.rank, l: null, est: 1, uz: false, up: false, cup: false, ex: false };
  const li = L.indexOf(r.level);
  if (r.level && (o.l === null || (!r.est && o.est) || (r.est === o.est && li < L.indexOf(o.l)))) { o.l = r.level; o.est = r.est; }
  if (Object.values(d.uzS || {}).flat().length || (d.uzT || []).length) o.uz = true;
  if (d.cup) o.cup = true;
  if (d.s.some((s) => s.up)) o.up = true;
  if (d.s.some((s) => s.ex) || d.tx) o.ex = true;
  by.set(r.norm, o);
}
const all = [...by.values()];
console.log("daraja | aniq | taxminiy(chastotali) | aniq: o'zbekchasi bor | misoli bor | kuchliroq(tanlangan) | kuchliroq(avto)");
for (const l of L) {
  const a = all.filter((x) => x.l === l && !x.est), e = all.filter((x) => x.l === l && x.est && x.rank);
  console.log(l, "|", a.length, "|", e.length, "|", a.filter((x) => x.uz).length, "|", a.filter((x) => x.ex).length, "|", a.filter((x) => x.cup).length, "|", a.filter((x) => x.up && !x.cup).length);
}
module.exports = all;
