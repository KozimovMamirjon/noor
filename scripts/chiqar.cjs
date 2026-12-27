// noor'ning yangi versiyasini chiqaradi: o'rnatgan odamlarda noor uni o'zi topib o'rnatadi.
// Ishlatish: node scripts/chiqar.cjs <papka> [--chiqar]   papka: toza yig'ma (package.json, electron/packs.json, release/noor-Windows.exe)
// --chiqar siz faqat tekshiradi. Tartib muhim: avval ilova paketlari, keyin reliz. Reliz fayllari to'liq yuklangach birdan ochiladi.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process"), { yangiroq } = require("../electron/yangilash.cjs");
const [D, bayroq] = process.argv.slice(2), R = path.resolve(D || path.join(__dirname, "..")), oqi = (f) => JSON.parse(fs.readFileSync(path.join(R, f), "utf8"));
const packs = oqi("electron/packs.json"), v = oqi("package.json").version, repo = /github\.com\/([^/]+\/[^/]+)\//.exec(packs.base)[1], PK = path.join(__dirname, "..", "release", "packs");
const gh = (...a) => cp.execFileSync("gh", a, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }), xato = (m) => { console.error("XATO " + m); process.exit(1); }, sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const exe = path.join(R, "release", "noor-Windows.exe"), ichki = JSON.parse(fs.readFileSync(path.join(R, "release", "win-unpacked", "resources", "app", "package.json"), "utf8")).version;
if (ichki !== v) xato(`yig'ilgan versiya ${ichki}, package.json da ${v}: qayta yig'ing`);
if (!fs.existsSync(exe + ".blockmap")) xato("blockmap yo'q");
fs.writeFileSync(path.join(R, "release", "noor.json"), JSON.stringify({ version: v, size: fs.statSync(exe).size, sha256: sha(exe), apps: packs.apps }, null, 2));
let ochiq; try { ochiq = JSON.parse(gh("repo", "view", repo, "--json", "visibility")).visibility; } catch { ochiq = "YO'Q"; }
let oxirgi = "0.0.0"; try { oxirgi = JSON.parse(gh("release", "view", "-R", repo, "--json", "tagName")).tagName.slice(1); } catch {}
let bor = []; try { bor = JSON.parse(gh("release", "view", "ilovalar", "-R", repo, "--json", "assets")).assets.map((a) => a.name); } catch {}
const kerak = Object.values(packs.apps).filter((p) => !bor.includes(p.file)).map((p) => path.join(PK, p.file));
for (const p of Object.values(packs.apps)) { const f = path.join(PK, p.file); if (!bor.includes(p.file) && (!fs.existsSync(f) || sha(f) !== p.sha256)) xato("paket yo'q yoki boshqa: " + p.file); }
console.log(`repo ${repo} (${ochiq}), hozirgi ${oxirgi}, yangi ${v}, yuklanadigan paketlar: ${kerak.map((f) => path.basename(f)).join(", ") || "yo'q"}`);
if (ochiq !== "PUBLIC") xato("repo ochiq emas: odamlarga yangilanish yetib bormaydi");
if (!yangiroq(v, oxirgi)) xato("versiya oshirilmagan (package.json)");
if (bayroq !== "--chiqar") { console.log("Hammasi tayyor. Chiqarish uchun: --chiqar"); process.exit(0); }
if (!bor.length) try { gh("release", "create", "ilovalar", "-R", repo, "--title", "Ilova paketlari", "--notes", "noor ilovalarni shu yerdan o'rnatadi", "--latest=false"); } catch (e) { if (!/already exists/.test(e.stderr || "")) throw e; }
for (const f of kerak) gh("release", "upload", "ilovalar", f, "-R", repo);
const apk = path.join(R, "release", "ooqi.apk"); // telefon uchun: bo'lsa birga chiqadi
gh("release", "create", "v" + v, exe, exe + ".blockmap", path.join(R, "release", "noor.json"), path.join(R, "LICENSE-DATA.md"), ...(fs.existsSync(apk) ? [apk] : []), "-R", repo, "--title", "noor v" + v, "--notes", "noor-Windows.exe ni yuklab, ikki marta bosing. O'rnatilgan noor o'zi yangilanadi.", "--latest");
console.log("CHIQDI v" + v);
