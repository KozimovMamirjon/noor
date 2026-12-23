// Yig'ilgan ilovani toza, vaqtinchalik papkada ishga tushirib sinaydi (foydalanuvchi ma'lumotiga tegmaydi).
// Ilova paketlari release/packs dan, mahalliy server orqali olinadi (avval: npm run packs).
// Ishlatish: node scripts/run-packed-smoke.cjs <noor.exe yoki noor.app/Contents/MacOS/noor>
const { spawn } = require("child_process");
const http = require("http"), path = require("path"), os = require("os"), fs = require("fs");
const exe = process.argv[2];
if (!exe || !fs.existsSync(exe)) { console.error("Ilova topilmadi:", exe); process.exit(2); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "noor-packed-"));
const out = path.join(tmp, "natija.txt");
const env = { ...process.env, NUR_USERDATA: path.join(tmp, "userdata"), NUR_LIBRARY: path.join(tmp, "library"), NUR_TEST: path.join(__dirname, "packed-smoke.cjs"), NUR_BRIDGE_PORT: "47397", NOOR_SMOKE_OUT: out };
// Video vositalari kompyuterda bor bo'lsa ham, ilova o'zi yuklab olishini sinaymiz
if (env.NOOR_SMOKE_TOOLS) for (const k of Object.keys(env)) if (k.toUpperCase() === "PATH") env[k] = path.join(process.env.SystemRoot, "System32");
const PACKS = path.join(__dirname, "..", "release", "packs");
const srv = http.createServer((q, s) => fs.createReadStream(path.join(PACKS, path.basename(q.url))).on("error", () => { s.writeHead(404); s.end(); }).pipe(s));
srv.listen(0, "127.0.0.1", () => {
  env.NOOR_PACKS_BASE = "http://127.0.0.1:" + srv.address().port;
  const p = spawn(path.resolve(exe), [], { env, stdio: "inherit" });
  const t = setTimeout(() => p.kill(), 400000);
  p.on("exit", (code) => { clearTimeout(t); done(code); });
});
function done(code) {
const res = fs.existsSync(out) ? fs.readFileSync(out, "utf8") : "XATO natija yozilmadi (kod " + code + ")\n";
process.stdout.write(res);
const ok = !/^XATO/m.test(res) && res.includes("sinov tugadi");
console.log(ok ? "PACKED OK" : "PACKED XATO");
// AI jarayoni fayllarni yana bir lahza band qilib turishi mumkin
setTimeout(() => {
  try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch (e) { console.warn("vaqtinchalik papka qoldi:", tmp); }
  process.exit(ok ? 0 : 1);
}, 1500);
}
