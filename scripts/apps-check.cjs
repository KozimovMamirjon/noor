// Ilova paketlarini o'rnatish / yangilash / o'chirish sinovi (electron'siz, kichik soxta paketlar bilan).
const fs = require("fs"), path = require("path"), os = require("os"), http = require("http"), crypto = require("crypto"), assert = require("assert");
const { execFileSync } = require("child_process");
const { Apps } = require("../electron/apps.cjs");
(async () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "noor apps-")); // yo'lda bo'sh joy bo'lsa ham ishlasin
  const files = {};
  const make = (text) => {
    const d = path.join(T, "src"); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, "a.txt"), text);
    const z = path.join(T, "p.zip"); execFileSync(path.join(process.env.SystemRoot, "System32", "tar.exe"), ["-a", "-cf", z, "-C", d, "a.txt"]);
    const buf = fs.readFileSync(z), sha256 = crypto.createHash("sha256").update(buf).digest("hex");
    files["/" + sha256] = buf;
    return { file: sha256, size: buf.length, sha256 };
  };
  const srv = http.createServer((q, r) => {
    if (q.url === "/uzildi") { r.writeHead(200, { "Content-Length": 1000 }); r.write("yarim"); return setTimeout(() => r.destroy(), 50); }
    const b = files[q.url]; r.writeHead(b ? 200 : 404); r.end(b);
  }).listen(0, "127.0.0.1");
  await new Promise((r) => srv.once("listening", r));
  const base = "http://127.0.0.1:" + srv.address().port, root = path.join(T, "apps"), cache = path.join(T, "models");
  const v1 = make("bir"), v2 = make("ikki");
  const app = (p) => new Apps({ root, packs: { base, apps: { x: p } }, caches: { x: [cache] }, fetch });
  const text = () => fs.readFileSync(path.join(root, "x", "a.txt"), "utf8");
  const clean = () => assert.deepStrictEqual(fs.readdirSync(root).filter((f) => f !== "x"), []);

  let a = app({ ...v1, sha256: "0".repeat(64) });
  assert(!(await a.install("x", () => {})).ok && !a.installed("x")); clean(); // buzilgan fayl ochilmaydi
  a = app({ ...v1, file: "yo'q" }); assert(/404/.test((await a.install("x", () => {})).error));
  a = app({ ...v1, file: "uzildi" }); assert(/uzilib/.test((await a.install("x", () => {})).error)); clean();

  a = app(v1); const seen = [];
  const [r1, r2] = await Promise.all([a.install("x", (p) => seen.push(p)), a.install("x", () => {})]); // ikki marta bosilsa ham bitta yuklash
  assert(r1.ok && r1 === r2 && a.installed("x") && !a.state("x").update && text() === "bir" && seen.at(-1) === 1); clean();

  a = app(v2); assert(a.state("x").update && a.installed("x"));
  assert((await a.install("x", () => {})).restart && text() === "bir"); // ishlab turganda almashmaydi
  a = app(v2); assert(text() === "ikki" && !a.state("x").update); clean();

  fs.mkdirSync(cache); a.remove("x"); assert(!a.installed("x"));
  a = app(v2); assert(!a.installed("x") && !fs.existsSync(cache)); clean();
  assert((await a.install("x", () => {})).ok && app(v2).installed("x"));
  srv.close(); srv.closeAllConnections(); fs.rmSync(T, { recursive: true, force: true });
  console.log("ilovalar: OK");
})().catch((e) => { console.error(e); process.exit(1); });
