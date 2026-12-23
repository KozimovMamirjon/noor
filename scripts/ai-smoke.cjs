// AI dvigatelini alohida sinash: electron scripts/ai-smoke.cjs <papka>
const { app, BrowserWindow, nativeImage } = require("electron");
const { fork } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");

app.on("window-all-closed", () => {});
app.whenReady().then(async () => {
  const out = process.argv[2] || path.join(os.tmpdir(), "nur-ai-smoke");
  fs.mkdirSync(out, { recursive: true });
  // 1) matnli poster
  const html = `<html><body style="margin:0;width:900px;height:900px;background:#f2ede4;display:flex;flex-direction:column;justify-content:center;padding:80px;box-sizing:border-box;font-family:Georgia,serif;overflow:hidden">
    <div style="font-size:120px;line-height:.95;color:#141414;font-weight:700">Design<br>is every&shy;thing</div>
    <div style="margin-top:50px;font:600 34px Segoe UI;color:#e0452b">Dizayn — bu hamma narsa</div><div style="margin-top:14px;font:500 22px Segoe UI;color:#555">Студия дизайна · Toshkent 2026</div></body></html>`;
  const f = path.join(out, "poster.html");
  fs.writeFileSync(f, html);
  const w = new BrowserWindow({ width: 900, height: 900, show: false, frame: false, useContentSize: true });
  await w.loadFile(f);
  await new Promise((r) => setTimeout(r, 500));
  const img = await w.webContents.capturePage();
  fs.writeFileSync(path.join(out, "poster.png"), img.toPNG());
  w.destroy();

  const files = [path.join(out, "poster.png"), ...fs.readdirSync(out).filter((x) => /^photo.*\.jpe?g$/i.test(x)).map((x) => path.join(out, x))];
  const proc = fork(path.join(__dirname, "..", "electron", "ai-worker.cjs"), [], { env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" }, serialization: "advanced", stdio: ["ignore", "inherit", "inherit", "ipc"] });
  const ud = path.join(out, "ud");
  let i = 0;
  const t0 = Date.now();
  const nextJob = () => {
    if (i >= files.length) { console.log("DONE in", ((Date.now() - t0) / 1000).toFixed(1), "s"); proc.kill(); app.exit(0); return; }
    const file = files[i++];
    const im = nativeImage.createFromPath(file);
    const buf = new Uint8Array((im.getSize().width > 1600 ? im.resize({ width: 1600 }) : im).toJPEG(92));
    proc.send({ type: "job", id: path.basename(file), buf });
  };
  let lastPct = -1;
  proc.on("message", (m) => {
    if (m.type === "status") {
      if (m.state === "download") { const p = Math.floor(m.progress * 10); if (p !== lastPct) { lastPct = p; console.log("download", p * 10 + "%"); } }
      else console.log("STATUS", m.state, m.error || "", ((Date.now() - t0) / 1000).toFixed(1) + "s");
      if (m.state === "ready") nextJob();
      if (m.state === "error") { proc.kill(); app.exit(1); }
    }
    if (m.type === "result") {
      console.log("RESULT", m.id, JSON.stringify(m.tags), "\nTEXT:", JSON.stringify(m.text), m.error || "", m.dbg ? "\nWORDS " + m.dbg.join(" ") : "");
      nextJob();
    }
  });
  proc.send({ type: "init", modelsDir: path.join(ud, "models"), tessDir: path.join(ud, "tessdata"), langs: ["eng", "rus"] });
});
