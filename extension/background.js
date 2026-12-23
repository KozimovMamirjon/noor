// quti kengaytmasi — fon skripti: kontekst menyu va quti ilovasi bilan aloqa.
const API = "http://127.0.0.1:47321";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "quti-media", title: "toopla'ga saqlash", contexts: ["image", "video"] });
    chrome.contextMenus.create({ id: "quti-link", title: "Havolani toopla'ga saqlash", contexts: ["link"] });
    chrome.contextMenus.create({ id: "quti-page", title: "Sahifa rasmini toopla'ga saqlash", contexts: ["page"] });
    chrome.contextMenus.create({ id: "quti-shot", title: "Ekran ko'rinishini toopla'ga saqlash", contexts: ["page", "image", "video", "link"] });
  });
});

const OFFLINE = "noor ilovasi yopiq \u2014 avval uni oching";
const isOffline = (e) => /Failed to fetch|NetworkError|ERR_CONNECTION/i.test(String(e));

async function api(path, body) {
  const r = await fetch(API + path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  let j;
  try { j = await r.json(); } catch (_) { j = { ok: false, error: "Ilova " + r.status + " javob qaytardi" }; }
  return j;
}

// Rasmni brauzerning o'zi (sayt cookie'lari bilan) yuklab, ilovaga bayt sifatida yuboradi.
async function fetchAsDataUrl(url, referrer) {
  const r = await fetch(url, { credentials: "include", referrer: referrer || undefined });
  if (!r.ok) throw new Error("Sayt " + r.status + " javob qaytardi");
  const blob = await r.blob();
  if (!/^(image|video)\//.test(blob.type)) throw new Error("Bu rasm yoki video emas");
  if (blob.size > 55 * 1024 * 1024) throw new Error("Fayl juda katta (55 MB dan ortiq)");
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return `data:${blob.type};base64,${btoa(bin)}`;
}

async function save(payload) {
  try {
    let j = await api("/save", payload);
    // Ilova yuklay olmadi (login talab qiladigan sayt va h.k.) — brauzer orqali urinib ko'ramiz
    if (!j.ok && payload.url && payload.kind !== "page") {
      try {
        const dataUrl = await fetchAsDataUrl(payload.url, payload.pageUrl);
        j = await api("/save", { ...payload, url: undefined, dataUrl });
      } catch (e2) {
        if (!j.error) j.error = e2.message;
      }
    }
    return j;
  } catch (e) {
    return { ok: false, error: isOffline(e) ? OFFLINE : "Xato: " + e.message };
  }
}

const tell = (tabId, msg) => tabId != null && chrome.tabs.sendMessage(tabId, msg).catch(() => {});

async function screenshot(tab, rect) {
  let dataUrl;
  try { dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" }); }
  catch (e) { return { ok: false, error: "Bu sahifani suratga olib bo'lmaydi" }; }
  if (rect && rect.w > 20 && rect.h > 20) dataUrl = await crop(dataUrl, rect).catch(() => dataUrl);
  return save({ dataUrl, title: tab.title, pageUrl: tab.url });
}

// Video (blob:) uchun — faqat o'sha element joyini qirqib olamiz
async function crop(dataUrl, { x, y, w, h, dpr = 1 }) {
  const bmp = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const sx = Math.max(0, x * dpr), sy = Math.max(0, y * dpr);
  const sw = Math.min(bmp.width - sx, w * dpr), sh = Math.min(bmp.height - sy, h * dpr);
  const c = new OffscreenCanvas(Math.round(sw), Math.round(sh));
  c.getContext("2d").drawImage(bmp, sx, sy, sw, sh, 0, 0, sw, sh);
  const blob = await c.convertToBlob({ type: "image/png" });
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return "data:image/png;base64," + btoa(bin);
}

// Kontekst menyu: sahifada panel ochiladi, natija o'sha yerda ko'rinadi
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab) return;
  const base = { pageUrl: info.pageUrl || tab.url, title: tab.title };
  let job, preview = "";
  if (info.menuItemId === "quti-media" && info.srcUrl) {
    preview = info.mediaType === "image" ? info.srcUrl : "";
    if (info.srcUrl.startsWith("blob:")) job = () => screenshot(tab);
    else if (info.srcUrl.startsWith("data:")) job = () => save({ ...base, dataUrl: info.srcUrl });
    else job = () => save({ ...base, url: info.srcUrl, kind: info.mediaType });
  } else if (info.menuItemId === "quti-link" && info.linkUrl) job = () => save({ ...base, url: info.linkUrl, pageUrl: info.linkUrl, kind: "page" });
  else if (info.menuItemId === "quti-page") job = () => save({ ...base, url: tab.url, kind: "page" });
  else if (info.menuItemId === "quti-shot") job = () => screenshot(tab);
  if (!job) return;
  tell(tab.id, { type: "quti-panel", preview, title: tab.title });
  const result = await job();
  tell(tab.id, { type: "quti-panel-result", result });
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const done = (p) => { p.then(reply, (e) => reply({ ok: false, error: isOffline(e) ? OFFLINE : String(e.message || e) })); return true; };
  switch (msg.type) {
    case "quti-save":
      // fallbackRect ham ilovaga boradi: u "video kerak edi" degani
      return done(save({ url: msg.url, dataUrl: msg.dataUrl, kind: msg.kind, fallbackRect: msg.fallbackRect, title: msg.title || sender.tab?.title, pageUrl: msg.pageUrl || sender.tab?.url })
        .then(async (r) => {
          // Video yuklanmadi — hech bo'lmasa kadrni saqlaymiz va sababini aytamiz
          if (r.ok || !msg.fallbackRect || !sender.tab || /yopiq/.test(r.error || "")) return r;
          const shot = await screenshot(sender.tab, msg.fallbackRect);
          return shot.ok ? { ...shot, note: "Video yuklanmadi, shu kadr rasm sifatida saqlandi. " + (r.error || "") } : r;
        }));
    case "quti-shot": {
      const p = sender.tab ? Promise.resolve([sender.tab]) : chrome.tabs.query({ active: true, lastFocusedWindow: true });
      return done(p.then(([tab]) => (tab ? screenshot(tab, msg.rect) : { ok: false, error: "Faol tab topilmadi" })));
    }
    case "quti-ping": return done(api("/ping"));
    case "quti-tags": return done(api("/tags"));
    case "quti-cols": return done(api("/cols"));
    case "quti-collect": return done(api("/collect", { id: msg.id, col: msg.col, name: msg.name, on: msg.on }));
    case "quti-item": return done(api("/item?id=" + encodeURIComponent(msg.id)));
    case "quti-tag": return done(api("/tag", { id: msg.id, tag: msg.tag, on: msg.on }));
    case "quti-open": return done(api("/open", { id: msg.id || null }));
    case "quti-page": return done(save({ url: msg.url, title: msg.title, pageUrl: msg.url, kind: "page" }));
  }
});
