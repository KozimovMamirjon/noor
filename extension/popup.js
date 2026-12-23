const $ = (id) => document.getElementById(id);
const status = $("status");
const send = (m) => new Promise((r) => chrome.runtime.sendMessage(m, (x) => { void chrome.runtime.lastError; r(x || { ok: false }); }));

send({ type: "quti-ping" }).then((r) => {
  if (r && r.ok) { status.lastChild.textContent = `Ulangan · ${r.items} ta element`; status.className = "on"; }
  else { status.lastChild.textContent = "noor ilovasi yopiq"; status.className = "off"; $("shot").disabled = $("page").disabled = true; $("msg").textContent = "Saqlash uchun kompyuterda noor ilovasini oching"; }
});

const run = async (btn, fn) => {
  const t = btn.querySelector("small"), label = t.textContent;
  btn.disabled = true; t.textContent = "Saqlanmoqda…";
  const r = await fn();
  const ok = r && r.ok;
  btn.classList.add(ok ? "ok" : "err");
  t.textContent = ok ? (r.queued ? "Yuklanmoqda — tayyor bo'lgach xabar beriladi" : r.added ? "toopla'ga saqlandi ✓" : "Bu allaqachon toopla'da bor") : (r && r.error) || "Saqlanmadi";
  setTimeout(() => { t.textContent = label; btn.disabled = false; btn.classList.remove("ok", "err"); }, 2200);
};
$("shot").onclick = () => run($("shot"), () => send({ type: "quti-shot" }));
$("page").onclick = () => run($("page"), async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return send({ type: "quti-page", url: tab.url, title: tab.title });
});
$("open").onclick = () => send({ type: "quti-open" }).then(() => window.close());
chrome.storage.sync.get({ hover: true }, (s) => ($("hover").checked = s.hover));
$("hover").onchange = (e) => chrome.storage.sync.set({ hover: e.target.checked });
