// Yuqori daraja to'ldirish uchun ish ro'yxati: lugat-data/curated/adv/{a,b}-NN.txt
// a = rasmiy C1/C2 so'zlar + tarjimasi yo'q B1/B2; b = darajasi faqat chastotadan taxmin qilinganlar
const fs = require("fs"); const { DatabaseSync } = require("node:sqlite");
const db = new DatabaseSync("lugat-data/ooqi.db", { readOnly: true });
const PC = { noun: "n", verb: "v", adj: "adj", adv: "adv", prep: "prep", pron: "pron", conj: "conj", det: "det", intj: "intj", num: "num" };
const BAD = /^(vulgar|offensive|derogatory|slur|slang)$/;
const by = new Map();
for (const r of db.prepare("SELECT word,norm,pos,level,est,rank,data FROM entry WHERE lang='en' AND (kind IS NULL OR kind='') ORDER BY id").all()) {
  if (!/^[a-z][a-z'-]+$/.test(r.word) || !PC[r.pos]) continue;
  const d = JSON.parse(r.data);
  const ss = d.s.filter((s) => !(s.t || []).some((t) => BAD.test(t)));
  if (!ss.length) continue;
  const o = by.get(r.norm) || { w: r.word, rank: r.rank || 1e9, sure: null, est: null, uz: false, p: [] };
  if (r.est) o.est = r.level; else if (r.level) o.sure = !o.sure || r.level < o.sure ? r.level : o.sure;
  if (Object.values(d.uzS || {}).flat().length || (d.uzT || []).length) o.uz = true;
  if (o.p.length < 3) o.p.push(PC[r.pos] + ": " + ss.slice(0, 2).map((s) => s.g.replace(/\s+/g, " ").slice(0, 60)).join(" ; "));
  by.set(r.norm, o);
}
const all = [...by.values()];
const a = all.filter((x) => x.sure && (/^C/.test(x.sure) || (/^B/.test(x.sure) && !x.uz)));
const b = all.filter((x) => !x.sure && x.est >= "B2" && x.rank <= 24000);
const write = (k, list, size) => {
  list.sort((x, y) => x.rank - y.rank);
  const n = Math.ceil(list.length / size), sz = Math.ceil(list.length / n);
  for (let i = 0; i < n; i++) fs.writeFileSync(`lugat-data/curated/adv/${k}-${String(i + 1).padStart(2, "0")}.txt`, list.slice(i * sz, (i + 1) * sz).map((x) => `${x.w} | ${x.sure || "?"} | ${x.p.join(" / ")}`).join("\n"));
  console.log(k, list.length, "so'z,", n, "fayl");
};
write("a", a, 400); write("b", b, 420);
