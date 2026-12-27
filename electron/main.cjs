// nur — asosiy jarayon: hub oynasi, ilova oynalari, kutubxona, kengaytma ko'prigi.
const { app, BrowserWindow, ipcMain, protocol, dialog, shell, clipboard, nativeImage, Menu, Tray, net, powerMonitor } = require("electron");
const path = require("path");
const fs = require("fs");
const { Readable } = require("stream");
const { Library, setBinDir, findTool } = require("./library.cjs");
const { startBridge, BRIDGE_PORT } = require("./bridge.cjs");
const { PaletteIndexer } = require("./palette.cjs");
const { AI } = require("./ai.cjs");
const { Ooqi } = require("./ooqi.cjs");
const { Apps } = require("./apps.cjs");
const { Yangilash } = require("./yangilash.cjs");
const { Orool } = require("./orool/orool.cjs");

const DEV = !!process.env.NUR_DEV;
const MAC = process.platform === "darwin";
const PLATFORM = (MAC ? "Mac" : "Windows") + " uchun ilova";
// Sinov rejimi: alohida ma'lumotlar papkasi, foydalanuvchi kutubxonasiga tegmaydi.
if (process.env.NUR_USERDATA) app.setPath("userData", process.env.NUR_USERDATA);
const VERSION = app.getVersion();
// Windows bilan birga ochilsa, hub oynasi ko'rinmaydi
const LOGIN = { args: ["--fonda"] };

// Ilovalar ro'yxati — yangi ilova qo'shish uchun shu yerga yoziladi.
const APPS = [
  {
    id: "quti",
    name: "toopla",
    platform: PLATFORM,
    description: "Ilhom kutubxonangiz — istalgan joydan rasm va videolarni saqlang, teglar bilan toping.",
    version: VERSION,
    ready: true,
  },
  {
    id: "ooqi",
    name: "ooqi",
    platform: PLATFORM,
    description: "Internetsiz ingliz va rus tili lug'ati — ma'nolar, daraja, iboralar va o'zbekcha tarjima.",
    version: VERSION,
    ready: true,
  },
  {
    id: "orool",
    name: "orool",
    platform: PLATFORM,
    description: "Ekran tepasidagi orolcha. Musiqa, ish vaqti, fayllar, nusxalar va tarjima istalgan dastur ustida.",
    version: VERSION,
    ready: true,
  },
];

protocol.registerSchemesAsPrivileged([
  { scheme: "nur-media", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, bypassCSP: true, corsEnabled: true } },
]);

const GOT_LOCK = app.requestSingleInstanceLock();
if (!GOT_LOCK) app.exit(0);

// ---- Sozlamalar ----
const settingsPath = () => path.join(app.getPath("userData"), "settings.json");
let settings = {};
function loadSettings() {
  try { settings = JSON.parse(fs.readFileSync(settingsPath(), "utf8")); } catch { settings = {}; }
  settings.libraryDir ||= process.env.NUR_LIBRARY || path.join(app.getPath("documents"), "quti");
  settings.bridge ??= true;
  settings.ai ??= true;
}
function saveSettings() {
  fs.mkdirSync(path.dirname(settingsPath()), { recursive: true });
  fs.writeFileSync(settingsPath(), JSON.stringify(settings, null, 2));
}

