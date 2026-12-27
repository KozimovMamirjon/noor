// orool: ekran tepasidagi orolcha. Oyna, sichqoncha, yordamchi dastur (yordamchi.cs), fayllar va tarjima shu yerda; ko'rinishi src/orool/ da.
const { app, BrowserWindow, ipcMain, screen, clipboard, nativeImage, globalShortcut, shell, dialog, net, desktopCapturer } = require("electron");
const fs = require("fs"), path = require("path"), cp = require("child_process"), crypto = require("crypto");
const { vaqtlar, SHAHAR } = require("./namoz.cjs");
const { telefonOch, bosh } = require("./telefon.cjs");
const CL = require("./claude.cjs");

const W = 760, H = 330, TUGMA = ["Alt+Space", "Control+Shift+Space"];
const SINOV = !!process.env.OROOL_SINOV; // ko'rinmas oyna: sinovlar ekranni band qilmaydi
const RASM = /\.(jpe?g|png|webp|gif|avif|bmp|jfif)$/i, MEDIA = /\.(jpe?g|png|webp|gif|avif|svg|bmp|jfif|mp4|webm|mov|m4v|mkv)$/i;
const CHALA = /\.(crdownload|part|partial|tmp|download|opdownload|ytdl|aria2)$|^~|^\.|^desktop\.ini$/i;
const TIZIM = path.join(process.env.SystemRoot || "C:\\Windows", "System32");

// Oynada ochilgan bo'lsa ham o'yin: do'kon papkalaridagi dasturlar
// Telefondan (Phone Link) kelgan xabar: qaysi ilovaniki ekani va belgisi
const TEL = { "org.telegram.messenger": "Telegram", "com.whatsapp": "WhatsApp", "com.instagram.android": "Instagram", "com.google.android.gm": "Gmail", "com.google.android.youtube": "YouTube", "com.pinterest": "Pinterest", "com.facebook.katana": "Facebook", "com.facebook.orca": "Messenger", "com.zhiliaoapp.musically": "TikTok", "uz.islom": "Islom.uz", "uz.uzum.app": "Uzum", "uz.kapitalbank.android": "Kapitalbank", "ru.yandex.taxi": "Yandex Go", "uz.dida.payme": "Payme", "air.com.ssdsoftwaresolutions.clickuz": "Click" };
const TELPAPKA = path.join(process.env.LOCALAPPDATA || "", "Packages", "Microsoft.YourPhone_8wekyb3d8bbwe", "TempState", "app_icons");
const CLAUDE = "Claude_pzs8sxrjxfjjc!Claude", CLAUDEDA = /\\claude\.exe$/i;
const OYIN = /\\(steamapps\\common|epic games\\(?!launcher)|riot games|gog galaxy\\games|gog games|xboxgames)\\/i;

class Orool {
  // toopla(): import funksiyasi yoki null; ooqi(): lug'at yoki null
  constructor({ userData, helperDir, load, toopla, ooqi }) {
    Object.assign(this, { helperDir, load, toopla, ooqi, file: path.join(userData, "orool.json"), tmp: path.join(app.getPath("temp"), "orool") });
    this.data = { projects: [], log: {}, tasks: [], cols: [], city: "Toshkent", prayer: true, yoq: [], note: true, manz: {}, hamma: "", tovush: {} };
    try { Object.assign(this.data, JSON.parse(fs.readFileSync(this.file, "utf8"))); } catch {}
    this.clips = new Map(); this.jobs = new Map(); this.sent = new Set(); this.seq = 0; this.sys = {};
    this.rec = path.join(userData, "orool-bildirishnoma.txt"); // Windows'da yopib qo'yilgan bannerlar ro'yxati (yordamchi yozadi)
    this.claude = new CL.Claude({ token: () => this.data.claudeToken, yashirin: () => !this.on || !!this.hid, oldda: () => CLAUDEDA.test(this.sys.A || ""), sora: (x) => this.send("ask", x), tugadi: (id) => this.send("askEnd", id) });
    // noor birdan yopilib qolib, orool keyin yoqilmasa: Windows xabarlari baribir qaytsin
    setTimeout(() => { const exe = path.join(this.helperDir(), "yordamchi.exe"); if (!this.on && !SINOV && fs.existsSync(this.rec) && fs.existsSync(exe)) cp.spawn(exe, ["--tikla", this.rec], { windowsHide: true, stdio: "ignore" }).on("error", () => {}); }, 6000);
    this.ipc();
  }
  get on() { return !!this.win && !this.win.isDestroyed(); }
  save(patch) { Object.assign(this.data, patch); fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(this.file + ".tmp", JSON.stringify(this.data)); fs.renameSync(this.file + ".tmp", this.file); }
  send(ch, ...a) { if (this.on) this.win.webContents.send("orool:" + ch, ...a); }

