// Tezkor tekshiruv: rasmiy ro'yxatdagi har bir so'z topiladimi, tarjimasi bormi
const { Ooqi } = require("../../electron/ooqi.cjs"); const { load } = require("./cefr.cjs");
const o = new Ooqi({ dbFile: process.argv[2] || "lugat-data/ooqi.db", userFile: require("path").join(require("os").tmpdir(), "ooqi-smoke.json") });
const W = new Set([...load("lugat-data/raw").keys()].filter((k) => !k.includes("|") && /^[a-z][a-z'-]+$/.test(k)));
const none = [], nouz = [], bad = []; const t = Date.now();
o.open();
for (const w of W) {
  const { rows } = o.enRows(w);
  if (!rows.length) { none.push(w); continue; }
  let uz = rows.flatMap((r) => { const d = JSON.parse(r.data); return [...Object.values(d.uzS || {}).flat(), ...(d.uzT || [])]; });
  if (!uz.length) { const a = JSON.parse(rows[0].data).alt; if (a) uz = o.enRows(a).rows.flatMap((r) => { const d = JSON.parse(r.data); return [...Object.values(d.uzS || {}).flat(), ...(d.uzT || [])]; }); }
  if (!uz.length) nouz.push(w);
  if (uz.some((x) => /[А-Яа-я]/.test(x.w))) bad.push(w);
}
console.log("so'z:", W.size, "| topilmadi:", none.length, none.slice(0, 30).join(" "), "| o'zbekchasi yo'q:", nouz.length, nouz.slice(0, 60).join(" "), "| kirill:", bad.length, "|", Date.now() - t, "ms");
for (const w of ["the", "a", "I", "am", "feel", "felt", "book", "news", "recognise", "organise", "colour", "inhumane", "consist", "April", "ago", "exam", "criteria", "user", "good"]) { const r = o.lookup(w, "en"); console.log(w, "->", r.word, r.altOf ? "=" + r.altOf.lemma : "", (r.formOf || []).map((f) => f.lemma + "(" + f.uz + ")").join(), "|", (r.entries || []).slice(0, 4).map((e) => e.pos + ":" + e.level + ":" + ((e.data.uzT || Object.values(e.data.uzS || {}).flat()) || []).map((x) => x.w).slice(0, 2).join(",")).join(" ; ")); }
