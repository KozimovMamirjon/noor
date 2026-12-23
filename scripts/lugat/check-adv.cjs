// adv/*.json tekshiruvi: node scripts/lugat/check-adv.cjs a-01 [namuna soni]
const fs = require("fs"); const D = "lugat-data/curated/adv/";
const names = process.argv[2] === "all" ? fs.readdirSync(D).filter((f) => /^[a-d]-\d+\.json$/.test(f)).map((f) => f.slice(0, 4)) : [process.argv[2]];
for (const n of names) {
  const J = JSON.parse(fs.readFileSync(D + n + ".json", "utf8"));
  const inp = new Map(fs.readFileSync(D + n + ".txt", "utf8").split("\n").map((l) => l.split(" | ")).map((p) => [p[0], p[1]]));
  const K = Object.keys(J); const p = [];
  for (const w of K) { const v = J[w];
    if (!inp.has(w)) p.push(w + ":kirishda yo'q");
    if (inp.get(w) === "?" && !v.l) p.push(w + ":daraja yo'q");
    if (/[А-Яа-яЁё]/.test(JSON.stringify(v))) p.push(w + ":kirill");
    if (!v.uz || !Object.values(v.uz).flat().length) p.push(w + ":uz yo'q");
    for (const x of (v.uz || {}).v || []) if (!/moq\b/.test(x)) p.push(w + ":fe'l " + x);
    if (!!v.ex !== !!v.exuz) p.push(w + ":misol yarim");
    if (/^(B2|C)/.test(v.l || inp.get(w)) && !v.ex) p.push(w + ":misol yo'q");
  }
  const ex = K.map((w) => J[w].ex).filter(Boolean);
  const lv = {}; K.forEach((w) => { if (J[w].l) lv[J[w].l] = (lv[J[w].l] || 0) + 1; });
  console.log(n, K.length + "/" + inp.size, "misol", ex.length, "takror", ex.length - new Set(ex).size, "up", K.filter((w) => (J[w].up || []).length).length, JSON.stringify(lv), "muammo", p.length, p.slice(0, 12).join(" | "));
  const m = +process.argv[3] || 0; for (let i = 0; i < m; i++) { const w = K[Math.floor((i + 0.5) * K.length / m)]; console.log("  ", w, JSON.stringify(J[w])); }
}
