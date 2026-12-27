// Yangilash moduli sinovi (kichik soxta fayllar, mahalliy server): node scripts/yangilash/sinov.cjs
const fs = require("fs"), os = require("os"), path = require("path"), http = require("http"), zlib = require("zlib"), crypto = require("crypto");
const { execFileSync } = require("child_process"), { Yangilash, yangiroq, reja } = require("../../electron/yangilash.cjs"), { Apps } = require("../../electron/apps.cjs");
const T = fs.mkdtempSync(path.join(os.tmpdir(), "noor yangilash-")); let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log((v ? "  ok  " : "XATO  ") + n, x); };
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const bolak = (i, n = 40000) => crypto.createHash("shake256", { outputLength: n }).update("b" + i).digest();
const xarita = (bl) => zlib.gzipSync(JSON.stringify({ version: "2", files: [{ name: "file", offset: 0, checksums: bl.map((b) => sha(b).slice(0, 24)), sizes: bl.map((b) => b.length) }] }));
(async () => {
  ok("versiyalar solishtiriladi", yangiroq("0.2.0", "0.1.9") && yangiroq("0.10.0", "0.9.0") && !yangiroq("0.2.0", "0.2.0") && !yangiroq("0.1.0", "0.2.0"));
  const E = [...Array(30).keys()].map((i) => bolak(i)), Y = [...E]; Y[4] = bolak(104, 51000); Y.splice(20, 1, bolak(120), bolak(121)); Y.push(bolak(130)); // o'zgargan, qo'shilgan, oxiriga ulangan
  const eskiB = Buffer.concat(E), yangiB = Buffer.concat(Y), eski = path.join(T, "installer.exe"); fs.writeFileSync(eski, eskiB);
  const F = {}, log = []; let man = { version: "0.2.0", size: yangiB.length, sha256: sha(yangiB), apps: {} };
  const reliz = (v, b, bl) => { F[`/download/v${v}/noor-Windows.exe`] = b; F[`/download/v${v}/noor-Windows.exe.blockmap`] = xarita(bl); }; reliz("0.1.0", eskiB, E); reliz("0.2.0", yangiB, Y);
  const srv = http.createServer((q, r) => {
    const b = q.url === "/latest/download/noor.json" ? man && Buffer.from(JSON.stringify(man)) : F[q.url]; log.push(q.url + (q.headers.range ? " " + q.headers.range : ""));
    if (!b) { r.writeHead(404); return r.end(); }
    const m = /bytes=(\d+)-(\d+)/.exec(q.headers.range || ""); if (m) { const d = b.subarray(+m[1], +m[2] + 1); r.writeHead(206, { "Content-Length": d.length }); return r.end(d); }
    r.writeHead(200, { "Content-Length": b.length }); r.end(b);
  }).listen(0, "127.0.0.1"); await new Promise((r) => srv.once("listening", r));
  const base = "http://127.0.0.1:" + srv.address().port; let N = 0;
  const yarat = (o = {}) => { const root = o.root || path.join(T, "u" + ++N), apps = new Apps({ root: path.join(root, "apps"), packs: { base, apps: o.packs || {} }, fetch }); const h = []; return Object.assign(new Yangilash({ dir: path.join(root, "yangilash"), base, version: "0.1.0", eski, apps, fetch, onState: (x) => h.push(x.s), ...o.y }), { h, root }); };
  const toliq = () => log.filter((x) => /exe$/.test(x)).length, butun = (y) => fs.existsSync(y.fayl) && sha(fs.readFileSync(y.fayl)) === man.sha256;

  let y = yarat(); await y.tekshir();
  ok("faqat o'zgargan bo'laklar yuklandi", butun(y) && !toliq() && y.yuklandi === 51000 + 40000 * 3, `${y.yuklandi} / ${yangiB.length} bayt`);
  ok("tayyor holati", y.holat.s === "tayyor" && y.holat.v === "0.2.0" && y.jimMumkin(), [...new Set(y.h)].join(" > "));
  { let n = 0; const k = yarat(); k.onState = () => { n++; k.jimMumkin(); }; await k.tekshir(); ok("yuklanayotganda \"tayyormi\" deb so'ralsa fayl o'chmaydi", n > 2 && butun(k) && k.jimMumkin()); }
  log.length = 0; await y.tekshir(); ok("tayyor turgani qayta yuklanmaydi", log.length === 1 && y.holat.s === "tayyor");
  ok("noor qayta yonsa ham tayyorligini biladi", yarat({ root: y.root }).holat.s === "tayyor");
  const t = JSON.parse(fs.readFileSync(path.join(y.dir, "tayyor.json"))); fs.writeFileSync(path.join(y.dir, "tayyor.json"), JSON.stringify({ ...t, urinildi: true }));
  y = yarat({ root: y.root }); await y.tekshir(); ok("o'rnatib bo'lmagan versiya jim qayta urinilmaydi, tugmasi qoladi", !y.jimMumkin() && y.holat.s === "tayyor");
  y = yarat({ root: y.root, y: { version: "0.2.0" } }); ok("o'rnatilgach yuklangan fayl o'chadi", !fs.existsSync(y.dir) && !y.jimMumkin());
  await y.tekshir(); ok("eng yangisida hech narsa yuklanmaydi", y.holat.s === "yangi" && !fs.existsSync(y.dir));

  log.length = 0; y = yarat({ y: { eski: path.join(T, "yo'q.exe") } }); await y.tekshir(); ok("eski o'rnatuvchi yo'q bo'lsa to'liq fayl", butun(y) && toliq() === 1);
  const b2 = path.join(T, "buzuq.exe"), x = Buffer.from(eskiB); x[10] ^= 255; fs.writeFileSync(b2, x); log.length = 0; y = yarat({ y: { eski: b2 } }); await y.tekshir(); ok("eski o'rnatuvchi buzuq bo'lsa to'liq fayl", butun(y) && toliq() === 1);
  log.length = 0; y = yarat({ y: { version: "0.0.5" } }); await y.tekshir(); ok("eski versiya xaritasi yo'q bo'lsa to'liq fayl", butun(y) && toliq() === 1);
  const asl = man; man = { ...asl, sha256: "0".repeat(64) }; y = yarat(); await y.tekshir(); ok("buzilgan fayl hech qachon tayyor bo'lmaydi", y.holat.s === "xato" && !y.tayyor() && !y.jimMumkin(), y.holat.e);
  man = { ...asl, version: "0.2.0; calc" }; y = yarat(); await y.tekshir(); ok("noto'g'ri versiya matni qabul qilinmaydi", y.holat.s === "xato");
  man = null; y = yarat(); await y.tekshir(); ok("sahifa ochilmasa jim xato", y.holat.s === "xato", y.holat.e); man = asl;
  y = yarat({ y: { base: "http://127.0.0.1:9" } }); await y.tekshir(); ok("internet yo'q bo'lsa jim xato", y.holat.s === "xato");

  const zip = (m) => { const d = path.join(T, "p"); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, "a.txt"), m); const z = path.join(T, "p.zip"); execFileSync(path.join(process.env.SystemRoot, "System32", "tar.exe"), ["-a", "-cf", z, "-C", d, "a.txt"]); const b = fs.readFileSync(z), s = sha(b); F["/" + s + ".zip"] = b; return { file: s + ".zip", size: b.length, sha256: s }; };
  const p1 = zip("bir"), p2 = zip("ikki"); man = { ...asl, apps: { orool: p2, ooqi: p2 } };
  y = yarat({ packs: { orool: p1, ooqi: p1 } }); await y.apps.install("orool", () => {}); await y.tekshir(); const mat = (r) => fs.readFileSync(path.join(r, "apps", "orool", "a.txt"), "utf8");
  ok("ilovasi ham birga tayyorlanadi, hozirgisi tegilmaydi", y.holat.s === "tayyor" && mat(y.root) === "bir" && fs.existsSync(path.join(y.root, "apps", "orool.new", "pack.json")));
  ok("o'rnatilmagan ilova yuklanmaydi", !fs.existsSync(path.join(y.root, "apps", "ooqi")) && !fs.existsSync(path.join(y.root, "apps", "ooqi.new")));
  y = yarat({ root: y.root, packs: { orool: p2, ooqi: p2 }, y: { version: "0.2.0" } }); ok("yangi noor ochilganda ilova ham yangi", mat(y.root) === "ikki");
  await y.tekshir(); ok("hammasi yangi bo'lsa qayta ochish so'ralmaydi", !y.qayta);
  y = yarat({ packs: { orool: p1 } }); await y.apps.install("orool", () => {}); y = yarat({ root: y.root, packs: { orool: p2 }, y: { version: "0.2.0" } }); await y.tekshir(); ok("noor yangi, ilova eski: o'zi yangilaydi", y.qayta && mat(y.root) === "bir"); ok("keyingi ochilishda yangi", mat(yarat({ root: y.root, packs: { orool: p2 } }).root) === "ikki");
  { const r = reja(E.map((b, i) => ({ k: "" + i, n: b.length })), E.map((b, i) => ({ k: "" + i, n: b.length }))); ok("bir xil fayl: bitta bo'lak, yuklash yo'q", r.length === 1 && r[0].eski); }
  srv.close(); fs.rmSync(T, { recursive: true, force: true }); console.log(bad ? "XATO BOR" : "YANGILASH MODULI OK"); process.exit(bad ? 1 : 0);
})();
