// SVG logolardan PNG ikonkalar yasash: npx electron scripts/make-icons.cjs
const { app, BrowserWindow } = require("electron");
const fs = require("fs"), path = require("path");
const svg = (s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 32 32">
<defs><linearGradient id="g" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop stop-color="#17171a"/><stop offset="1" stop-color="#0a0a0b"/></linearGradient>
<linearGradient id="m" x1="6" y1="4" x2="26" y2="28" gradientUnits="userSpaceOnUse"><stop stop-color="#fff"/><stop offset="1" stop-color="#c9ccff"/></linearGradient></defs>
<rect width="32" height="32" rx="8" fill="url(#g)"/><rect x=".5" y=".5" width="31" height="31" rx="7.5" fill="none" stroke="#fff" stroke-opacity=".12"/>
<g transform="translate(4 4.2) scale(.75)"><path d="M7.5 21.5a8.5 8.5 0 0 1 17 0Z" fill="url(#m)"/><g stroke="url(#m)" stroke-width="2.2" stroke-linecap="round"><path d="M16 5.2v3"/><path d="m8.3 8.6 2 2"/><path d="m23.7 8.6-2 2"/><path d="M4.4 15.2h2.6" opacity=".7"/><path d="M25 15.2h2.6" opacity=".7"/><path d="M4.5 25.5h23"/></g></g></svg>`;
// toopla — yelpig'ich: uchta kartochka bitta qo'lga to'plangan, oldingisida ilhom yulduzi
const qsvg = (s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 64 64">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f7cff"/><stop offset="1" stop-color="#2a2fb8"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<rect width="64" height="64" rx="15" fill="url(#g)"/><rect x=".5" y=".5" width="63" height="63" rx="14.5" fill="url(#s)" stroke="#fff" stroke-opacity=".12"/>
<rect x="21" y="15" width="22" height="30" rx="5.5" fill="#fff" fill-opacity=".4" transform="rotate(-24 32 52)"/><rect x="21" y="15" width="22" height="30" rx="5.5" fill="#fff" fill-opacity=".65" transform="rotate(24 32 52)"/>
<rect x="21" y="13" width="22" height="30" rx="5.5" fill="#fff"/><path fill="#3346d6" d="M32 19.5C32.9 24 34 25.1 39.5 27C34 28.9 32.9 30 32 34.5C31.1 30 30 28.9 24.5 27C30 25.1 31.1 24 32 19.5Z"/></svg>`;
// ooqi — ochiq kitob, sahifasida yulduz
const osvg = (s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 64 64">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a7cf6"/><stop offset="1" stop-color="#4a2fa8"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<rect width="64" height="64" rx="15" fill="url(#g)"/><rect x=".5" y=".5" width="63" height="63" rx="14.5" fill="url(#s)" stroke="#fff" stroke-opacity=".12"/>
<path d="M32 21c-5-4.5-12-5.5-19-4v29c7-1.5 14-.5 19 4Z" fill="#fff" fill-opacity=".65"/><path d="M32 21c5-4.5 12-5.5 19-4v29c-7-1.5-14-.5-19 4Z" fill="#fff"/>
<path fill="#4a2fa8" d="M41.5 27C41.6 30 42.3 32.3 47.5 33C42.3 33.7 41.6 36 41.5 39C41.4 36 40.7 33.7 35.5 33C40.7 32.3 41.4 30 41.5 27Z"/></svg>`;
app.on("window-all-closed", () => {});
app.whenReady().then(async () => {
  const out = path.join(__dirname, "..", "build");
  fs.mkdirSync(out, { recursive: true });
  const jobs = [["icon.png", svg, 256], ["quti.png", qsvg, 256], ["ooqi.png", osvg, 256],
    ["../extension/icons/16.png", qsvg, 16], ["../extension/icons/32.png", qsvg, 32], ["../extension/icons/48.png", qsvg, 48], ["../extension/icons/128.png", qsvg, 128]];
  for (const [name, fn, size] of jobs) {
    const w = new BrowserWindow({ width: size, height: size, show: false, frame: false, transparent: true, webPreferences: { offscreen: true } });
    const tmp = path.join(require("os").tmpdir(), "nur-icon-" + size + "-" + Date.now() + ".html"); fs.writeFileSync(tmp, `<html><body style="margin:0;background:transparent">${fn(size)}</body></html>`); await w.loadFile(tmp);
    await new Promise((r) => setTimeout(r, 150));
    const img = await w.webContents.capturePage({ x: 0, y: 0, width: size, height: size });
    const f = path.join(out, name);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, img.resize({ width: size, height: size }).toPNG());
    w.destroy();
  }
  console.log("icons ok");
  app.quit();
});