  // Hub sozlamalari: shahar, namoz eslatmasi, yoyilgan oynada ingichka chiziq
  settings(p) {
    if (p && "claude" in p) {
      try { if (p.claude && !this.data.claudeToken) this.save({ claudeToken: CL.yangiToken() }); CL.ula(p.claude, this.data.claudeToken); this.claudeErr = ""; if (this.on) p.claude ? this.claude.och() : this.claude.yop(); }
      catch { this.claudeErr = "Claude sozlamasini o'qib bo'lmadi, unga tegmadim."; }
    } else if (p) { this.save(p); if ("note" in p) this.cmd("note " + (p.note ? 1 : 0)); this.hideIf(); this.send("settings", { ...p, line: this.data.line, prayer: this.data.prayer, toopla: !!this.toopla() }); }
    return { city: this.data.city, prayer: this.data.prayer, line: !!this.data.line, yoq: this.data.yoq, note: !!this.data.note, claudeBor: CL.bor(), claude: CL.ulangan(), claudeErr: this.claudeErr || "", cities: Object.keys(SHAHAR), key: this.key || "" };
  }

  // ---- chiqmaydigan joylar: to'liq ekran, o'yin, tanlangan dasturlar. Oyna butunlay yashirinadi, tugma ham bo'shaydi ----
  // win.hide() ishlatilmasin: showInactive() dan keyin Windows har bir bosishning boshini yutib yuboradi (haqiqiy sichqonchada 8 dan 8)
  hideIf() {
    if (!this.on) return; const a = this.sys.A || "", h = !!this.sys.F || OYIN.test(a) || this.data.yoq.some((x) => x.exe === path.basename(a).toLowerCase());
    if (h === !!this.hid) return; this.hid = h; if (h) this.claude.hammasi(); if (!SINOV) this.cmd("keys " + (h ? 0 : 1)); // ko'rinmasak, ovoz oynachasini Windows chiqarsin
    if (h) { this.send("sys", "F", 1); this.hotkey(false); this.focus(false); this.win.setIgnoreMouseEvents(true); this.win.setOpacity(0); }
    else { this.win.setOpacity(1); this.win.setAlwaysOnTop(true, "screen-saver"); this.hotkey(true); this.send("sys", "F", 0); }
  }
  hotkey(on) {
    if (SINOV) return; if (this.key) globalShortcut.unregister(this.key);
    this.key = on ? TUGMA.find((k) => { try { return globalShortcut.register(k, () => this.send("open", "cmd")); } catch { return false; } }) : null;
  }
  // Qayta ochilsa odamning ishi uziladimi (taymer, fayllar, savol, musiqa)
  async band() { return !!this.win && this.win.webContents.executeJavaScript("window.band()").catch(() => true); }
  openApps() { return this.cmd("open -").then((l) => (Array.isArray(l) ? l.filter((x) => !/^(noor|electron|explorer|applicationframehost|textinputhost)\.exe$/.test(x.exe)) : [])); }

