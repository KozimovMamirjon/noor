// Ilova yangilanayotganda fayli band bo'lsa ham ilova yo'qolib qolmasin: node scripts/orool/yangilash-sinov.cjs
const fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process"), { Apps } = require("../../electron/apps.cjs");
const T = fs.mkdtempSync(path.join(os.tmpdir(), "nur-yangi-")), z = (ms) => new Promise((r) => setTimeout(r, ms)); let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log((v ? "  ok  " : "XATO  ") + n); };
const kutgich = path.join(process.env.SystemRoot, "System32", "waitfor.exe");
async function hol(nom, sek, qulf) { // sek: eski dastur necha soniya ishlab turadi (0 — band emas); qulf: papkaning o'zi ham band
  const root = path.join(T, nom), d = path.join(root, "orool"), y = d + ".new"; for (const [p, v] of [[d, "eski"], [y, "yangi"]]) { fs.mkdirSync(p, { recursive: true }); fs.copyFileSync(kutgich, path.join(p, "yordamchi.exe")); fs.writeFileSync(path.join(p, "pack.json"), JSON.stringify({ sha256: v })); }
  let c; if (sek) { c = cp.spawn(path.join(d, "yordamchi.exe"), ["/T", String(sek), "noorSinov" + process.pid], { stdio: "ignore", ...(qulf && { cwd: d }) }); await z(400); }
  const t = Date.now(), a = new Apps({ root, packs: { apps: { orool: { sha256: "yangi" } } }, fetch: null }), r = { bor: a.installed("orool"), v: (a.meta("orool") || {}).sha256, exe: fs.existsSync(path.join(d, "yordamchi.exe")), ms: Date.now() - t, qoldi: fs.existsSync(y) }; if (c && c.exitCode === null) { c.kill(); await z(500); } return { ...r, root };
}
(async () => {
  let r = await hol("bosh", 0); ok("band bo'lmasa darrov almashadi " + r.ms + " ms", r.bor && r.v === "yangi" && r.exe && !r.qoldi);
  r = await hol("ishlayapti", 30); ok("eski dastur ishlab tursa ham almashadi " + r.ms + " ms", r.bor && r.v === "yangi" && r.exe && !r.qoldi && r.ms < 1000);
  r = await hol("qisqa", 2, 1); ok("papka biroz qulf: kutib almashtiradi " + r.ms + " ms", r.bor && r.v === "yangi" && r.exe && !r.qoldi);
  r = await hol("uzoq", 30, 1); ok("papka uzoq qulf: eskisi butun qoladi " + r.ms + " ms", r.bor && r.v === "eski" && r.exe && r.qoldi && r.ms < 9000);
  const a = new Apps({ root: r.root, packs: { apps: { orool: { sha256: "yangi" } } }, fetch: null }); ok("keyingi ochilishda yangilanadi", a.installed("orool") && a.meta("orool").sha256 === "yangi" && fs.readdirSync(r.root).join() === "orool");
  fs.rmSync(T, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); console.log(bad ? "XATO BOR" : "YANGILASH OK"); process.exit(bad ? 1 : 0);
})();
