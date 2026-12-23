// Telefon uchun baza: asosiy bazadan nusxa + tezlatuvchi indekslar, keyin zip ichida ixcham bo'lsin deb gzip.
// node scripts/mobile/build-mobile-db.cjs [manba.db]  → android/assets/ooqi.pack + ooqi.json
const fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");
const { norm } = require("../../src/ooqi/normalize.cjs");
const ROOT = path.join(__dirname, "..", "..");
const src = path.resolve(process.argv[2] || path.join(ROOT, "lugat-data", "ooqi.db"));
const work = path.join(ROOT, "lugat-data", "ooqi-mobile.db");
fs.copyFileSync(src, work);
const db = new DatabaseSync(work);
db.exec("PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; BEGIN;");
// iboralar: so'z → ibora (engine.multiWords)
db.exec("CREATE TABLE multi(tok TEXT, word TEXT)");
const ins = db.prepare("INSERT INTO multi VALUES(?,?)");
for (const r of db.prepare("SELECT word FROM entry WHERE lang='en' AND kind IS NOT NULL").all()) for (const t of new Set(norm(r.word).split(" "))) ins.run(t, r.word);
db.exec("CREATE INDEX m_tok ON multi(tok)");
// yozayotgandagi takliflar va xato so'zni topish faqat indeksdan o'qisin (matnli og'ir jadvalga tegmasin)
db.exec("DROP INDEX e_norm; CREATE INDEX e_norm ON entry(lang, norm, id, rank, level, kind, word)");
db.exec("CREATE TABLE wod AS SELECT word FROM entry WHERE lang='en' AND kind IS NULL AND level IN ('B1','B2','C1') AND est=0 AND rank IS NOT NULL ORDER BY id");
db.exec("UPDATE xref SET gloss=NULL; COMMIT;");
db.exec("VACUUM; ANALYZE;");
if (db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok") throw new Error("baza buzuq");
db.close();
const raw = fs.readFileSync(work);
const gz = zlib.gzipSync(raw, { level: 9 });
const out = path.join(ROOT, "android", "assets");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "ooqi.pack"), gz);
fs.writeFileSync(path.join(out, "ooqi.json"), JSON.stringify({ size: raw.length, version: crypto.createHash("sha1").update(raw).digest("hex").slice(0, 12) }));
console.log("telefon bazasi", (raw.length / 1e6).toFixed(1), "MB, ilova ichida", (gz.length / 1e6).toFixed(1), "MB");