  // ---- oyna ----
  start() {
    if (this.on) return;
    const b = this.win = new BrowserWindow({ width: W, height: H, frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false, skipTaskbar: true, hasShadow: false, focusable: false, show: false, title: "orool",
      webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, sandbox: false, spellcheck: false, backgroundThrottling: false, offscreen: SINOV } });
    this.place = () => { const d = screen.getPrimaryDisplay().bounds; this.x = Math.round(d.x + (d.width - W) / 2); this.y = d.y; if (this.on) b.setBounds({ x: this.x, y: this.y, width: W, height: H }); };
    this.place(); screen.on("display-metrics-changed", this.place); screen.on("display-added", this.place); screen.on("display-removed", this.place);
    b.setAlwaysOnTop(true, "screen-saver"); b.setIgnoreMouseEvents(true);
    b.webContents.on("will-navigate", (e) => e.preventDefault());
    b.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    b.webContents.on("render-process-gone", () => { this.stop(); setTimeout(() => this.start(), 1000); });
    b.on("blur", () => this.send("blur"));
    b.on("close", () => this.stop()); b.on("session-end", () => this.stop());
    this.rect = { idle: true, w: 0, h: 0, x: 0 }; this.focused = this.hid = false; this.sys = {};
    b.once("ready-to-show", () => { if (!SINOV) setTimeout(() => { if (this.win === b) b.showInactive(); }, 900); }); // avval yordamchi to'liq ekran bor-yo'qligini aytsin
    this.load(b, "orool.html");
    this.helper(); if (!SINOV) { this.bosish(b); this.mouse(); } this.watch();
    this.hotkey(true); if (CL.ulangan()) this.claude.och();
  }
  stop() {
    if (!this.win) return;
    const w = this.win; this.win = null;
    clearTimeout(this.tMouse); clearTimeout(this.tHelper); this.hotkey(false);
    for (const e of ["display-metrics-changed", "display-added", "display-removed"]) screen.removeListener(e, this.place);
    if (this.proc) { const p = this.proc; this.proc = null; p.stdin.end(); }
    for (const x of this.watchers || []) x.close(); this.closePhone(); this.claude.yop();
    if (!w.isDestroyed()) w.destroy();
  }
  // Boshqa dastur oldinda tursa, Windows fokus olmaydigan oynaga bosishning boshini (mousedown) yetkazmaydi, faqat oxiri keladi:
  // tugmalar ham, qo'shiqni surish ham o'ladi. Lekin undan oldin WM_MOUSEACTIVATE keladi, yo'qolgan boshini shu payt o'zimiz beramiz.
  bosish(b) {
    b.hookWindowMessage(0x21, (_w, l) => {
      if (this.focused || l.readUInt16LE(2) !== 0x201) return; // faqat chap tugma; matn yozilayotganda (fokus bizda) boshi o'zi keladi, ikkita bo'lib ketmasin
      const p = screen.getCursorScreenPoint(), o = b.getBounds(); this.yutildi = true;
      b.webContents.sendInputEvent({ type: "mouseDown", x: p.x - o.x, y: p.y - o.y, button: "left", clickCount: 1 });
    });
  }
  // Oyna shaffof va katta: sichqoncha faqat orolcha ustida ushlanadi, yonidagi bosishlar pastdagi dasturga o'tadi
  mouse() {
    let ign = true, since = 0;
    const tick = () => {
      if (!this.on) return;
      const p = screen.getCursorScreenPoint(), x = p.x - this.x - W / 2, y = p.y - this.y, r = this.rect;
      const inn = this.hid || ((r.idle || r.soat) && this.sys.Z) ? false : r.idle ? Math.abs(x) < 150 && y >= 0 && y < 3 : r.ushla || (Math.abs(x) <= r.w / 2 + r.x && y >= 0 && y <= r.h) || (!!r.b && Math.abs(x) <= r.b.w / 2 && y >= 0 && y <= r.b.h); // ushla: plastinka aylantirilyapti
      // Surayotib oynadan chiqib ketsa, qo'yib yuborilgani bizga kelmaydi: surish shu yerda tugaydi
      if (this.yutildi && r.ushla && (Math.abs(x) > W / 2 || y > H)) { this.yutildi = false; this.win.webContents.sendInputEvent({ type: "mouseUp", x: Math.max(0, Math.min(W - 1, x + W / 2)), y: Math.min(H - 1, y), button: "left", clickCount: 1 }); }
      if (!inn) { since = 0; if (!ign) { ign = true; this.win.setIgnoreMouseEvents(true); this.send("mouse", false); } }
      else { since ||= Date.now(); if (ign && Date.now() - since >= (r.idle || r.soat ? 220 : 0)) { ign = false; this.win.setIgnoreMouseEvents(false); this.win.moveTop(); this.send("mouse", true, x + W / 2, y); } }
      this.tMouse = setTimeout(tick, this.hid ? 400 : y > 260 ? 70 : 35);
    };
    tick();
  }
  focus(f) { if (!this.on || SINOV || f === this.focused) return; this.focused = f; this.win.setFocusable(f); this.win.setSkipTaskbar(true); f ? this.win.focus() : this.win.blur(); this.win.setAlwaysOnTop(true, "screen-saver"); }

  // ---- yordamchi dastur ----
  helper() {
    const exe = path.join(this.helperDir(), "yordamchi.exe");
    if (!fs.existsSync(exe) || process.env.OROOL_YORDAMCHISIZ) return;
    // detached: noor birdan yopilsa ham yordamchi ulgurib, Windows bannerlarini qaytaradi va o'zi chiqadi
    const p = this.proc = cp.spawn(exe, [String(this.win.getNativeWindowHandle().readUInt32LE(0)), ...(SINOV ? [] : [this.rec])], { windowsHide: true, detached: !SINOV }); let buf = "";
    p.stdout.setEncoding("utf8"); p.stdin.on("error", () => {}); p.on("error", (e) => console.error("[orool]", e.message));
    p.stdout.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const s = buf.slice(0, i); buf = buf.slice(i + 1); try { this.line(s[0], s.slice(2)); } catch (e) { console.error("[orool]", e.message); } } });
    if (!SINOV) { this.cmd("keys " + (this.hid ? 0 : 1)); if (this.data.note) this.cmd("note 1");}
    this.cmd("icon " + CLAUDE);
    p.on("exit", () => { for (const f of this.jobs.values()) f(null); this.jobs.clear(); if (this.proc === p) { this.proc = null; this.tHelper = setTimeout(() => this.on && this.helper(), 3000); } });
  }
  line(k, s) {
    if (k === "R") { const [id] = s.split(" ", 1), f = this.jobs.get(id); this.jobs.delete(id); return f && f(JSON.parse(s.slice(id.length + 1))); }
    if (k === "P") { const i = s.lastIndexOf(" "); return this.send("cover", JSON.parse(s.slice(0, i)), kichik(Buffer.from(s.slice(i + 1), "base64"))); }
    if (k === "G") { const i = s.lastIndexOf(" "), im = nativeImage.createFromBuffer(Buffer.from(s.slice(i + 1), "base64")); return im.isEmpty() ? undefined : this.icon(JSON.parse(s.slice(0, i)), im.resize({ width: 56, quality: "best" }).toDataURL()); }
    if (k === "N") { const x = JSON.parse(s), t = /YourPhoneNotifications_(.+)$/.exec(x.key || ""); if (t) this.phoneIcon(x, t[1]); else if (/YourPhoneMessages_/.test(x.key)) x.n = "SMS"; return this.send("note", x); } // faqat ko'rsatiladi: diskka ham, jurnalga ham yozilmaydi
    if (k === "D") return this.send("sys", k, JSON.parse(s));
    if (k === "X") return console.error("[orool] yordamchi:", s);
    if (k === "C") return s === "1" ? this.readClip() : undefined;
    const v = k === "M" ? JSON.parse(s) : k === "V" || k === "E" ? s.split(" ").map(Number) : k === "K" ? s : +s;
    if (k === "L" && this.hid) return;
    if (k === "F" || k === "A" || k === "Z") { this.sys[k] = k === "A" ? s : this.snipping ? 0 : v; if (k === "A" && CLAUDEDA.test(s)) this.claude.qoyvor(); return this.hideIf(); } // o'zimizning tanlash oynamiz ham to'liq ekran
    if (!"LYTSI".includes(k)) this.sys[k] = v; // Y, T, S, I: bir martalik xabar, sahifa qayta ochilganda takrorlanmasin
    this.send("sys", k, v);
  }
  icon(id, src) { (this.icons ||= {})[id] = src; this.send("icon", id, src); } // sahifa keyin ochilsa ham init bilan yetib boradi
  phoneIcon(x, id) {
    x.n = TEL[id] || "Telefon"; x.ic = "tel:" + id; this.telIc ||= new Set(); if (this.telIc.has(id)) return;
    try { const f = fs.readdirSync(TELPAPKA).filter((n) => n.startsWith(`app_icon_${id}_`) && n.endsWith(".png")).at(-1), im = f && nativeImage.createFromPath(path.join(TELPAPKA, f)); if (im && !im.isEmpty()) { this.telIc.add(id); return this.icon(x.ic, im.resize({ width: 56, quality: "best" }).toDataURL()); } } catch {}
    x.ic = undefined; // rasmi hali yo'q: Phone Link belgisi turadi
  }
  cmd(s) { return new Promise((ok) => { if (!this.proc) return ok(null); const id = String(++this.seq); this.jobs.set(id, ok); this.proc.stdin.write(id + " " + s + "\n"); setTimeout(() => { if (this.jobs.delete(id)) ok(null); }, 17000); }); }

  // ---- nusxalar: faqat xotirada turadi, diskka yozilmaydi; parol dasturlari yashirganlari umuman o'qilmaydi ----
  async readClip() {
    const t = (await clipboard.readText()) || "", id = crypto.createHash("md5");
    if (t.trim()) { if (t.length > 50000) return; const k = id.update(t).digest("hex"); this.keep(k, { text: t }); return this.send("clip", { id: k, text: t.slice(0, 600) }); }
    const im = await clipboard.readImage(); if (!im || im.isEmpty()) return;
    const mini = im.resize({ height: 104 }).toJPEG(80), k = id.update(mini).digest("hex"); this.keep(k, { im }); this.send("clip", { id: k, img: "data:image/jpeg;base64," + mini.toString("base64") });
  }
  keep(k, v) { this.clips.delete(k); this.clips.set(k, v); if (this.clips.size > 12) this.clips.delete(this.clips.keys().next().value); }

  // ---- yuklanganlar ----
  watch() {
    const d = SINOV ? path.join(app.getPath("userData"), "yuklangan") : app.getPath("downloads"), wait = new Map(); this.watchers = [];
    for (const dir of [d, path.join(d, "Telegram Desktop")]) try {
      this.watchers.push(fs.watch(dir, (_e, n) => {
        if (!n || CHALA.test(n)) return; const f = path.join(dir, n); if (this.sent.has(f) || wait.has(f)) return;
        // Fayl to'liq tushguncha (hajmi o'zgarmay qolguncha) kutamiz
        let was = -1, k = 0; const look = () => { let s; try { s = fs.statSync(f); } catch { return wait.delete(f); }
          if (!s.isFile() || Date.now() - s.birthtimeMs > 6e5 && Date.now() - s.ctimeMs > 6e4 || ++k > 600) return wait.delete(f);
          if (s.size && s.size === was) { wait.delete(f); this.sent.add(f); return this.info([f]).then(([x]) => this.send("download", x)); }
          was = s.size; wait.set(f, setTimeout(look, 600)); };
        wait.set(f, setTimeout(look, 400));
      }).on("error", () => {}));
    } catch {}
  }
  info(list) {
    return Promise.all(list.map(async (p) => {
      const o = { path: p, n: path.basename(p), media: MEDIA.test(p), rasm: RASM.test(p), dir: false };
      try { o.dir = fs.statSync(p).isDirectory(); } catch { return null; }
      let im; try { im = await nativeImage.createThumbnailFromPath(p, { width: 168, height: 168 }); } catch {}
      if (!im || im.isEmpty()) try { im = await app.getFileIcon(p, { size: "large" }); o.icon = true; } catch {}
      if (im && !im.isEmpty()) o.img = im.toDataURL();
      return o;
    })).then((a) => a.filter(Boolean));
  }
  recent() {
    const d = app.getPath("downloads"); let l = [];
    try { l = fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isFile() && !CHALA.test(e.name)).map((e) => { const p = path.join(d, e.name); try { return [p, fs.statSync(p).mtimeMs]; } catch { return null; } }).filter(Boolean); } catch {}
    return this.info(l.sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]));
  }
  out(name) { const f = bosh(path.join(app.getPath("downloads"), name)); this.sent.add(f); return f; }
  async zip(list) {
    const nom = list.length === 1 ? path.parse(list[0]).name : "Fayllar " + new Date().toLocaleDateString("sv"), f = this.out(nom + ".zip");
    const arg = list.flatMap((p) => ["-C", path.dirname(p), path.basename(p)]);
    await new Promise((ok, no) => cp.execFile(path.join(TIZIM, "tar.exe"), ["-a", "-cf", f, ...arg], { windowsHide: true }, (e) => (e ? no(e) : ok())));
    return (await this.info([f]))[0];
  }
  async small(list) {
    const o = []; let a = 0, b = 0;
    for (const p of list) {
      let im = /\.(jpe?g|png|jfif|bmp)$/i.test(p) ? nativeImage.createFromPath(p) : null;
      if (!im || im.isEmpty()) { o.push(p); continue; }
      const was = fs.statSync(p).size, z = im.getSize(), k = 1920 / Math.max(z.width, z.height); if (k < 1) im = im.resize({ width: Math.round(z.width * k), quality: "best" });
      const png = /\.png$/i.test(p) && shaffof(im), buf = png ? im.toPNG() : im.toJPEG(82);
      if (buf.length >= was) { o.push(p); continue; }
      const f = this.out(path.parse(p).name + " kichik" + (png ? ".png" : ".jpg")); fs.writeFileSync(f, buf); a += was; b += buf.length; o.push(f);
    }
    return { files: await this.info(o), from: a, to: b };
  }

  // ---- ekrandan rang va matn olish: ekran surati ustida tanlanadi ----
  async snip(mode) {
    if (this.snipping || SINOV) return null;
    const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()), s = d.scaleFactor; this.win.setOpacity(0); await uxla(70);
    let im; try { const l = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: { width: Math.round(d.size.width * s), height: Math.round(d.size.height * s) } }); im = (l.find((x) => x.display_id === String(d.id)) || l[0]).thumbnail; } finally { if (this.on) this.win.setOpacity(1); }
    const w = this.snipping = new BrowserWindow({ ...d.bounds, frame: false, resizable: false, movable: false, skipTaskbar: true, show: false, enableLargerThanScreen: true, backgroundColor: "#000", title: "orool", webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, sandbox: false } });
    w.setAlwaysOnTop(true, "screen-saver"); w.webContents.on("will-navigate", (e) => e.preventDefault());
    const z = im.getSize();
    const r = await new Promise((ok) => {
      this.snipData = { mode, w: z.width, h: z.height, bits: im.toBitmap() }; this.snipDone = ok; w.on("closed", () => ok(null)); w.on("blur", () => ok(null));
      w.once("ready-to-show", () => { w.show(); w.focus(); }); this.load(w, "orool-tanlash.html");
    });
    this.snipping = this.snipData = null; if (!w.isDestroyed()) w.destroy();
    return r && { ...r, im, k: z.width / d.size.width };
  }
  async scan() {
    const r = await this.snip("matn"); if (!r) return null;
    return this.read(r.im.crop({ x: Math.round(r.x * r.k), y: Math.round(r.y * r.k), width: Math.max(1, Math.round(r.w * r.k)), height: Math.max(1, Math.round(r.h * r.k)) }));
  }
  async read(im) {
    const z = im.getSize(); if (z.width < 1300 && z.height < 1300) im = im.resize({ width: z.width * 2, quality: "best" }); // mayda yozuv kattaroq o'qiladi
    fs.mkdirSync(this.tmp, { recursive: true }); const f = path.join(this.tmp, "matn.png"); fs.writeFileSync(f, im.toPNG());
    const r = await this.cmd("ocr " + f); fs.rmSync(f, { force: true });
    return { text: r && r.text ? r.text.replace(/-\n/g, "").replace(/\s+/g, " ").trim() : "" };
  }

  // ---- tarjima: so'z ooqi lug'atidan (internetsiz), gap internetdan ----
  async translate(q, toEn) {
    q = q.trim(); const kalit = (toEn ? ">" : "<") + q; this.tr ||= new Map(); if (this.tr.has(kalit)) return this.tr.get(kalit);
    let r = q.split(/\s+/).length <= 3 ? this.word(q, toEn) : null;
    if (!r) try {
      const x = await net.fetch("https://api.mymemory.translated.net/get?" + new URLSearchParams({ q: q.slice(0, 480), langpair: toEn ? "uz|en" : "en|uz" }), { signal: AbortSignal.timeout(9000) }), j = await x.json(), t = j.responseData && j.responseData.translatedText;
      if (j.responseStatus == 429 || /MYMEMORY WARNING/i.test(t || "")) return { error: "Bugungi bepul tarjima tugadi" };
      if (!t) return { error: "Tarjima topilmadi" };
      r = { text: tozala(t) };
    } catch { return { error: "Internet yo‘q" }; }
    if (this.tr.size > 200) this.tr.clear(); this.tr.set(kalit, r); return r;
  }
  word(q, toEn) {
    const o = this.ooqi && this.ooqi(); if (!o) return null;
    try {
      const r = o.lookup(q.replace(/[‘’ʻʼ`]/g, "'").replace(/[.!?]+$/, ""), toEn ? "uz-en" : "en-uz"); if (!r) return null;
      const soz = (x) => (typeof x === "string" ? x : x && (x.w || x.uz || x.t || x.word)) || "";
      const l = toEn ? r.type === "uz" && (r.en || []).filter((e) => !e.via).map((e) => e.word) : r.type === "en" && r.entries.flatMap((e) => (e.data.uz || e.data.uzT || []).map(soz));
      const u = [...new Set((l || []).filter(Boolean))].slice(0, 4); return u.length ? { text: u.join(", "), ooqi: true } : null;
    } catch { return null; }
  }
  async rate(c) {
    const kun = new Date().toDateString(); if (!this.rates || this.rates.kun !== kun) try { const j = await (await net.fetch("https://cbu.uz/uz/arkhiv-kursov-valyut/json/", { signal: AbortSignal.timeout(8000) })).json(); this.rates = { kun, m: Object.fromEntries(j.map((x) => [x.Ccy, x.Rate / x.Nominal])) }; } catch { return null; }
    return this.rates.m[c] || null;
  }
  // Boshlash menyusidagi hamma dasturlar (do'kondan o'rnatilganlari ham)
  apps() {
    return (this.appList ||= new Promise((ok) => cp.execFile(path.join(TIZIM, "WindowsPowerShell", "v1.0", "powershell.exe"), ["-NoProfile", "-Command", "[Console]::OutputEncoding=[Text.Encoding]::UTF8;Get-StartApps|ConvertTo-Json -Compress"], { windowsHide: true, maxBuffer: 5e6 }, (e, s) => {
      try { ok([].concat(JSON.parse(s)).map((x) => ({ n: x.Name, id: x.AppID })).filter((x) => !/uninstall|удалить|readme|license/i.test(x.n))); } catch { this.appList = null; ok([]); }
    })));
  }
  async yandex() {
    const y = (this.sys.M || []).find((m) => /yandex.*music|музыка/i.test(m.app));
    if (y) return this.cmd("media play " + y.app);
    if (!app.getApplicationNameForProtocol("yandexmusic://")) return "yoq";
    await shell.openExternal("yandexmusic://"); return this.cmd("yandex");
  }
  openApp(id) { /^[a-z]:[\\/]/i.test(id) && fs.existsSync(id) ? shell.openPath(id) : cp.spawn(path.join(TIZIM, "..", "explorer.exe"), ["shell:AppsFolder\\" + id], { detached: true, stdio: "ignore" }).unref(); }
  async openChat(id) { const c = CL.chat(id); return !!c && (await this.cmd("chat " + c.id)) === true; }
  closePhone() { if (this.phoneSrv) { this.phoneSrv.close(); this.phoneSrv = null; } }

  ipc() {
    const h = (ch, f) => ipcMain.handle("orool:" + ch, (_e, ...a) => f(...a));
    h("init", () => ({ data: { ...this.data, claudeToken: undefined }, sys: { ...this.sys, A: undefined, Z: undefined, F: this.hid ? 1 : 0 }, cities: Object.keys(SHAHAR), toopla: !!this.toopla(), yandex: !!app.getApplicationNameForProtocol("yandexmusic://"), key: this.key || "", icons: this.icons || {}, sinov: SINOV }));
    h("save", (p) => this.save(p));
    ipcMain.on("orool:rect", (_e, r) => { this.rect = r; }); ipcMain.on("orool:focus", (_e, f) => this.focus(f));
    h("media", (id, c) => this.cmd(`media ${c} ${id}`)); h("pauseAll", () => this.cmd("pause")); h("yandex", () => this.yandex()); h("tur", () => (this.hid ? null : this.cmd("tur")));
    h("copy", (x) => { const c = this.clips.get(x.id); c && c.im ? clipboard.writeImage(c.im) : clipboard.writeText(c ? c.text : x.text); return true; });
    h("pick", async () => { const r = await this.snip("rang"); return r && r.color; }); h("scan", () => this.scan());
    h("translate", (q, e) => this.translate(q, e)); h("rate", (c) => this.rate(c)); h("apps", () => this.apps());
    ipcMain.on("orool:answer", (_e, id, ha) => this.claude.javob(id, ha));
    // "Ochish" aynan o'sha chatga yoki joyga olib boradi; dastur joyini aytmagan bo'lsa, o'zi ochiladi
    h("noteOpen", async (x) => { const t = /local_[0-9a-f-]{36}$/.exec(x.tag || ""), ok = t ? await this.openChat(t[0]) : (await this.cmd("goto " + x.id)) === true; this.cmd("seen " + x.id); if (!ok) this.openApp(x.app); return ok; });
    h("chat", (id) => this.openChat(id).then((ok) => ok || this.openApp(CLAUDE)));
    h("center", () => shell.openExternal("ms-actioncenter:"));
    h("openApp", (id) => this.openApp(id));
    h("recent", () => this.recent()); h("info", (l) => this.info(l));
    ipcMain.handle("orool:drag", async (e, l) => {
      l = l.filter((p) => fs.existsSync(p)); if (!l.length) return false;
      let ic; try { ic = await nativeImage.createThumbnailFromPath(l[0], { width: 96, height: 96 }); } catch {} if (!ic || ic.isEmpty()) ic = await app.getFileIcon(l[0], { size: "large" });
      e.sender.startDrag({ file: l[0], files: l, icon: ic });
      const p = screen.getCursorScreenPoint(); return Math.abs(p.x - this.x - W / 2) > this.rect.w / 2 || p.y - this.y > this.rect.h; // orolchadan tashqariga qo'yildimi
    });
    h("zip", (l) => this.zip(l)); h("small", (l) => this.small(l)); h("openPath", (p) => shell.openPath(p));
    h("toProject", async (l, dir) => { fs.mkdirSync(dir, { recursive: true }); for (const p of l) { const f = bosh(path.join(dir, path.basename(p))); try { fs.renameSync(p, f); } catch (e) { if (e.code !== "EXDEV") throw e; fs.copyFileSync(p, f, fs.constants.COPYFILE_EXCL); fs.rmSync(p); } } return true; });
    h("toToopla", async (l) => { const f = this.toopla(); if (!f) return false; await f(l); return true; });
    h("folder", async () => { try { const r = await dialog.showOpenDialog(this.win, { title: "Loyiha papkasi", properties: ["openDirectory", "createDirectory"] }); return r.canceled ? null : r.filePaths[0]; } finally { if (this.on) this.win.setAlwaysOnTop(true, "screen-saver"); } });
    h("phone", async (open) => { this.closePhone(); if (!open) return null; try { this.phoneSrv = await telefonOch({ dir: path.join(app.getPath("downloads"), "Telefondan"), onFile: async (f) => { const [x] = await this.info([f]); this.send("phoneFile", x); } }); return { url: this.phoneSrv.url }; } catch (e) { return { error: e.message }; } });
    h("prayers", () => { const k = new Date(), e = new Date(k.getTime() + 864e5); return [...vaqtlar(k, this.data.city), ...vaqtlar(e, this.data.city)]; });
    h("snip:ready", () => this.snipData); ipcMain.on("orool:snip:done", (_e, r) => this.snipDone && this.snipDone(r));
  }
}
const uxla = (ms) => new Promise((r) => setTimeout(r, ms));
const tozala = (t) => t.replace(/&(#39|quot|amp|lt|gt);/g, (m) => ({ "&#39;": "’", "&quot;": '"', "&amp;": "&", "&lt;": "<", "&gt;": ">" })[m]);
const kichik = (b) => { const im = nativeImage.createFromBuffer(b); return im.isEmpty() ? "data:image/webp;base64," + b.toString("base64") : "data:image/jpeg;base64," + im.resize({ width: 160, quality: "best" }).toJPEG(88).toString("base64"); };
const shaffof = (im) => { const b = im.resize({ width: 64 }).toBitmap(); for (let i = 3; i < b.length; i += 4) if (b[i] < 250) return true; return false; };
module.exports = { Orool };