let library;
let ai;
let ooqi;
let apps;
let orool;
const ROOT = path.join(__dirname, "..");
// Ishlab chiqishda ilovalar "o'rnatilgan" hisoblanadi va fayllari loyihaning o'zidan olinadi
const createApps = () => new Apps({
  root: path.join(app.getPath("userData"), "apps"),
  packs: require("./packs.json"),
  devDirs: app.isPackaged || process.env.NOOR_PACKS_BASE ? null : { quti: __dirname, ooqi: path.join(ROOT, "lugat-data"), orool: path.join(ROOT, "release", "orool") },
  caches: { quti: ["models", "tessdata"].map((d) => path.join(app.getPath("userData"), d)) },
  fetch: (url) => net.fetch(url),
});
// noor'ning o'zini yangilashi (yangilash.cjs). Fayllar paketlar turgan repodan olinadi
let yangi;
const createYangi = () => new Yangilash({
  dir: path.join(app.getPath("userData"), "yangilash"),
  base: (process.env.NOOR_PACKS_BASE || require("./packs.json").base).replace(/\/download\/ilovalar$/, ""),
  version: VERSION,
  eski: path.join(process.env.LOCALAPPDATA || "", require("../package.json").name + "-updater", "installer.exe"),
  apps,
  fetch: (url, o) => net.fetch(url, o),
  onState: (h) => broadcast("yangilash:holat", h),
});
const BOSH = +process.env.NOOR_BOSH_SEK || 300; // odam shuncha soniya kompyuterga tegmasa — jim yangilash vaqti
function yangilanib(ochiq) { if (!yangi.ornat(process.execPath, ochiq)) return false; yop(); app.exit(0); return true; }
function yangilashKuzat() {
  if (!app.isPackaged || process.platform !== "win32" || process.env.NUR_TEST) return;
  setTimeout(() => yangi.tekshir(), BOSH * 100);
  setInterval(() => yangi.tekshir(), 6 * 3600e3);
  setInterval(async () => {
    if (!yangi.jimMumkin() && !yangi.qayta) return;
    const jim = async () => powerMonitor.getSystemIdleTime() >= BOSH && !Object.keys(windows).length && !yangi.ish && !apps.jobs.size && !(await orool.band());
    if (!(await jim())) return;
    if (library) await library.idle(); // rasm va videolar saqlanib bo'lsin
    if (await jim()) yangi.jimMumkin() ? yangilanib(false) : restart(["--fonda"]);
  }, Math.min(BOSH * 1000, 60e3));
}
let palettes;
const windows = {};
let tray = null;

function broadcast(channel, payload) {
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send(channel, payload);
}

function createWindow(route, opts = {}) {
  if (windows[route] && !windows[route].isDestroyed()) {
    const w = windows[route];
    if (w.isMinimized()) w.restore();
    w.show();
    w.focus();
    return w;
  }
  const w = new BrowserWindow({
    width: opts.width || 1080,
    height: opts.height || 720,
    minWidth: opts.minWidth || 760,
    minHeight: opts.minHeight || 520,
    backgroundColor: "#0a0a0b",
    title: opts.title || "noor",
    show: false,
    // Mac uslubi: tizim tugmalari yo'q, oyna tugmalarini ilovaning o'zi chizadi
    frame: false,
    titleBarStyle: "hidden",
    roundedCorners: true,
    icon: opts.icon || path.join(__dirname, "..", "build", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      sandbox: false,
      spellcheck: false,
    },
  });
  w.once("ready-to-show", () => (process.env.NUR_TEST ? w.showInactive() : w.show())); // sinov oynasi odamning ishini bo'lmasin
  const sendMax = () => !w.isDestroyed() && w.webContents.send("win:state", { max: w.isMaximized() || w.isFullScreen() });
  w.on("maximize", sendMax); w.on("unmaximize", sendMax); w.on("enter-full-screen", sendMax); w.on("leave-full-screen", sendMax);
  w.on("closed", () => delete windows[route]);
  // tashqi havolalar brauzerda ochilsin
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  // Oyna hech qachon boshqa sahifaga o'tmaydi (sudrab tashlangan fayl/havola ham).
  w.webContents.on("will-navigate", (e, url) => {
    e.preventDefault();
    if (/^https?:/.test(url) && !url.startsWith("http://localhost:5173")) shell.openExternal(url);
  });
  if (DEV) w.loadURL("http://localhost:5173/#/" + route);
  else w.loadFile(path.join(__dirname, "..", "dist", "index.html"), { hash: "/" + route });
  windows[route] = w;
  return w;
}

