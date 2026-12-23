// quti kengaytmasi — sahifadagi interfeys: rasm ustidagi tugma, saqlash paneli, bildirishnoma.
// Hammasi Shadow DOM ichida: sayt uslublari bizni buzmaydi, biz ham saytni buzmaymiz.
(() => {
  if (window.__qutiLoaded) return;
  window.__qutiLoaded = true;
  const MIN = 120;
  let enabled = true;
  chrome.storage.sync.get({ hover: true }, (s) => (enabled = s.hover));
  chrome.storage.onChanged.addListener((c) => { if (c.hover) enabled = c.hover.newValue; });

  // ---------- Shadow DOM ----------
  const host = document.createElement("quti-ui");
  host.style.cssText = "all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;";
  const root = host.attachShadow({ mode: "closed" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(self.__qutiCSS || "");
  root.adoptedStyleSheets = [sheet];
  const mount = () => { if (!host.isConnected) document.documentElement.appendChild(host); };

  // toopla belgisi — yelpig'ich: uchta kartochka, oldingisida ilhom yulduzi
  const BOX = '<svg viewBox="0 0 64 64" fill="currentColor"><rect x="21" y="15" width="22" height="30" rx="5.5" opacity=".45" transform="rotate(-24 32 52)"/><rect x="21" y="15" width="22" height="30" rx="5.5" opacity=".7" transform="rotate(24 32 52)"/><path fill-rule="evenodd" d="M26.5 13h11a5.5 5.5 0 0 1 5.5 5.5v19a5.5 5.5 0 0 1-5.5 5.5h-11a5.5 5.5 0 0 1-5.5-5.5v-19a5.5 5.5 0 0 1 5.5-5.5ZM32 19.5C32.9 24 34 25.1 39.5 27C34 28.9 32.9 30 32 34.5C31.1 30 30 28.9 24.5 27C30 25.1 31.1 24 32 19.5Z"/></svg>';
  const I = {
    check: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m7.5 12.3 3 3 6-6.3" stroke="#111" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    err: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 7v6M12 16.5v.5" stroke="#111" stroke-width="2.4" stroke-linecap="round"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    hash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 4 7 20M17 4l-2 16M4 9h16M3.5 15h16"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    tick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5c.5 4.6 2.9 7 7.5 7.5-4.6.5-7 2.9-7.5 7.5-.5-4.6-2.9-7-7.5-7.5 4.6-.5 7-2.9 7.5-7.5Z"/><path d="M19 15.5c.2 1.9 1.1 2.8 3 3-1.9.2-2.8 1.1-3 3-.2-1.9-1.1-2.8-3-3 1.9-.2 2.8-1.1 3-3Z" opacity=".7"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h3.6c.7 0 1.3.3 1.8.8L12.3 6h6.2A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11Z"/></svg>',
    open: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  };
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const send = (m) => new Promise((res) => {
    try { chrome.runtime.sendMessage(m, (r) => { void chrome.runtime.lastError; res(r || { ok: false, error: "Kengaytma javob bermadi \u2014 sahifani yangilang" }); }); }
    catch (_) { res({ ok: false, error: "Kengaytma yangilandi \u2014 sahifani yangilang (F5)" }); }
  });

  // ---------- Rasm ustidagi tugma ----------
  const btn = h("button", "hover-btn", BOX);
  btn.title = "toopla'ga saqlash";
  root.appendChild(btn);
  let target = null, hideT = 0;

  const bestSrc = (el) => {
    if (el.tagName === "VIDEO") return el.currentSrc || el.src || (el.querySelector("source") || {}).src || "";
    if (el.srcset) {
      const best = el.srcset.split(/,\s+(?=\S)/).map((s) => s.trim().split(/\s+/)).map(([u, w]) => [u, parseFloat(w) || 1]).sort((a, b) => b[1] - a[1])[0];
      if (best && best[0]) return new URL(best[0], location.href).href;
    }
    return el.currentSrc || el.src || "";
  };
  const place = (el) => {
    const r = el.getBoundingClientRect();
    btn.style.top = Math.max(8, r.top + 10) + "px";
    btn.style.left = Math.min(innerWidth - 46, r.right - 44) + "px";
  };
  // Pinterest/Instagram'da rasm ustida shaffof qatlam bo'ladi — kursor ostidagi barcha elementlarni tekshiramiz.
  const findMedia = (x, y) => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el === host) return "btn";
      if (el.matches && el.matches("img, video")) {
        const r = el.getBoundingClientRect();
        if (r.width >= MIN && r.height >= MIN) return el;
      }
    }
    return null;
  };
  let raf = 0;
  document.addEventListener("mousemove", (e) => {
    if (!enabled || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const el = findMedia(e.clientX, e.clientY);
      if (el === "btn") { clearTimeout(hideT); hideT = 0; return; }
      if (!el) {
        if (btn.classList.contains("show") && !hideT) hideT = setTimeout(() => { btn.classList.remove("show"); hideT = 0; }, 300);
        return;
      }
      clearTimeout(hideT); hideT = 0;
      if (el !== target || !btn.classList.contains("show")) {
        target = el;
        mount();
        btn.classList.remove("busy");
        btn.classList.add("show");
      }
      place(el);
    });
  }, { passive: true, capture: true });
  addEventListener("scroll", () => target && btn.classList.contains("show") && place(target), true);

  btn.addEventListener("click", async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!target || btn.classList.contains("busy")) return;
    const el = target;
    const src = bestSrc(el);
    const title = (el.alt || el.getAttribute("aria-label") || document.title || "").trim();
    btn.classList.add("busy");
    let payload;
    if (el.tagName === "VIDEO" && (!src || src.startsWith("blob:"))) {
      // Oqimli video (Pinterest, Instagram, X): post havolasini yuboramiz — ilova asl videoni yuklaydi.
      // Uddalay olmasa — shu kadrni rasm sifatida saqlaymiz.
      payload = { type: "quti-save", url: postUrl(el), kind: "page", title, pageUrl: location.href, fallbackRect: rectOf(el) };
    } else if (!src || src.startsWith("blob:")) payload = { type: "quti-shot", rect: rectOf(el) };
    else if (src.startsWith("data:")) payload = { type: "quti-save", dataUrl: src, title, pageUrl: location.href };
    else payload = { type: "quti-save", url: src, title, pageUrl: location.href, kind: el.tagName === "VIDEO" ? "video" : "image" };
    const preview = el.tagName === "VIDEO" ? el.poster || "" : el.currentSrc || el.src;
    panel.open({ preview, title, state: "saving" });
    const r = await send(payload);
    btn.classList.remove("busy");
    btn.classList.remove("show");
    panel.result(r);
  }, true);

  // Video qaysi postga tegishli: lentada bo'lsa — eng yaqin post havolasi, aks holda sahifaning o'zi
  const postUrl = (el) => {
    const a = el.closest('a[href*="/pin/"], a[href*="/p/"], a[href*="/reel/"], a[href*="/status/"], a[href*="/video/"], a[href*="/shots/"]');
    return a ? new URL(a.getAttribute("href"), location.href).href : location.href;
  };
  const rectOf = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, dpr: devicePixelRatio };
  };

  // ---------- Saqlash paneli (o'ng yuqorida) ----------
  const panel = (() => {
    const el = h("div", "panel");
    root.appendChild(el);
    let item = null, closeT = 0, pollT = 0, hovering = false, cols = null;
    el.addEventListener("mouseenter", () => { hovering = true; el.classList.add("hold"); });
    el.addEventListener("mouseleave", () => { hovering = false; el.classList.remove("hold"); armClose(2000); });

    function armClose(ms = 3500) {
      clearTimeout(closeT);
      el.style.setProperty("--life", ms + "ms");
      el.classList.remove("ticking"); void el.offsetWidth; el.classList.add("ticking");
      closeT = setTimeout(() => { if (!hovering) close(); }, ms);
    }
    function close() {
      clearTimeout(closeT); clearTimeout(pollT);
      el.classList.remove("show", "ticking");
    }
    function open({ preview, title, state }) {
      mount();
      item = null;
      clearTimeout(closeT); clearTimeout(pollT);
      el.innerHTML = `
        <div class="hero">${preview ? `<img src="${esc(preview)}" alt="" referrerpolicy="no-referrer">` : '<div class="ph">' + BOX + "</div>"}
          <div class="shade"></div>
          <div class="cap"><b>${esc(title || document.title)}</b><span>${esc(location.hostname.replace(/^www\./, ""))}</span></div>
        </div>
        <div class="status"><i class="st"></i><span class="msg"></span><button class="x" title="Yopish">${I.x}</button></div>
        <div class="body"></div>
        <div class="life"></div>`;
      el.querySelector(".x").onclick = close;
      setState(state);
      requestAnimationFrame(() => el.classList.add("show"));
    }
    function showNote(t) {
      const n = h("div", "note", esc(t));
      el.querySelector(".status").after(n);
    }
    function setState(state, text) {
      const st = el.querySelector(".st"), msg = el.querySelector(".msg");
      el.dataset.state = state;
      if (state === "saving") { st.innerHTML = '<span class="spin"></span>'; msg.textContent = "Saqlanmoqda\u2026"; }
      else if (state === "queued") { st.innerHTML = '<span class="spin"></span>'; msg.textContent = "Yuklanmoqda \u2014 tayyor bo'lgach toopla xabar beradi"; }
      else if (state === "ok") { st.innerHTML = I.check; msg.textContent = text || "toopla'ga saqlandi"; }
      else if (state === "dup") { st.innerHTML = I.check; msg.textContent = "Bu allaqachon toopla'da bor"; }
      else { st.innerHTML = I.err; msg.textContent = text || "Saqlanmadi"; }
    }
    async function result(r) {
      if (!el.classList.contains("show")) open({ preview: "", title: document.title, state: "saving" });
      if (!r || !r.ok) { setState("err", r && r.error ? r.error : "Saqlanmadi"); armClose(5000); return; }
      if (r.queued) { setState("queued"); armClose(4000); return; }
      setState(r.added ? "ok" : "dup");
      if (r.note) showNote(r.note);
      item = r.item;
      if (!item) { armClose(3000); return; }
      const c = await send({ type: "quti-cols" }); cols = (c && c.cols) || [];
      render();
      armClose();
      poll(0);
    }
    // AI tahlili bir necha soniyada tugaydi — takliflar paydo bo'lishini kutamiz
    function poll(n) {
      if (!item || item.analyzed) return;
      if (n > 12) { item.aiLate = true; render(); return; }
      pollT = setTimeout(async () => {
        const r = await send({ type: "quti-item", id: item.id });
        if (r && r.ok && r.item && el.classList.contains("show")) {
          const was = item.analyzed;
          item = r.item;
          if (item.analyzed !== was) render();
        }
        poll(n + 1);
      }, 1500);
    }
    function render() {
      const body = el.querySelector(".body");
      if (!body || !item) return;
      const mine = new Set(item.tags);
      const inCol = new Set(item.cols || []);
      const sug = item.suggested.filter((t) => !mine.has(t));
      const ready = item.analyzed || item.aiLate;
      body.innerHTML = `
        <div class="sec">
          <div class="sub">Kolleksiyaga qo'shing</div>
          <div class="rows">${cols.map((c) => `<button class="row ${inCol.has(c.id) ? "on" : ""}" data-c="${esc(c.id)}">${I.folder}<span>${esc(c.name)}</span><i>${I.tick}</i></button>`).join("")}</div>
          <label class="new">${I.plus}<input placeholder="Yangi kolleksiya\u2026 (Enter)" maxlength="60"></label>
        </div>
        <div class="sec ai ${ready ? "" : "wait"}">
          <div class="sh">${I.spark}<span>${item.analyzed ? (item.cat ? "AI: " + esc(item.cat) : "AI tahlil qildi") + (sug.length ? " \u00b7 teg takliflari" : "") : item.aiLate ? "AI natijasi toopla ilovasida chiqadi" : "AI tahlil qilmoqda\u2026"}</span></div>
          <div class="chips">${sug.map((t) => `<button class="chip ${mine.has(t) ? "on" : ""}" data-t="${esc(t)}">${I.plus}${esc(t)}</button>`).join("")}</div>
        </div>
        <button class="view">${I.open}<span>toopla'da ko'rish</span></button>`;
      body.querySelectorAll(".chip").forEach((b) => (b.onclick = () => toggle(b.dataset.t, true)));
      body.querySelectorAll(".row").forEach((b) => (b.onclick = () => collect(b.dataset.c, null, !inCol.has(b.dataset.c))));
      const inp = body.querySelector("input");
      inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter" && inp.value.trim()) collect(null, inp.value.trim(), true); };
      inp.onkeyup = inp.onkeypress = (e) => e.stopPropagation();
      body.querySelector(".view").onclick = () => { send({ type: "quti-open", id: item.id }); close(); };
    }
    // Kolleksiyaga qo'shish / olish yoki yangisini yaratib qo'shish
    async function collect(col, name, on) {
      const r = await send({ type: "quti-collect", id: item.id, col, name, on });
      if (r && r.ok && r.item) {
        item = { ...r.item, aiLate: item.aiLate };
        cols = r.cols || cols;
        const c = cols.find((x) => x.id === r.col);
        render();
        setState("ok", c ? (on ? `\u00ab${c.name}\u00bb ga qo'shildi` : `\u00ab${c.name}\u00bb dan olindi`) : "toopla'ga saqlandi");
        const inp = el.querySelector(".new input"); if (inp && name) inp.blur();
      } else setState("err", (r && r.error) || "Kolleksiyaga qo'shilmadi");
    }
    async function toggle(t, on) {
      const r = await send({ type: "quti-tag", id: item.id, tag: t, on });
      if (r && r.ok && r.item) {
        item = { ...r.item, aiLate: item.aiLate };
        const tl = t.toLowerCase();
        render();
        setState("ok", on ? `#${tl} qo'shildi` : `#${tl} olib tashlandi`);
      } else setState("err", (r && r.error) || "Teg saqlanmadi");
    }
    return { open, result, close };
  })();

  // ---------- Pastdagi bildirishnoma ----------
  function toast(text, kind = "ok", id) {
    mount();
    const t = h("div", "toast " + kind, `<span class="logo">${BOX}</span><span class="tx">${esc(text)}</span>${id ? '<button class="go">Ko\'rish</button>' : ""}<button class="x">${I.x}</button><i class="bar"></i>`);
    root.appendChild(t);
    const kill = () => { t.classList.remove("show"); setTimeout(() => t.remove(), 250); };
    t.querySelector(".x").onclick = kill;
    if (id) t.querySelector(".go").onclick = () => { send({ type: "quti-open", id }); kill(); };
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(kill, 3000);
  }

  // Fon skriptidan (kontekst menyu, ekran surati) keladigan xabarlar
  chrome.runtime.onMessage.addListener((m) => {
    if (m.type === "quti-toast") toast(m.text, m.kind, m.id);
    if (m.type === "quti-panel") { panel.open({ preview: m.preview || "", title: m.title, state: "saving" }); if (m.result) panel.result(m.result); }
    if (m.type === "quti-panel-result") panel.result(m.result);
  });
})();
