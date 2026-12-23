// Avtomatik sinov: test ma'lumot yaratadi, oynalarni ochadi, skrinshot oladi, xatolarni yig'adi.
// Ishga tushirish:  npm run test:e2e   (natijalar: test-output/)
const { BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");
const http = require("http");
const { pathToFileURL } = require("url");

const OUT = path.join(__dirname, "..", "test-output");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => { console.log("[e2e]", ...a); fs.appendFileSync(path.join(OUT, "log.txt"), a.join(" ") + "\n"); };

const PALETTES = [
  ["#ff6b6b", "#ffd93d", 600, 800], ["#4d96ff", "#6bcbff", 800, 600], ["#1b1b2f", "#e94560", 600, 900],
  ["#00b894", "#55efc4", 700, 700], ["#6c5ce7", "#a29bfe", 600, 1000], ["#fdcb6e", "#e17055", 900, 600],
  ["#2d3436", "#636e72", 600, 750], ["#0984e3", "#74b9ff", 600, 600], ["#e84393", "#fd79a8", 650, 900],
  ["#00cec9", "#81ecec", 800, 500], ["#d63031", "#ff7675", 600, 840], ["#a8e6cf", "#3d84a8", 600, 700],
];

async function makeImages(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const files = [];
  for (let i = 0; i < PALETTES.length; i++) {
    const [a, b, w, h] = PALETTES[i];
    const win = new BrowserWindow({ width: w, height: h, show: false, frame: false, webPreferences: { offscreen: true } });
    const html = path.join(dir, "g.html");
    fs.writeFileSync(html, `<body style="margin:0;overflow:hidden;width:${w}px;height:${h}px;background:linear-gradient(135deg,${a},${b});display:grid;place-items:center;font:700 64px Segoe UI;color:rgba(255,255,255,.85)">test ${i + 1}</body>`);
    await win.loadFile(html);
    await wait(120);
    const img = await win.webContents.capturePage();
    const f = path.join(dir, `ilhom-${i + 1}.png`);
    fs.writeFileSync(f, img.toPNG());
    files.push(f);
    win.destroy();
  }
  return files;
}

async function shot(win, name) {
  // Fon oynasi chizishni kechiktiradi — majburan qayta chizdiramiz
  win.webContents.setBackgroundThrottling(false);
  win.webContents.invalidate();
  await wait(500);
  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(OUT, name + ".png"), img.toPNG());
  log("screenshot", name);
}