const openHub = () => createWindow("hub", { width: 1060, height: 700, minWidth: 820, minHeight: 560, title: "noor apps" });
// orool oyna emas, yoqib qo'yiladigan orolcha: "Ochish" uni yoqadi va ko'rsatadi
function setOrool(on) {
  settings.orool = on;
  saveSettings();
  if (!on) return orool.stop();
  const was = orool.on;
  orool.start();
  setTimeout(() => orool.send("open"), was ? 0 : 1200);
}
const openApp = (id) => {
  if (!apps.installed(id)) return openHub();
  if (id === "orool") return setOrool(true);
  if (id === "quti") return createWindow("quti", { width: 1440, height: 900, minWidth: 820, minHeight: 560, title: "toopla", icon: path.join(__dirname, "..", "build", "quti.png") });
  if (id === "ooqi") return createWindow("ooqi", { width: 1180, height: 820, minWidth: 720, minHeight: 520, title: "ooqi", icon: path.join(__dirname, "..", "build", "ooqi.png") });
};

// ---- nur-media:// — kutubxona fayllarini xavfsiz uzatish (video uchun Range qo'llab-quvvatlanadi) ----
function registerMediaProtocol() {
  protocol.handle("nur-media", async (req) => {
    const url = new URL(req.url);
    const kind = url.hostname; // "media" | "thumb"
    const name = path.basename(decodeURIComponent(url.pathname));
    const dir = kind === "thumb" ? library.thumbDir : library.mediaDir;
    const file = path.join(dir, name);
    let stat;
    try { stat = fs.statSync(file); } catch { return new Response("not found", { status: 404 }); }
    const type = mimeOf(name);
    const range = req.headers.get("range");
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      let start = m && m[1] ? +m[1] : 0;
      let end = m && m[2] ? +m[2] : stat.size - 1;
      end = Math.min(end, stat.size - 1);
      if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${stat.size}` } });
      return new Response(Readable.toWeb(fs.createReadStream(file, { start, end })), {
        status: 206,
        headers: { "Access-Control-Allow-Origin": "*", "Content-Type": type, "Content-Length": String(end - start + 1), "Content-Range": `bytes ${start}-${end}/${stat.size}`, "Accept-Ranges": "bytes" },
      });
    }
    return new Response(Readable.toWeb(fs.createReadStream(file)), {
      headers: { "Access-Control-Allow-Origin": "*", "Content-Type": type, "Content-Length": String(stat.size), "Accept-Ranges": "bytes", "Cache-Control": "max-age=31536000" },
    });
  });
}
function mimeOf(n) {
  const e = path.extname(n).toLowerCase();
  return ({ ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".jfif": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif", ".avif": "image/avif", ".svg": "image/svg+xml", ".bmp": "image/bmp", ".mp4": "video/mp4", ".m4v": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime", ".mkv": "video/x-matroska" })[e] || "application/octet-stream";
}

// ---- Video vositalari ----
async function getYtDlp(dir) {
  const url = "https://github.com/yt-dlp/yt-dlp/releases/latest/download/" + (MAC ? "yt-dlp_macos" : process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp");
  const r = await fetch(url, { redirect: "follow" });
  if (!r.ok) throw new Error("GitHub " + r.status + " javob qaytardi");
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 1e6) throw new Error("Fayl to'liq yuklanmadi");
  const dst = path.join(dir, process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp");
  fs.writeFileSync(dst + ".part", buf);
  fs.renameSync(dst + ".part", dst);
  if (process.platform !== "win32") fs.chmodSync(dst, 0o755);
}
// ffmpeg (video va ovozni eng yuqori sifatda birlashtirish uchun): gyan.dev yig'masining GitHub nusxasidan (o'z saytidan ancha tez), faqat kerakli ikki fayl
async function getFfmpeg(dir) {
  const rel = await fetch("https://api.github.com/repos/GyanD/codexffmpeg/releases/latest").then((x) => (x.ok ? x.json() : null));
  const asset = rel && rel.assets.find((a) => /essentials_build\.zip$/.test(a.name) && a.digest);
  if (!asset) throw new Error("ffmpeg topilmadi, keyinroq urinib ko'ring");
  const r = await fetch(asset.browser_download_url);
  if (!r.ok) throw new Error("GitHub " + r.status + " javob qaytardi");
  const buf = Buffer.from(await r.arrayBuffer());
  const sum = require("crypto").createHash("sha256").update(buf).digest("hex");
  if ("sha256:" + sum !== asset.digest) throw new Error("ffmpeg to'liq yuklanmadi, qayta urinib ko'ring");
  const zip = path.join(dir, "ffmpeg.zip");
  fs.writeFileSync(zip, buf);
  try {
    // tar.exe Windows 10/11 ning o'zida bor va zip'ni ochadi
    await require("util").promisify(require("child_process").execFile)(path.join(process.env.SystemRoot, "System32", "tar.exe"),
      ["-xf", zip, "-C", dir, "--strip-components", "2", "*/bin/ffmpeg.exe", "*/bin/ffprobe.exe"], { windowsHide: true });
  } finally {
    fs.rmSync(zip, { force: true });
  }
}

// ---- IPC ----
function registerIpc() {
  const notify = () => broadcast("library:changed");
  ipcMain.handle("app:info", () => ({ version: VERSION, apps: APPS.map((a) => ({ ...a, ...apps.state(a.id), ...(a.id === "orool" && { on: orool.on }) })), settings, orool: orool.settings(), autostart: app.getLoginItemSettings(LOGIN).openAtLogin, bridgePort: BRIDGE_PORT, extensionDir: extensionDir() }));
  ipcMain.handle("app:open", (_e, id) => { openApp(id); return true; });
  ipcMain.handle("app:install", async (_e, id) => {
    const r = await apps.install(id, (progress) => broadcast("app:progress", { id, progress }));
    if (r.restart) return restart();
    if (r.ok) { if (id === "quti") startToopla(); if (id === "orool") setOrool(true); buildTray(); broadcast("app:changed"); }
    return r;
  });
  // Ilova fayllari band bo'lgani uchun o'chirish noor qayta ochilganda bajariladi
  ipcMain.handle("app:remove", (_e, id) => apps.remove(id) && restart());
  ipcMain.handle("orool:toggle", (_e, on) => { setOrool(on); return orool.on; });
  ipcMain.handle("orool:settings", (_e, patch) => orool.settings(patch));
  ipcMain.handle("orool:ochiq", () => orool.openApps());
  ipcMain.handle("app:autostart", (_e, on) => { app.setLoginItemSettings({ ...LOGIN, openAtLogin: on }); return app.getLoginItemSettings(LOGIN).openAtLogin; });
  ipcMain.handle("yangilash:holat", () => yangi.holat);
  ipcMain.handle("yangilash:tekshir", () => { yangi.tekshir(); return yangi.holat; });
  ipcMain.handle("yangilash:ornat", () => yangilanib(true));
  ipcMain.handle("app:openHub", () => { openHub(); return true; });

  ipcMain.handle("settings:pickLibrary", async (e) => {
    const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), { properties: ["openDirectory", "createDirectory"], defaultPath: settings.libraryDir });
    if (r.canceled || !r.filePaths[0]) return settings;
    // davom etayotgan importlar tugashini kutamiz — ikki kutubxona aralashmasin
    await library.idle();
    library.flush();
    settings.libraryDir = r.filePaths[0];
    saveSettings();
    library.setRoot(settings.libraryDir);
    ai.failed.clear();
    notify();
    return settings;
  });
  ipcMain.handle("settings:set", (_e, patch) => {
    Object.assign(settings, patch);
    saveSettings();
    if ("ai" in patch && ai) patch.ai ? ai.start() : ai.stop();
    return settings;
  });

  // Oyna tugmalari (mac uslubidagi "svetoforlar")
  ipcMain.handle("win:act", (e, act) => {
    const w = BrowserWindow.fromWebContents(e.sender);
    if (!w) return;
    if (act === "close") w.close();
    else if (act === "min") w.minimize();
    else if (act === "max") w.isMaximized() ? w.unmaximize() : w.maximize();
    return w.isMaximized();
  });

  ipcMain.handle("col:list", () => library.collections());
  ipcMain.handle("col:create", (_e, name, ids) => library.createCollection(name, ids || []));
  ipcMain.handle("col:rename", (_e, id, name) => library.renameCollection(id, name));
  ipcMain.handle("col:delete", (_e, id) => library.deleteCollection(id));
  ipcMain.handle("col:collect", (_e, ids, colId, on) => library.collect(ids, colId, on));
  ipcMain.handle("col:export", async (e, id) => {
    const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), { title: "Qaysi papkaga eksport qilinsin?", properties: ["openDirectory", "createDirectory"] });
    if (r.canceled || !r.filePaths[0]) return null;
    const res = await library.exportCollection(id, r.filePaths[0]);
    if (res && res.out) shell.openPath(res.out);
    return res;
  });

  ipcMain.handle("lib:list", () => (library ? library.list() : []));
  ipcMain.handle("lib:importPaths", (_e, paths) => library.importPaths(paths));
  ipcMain.handle("lib:importDialog", async (e) => {
    const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), {
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "Rasm va video", extensions: ["jpg", "jpeg", "png", "webp", "gif", "avif", "svg", "bmp", "jfif", "mp4", "webm", "mov", "m4v", "mkv"] }],
    });
    if (r.canceled) return null;
    return library.importPaths(r.filePaths);
  });
  ipcMain.handle("lib:importUrl", async (_e, url) => {
    try { return await library.importUrl(url); } catch (err) { return { error: err.message }; }
  });
  ipcMain.handle("lib:importClipboard", async () => {
    const img = clipboard.readImage();
    if (!img.isEmpty()) return library.importBuffer(img.toPNG(), ".png", { title: "Clipboard " + new Date().toLocaleString() });
    return null;
  });
  ipcMain.handle("lib:update", (_e, id, patch, silent) => library.update(id, patch, !!silent));
  ipcMain.handle("lib:tagMany", (_e, ids, add, remove) => {
    library.updateMany(ids, (it) => {
      const s = new Set(it.tags || []);
      (add || []).forEach((t) => s.add(String(t).trim().toLowerCase()));
      (remove || []).forEach((t) => s.delete(t));
      it.tags = [...s].filter(Boolean);
    });
    return true;
  });
  ipcMain.handle("lib:remove", (_e, ids) => library.remove(ids));
  ipcMain.handle("lib:reveal", (_e, id) => {
    const it = library.get(id);
    if (it) shell.showItemInFolder(library.filePath(it));
  });
  ipcMain.handle("lib:openFile", (_e, id) => {
    const it = library.get(id);
    if (it) shell.openPath(library.filePath(it));
  });
  ipcMain.handle("lib:copy", (_e, id) => {
    const it = library.get(id);
    if (!it) return false;
    if (it.kind === "image") {
      const img = nativeImage.createFromPath(library.filePath(it));
      if (!img.isEmpty()) { clipboard.writeImage(img); return "image"; }
    }
    // video/gif: fayl yo'lini nusxalaymiz — Explorer/Telegram'ga qo'yish uchun
    if (!MAC) clipboard.writeBuffer("FileNameW", Buffer.from(library.filePath(it) + "\0", "ucs2"));
    clipboard.writeText(library.filePath(it));
    return "file";
  });
  // Bir yoki bir nechta faylni boshqa dasturga sudrab olib chiqish
  ipcMain.on("lib:startDrag", (e, ids) => {
    const list = [].concat(ids).map((id) => library.get(id)).filter(Boolean);
    if (!list.length) return;
    const it = list[0];
    const icon = it.thumb ? nativeImage.createFromPath(path.join(library.thumbDir, it.thumb)).resize({ width: 96 }) : nativeImage.createEmpty();
    const files = list.map((x) => library.filePath(x));
    e.sender.startDrag({ file: files[0], files, icon: icon.isEmpty() ? path.join(__dirname, "..", "build", "icon.png") : icon });
  });
  ipcMain.handle("shell:openExternal", (_e, url) => { if (/^https?:/.test(url)) shell.openExternal(url); });
  ipcMain.handle("shell:openPath", (_e, p) => shell.openPath(p));

  ipcMain.handle("ai:status", () => (ai ? ai.status : { state: "off" }));

  // ---- ooqi lug'ati ----
  ipcMain.handle("ooqi:status", () => ooqi.status());
  ipcMain.handle("ooqi:suggest", (_e, q, pair) => ooqi.suggest(q, pair));
  ipcMain.handle("ooqi:lookup", (_e, q, pair, want) => ooqi.lookup(q, pair, want));
  ipcMain.handle("ooqi:wod", () => ooqi.wordOfDay());
  ipcMain.handle("ooqi:user", () => ooqi.user);
  ipcMain.handle("ooqi:history", (_e, item) => ooqi.addHistory(item));
  ipcMain.handle("ooqi:clearHistory", () => ooqi.clearHistory());
  ipcMain.handle("ooqi:toggleSaved", (_e, item) => ooqi.toggleSaved(item));
  ipcMain.handle("ooqi:setPref", (_e, patch) => ooqi.setPref(patch));
  ipcMain.handle("tools:status", async () => ({ ytdlp: await findTool("yt-dlp"), ffmpeg: await findTool("ffmpeg") }));
  // Video vositalarini rasmiy manbasidan ilova papkasiga yuklab olish (foydalanuvchi tugmani bosganda)
  ipcMain.handle("tools:installYtDlp", async () => {
    try {
      const dir = path.join(app.getPath("userData"), "bin");
      fs.mkdirSync(dir, { recursive: true });
      if (!(await findTool("yt-dlp"))) await getYtDlp(dir);
      if (process.platform === "win32" && !(await findTool("ffmpeg"))) await getFfmpeg(dir);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    } finally {
      setBinDir(path.join(app.getPath("userData"), "bin"));
    }
  });
  ipcMain.handle("ai:retry", () => { ai.failed.clear(); ai.stop(); ai.start(); return true; });

}

// Noor'ni yopib, qayta ochadi (ilovani yangilash yoki o'chirishdan keyin)
const yop = () => { library && library.flush(); ai && ai.stop(); orool && orool.stop(); };
function restart(args = process.argv.slice(1).filter((a) => !a.startsWith("--open=") && a !== "--fonda")) {
  yop();
  app.relaunch({ args });
  app.exit(0);
}

// Kengaytmadagi "quti'da ko'rish" — quti oynasini ochib, elementni ko'rsatadi
function focusItem(id) {
  const w = openApp("quti");
  if (!id || !w) return;
  const send = () => w.webContents.send("quti:focus", id);
  if (w.webContents.isLoading()) w.webContents.once("did-finish-load", () => setTimeout(send, 400));
  else send();
  w.focus();
}

function extensionDir() {
  return app.isPackaged ? path.join(process.resourcesPath, "extension") : path.join(__dirname, "..", "extension");
}

// Tray menyusi: faqat o'rnatilgan ilovalar ko'rinadi
function buildTray() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "noor apps", click: openHub },
    ...APPS.filter((a) => apps.installed(a.id)).map((a) => ({ label: a.name, click: () => openApp(a.id) })),
    { type: "separator" },
    { label: "Chiqish", click: () => { app.isQuitting = true; app.quit(); } },
  ]));
}
function createTray() {
  const iconPath = path.join(__dirname, "..", "build", "icon.png");
  if (!fs.existsSync(iconPath)) return;
  tray = new Tray(nativeImage.createFromPath(iconPath).resize({ width: 16 }));
  tray.setToolTip("noor apps");
  buildTray();
  if (!MAC) tray.on("click", openHub); // Mac'da bosilganda menyu ochiladi
}

app.on("second-instance", (_e, argv) => {
  const target = argv.find((a) => a.startsWith("--open="));
  if (target) openApp(target.slice(7));
  else if (!argv.includes("--fonda")) openHub();
});

// toopla'ning fon qismi: kutubxona, AI, ranglar va brauzer kengaytmasi bilan aloqa. Faqat toopla o'rnatilgan bo'lsa ishlaydi.
function startToopla() {
  if (library) return;
  try {
    library = new Library(settings.libraryDir);
  } catch (e) {
    // Papka topilmadi (masalan, fleshka ulanmagan) — standart papkaga qaytamiz
    const fallback = process.env.NUR_LIBRARY || path.join(app.getPath("documents"), "quti"); // sinov hech qachon haqiqiy kutubxonaga o'tmasin
    if (!process.env.NUR_TEST) dialog.showErrorBox("toopla kutubxonasi topilmadi", settings.libraryDir + "\n\n" + e.message + "\n\nVaqtincha standart papka ishlatiladi:\n" + fallback);
    library = new Library(fallback);
  }
  ai = new AI({ library, dir: apps.dir("quti"), userData: app.getPath("userData"), onStatus: (st) => broadcast("ai:status", st) });
  if (settings.ai) ai.start();
  palettes = new PaletteIndexer(library, () => library.save(), apps.dir("quti"));
  palettes.kick();
  library.onChange = () => { broadcast("library:changed"); ai.kick(); palettes.kick(); };
  startBridge({
    library,
    onSaved: (r) => broadcast("bridge:saved", r),
    focusQuti: (id) => focusItem(id),
  });
}

if (GOT_LOCK) app.whenReady().then(() => {
  // Mac'da nusxalash/qo'yish/chiqish tugmalari (Cmd+C, Cmd+V, Cmd+Q) faqat menyu orqali ishlaydi
  Menu.setApplicationMenu(MAC ? Menu.buildFromTemplate([{ role: "appMenu" }, { role: "editMenu" }, { role: "windowMenu" }]) : null);
  app.setAppUserModelId("app.nur");
  loadSettings();
  setBinDir(path.join(app.getPath("userData"), "bin"));
  // Kompyuter yongan payt: tayyor turgan yangi versiya hamma narsa ochilishidan oldin o'rnatiladi
  yangi = createYangi();
  if (app.isPackaged && process.argv.includes("--fonda") && !process.env.NUR_TEST && yangi.jimMumkin() && yangilanib(false)) return;
  apps = yangi.apps = createApps();
  ooqi = new Ooqi({ dbFile: process.env.OOQI_DB || path.join(apps.dir("ooqi"), "ooqi.db"), userFile: path.join(app.getPath("userData"), "ooqi-user.json") });
  orool = new Orool({
    userData: app.getPath("userData"),
    helperDir: () => apps.dir("orool"),
    load: (w, page) => (DEV ? w.loadURL("http://localhost:5173/" + page) : w.loadFile(path.join(ROOT, "dist", page))),
    toopla: () => library && ((paths) => library.importPaths(paths)),
    ooqi: () => (apps.installed("ooqi") ? ooqi : null),
  });
  registerMediaProtocol();
  registerIpc();
  if (apps.installed("quti")) startToopla();
  if (settings.orool && apps.installed("orool")) orool.start();
  createTray();
  yangilashKuzat();
  const target = process.argv.find((a) => a.startsWith("--open="));
  if (target) openApp(target.slice(7));
  else if (!process.argv.includes("--fonda")) openHub();
  if (process.env.NUR_TEST) require(path.resolve(process.env.NUR_TEST))({ app, windows, openApp, openHub, library: () => library, orool });
});

// Mac: Dock'dagi belgi bosilganda oyna yo'q bo'lsa hub ochiladi
app.on("activate", () => { if (apps && !BrowserWindow.getAllWindows().length) openHub(); });

// Oynalar yopilsa ham fonda qoladi (kengaytma ishlashi uchun) — tray orqali chiqiladi.
app.on("window-all-closed", () => {
  if (!tray) app.quit();
});
app.on("before-quit", yop);
