// Kuchliroq so'zlardan qaysilariga shu ma'nodagi misol (yoki tarjimasi) yetishmaydi → lugat-data/upx-work/todo-N.tsv, tr-N.tsv
// node scripts/lugat/upx-todo.cjs [bo'lak hajmi=700]     (ekranda ko'rinadigan so'zlargina olinadi; eng kerakli so'zlar oldinda)
const fs = require("fs"), path = require("path"), { DatabaseSync } = require("node:sqlite");
const ROOT = path.join(__dirname, "..", ".."), W = path.join(ROOT, "lugat-data", "upx-work"), N = Number(process.argv[2]) || 700;
const LV = ["A1", "A2", "B1", "B2", "C1", "C2"];
const db = new DatabaseSync(path.join(ROOT, "lugat-data", "ooqi.db"), { readOnly: true });
const by = new Map();
for (const r of db.prepare("SELECT word,norm,pos,level,rank,data FROM entry WHERE lang='en'").all()) { const d = JSON.parse(r.data); if (!d.cup) { if (by.has(r.norm)) by.get(r.norm).push(r); else by.set(r.norm, [r]); continue; } r.cup = d.cup; if (!by.has(r.norm)) by.set(r.norm, []); by.get(r.norm).push(r); }
const todo = new Map(), tr = new Map();
for (const L of by.values()) {
  const l = L.map((e) => e.level).filter(Boolean).sort()[0], strong = l === "C1" || l === "C2", base = strong ? 3 : LV.indexOf(l), rank = Math.min(...L.map((e) => e.rank || 1e9));
  for (const e of L) for (const m of e.cup || []) for (const u of m.up) {
    const v = u.l ? LV.indexOf(u.l) : 3.5;
    if (!(base < 0 || (strong ? v >= base : v > base))) continue;
    if (!u.x) todo.set([e.word.toLowerCase(), e.pos, m.uz, u.w].join("\t"), rank); else if (!u.x[1] && !tr.has(u.x[0])) tr.set(u.x[0], rank);
  }
}
const out = (map, name) => { const L = [...map].sort((a, b) => a[1] - b[1]).map((x) => x[0]); let k = 0; for (let i = 0; i < L.length; i += N) fs.writeFileSync(path.join(W, `${name}-${++k}.tsv`), L.slice(i, i + N).map((t, j) => i + j + 1 + "\t" + t).join("\n") + "\n"); console.log(name, L.length, "ta,", k, "bo'lak"); };
fs.mkdirSync(W, { recursive: true }); out(todo, "todo"); out(tr, "tr");
