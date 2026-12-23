// lugat-data/upx-work dagi out-N.tsv (id, en, uz) va trout-N.tsv (id, uz) → curated/upx.json, ex-uz.json (borlariga qo'shadi)
const fs = require("fs"), path = require("path"), W = path.join(__dirname, "..", "..", "lugat-data", "upx-work"), C = path.join(W, "..", "curated");
const rd = (f) => fs.readFileSync(path.join(W, f), "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t").map((x) => x.trim()));
const js = (f) => JSON.parse(fs.readFileSync(path.join(C, f), "utf8")), X = js("upx.json"), E = js("ex-uz.json");
const D = new Set(js("up-drop.json"));
let a = 0, b = 0, miss = 0;
for (const f of fs.readdirSync(W)) {
  const m = /^(todo|tr)-(\d+)\.tsv$/.exec(f); if (!m) continue;
  const g = (m[1] === "todo" ? "out-" : "trout-") + m[2] + ".tsv"; if (!fs.existsSync(path.join(W, g))) { console.log("hali yo'q:", g); continue; }
  const O = new Map(rd(g).map((r) => [r[0], r]));
  for (const t of rd(f)) { const o = O.get(t[0]); if (m[1] === "todo") { if (o && o[1] === "DROP") { D.add(t.slice(1, 5).join("|")); } else if (o && o[1] && o[2]) { X[t.slice(1, 5).join("|")] = [o[1], o[2]]; a++; } else miss++; } else if (o && o[1]) { E[t[1]] = o[1]; b++; } else miss++; }
}
fs.writeFileSync(path.join(C, "upx.json"), JSON.stringify(X).replace(/\],"/g, '],\n"')); fs.writeFileSync(path.join(C, "ex-uz.json"), JSON.stringify(E, null, 1));
fs.writeFileSync(path.join(C, "up-drop.json"), JSON.stringify([...D], null, 1));
console.log("chiqarilgan", D.size, "misol", a, "tarjima", b, "yetishmaydi", miss, "| jami", Object.keys(X).length, Object.keys(E).length);