function bridge(method, p, origin, body, extra) {
  return new Promise((res) => {
    const req = http.request({ host: "127.0.0.1", port: +process.env.NUR_BRIDGE_PORT || 47321, path: p, method, headers: { ...(origin ? { Origin: origin } : {}), "Content-Type": "application/json", ...(extra || {}) } }, (r) => {
      let d = ""; r.on("data", (c) => (d += c)); r.on("end", () => res({ status: r.statusCode, body: d }));
    });
    req.on("error", (e) => res({ status: 0, body: e.message }));
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function setSearch(win, v) {
  await win.webContents.executeJavaScript(`(() => { const i = document.querySelector('.q-search input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i, ${JSON.stringify(v)}); i.dispatchEvent(new Event('input',{bubbles:true})); })()`);
}

// Matnli poster (OCR sinovi uchun)
async function makePoster(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const html = path.join(dir, "poster.html");
  fs.writeFileSync(html, `<body style="margin:0;width:800px;height:800px;overflow:hidden;background:#f2ede4;display:flex;flex-direction:column;justify-content:center;padding:70px;box-sizing:border-box">
    <div style="font:700 104px/0.95 Georgia,serif;color:#141414">Design<br>is every&shy;thing</div>
    <div style="margin-top:44px;font:600 32px Segoe UI;color:#e0452b">Dizayn — bu hamma narsa</div></body>`);
  const win = new BrowserWindow({ width: 800, height: 800, show: false, frame: false, useContentSize: true, webPreferences: { offscreen: true } });
  await win.loadFile(html);
  await wait(300);
  const img = await win.webContents.capturePage();
  win.destroy();
  const f = path.join(dir, "poster.png");
  fs.writeFileSync(f, img.toPNG());
  return f;
}

// Kengaytma content script'ini oddiy sahifada, soxta chrome.* bilan ishga tushirib, ko'rinishini suratga olamiz
async function extensionUiShots(poster) {
  const dir = path.join(OUT, "ext");
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(poster, path.join(dir, "poster.png"));
  const ext = path.join(__dirname, "..", "extension");
  const stub = `
    window.chrome = {
      storage: { sync: { get: (d, cb) => cb(d) }, onChanged: { addListener() {} } },
      runtime: {
        lastError: null, onMessage: { addListener: (f) => (window.__onMsg = f) },
        sendMessage(m, cb) {
          const R = {
            "quti-save": { ok: true, added: 1, item: { id: "1", title: "Poster", tags: [], suggested: [], analyzed: false } },
            "quti-tags": { ok: true, tags: [{ t: "typography", n: 12 }, { t: "poster", n: 9 }, { t: "ui", n: 7 }, { t: "logo", n: 4 }, { t: "inspiration", n: 3 }] },
            "quti-item": { ok: true, item: { id: "1", title: "Poster", tags: [], cols: [], cat: "typography", suggested: ["poster", "typography", "minimal"], analyzed: true } },
            "quti-cols": { ok: true, cols: [{ id: "c1", name: "ui", count: 7 }, { id: "c2", name: "cinematic titles", count: 3 }, { id: "c3", name: "when i am stuck", count: 12 }, { id: "c4", name: "Favorites", count: 4 }] },
            "quti-collect": { ok: true, col: m.col || "c9", cols: [{ id: "c1", name: "ui", count: 8 }], item: { id: "1", title: "Poster", tags: [], cols: [m.col || "c9"], cat: "typography", suggested: ["minimal"], analyzed: true } },
            "quti-tag": { ok: true, item: { id: "1", title: "Poster", tags: [m.tag], suggested: ["typography", "minimal"], analyzed: true } },
          };
          setTimeout(() => cb && cb(R[m.type] || { ok: true }), m.type === "quti-save" ? 500 : 50);
        },
      },
    };`;
  fs.writeFileSync(path.join(dir, "page.html"), `<!doctype html><html><body style="margin:0;background:#111;font-family:Segoe UI;color:#ddd">
    <div style="display:flex;gap:16px;padding:24px;flex-wrap:wrap">
      <img id="a" src="poster.png" style="width:300px;border-radius:14px">
      <div style="width:300px;height:400px;border-radius:14px;background:linear-gradient(135deg,#ff6b6b,#ffd93d)"></div>
      <div style="width:300px;height:300px;border-radius:14px;background:linear-gradient(135deg,#4d96ff,#6bcbff)"></div>
    </div>
    <script>${stub}</script>
    <script src="${pathToFileURL(path.join(ext, "ui-css.js"))}"></script>
    <script src="${pathToFileURL(path.join(ext, "content.js"))}"></script></body></html>`);
  const w = new BrowserWindow({ width: 1280, height: 800, show: false, webPreferences: { offscreen: true } });
  w.webContents.on("console-message", (e) => { if (e.level === "error") log("ext page error:", e.message); });
  await w.loadFile(path.join(dir, "page.html"));
  await wait(500);
  // Rasm ustiga borish → tugma
  w.webContents.sendInputEvent({ type: "mouseMove", x: 150, y: 150 });
  await wait(150);
  w.webContents.sendInputEvent({ type: "mouseMove", x: 160, y: 160 });
  await wait(400);
  let img = await w.webContents.capturePage();
  fs.writeFileSync(path.join(OUT, "13-ext-hover.png"), img.toPNG());
  // Tugmani bosish → panel; AI takliflari paydo bo'lishini kutamiz
  const btn = await w.webContents.executeJavaScript(`(() => { const host = document.querySelector('quti-ui'); return !!host; })()`);
  if (!btn) { log("FAIL ext host yo'q"); return; }
  // Shadow root yopiq — tugma joyini hisoblab, sichqoncha bilan bosamiz (rasm o'ng yuqori burchagi)
  const r = await w.webContents.executeJavaScript(`(() => { const r = document.getElementById('a').getBoundingClientRect(); return { x: Math.round(r.right - 27), y: Math.round(r.top + 27) }; })()`);
  w.webContents.sendInputEvent({ type: "mouseMove", x: r.x, y: r.y });
  await wait(150);
  w.webContents.sendInputEvent({ type: "mouseDown", x: r.x, y: r.y, button: "left", clickCount: 1 });
  w.webContents.sendInputEvent({ type: "mouseUp", x: r.x, y: r.y, button: "left", clickCount: 1 });
  await wait(250);
  img = await w.webContents.capturePage();
  fs.writeFileSync(path.join(OUT, "14-ext-saving.png"), img.toPNG());
  await wait(2600);
  w.webContents.sendInputEvent({ type: "mouseMove", x: 1100, y: 200 }); // panel ustida — yopilmasin
  await wait(300);
  img = await w.webContents.capturePage();
  fs.writeFileSync(path.join(OUT, "15-ext-panel.png"), img.toPNG());
  // Bildirishnoma
  await w.webContents.executeJavaScript(`window.__onMsg({ type: "quti-toast", text: "toopla'ga saqlandi", kind: "ok", id: "1" })`);
  await wait(400);
  img = await w.webContents.capturePage();
  fs.writeFileSync(path.join(OUT, "16-ext-toast.png"), img.toPNG());
  w.destroy();
  log("extension ui shots done");
}

module.exports = async ({ app, windows, openApp, library }) => {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const errors = [];
  app.on("web-contents-created", (_e, wc) => {
    wc.on("console-message", (e) => { if (e.level === "error" || e.level === 3) errors.push(e.message); });
  });
  const fail = (m) => { errors.push("TEST: " + m); log("FAIL", m); };
  log("start");

  try {
    await wait(1500);
    log("windows:", Object.keys(windows).join(","));
    const hub = windows.hub;
    log("hub url:", hub.webContents.getURL(), "visible:", hub.isVisible());
    hub.webContents.on("console-message", (e) => { if (e.level === "error") errors.push(e.message); });
    await shot(hub, "01-hub-empty");

    // Bo'sh quti
    const q = openApp("quti");
    q.webContents.on("console-message", (e) => { if (e.level === "error") errors.push(e.message); });
    q.webContents.setBackgroundThrottling(false);
    await new Promise((r) => q.webContents.once("did-finish-load", r));
    await wait(800);
    await shot(q, "02-quti-empty");
    const wc = await q.webContents.executeJavaScript(`document.querySelectorAll('.wc-b').length`);
    if (wc !== 3) fail("mac uslubidagi oyna tugmalari yo'q: " + wc);

    // Import
    const imgs = await makeImages(path.join(OUT, "fixtures"));
    const lib = library();
    let r = await lib.importPaths(imgs, { tags: [] });
    log("import images:", r.added.length, "added");
    if (r.added.length !== imgs.length) fail("hamma rasm import bo'lmadi");
    r = await lib.importPaths(imgs.slice(0, 2));
    if (r.duplicates !== 2) fail("dublikat aniqlanmadi"); else log("duplicates detected ok");
    const video = process.env.NUR_TEST_VIDEO;
    if (video && fs.existsSync(video)) {
      r = await lib.importPaths([video]);
      log("import video:", r.added.length);
      if (!r.added.length || !r.added[0].thumb) fail("video thumbnail yaratilmadi");
    }
    // teglar
    const items = lib.list();
    lib.update(items[0].id, { tags: ["logo", "ui"] });
    lib.update(items[1].id, { tags: ["ui", "Qizil "] });
    lib.update(items[2].id, { tags: ["poster"] });
    if (!lib.get(items[1].id).tags.includes("qizil")) fail("teglar normallashtirilmadi");
    await wait(1200);
    await shot(q, "03-quti-grid");

    // Qidiruv
    await q.webContents.executeJavaScript(`(() => { const i = document.querySelector('.q-search input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,'ui'); i.dispatchEvent(new Event('input',{bubbles:true})); })()`);
    await wait(500);
    let n = await q.webContents.executeJavaScript(`document.querySelectorAll('.card').length`);
    log("search 'ui' cards:", n);
    // "ui" — teg yoki AI turi (qidiruv tur bo'yicha ham topadi)
    const wantUi = lib.list().filter((i) => [i.title, i.source, ...(i.tags || []), i.cat !== undefined ? i.cat : i.ai && i.ai.cat && i.ai.cat.c, i.ai && i.ai.text].join(" ").toLowerCase().includes("ui")).length;
    for (let k = 0; k < 10 && n !== wantUi; k++) { await wait(400); n = await q.webContents.executeJavaScript(`document.querySelectorAll('.card').length`); } // AI fon rejimida tur qo'shishi mumkin
    if (n !== wantUi) fail("qidiruv natijasi noto'g'ri: " + n + " / " + wantUi);
    await shot(q, "04-quti-search");
    await q.webContents.executeJavaScript(`(() => { const i = document.querySelector('.q-search input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,''); i.dispatchEvent(new Event('input',{bubbles:true})); })()`);
    await wait(400);

    // Detal
    await q.webContents.executeJavaScript(`document.querySelector('.card').click()`);
    await wait(1200);
    const hasDetail = await q.webContents.executeJavaScript(`!!document.querySelector('.dv')`);
    if (!hasDetail) fail("detal oynasi ochilmadi");
    await shot(q, "05-quti-detail");
    const colorsSaved = await q.webContents.executeJavaScript(`document.querySelectorAll('.dv-sw').length`);
    log("detail swatches:", colorsSaved);
    if (!colorsSaved) fail("ranglar ajratilmadi");
    await q.webContents.executeJavaScript(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);
    await wait(300);
    if (await q.webContents.executeJavaScript(`!!document.querySelector('.dv')`)) fail("Esc detalni yopmadi");
    await wait(300);

    // Tanlash + kontekst menyu
    await q.webContents.executeJavaScript(`document.querySelectorAll('.card-check')[0].click(); document.querySelectorAll('.card-check')[1].click();`);
    await wait(300);
    await shot(q, "06-quti-selection");
    await q.webContents.executeJavaScript(`[...document.querySelectorAll('.q-selbar button')].pop().click()`);
    await wait(200);

    // Ko'prik (kengaytma)
    let b = await bridge("GET", "/ping", "chrome-extension://abc");
    log("bridge ping ext:", b.status, b.body);
    if (b.status !== 200) fail("ko'prik javob bermadi");
    b = await bridge("GET", "/ping", "https://evil.example");
    log("bridge ping web origin:", b.status);
    if (b.status !== 403) fail("begona sayt ko'prikka kira oldi!");
    b = await bridge("GET", "/ping", null);
    if (b.status !== 403) fail("origin'siz so'rov qabul qilindi");
    // Yandex: kengaytma GET so'roviga Origin qo'ymaydi, lekin "Sec-Fetch-Site: none" bo'ladi
    b = await bridge("GET", "/ping", null, null, { "Sec-Fetch-Site": "none" });
    log("bridge ping yandex-style:", b.status);
    if (b.status !== 200) fail("Yandex uslubidagi so'rov rad etildi");
    b = await bridge("GET", "/ping", null, null, { "Sec-Fetch-Site": "cross-site" });
    if (b.status !== 403) fail("cross-site so'rov qabul qilindi");
    const png = fs.readFileSync(imgs[5]).toString("base64");
    b = await bridge("POST", "/save", "chrome-extension://abc", { dataUrl: "data:image/png;base64," + png, title: "Kengaytmadan", pageUrl: "https://example.com/x" });
    log("bridge save (duplicate expected):", b.body);

    // Havoladan yuklash (internet bo'lsa)
    try {
      const u = await lib.importUrl("https://picsum.photos/seed/nur/600/800");
      log("url import:", u.added ? u.added.length : JSON.stringify(u));
    } catch (e) { log("url import skipped:", e.message); }
    await wait(1000);
    await shot(q, "07-quti-after");

    await shot(windows.hub || openApp("quti"), "08-hub-final");

    // ================= AI: teg takliflari va rasmdagi matn =================
    const poster = await makePoster(path.join(OUT, "fixtures"));
    r = await lib.importPaths([poster], { title: "poster-sinov" });
    const pid = r.added[0] && r.added[0].id;
    if (!pid) fail("poster import bo'lmadi");
    await wait(600);
    await shot(q, "09-ai-working");
    const t0 = Date.now();
    while (Date.now() - t0 < 180000 && !(lib.get(pid) && lib.get(pid).ai)) await wait(500);
    const ai = lib.get(pid) && lib.get(pid).ai;
    log("ai after", ((Date.now() - t0) / 1000).toFixed(1) + "s:", JSON.stringify(ai));
    if (!ai) fail("AI tahlil qilmadi");
    else {
      if (!/everything/i.test(ai.text.replace(/\s+/g, ""))) fail("OCR 'everything' ni o'qimadi: " + ai.text);
      if (!/hamma narsa/i.test(ai.text)) fail("OCR o'zbekcha qatorni o'qimadi: " + ai.text);
      // Teglar faqat ishonchli bo'lsa taklif qilinadi — poster uchun bo'lmasligi mumkin; hover sinovi uchun qo'yib beramiz
      if (!ai.tags.length) lib.update(pid, { ai: { ...ai, tags: [{ t: "editorial", p: 0.6 }, { t: "minimal", p: 0.5 }] } });
      log("poster category:", JSON.stringify(ai.cat));
      if (!ai.cat || !["poster", "typography"].includes(ai.cat.c)) fail("poster turi noto'g'ri aniqlandi: " + JSON.stringify(ai.cat));
    }
    // barcha elementlar tahlil qilinguncha kutamiz (12 ta gradient + video + url)
    const t1 = Date.now();
    while (Date.now() - t1 < 180000 && lib.list().some((i) => !i.ai)) await wait(500);
    log("all analyzed:", lib.list().filter((i) => i.ai).length, "/", lib.list().length, "in", ((Date.now() - t1) / 1000).toFixed(1) + "s");

    // Qidiruv: rasm ichidagi so'z
    await setSearch(q, "everything");
    await wait(500);
    const hits = await q.webContents.executeJavaScript(`({ cards: document.querySelectorAll('.card').length, hit: (document.querySelector('.card-hit') || {}).textContent || null, hint: (document.querySelector('.q-status-hint') || {}).textContent || null })`);
    log("search 'everything':", JSON.stringify(hits));
    if (hits.cards !== 1 || !hits.hit) fail("rasmdagi matn bo'yicha qidiruv ishlamadi");
    await shot(q, "10-search-text-in-image");
    await setSearch(q, "hamma narsa");
    await wait(400);
    const n2 = await q.webContents.executeJavaScript(`document.querySelectorAll('.card').length`);
    if (n2 !== 1) fail("o'zbekcha matn bo'yicha qidiruv: " + n2);

    // Hover → AI taklif chiplari → bosilsa teg qo'shiladi
    await setSearch(q, "poster-sinov");
    await wait(400);
    const box = await q.webContents.executeJavaScript(`(() => { const r = document.querySelector('.card').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 3) }; })()`);
    q.webContents.sendInputEvent({ type: "mouseMove", x: box.x, y: box.y });
    await wait(200);
    q.webContents.sendInputEvent({ type: "mouseMove", x: box.x + 2, y: box.y + 2 });
    await wait(500);
    // Oyna fokusda bo'lmasa sichqoncha hodisasi yetib bormasligi mumkin — haqiqiy hodisani qo'lda yuboramiz
    if (!(await q.webContents.executeJavaScript(`document.querySelectorAll('.sug-chip').length`))) {
      log("hover: synthetic mouseover fallback");
      await q.webContents.executeJavaScript(`document.querySelector('.card').dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: document.body }))`);
      await wait(400);
    }
    const chips = await q.webContents.executeJavaScript(`[...document.querySelectorAll('.sug-chip')].map((b) => b.textContent)`);
    log("hover suggestions:", JSON.stringify(chips));
    if (!chips.length) fail("hover'da AI takliflari chiqmadi");
    await shot(q, "11-hover-suggestions");
    if (chips.length) {
      await q.webContents.executeJavaScript(`document.querySelector('.sug-chip').click()`);
      await wait(600);
      if (!(lib.get(pid).tags || []).includes(chips[0])) fail("taklif bosilganda teg qo'shilmadi");
      else log("suggestion accepted:", chips[0]);
    }
    // Detal: AI bo'limi va matn
    await q.webContents.executeJavaScript(`document.querySelector('.card img').click()`);
    await wait(900);
    const det = await q.webContents.executeJavaScript(`({ ai: document.querySelectorAll('.d-ai-chip').length, ocr: (document.querySelector('.d-ocr') || {}).textContent || null })`);
    log("detail ai:", JSON.stringify(det));
    if (!det.ocr) fail("detalda rasmdagi matn ko'rinmadi");
    await shot(q, "12-detail-ai");
    if (det.ai) {
      await q.webContents.executeJavaScript(`document.querySelector('.d-ai-chip .x').click()`);
      await wait(500);
      if (!(lib.get(pid).aiNo || []).length) fail("'kerak emas' saqlanmadi");
    }
    await q.webContents.executeJavaScript(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);
    await setSearch(q, "");

    // ================= Turlar pillari =================
    await wait(500);
    // Pillar: AI turi ham, teglar ham — bitta ro'yxat, # siz
    const pills = await q.webContents.executeJavaScript(`[...document.querySelectorAll('.q-chips .chip')].slice(1).map((c) => c.firstChild.textContent)`);
    log('tag pills:', JSON.stringify(pills));
    if (!pills.length || pills.some((p) => p.startsWith('#'))) fail('pillar noto\'g\'ri');
    const catName = lib.list().map((i) => i.ai && i.ai.cat && i.ai.cat.c).find(Boolean);
    if (catName && !pills.includes(catName)) fail('AI turi pillarda yo\'q: ' + catName);
    const pi = pills.indexOf(catName || pills[0]);
    await q.webContents.executeJavaScript(`document.querySelectorAll('.q-chips .chip')[${pi + 1}].click()`);
    await wait(300);
    const nCat = await q.webContents.executeJavaScript(`document.querySelectorAll('.card').length`);
    const tg = pills[pi];
    const want = lib.list().filter((i) => (i.tags || []).includes(tg) || (i.cat !== undefined ? i.cat : i.ai && i.ai.cat && i.ai.cat.c) === tg).length;
    log('pill filter:', tg, nCat, '/', want);
    if (nCat !== want) fail('pill filtri noto\'g\'ri');
    await q.webContents.executeJavaScript(`document.querySelector('.q-chips .chip').click()`);
    await wait(300);
    // Qidiruv filtrlari: teg va rang
    await q.webContents.executeJavaScript(`document.querySelectorAll('.q-sf-b')[1].click()`);
    await wait(250);
    await q.webContents.executeJavaScript(`[...document.querySelectorAll('.spop-i')].find((b) => b.firstChild.nextSibling.textContent === ${JSON.stringify(tg)}).click()`);
    await wait(250);
    await shot(q, '23-search-tags');
    const nTag = await q.webContents.executeJavaScript(`document.querySelectorAll('.card').length`);
    log('tag filter:', nTag, '/', want);
    if (nTag !== want) fail('teg filtri noto\'g\'ri');
    await q.webContents.executeJavaScript(`document.querySelector('.spop-h button').click()`);
    await q.webContents.executeJavaScript(`document.querySelectorAll('.q-sf-b')[0].click()`);
    await wait(250);
    await shot(q, '24-search-color');
    await q.webContents.executeJavaScript(`document.querySelector('.spop-pal > button').click()`);
    await wait(250);
    const nCol = await q.webContents.executeJavaScript(`document.querySelectorAll('.card').length`);
    log('color filter red:', nCol);
    if (!nCol) fail('qizil rang bo\'yicha hech narsa topilmadi');
    const noPal = lib.list().filter((i) => !i.pal).length;
    log('palette indexed:', lib.list().length - noPal, '/', lib.list().length);
    if (noPal) fail(noPal + ' ta rasmning rang profili fonda hisoblanmadi');
    const firstTitle = await q.webContents.executeJavaScript(`(document.querySelector('.card') || {}).dataset.id`);
    log('color first:', (lib.get(firstTitle) || {}).title);
    await q.webContents.executeJavaScript(`document.querySelector('.q-status .chip.active') && [...document.querySelectorAll('.q-status .chip.active')].pop().click()`);
    await wait(250);

    // ================= Sudrab belgilash (ramka) =================
    const mq = await q.webContents.executeJavaScript(`(() => {
      const main = document.querySelector('.q-main'), m = main.getBoundingClientRect();
      const cards = [...document.querySelectorAll('.card')].map((c) => c.getBoundingClientRect()).sort((p, q) => p.top - q.top || p.left - q.left).slice(0, 3);
      const sx = m.left + 4, sy = m.top + 2;
      const ex = Math.max(...cards.map((r) => r.left + 20)), ey = Math.max(...cards.map((r) => r.top + 30));
      main.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: sx, clientY: sy }));
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: sx + 30, clientY: sy + 20 }));
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: ex, clientY: ey }));
      return { sx, sy, ex, ey };
    })()`);
    await wait(150);
    await shot(q, "17-marquee");
    await q.webContents.executeJavaScript(`window.dispatchEvent(new MouseEvent('mouseup', {}))`);
    await wait(200);
    const selN = await q.webContents.executeJavaScript(`document.querySelectorAll('.card.selected').length`);
    log("marquee selected:", selN, JSON.stringify(mq));
    if (selN < 3) fail("ramka bilan belgilash ishlamadi: " + selN);

    // ================= Kolleksiyalar =================
    await q.webContents.executeJavaScript(`[...document.querySelectorAll('.q-selbar button')].find((b) => /Kolleksiyaga/.test(b.textContent)).click()`);
    await wait(250);
    await q.webContents.executeJavaScript(`(() => { const i = document.querySelector('.picker-in'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,'Neptun loyihasi'); i.dispatchEvent(new Event('input',{bubbles:true})); i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})); })()`);
    await wait(700);
    const col = (lib.collections() || [])[0];
    log("collection:", JSON.stringify(col && { name: col.name, count: col.count }));
    if (!col || col.name !== "Neptun loyihasi" || col.count !== selN) fail("tanlanganlardan kolleksiya yaratilmadi");
    {
      // Bo'sh joyni bosish = Esc: tanlov bekor bo'ladi
      const before = await q.webContents.executeJavaScript(`document.querySelectorAll('.card.selected').length`);
      await q.webContents.executeJavaScript(`document.querySelector('.q-chips').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))`);
      await wait(200);
      const after = await q.webContents.executeJavaScript(`document.querySelectorAll('.card.selected').length`);
      log('blank click clears selection:', before, '->', after);
      if (!before || after) fail('bo\'sh joyni bosganda tanlov bekor bo\'lmadi');
    }
    // ikkinchi kolleksiya (muqova va qator ko'rinishi uchun)
    lib.createCollection("posters", lib.list().slice(3, 6).map((i) => i.id));
    await wait(500);
    // Ilova ichida sudrash: kartani 'posters' kolleksiyasiga tashlash (import bo'lmasligi kerak)
    const nBefore = lib.list().length;
    const dragId = lib.list().find((i) => !(i.cols || []).length).id;
    const dr = await q.webContents.executeJavaScript(`(() => { const c = document.querySelector('.card[data-id="${dragId}"]'); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    const ev = (t, x, y, el) => q.webContents.executeJavaScript(`(${el ? `document.querySelector('.card[data-id="${dragId}"]')` : 'window'}).dispatchEvent(new MouseEvent('${t}', { bubbles: true, button: 0, clientX: ${x}, clientY: ${y} }))`);
    await ev('mousedown', dr.x, dr.y, true);
    await ev('mousemove', dr.x + 30, dr.y + 20);
    await wait(200);
    const dock = await q.webContents.executeJavaScript(`(() => { const d = [...document.querySelectorAll('.dock-i')].find((e) => /posters/.test(e.textContent)); if (!d) return null; const r = d.getBoundingClientRect(); return { x: r.left + 40, y: r.top + r.height / 2 }; })()`);
    if (!dock) fail('sudraganda kolleksiyalar paneli chiqmadi');
    else {
      await ev('mousemove', dock.x, dock.y);
      await wait(200);
      await shot(q, '25-drag-to-collection');
      await ev('mouseup', dock.x, dock.y);
      await wait(600);
      const pc = lib.collections().find((c) => c.name === 'posters');
      const ok = (lib.get(dragId).cols || []).includes(pc.id);
      log("drag to collection:", ok, "items", nBefore, '->', lib.list().length);
      if (!ok) fail('sudrab kolleksiyaga qo\'shilmadi');
      if (lib.list().length !== nBefore) fail("ichki sudrash import qilib yubordi");
    }
    // Yon menyu → Kolleksiyalar
    await q.webContents.executeJavaScript(`document.querySelector('.q-menu-btn').click()`);
    await wait(300);
    await shot(q, "18-nav");
    {
      // Menyu ochiq: bo'sh joyni (qoraytirilgan fon) bosish uni yopadi
      const open1 = await q.webContents.executeJavaScript(`!!document.querySelector('.nav')`);
      await q.webContents.executeJavaScript(`document.querySelector('.nav-layer').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))`);
      await wait(200);
      const open2 = await q.webContents.executeJavaScript(`!!document.querySelector('.nav')`);
      log('menu open/closed by blank click:', open1, open2);
      if (!open1 || open2) fail('menyu bo\'sh joy bosilganda yopilmadi');
      await q.webContents.executeJavaScript(`document.querySelector('.q-menu-btn').click()`);
      await wait(250);
    }
    await q.webContents.executeJavaScript(`[...document.querySelectorAll('.nav-i')].find((b) => /Kolleksiyalar/.test(b.textContent)).click()`);
    await wait(700);
    const ccN = await q.webContents.executeJavaScript(`document.querySelectorAll('.cc').length`);
    if (ccN !== 2) fail("kolleksiyalar sahifasida " + ccN + " ta karta");
    await shot(q, "19-collections");
    {
      const free = lib.list().find((i) => !(i.cols || []).length);
      const p = await q.webContents.executeJavaScript(`(() => { const c = document.querySelector('.card[data-id="${free.id}"]'); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      const fire = (t, x, y, onCard) => q.webContents.executeJavaScript(`(${onCard ? `document.querySelector('.card[data-id="${free.id}"]')` : 'window'}).dispatchEvent(new MouseEvent('${t}', { bubbles: true, button: 0, clientX: ${x}, clientY: ${y} }))`);
      await fire('mousedown', p.x, p.y, true);
      await fire('mousemove', p.x + 30, p.y - 20);
      await wait(150);
      const dockShown = await q.webContents.executeJavaScript(`!!document.querySelector('.dock')`);
      if (dockShown) fail('kolleksiyalar sahifasida ortiqcha yordamchi panel chiqdi');
      const t = await q.webContents.executeJavaScript(`(() => { const c = [...document.querySelectorAll('.cc')].find((e) => /Neptun/.test(e.textContent)); c.scrollIntoView({ block: 'center' }); const r = c.querySelector('.cc-cover').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      await fire('mousemove', t.x, t.y);
      await wait(200);
      await shot(q, '26-drag-on-collections');
      await fire('mouseup', t.x, t.y);
      await wait(600);
      const nep = lib.collections().find((c) => /Neptun/.test(c.name));
      const ok = (lib.get(free.id).cols || []).includes(nep.id);
      log('drag onto collection card:', ok, 'dock:', dockShown);
      if (!ok) fail('kolleksiya kartasiga tashlash ishlamadi');
      lib.collect([free.id], nep.id, false);
      await wait(400);
    }
    await q.webContents.executeJavaScript(`document.querySelector('.cc-more').click()`);
    await wait(250);
    await shot(q, "20-collection-menu");
    await q.webContents.executeJavaScript(`document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))`);
    await wait(200);
    await q.webContents.executeJavaScript(`[...document.querySelectorAll('.cc')].find((c) => /Neptun/.test(c.textContent)).querySelector('.cc-open').click()`);
    await wait(600);
    const inCol = await q.webContents.executeJavaScript(`({ cards: document.querySelectorAll('.card').length, crumb: (document.querySelector('.q-crumb b') || {}).textContent })`);
    log("collection view:", JSON.stringify(inCol));
    if (inCol.cards !== selN || inCol.crumb !== "Neptun loyihasi") fail("kolleksiya ichi noto'g'ri");
    await shot(q, "21-collection-view");
    // Detal: sevimli, tur o'zgartirish, kolleksiya chipi
    await q.webContents.executeJavaScript(`document.querySelector('.card img').click()`);
    await wait(800);
    const did = await q.webContents.executeJavaScript(`document.querySelector('.card').dataset.id`);
    await q.webContents.executeJavaScript(`document.querySelector('.dv-fav').click()`);
    await wait(300);
    await q.webContents.executeJavaScript(`document.querySelector('.dv-cat').click()`);
    await wait(200);
    await shot(q, "22-detail-cat-menu");
    await q.webContents.executeJavaScript(`[...document.querySelectorAll('.dv-cat-menu button')].find((b) => b.textContent === 'photo').click()`);
    await wait(400);
    const dItem = lib.get(did);
    log("detail fav/cat/cols:", dItem.fav, dItem.cat, (dItem.cols || []).length);
    if (!dItem.fav) fail("sevimlilarga qo'shilmadi");
    if (dItem.cat !== "photo") fail("turni qo'lda o'zgartirib bo'lmadi");
    const colChip = await q.webContents.executeJavaScript(`[...document.querySelectorAll('.dv-chip button:first-child')].map((b) => b.textContent)`);
    if (!colChip.includes("Neptun loyihasi")) fail("detalda kolleksiya ko'rinmadi");
    await q.webContents.executeJavaScript(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);
    await wait(200);
    // Kolleksiyani o'chirish — rasmlar qolishi kerak
    const before = lib.list().length;
    lib.deleteCollection(col.id);
    if (lib.list().length !== before || lib.list().some((i) => (i.cols || []).includes(col.id))) fail("kolleksiya o'chirilganda rasmlarga ta'sir qildi");
    await wait(600);
    await q.webContents.executeJavaScript(`document.querySelector('.q-logo').click()`);
    await wait(500);

    // ================= Ko'prik: yangi endpointlar =================
    b = await bridge("GET", "/tags", "chrome-extension://abc");
    log("bridge tags:", b.body.slice(0, 120));
    if (b.status !== 200 || !JSON.parse(b.body).tags.length) fail("/tags ishlamadi");
    b = await bridge("POST", "/save", "chrome-extension://abc", { dataUrl: "data:image/png;base64," + fs.readFileSync(poster).toString("base64"), title: "x" });
    const saved = JSON.parse(b.body);
    log("bridge dup save item:", JSON.stringify(saved.item));
    if (!saved.item || saved.item.id !== pid) fail("dublikatda item qaytmadi");
    b = await bridge("POST", "/tag", "chrome-extension://abc", { id: pid, tag: "Kengaytma", on: true });
    if (!JSON.parse(b.body).item.tags.includes("kengaytma")) fail("/tag ishlamadi");
    b = await bridge("GET", "/item?id=" + pid, "chrome-extension://abc");
    if (!JSON.parse(b.body).item.analyzed) fail("/item analyzed=false");
    b = await bridge("POST", "/tag", "https://evil.example", { id: pid, tag: "x" });
    if (b.status !== 403) fail("begona sayt teg qo'sha oldi");

    // Asl sifat: Pinterest 236x havolasi → originals saqlanishi kerak
    b = await bridge("POST", "/save", "chrome-extension://abc", { url: "https://i.pinimg.com/236x/13/c9/50/13c950b62fcea227107966bc1b5df1b5.jpg", pageUrl: "https://www.pinterest.com/ideas/", title: "pin" });
    log("pinterest save:", b.status, b.body.slice(0, 160));
    const pin = lib.list().find((i) => i.title === "pin");
    if (b.status !== 200 || !pin) fail("Pinterest rasmi saqlanmadi (Referer xatosi qaytdimi?)");
    else {
      const meta = require("electron").nativeImage.createFromPath(lib.filePath(pin)).getSize();
      log("pinterest stored:", pin.size, "bytes", meta.width + "x" + meta.height);
      if (meta.width <= 236) fail("Pinterest kichik nusxasi saqlandi, original emas");
    }

    // "quti'da ko'rish" — kengaytmadan elementni ochish
    b = await bridge("POST", "/open", "chrome-extension://abc", { id: pid });
    // ochilishi va 1.2 soniyadan keyin ham o'sha element turishi kerak (yo'l-yo'lakay yozib boriladi)
    const seen = []; let focused = null; const o0 = Date.now();
    while (Date.now() - o0 < 1200) { await wait(100); focused = await q.webContents.executeJavaScript(`(document.querySelector('.dv-title') || {}).value || null`); if (seen[seen.length - 1] !== focused) seen.push(Date.now() - o0 + "ms", focused); }
    log("open from extension ->", JSON.stringify(seen));
    if (focused !== lib.get(pid).title) fail("kengaytmadan ochilgan element ko'rsatilmadi");
    await q.webContents.executeJavaScript(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);

    // ================= Kengaytma interfeysi (vizual) =================
    await extensionUiShots(poster);
  } catch (e) {
    fail("istisno: " + e.stack);
  }
  const real = errors.filter((e) => !/Autofill|DevTools/.test(e));
  fs.writeFileSync(path.join(OUT, "errors.json"), JSON.stringify(real, null, 2));
  log(real.length ? "ERRORS: " + real.length : "ALL OK");
  app.exit(0);
};
