// Yig'ilgan noor'da orool: hub orqali o'rnatish, haqiqiy yordamchi, o'chirish/yoqish. node scripts/orool/paket-sinov.cjs <noor.exe>
const path = require("path"), fs = require("fs"), os = require("os"), P = path.join(__dirname, "..", "..", "release", "packs");
if (!process.versions.electron) {
  const ud = fs.mkdtempSync(path.join(os.tmpdir(), "orool-paket-")), srv = require("http").createServer((q, s) => fs.createReadStream(path.join(P, path.basename(q.url))).on("error", () => { s.writeHead(404); s.end(); }).pipe(s)).listen(0, "127.0.0.1", () => {
    const p = require("child_process").spawn(path.resolve(process.argv[2]), [], { stdio: "inherit", env: { ...process.env, NUR_USERDATA: ud, NUR_LIBRARY: path.join(ud, "lib"), NUR_TEST: __filename, NUR_BRIDGE_PORT: "47398", OROOL_SINOV: "1", NATIJA: path.join(ud, "n.txt"), NOOR_PACKS_BASE: "http://127.0.0.1:" + srv.address().port } });
    const t = setTimeout(() => p.kill(), 50000); p.on("exit", (c) => { clearTimeout(t); const n = path.join(ud, "n.txt"); console.log(fs.existsSync(n) ? fs.readFileSync(n, "utf8") : "XATO: natija yo'q"); srv.close(); setTimeout(() => { fs.rmSync(ud, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); process.exit(c); }, 800); });
  });
} else module.exports = async ({ app, windows, orool }) => {
  const o = []; let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; o.push((v ? "  ok  " : "XATO  ") + n + " " + x); }, z = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    let h; for (let i = 0; i < 80 && !(h = require("electron").BrowserWindow.getAllWindows().find((w) => /index\.html/.test(w.webContents.getURL()))); i++) await z(100); await z(1500); const js = (s) => h.webContents.executeJavaScript(s, true);
    const card = () => js(`[...document.querySelectorAll("button")].map(b=>b.textContent.trim()).join("|")`); ok("hub ochildi", /O'rnatish/.test(await card()), await card());
    const got = []; const s0 = orool.send.bind(orool); orool.send = (c, ...a) => { if (c === "sys") got.push(a[0]); s0(c, ...a); };
    const r = await js(`(async()=>{const c=[...document.querySelectorAll("*")].filter(e=>e.textContent.includes("Ekran tepasidagi orolcha")&&[...e.querySelectorAll("button")].length===1).pop();if(!c)return "karta yo'q";c.querySelector("button").click();return "bosildi"})()`); ok("O'rnatish bosildi", r === "bosildi", r);
    for (let i = 0; i < 100 && !orool.on; i++) await z(100); ok("o'rnatilib, yoqildi", orool.on); await z(2500); ok("yordamchi javob beryapti", got.includes("V") && got.includes("M"), [...new Set(got)].join()); ok("kartada O'chirish", /O'chirish/.test(await card()));
    await js(`[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==="O'chirish").click()`); await z(600); ok("o'chdi", !orool.on); await js(`[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==="Yoqish").click()`); await z(1500); ok("qayta yondi", orool.on); await z(2500); ok("Claude belgisi sahifada", await orool.win.webContents.executeJavaScript("!!T.icons['Claude_pzs8sxrjxfjjc!Claude']"));
    fs.writeFileSync(path.join(os.tmpdir(), "orool-hub.png"), (await h.webContents.capturePage()).toPNG());
  } catch (e) { bad++; o.push("XATO " + e.stack); }
  fs.writeFileSync(process.env.NATIJA, o.join("\n") + "\n" + (bad ? "XATO BOR" : "PAKET OK")); app.exit(bad ? 1 : 0);
};
