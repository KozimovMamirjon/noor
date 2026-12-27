// Yangilanish boshidan oxirigacha, haqiqiy o'rnatuvchi bilan. Boshqa nomli ("noor sinov") ikki yig'ma kerak, foydalanuvchi noor'iga tegmaydi.
// Ishlatish: node scripts/yangilash/ornatish-sinov.cjs <papka> — ichida 0.2.0/release, 0.2.1/release va <sha>.zip paketlar
const fs = require("fs"), path = require("path"), http = require("http"), crypto = require("crypto"), cp = require("child_process");
const Y = path.resolve(process.argv[2]), L = process.env.LOCALAPPDATA, D = path.join(L, "Programs", "nur-sinov"), EXE = path.join(D, "noor sinov.exe"), U = path.join(process.env.APPDATA, "nur sinov"), YD = path.join(U, "yangilash");
const EX = (v) => path.join(Y, v, "release", "noor-Windows.exe"), z = (ms) => new Promise((r) => setTimeout(r, ms)), t0 = Date.now(); let bad = 0;
const ok = (n, v, x = "") => { if (!v) bad++; console.log((v ? "  ok  " : "XATO  ") + n, x, `[${((Date.now() - t0) / 1000).toFixed(0)} s]`); };
const J = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } }, ver = () => (J(path.join(D, "resources", "app", "package.json")) || {}).version;
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const ps = (c) => { try { return cp.execFileSync("powershell", ["-NoProfile", "-Command", c], { encoding: "utf8", windowsHide: true }).trim(); } catch { return ""; } };
// asosiy jarayon: --type= bo'lmagani
const asosiy = () => { const o = ps(`@(Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -like '${D}\\*' -and $_.Name -eq 'noor sinov.exe' -and $_.CommandLine -notlike '*--type=*' } | ForEach-Object { "$($_.ProcessId)|$($_.CommandLine)" }) -join [char]10`); return o ? o.split("\n").map((x) => ({ pid: +x.split("|")[0], c: x })) : []; };
const yop = async () => { ps(`Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -like '${D}\\*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`); await z(800); };
const kut = async (f, s) => { const t = Date.now(); while (Date.now() - t < s * 1000) { const v = await f(); if (v) return v; await z(400); } return null; };
const ornat = (v) => cp.spawnSync(EX(v), ["/S"], { windowsHide: true });
let man, bayt = 0, F = {};
const srv = http.createServer((q, r) => {
  if (q.url === "/latest/download/noor.json") return r.end(JSON.stringify(man));
  const f = F[q.url] || path.join(Y, path.basename(q.url)); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const b = fs.readFileSync(f), m = /bytes=(\d+)-(\d+)/.exec(q.headers.range || ""), d = m ? b.subarray(+m[1], +m[2] + 1) : b; bayt += d.length; r.writeHead(m ? 206 : 200, { "Content-Length": d.length }); r.end(d);
});
(async () => {
  if (ver()) { console.log("Oldingi sinov qolib ketgan:", D); }
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  for (const v of ["0.2.0", "0.2.1"]) { F[`/download/v${v}/noor-Windows.exe`] = EX(v); F[`/download/v${v}/noor-Windows.exe.blockmap`] = EX(v) + ".blockmap"; }
  const packs = (v) => J(path.join(Y, v, "electron", "packs.json")).apps, h = sha(EX("0.2.1")); man = { version: "0.2.1", size: fs.statSync(EX("0.2.1")).size, sha256: h, apps: packs("0.2.1") };
  const env = { ...process.env, NOOR_PACKS_BASE: "http://127.0.0.1:" + srv.address().port, NOOR_BOSH_SEK: "1" }; for (const k of ["NUR_TEST", "NUR_USERDATA", "ELECTRON_RUN_AS_NODE"]) delete env[k];
  const och = (e = {}) => cp.spawn(EXE, ["--fonda"], { env: { ...env, ...e }, detached: true, stdio: "ignore", cwd: process.env.SystemRoot }).unref();
  const paket = path.join(U, "apps", "orool"), mat = () => { try { return fs.readFileSync(path.join(paket, "a.txt"), "utf8").trim(); } catch { return ""; } };
  try {
    fs.rmSync(U, { recursive: true, force: true }); ornat("0.2.0"); ok("0.2.0 o'rnatildi", ver() === "0.2.0");
    fs.mkdirSync(paket, { recursive: true }); fs.writeFileSync(path.join(paket, "a.txt"), "bir"); fs.writeFileSync(path.join(paket, "pack.json"), JSON.stringify({ sha256: packs("0.2.0").orool.sha256 })); fs.writeFileSync(path.join(U, "settings.json"), JSON.stringify({ orool: false }));

    // 1. noor fonda ishlab turibdi, odam kompyuterda emas
    och(); const p1 = await kut(() => asosiy()[0], 10); ok("0.2.0 fonda ishlayapti", p1);
    const t = Date.now(); ok("o'zi 0.2.1 ga o'tdi", await kut(() => ver() === "0.2.1" && asosiy().find((x) => x.pid !== p1.pid), 60), Math.round((Date.now() - t) / 1000) + " s ichida");
    ok("internetdan faqat farqi yuklandi", bayt < 3e6, (bayt / 1e6).toFixed(2) + " MB / " + (man.size / 1e6).toFixed(0) + " MB");
    let a = asosiy(); ok("oynasiz qayta ochildi, bittagina", a.length === 1 && a[0].c.includes("--fonda"), a.length);
    ok("ilovasi ham yangilandi", await kut(() => mat() === "ikki", 5), mat()); ok("sozlamalari joyida", J(path.join(U, "settings.json")).orool === false);
    ok("yuklangan fayl o'chdi", await kut(() => !fs.existsSync(YD), 10)); ok("eski o'rnatuvchi yangisiga almashdi", sha(path.join(L, "nur-sinov-updater", "installer.exe")) === h);

    // 2. o'rnatuvchi hech narsa qilmay yopilsa noor yo'qolib qolmaydi va qayta-qayta urinmaydi
    const kut0 = path.join(process.env.SystemRoot, "System32", "whoami.exe"); F["/download/v0.2.2/noor-Windows.exe"] = kut0; man = { version: "0.2.2", size: fs.statSync(kut0).size, sha256: sha(kut0), apps: {} };
    await yop(); och(); const p2 = await kut(() => asosiy()[0], 10), p3 = await kut(() => asosiy().find((x) => x.pid !== p2.pid), 25);
    ok("o'rnatish o'xshamasa noor eski holicha qayta ochiladi", p3 && ver() === "0.2.1"); await z(6000); a = asosiy();
    ok("o'sha versiyaga qayta urinmaydi", a.length === 1 && p3 && a[0].pid === p3.pid && (J(path.join(YD, "tayyor.json")) || {}).urinildi === true);

    // 3. kompyuter yonganda: tayyor turgan versiya darrov o'rnatiladi
    await yop(); ornat("0.2.0"); fs.rmSync(YD, { recursive: true, force: true }); fs.mkdirSync(YD, { recursive: true }); fs.copyFileSync(EX("0.2.1"), path.join(YD, "noor-Windows.exe")); fs.writeFileSync(path.join(YD, "tayyor.json"), JSON.stringify({ version: "0.2.1", sha256: h }));
    man = null; const t3 = Date.now(); och({ NOOR_BOSH_SEK: "9000" }); ok("kompyuter yonganda darrov yangilanadi", await kut(() => ver() === "0.2.1" && asosiy().length === 1, 40), Math.round((Date.now() - t3) / 1000) + " s");
  } catch (e) { bad++; console.log("XATO ", e.message); }
  // tozalash: faqat shu sinov o'rnatganlari
  await yop(); const un = path.join(D, "Uninstall noor sinov.exe"); if (fs.existsSync(un)) cp.spawnSync(un, ["/S"], { windowsHide: true }); await kut(() => !fs.existsSync(EXE), 20); await z(1500);
  for (const p of [U, D, path.join(L, "nur-sinov-updater")]) fs.rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  ok("sinov iz qoldirmadi", ![U, D, path.join(L, "nur-sinov-updater")].some((p) => fs.existsSync(p)));
  srv.close(); console.log(bad ? "XATO BOR" : "TO'LIQ YANGILANISH OK"); process.exit(bad ? 1 : 0);
})();
