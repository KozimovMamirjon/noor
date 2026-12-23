// Ekranda ko'rinadigan, lekin daraja/tarjimasi hali yo'q so'zlar: adv/<harf>-NN.txt ; node scripts/lugat/make-rest-todo.cjs c [db]
const { DatabaseSync } = require("node:sqlite"); const fs = require("fs");
const L = process.argv[2]; const db = new DatabaseSync(process.argv[3] || "lugat-data/ooqi-next.db", { readOnly: true });
const D = "lugat-data/curated/adv/"; const skip = new Set(JSON.parse(fs.readFileSync("scripts/lugat/adv-skip.json")));
const seen = new Set(); for (const f of fs.readdirSync(D).filter((f) => /^[a-d]-\d+\.txt$/.test(f) && f[0] !== L)) for (const l of fs.readFileSync(D + f, "utf8").split("\n")) seen.add(l.split(" | ")[0]);
const PC = { noun: "n", verb: "v", adj: "adj", adv: "adv", prep: "prep", pron: "pron", conj: "conj", det: "det", intj: "intj", num: "num" };
const BAD = /^(vulgar|offensive|derogatory|slang)$/;
const E = new Map(), up = new Map();
for (const r of db.prepare("SELECT word,norm,pos,level,est,rank,data FROM entry WHERE lang='en'").all()) {
  const d = JSON.parse(r.data); if (!E.has(r.norm)) E.set(r.norm, []); E.get(r.norm).push([r, d]);
  for (const c of d.cup || []) for (const u of c.up) if (u.est !== 2 && !(u.l && !u.est)) up.set(u.w.toLowerCase(), (up.get(u.w.toLowerCase()) || 0) + 1);
}
const ok = (w) => /^[a-z][a-z-]+$/.test(w) && !seen.has(w) && !skip.has(w) && !E.get(w)?.some(([r]) => /^[A-Z]/.test(r.word)) && E.has(w) && E.get(w).some(([r, d]) => PC[r.pos] && /^[a-z]/.test(r.word) && d.s.some((s) => !(s.t || []).some((t) => BAD.test(t))));
const rated = (w) => E.get(w).some(([r]) => r.level && r.est !== 1);
const a = [...up].filter(([w]) => ok(w) && !rated(w)).sort((x, y) => y[1] - x[1]).map((x) => x[0]);
const FORM = new Set(db.prepare("SELECT DISTINCT form FROM form WHERE lang='en'").all().map((r) => r.form));
const b = [...E].filter(([w, v]) => ok(w) && !(FORM.has(w) && /(s|ed|ing|er|est)$/.test(w)) && !rated(w) && v[0][0].rank && v[0][0].rank <= 24000).sort((x, y) => x[1][0][0].rank - y[1][0][0].rank).map((x) => x[0]);
const all = [...new Set([...a, ...b])];
console.log("taklifdagi:", a.length, "ko'p ishlatiladigan:", b.length, "jami:", all.length, "| lug'atda yo'q taklif:", [...up.keys()].filter((w) => !/\s/.test(w) && !E.has(w)).length);
console.log(a.filter((_, i) => i % Math.ceil(a.length / 25) === 0).join(" ")); console.log(b.filter((_, i) => i % Math.ceil(b.length / 40) === 0).join(" "));
const n = Math.ceil(all.length / 390), z = Math.ceil(all.length / n);
for (let i = 0; i < n; i++) fs.writeFileSync(`${D}${L}-${String(i + 1).padStart(2, "0")}.txt`, all.slice(i * z, i * z + z).map((w) => w + " | ? | " + E.get(w).filter(([r]) => PC[r.pos]).slice(0, 3).map(([r, d]) => PC[r.pos] + ": " + d.s.filter((s) => !(s.t || []).some((t) => BAD.test(t))).slice(0, 2).map((s) => s.g.replace(/\s+/g, " ").slice(0, 60)).join(" ; ")).join(" / ")).join("\n"));
console.log(n, "fayl");
