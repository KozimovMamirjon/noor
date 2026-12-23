// CEFR darajalari: CEFR-J (A1–B2) + Octanove (C1–C2)
const fs = require("fs");
const path = require("path");
const ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];
function parse(file, map) {
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).slice(1);
  for (const l of lines) {
    if (!l.trim()) continue;
    const [hw, pos, lvl] = l.split(",");
    if (!ORDER.includes(lvl)) continue;
    for (const w of hw.split("/")) {
      const k = w.trim().toLowerCase();
      if (!k) continue;
      const key = k + "|" + normPos(pos);
      if (!map.has(key) || ORDER.indexOf(lvl) < ORDER.indexOf(map.get(key))) map.set(key, lvl);
      if (!map.has(k) || ORDER.indexOf(lvl) < ORDER.indexOf(map.get(k))) map.set(k, lvl);
    }
  }
}
function normPos(p = "") {
  p = p.toLowerCase();
  if (p.startsWith("noun")) return "noun";
  if (p.startsWith("verb") || p.includes("modal")) return "verb";
  if (p.startsWith("adj")) return "adj";
  if (p.startsWith("adv")) return "adv";
  if (p.startsWith("prep")) return "prep";
  if (p.startsWith("pron")) return "pron";
  if (p.startsWith("conj")) return "conj";
  if (p.startsWith("det")) return "det";
  if (p.startsWith("interj") || p.startsWith("exclam")) return "intj";
  if (p.startsWith("num")) return "num";
  return p;
}
function load(rawDir) {
  const map = new Map();
  parse(path.join(rawDir, "cefrj.csv"), map);
  parse(path.join(rawDir, "octanove.csv"), map);
  return map;
}
module.exports = { load, ORDER, normPos };
