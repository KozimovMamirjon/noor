// Claude Code ruxsat yoki savol so'rasa, orolchada javob berish. Claude'ning rasmiy "hook" usuli: u so'rovni shu manzilga yuboradi va javobni kutadi.
// Hech narsaga o'zi ruxsat bermaydi: javob faqat odam tugmani bossa ketadi. Bosilmasa bo'sh javob qaytadi va Claude o'zi so'rayveradi.
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto");
const PORT = +process.env.OROOL_CLAUDE_PORT || 41794, URL_ = `http://127.0.0.1:${PORT}/orool`, KUT = 110, KUT2 = 60; // soniya: ruxsat va savol; javob oxiridagi savol
const HODISA = { PermissionRequest: KUT + 10, Stop: KUT2 + 10 };
const fayl = () => process.env.OROOL_CLAUDE || path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude"), "settings.json");
const meniki = (g) => (g.hooks || []).some((h) => h.url === URL_);

function oqi() {
  let s; try { s = fs.readFileSync(fayl(), "utf8"); } catch (e) { if (e.code === "ENOENT") return {}; throw e; }
  return JSON.parse(s.replace(/^\uFEFF/, "") || "{}"); // buzuq bo'lsa xato beradi: ustidan yozib yubormaymiz
}
const bor = () => fs.existsSync(path.dirname(fayl()));
const ulangan = () => { try { const h = oqi().hooks || {}; return Object.keys(HODISA).every((k) => (h[k] || []).some(meniki)); } catch { return false; } };
// Boshqa yozuvlarga tegilmaydi, faqat o'zimizniki qo'shiladi yoki olinadi
function ula(on, token) {
  const d = oqi(), h = { ...(d.hooks || {}) };
  for (const k in HODISA) {
    const l = (h[k] || []).filter((g) => !meniki(g)); if (on) l.push({ hooks: [{ type: "http", url: URL_, timeout: HODISA[k], headers: { "X-Noor-Token": token } }] });
    if (l.length) h[k] = l; else delete h[k];
  }
  if (Object.keys(h).length) d.hooks = h; else delete d.hooks;
  let f = fayl(); try { f = fs.realpathSync(f); } catch {}
  fs.writeFileSync(f + ".noor.tmp", JSON.stringify(d, null, 2) + "\n"); fs.renameSync(f + ".noor.tmp", f);
}

// Ko'rinmas va yo'nalishni teskari qiladigan belgilar buyruqni boshqacha ko'rsatib qo'ymasin
const toza = (s) => String(s ?? "").replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "\ufffd").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, (c) => (c === "\r" ? "" : "\ufffd"));
function tushun(j) {
  const i = j.tool_input || {}, n = String(j.tool_name || ""), m = n.match(/^mcp__(.+?)__(.+)$/); let nima = n, text;
  if (typeof i.command === "string") { nima = "Buyruq"; text = i.command; }
  else if (/^(Edit|Write|NotebookEdit)$/.test(n)) { nima = "Faylni o‘zgartirish"; text = [i.file_path || i.notebook_path, i.old_string && "- " + i.old_string, (i.new_string ?? i.content ?? i.new_source) != null && "+ " + (i.new_string ?? i.content ?? i.new_source)].filter(Boolean).join("\n"); }
  else if (n === "WebFetch") { nima = "Sahifani ochish"; text = i.url; }
  else { if (m) nima = m[2].replace(/_/g, " ") + " (" + m[1].replace(/_/g, " ") + ")"; text = JSON.stringify(i, null, 1); }
  text = toza(text).trim(); const uzun = text.length > 6000;
  return { nima: toza(nima).slice(0, 80), text: uzun ? text.slice(0, 6000) + "\n…" : text, uzun, izoh: toza(i.description).slice(0, 200), loyiha: toza(path.basename(String(j.cwd || ""))).slice(0, 60) };
}

// ---- chatlar: Claude dasturi har chatning yozuvini shu papkada saqlaydi. Faqat raqami va nomi o'qiladi ----
const PAPKA = () => process.env.OROOL_CHATLAR || path.join(process.env.LOCALAPPDATA || "", "Claude-Data", "claude_pzs8sxrjxfjjc");
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
function chat(id) { // "local_…" yoki Claude Code raqami → { id: "local_…", nom }; terminaldagi chat bo'lsa null
  const k = String(id || "").replace(/^local_/, ""), loc = k !== id; if (!UUID.test(k)) return null;
  try {
    const l = fs.readdirSync(path.join(PAPKA(), "claude-code-sessions"), { recursive: true }).filter((f) => (loc ? f.endsWith(id + ".json") : /local_[^\\/]+\.json$/.test(f)));
    for (const f of l) { const t = fs.readFileSync(path.join(PAPKA(), "claude-code-sessions", f), "utf8"); if (!loc && !t.includes(k)) continue; const j = JSON.parse(t); if ((loc || j.cliSessionId === k) && UUID.test(j.cliSessionId)) return { id: path.basename(f, ".json"), nom: toza(j.title).slice(0, 80) }; }
  } catch {}
  return null;
}
// ---- javob "A yoki B?" deb tugasa, tugmalar shu savolning o'zidan olinadi. Aniq bo'lmasa null: taxmin qilib tugma chiqarmaymiz ----
const YOKI = /\s+(?:yoki|or|или)\s+/i, QAYSI = /\b(qaysi|which)\b|как(ой|ую|ое|ие)/i;
// "qo'yaymi" → "qo'y", "boshlaymi" → "boshla"
const fel = (w) => { const m = /^(.+)ay(?:mi)?$/i.exec(w); return !m ? null : (/l$/i.test(m[1]) && !/^(qil|ol|qol|kel|sol|bo.?l)$/i.test(m[1])) || /^(qar|so.?r|sin|yas|o.?yn)$/i.test(m[1]) ? m[1] + "a" : m[1]; };
const katta = (t) => t.charAt(0).toUpperCase() + t.slice(1);
function tanlov(msg) {
  const l = String(msg || "").trim().split("\n").map((x) => x.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*|`/g, "").trim()).filter(Boolean), oxir = (l.at(-1) || "").replace(/^([-*>#]|\d[.)])+\s+/, "");
  if (!/\?[\s)»”"]*$/.test(oxir)) return null;
  const q = oxir.replace(/[\s)»”"]+$/, "").split(/(?<=[.!?])\s+/).at(-1).slice(0, -1).trim(), i = q.lastIndexOf(": "), dum = i < 0 ? q : q.slice(i + 2);
  const mos = (o) => (o.length > 1 && o.length < 5 && new Set(o).size === o.length && o.every((x) => x && x.length <= 42) ? { savol: toza(oxir).slice(0, 700), opts: o.map((x) => ({ l: toza(katta(x)), d: "" })) } : null);
  if (YOKI.test(dum)) {
    let o = dum.split(YOKI).flatMap((x) => x.split(/\s*,\s*/)).map((x) => x.replace(/^(yoki|or|или)\s+/i, "").trim()).filter(Boolean);
    if (i < 0 && dum.includes(",") && o.slice(0, -1).some((x) => x.split(" ").length > 3)) return null; // vergul ro'yxat emas, gap bo'lagi
    let f = i < 0 ? null : fel(q.slice(0, i).split(" ").at(-1)); o = o.map((x) => { const w = x.split(" "), v = fel(w.at(-1)); if (!v) return x; f = v; return [...w.slice(0, -1), v].join(" "); });
    return mos(o.map((x) => (f && /(ni|ga|da|dan)$/i.test(x) ? x + " " + f : x)));
  }
  if (QAYSI.test(q)) { const o = []; for (const x of l.slice(0, -1)) { const m = /^(?:#+\s*|[-*]\s+)*(\d)[.)]\s+(.+?)(?:\s*[:(–—].*|\.)?$/.exec(x); if (m && +m[1] === o.length + 1) o.push(m[2]); else if (m && m[1] === "1") o.splice(0, 9, m[2]); } return mos(o); }
  return /mi$/i.test(q) || /^(want me to|should i|shall i|do you want|would you like|can i|may i|ok(ay)? to)\b/i.test(q) || /\sли(\s|$)/i.test(q) ? mos(["Ha", "Yo‘q"]) : null;
}
// Claude'ning savol vositasi: variantlar tayyor keladi
function savollar(i) {
  const l = i && i.questions; if (!Array.isArray(l) || !l.length || l.length > 4) return null;
  const o = l.map((q) => ({ savol: toza(q.question).slice(0, 700), multi: !!q.multiSelect, opts: (Array.isArray(q.options) ? q.options : []).slice(0, 6).map((x) => ({ l: toza(x.label).slice(0, 80), d: toza(x.description).slice(0, 220) })) }));
  return o.every((q) => q.savol && q.opts.length > 1) ? o : null;
}

class Claude {
  // yashirin(): orolcha hozir ko'rinmayaptimi; oldda(): odam hozir Claude oynasidami; sora(x): kartani ko'rsat; tugadi(id): boshqa joyda javob berildi
  constructor(o) { Object.assign(this, o); this.kut = new Map(); this.n = 0; }
  och() {
    if (this.srv) return;
    const s = this.srv = http.createServer((q, r) => {
      const t = Buffer.from(String(q.headers["x-noor-token"] || "")), k = Buffer.from(this.token() || "-");
      if (q.method !== "POST" || q.url !== "/orool" || q.headers.origin || t.length !== k.length || !crypto.timingSafeEqual(t, k)) { r.writeHead(404); return r.end(); }
      let b = [], z = 0; q.on("data", (d) => { z += d.length; z > 4e6 ? q.destroy() : b.push(d); });
      q.on("end", () => {
        let j; try { j = JSON.parse(Buffer.concat(b).toString("utf8")); } catch { r.writeHead(400); return r.end(); }
        const bosh = () => { r.writeHead(200); r.end(); }, tugash = j.hook_event_name === "Stop", c = chat(j.session_id), i = j.tool_input; let x;
        if (this.yashirin()) return bosh();
        if (tugash) { // Claude oynasi ochiq bo'lsa yoki chat terminalda bo'lsa, javobi kutib turilmaydi
          const t = c && !this.oldda() && tanlov(j.last_assistant_message); if (!t) return bosh(); x = { savollar: [t] };
        } else if (j.hook_event_name !== "PermissionRequest" || j.tool_name === "ExitPlanMode") return bosh(); // rejani Claude'ning o'zida o'qish kerak
        else if (j.tool_name === "AskUserQuestion") { const l = savollar(i); if (!l) return bosh(); x = { savollar: l }; }
        else x = tushun(j);
        const id = ++this.n; this.kut.set(id, { r, i, tugash, savollar: x.savollar, t: setTimeout(() => this.javob(id, null), (tugash ? KUT2 : KUT) * 1000) });
        r.on("close", () => this.kut.has(id) && this.olib(id)); this.sora({ id, ...x, loyiha: c ? c.nom : toza(path.basename(String(j.cwd || ""))).slice(0, 60), sid: c ? c.id : null });
      });
    });
    s.on("error", (e) => { console.error("[orool] claude:", e.message); this.srv = null; }); s.listen(PORT, "127.0.0.1");
  }
  olib(id) { const k = this.kut.get(id); clearTimeout(k.t); this.kut.delete(id); this.tugadi(id); return k; }
  // ruxsat: true | false. Savol: har biriga tanlangan variant raqamlari [[0], [1, 2]]. null: qaror yo'q, Claude o'zi so'rayveradi
  javob(id, v) {
    if (!this.kut.has(id)) return false; const { r, i, tugash, savollar: l } = this.olib(id); let o = "";
    const son = l && Array.isArray(v) && l.map((q, n) => [].concat(v[n] ?? []).map((k) => q.opts[k]).filter(Boolean).map((x) => x.l).join(", "));
    if (tugash) { if (son && son[0]) o = { decision: "block", reason: `Foydalanuvchi savolingizga orool orolchasidagi tugmani bosib javob berdi.\nSavol: ${l[0].savol}\nJavob: ${son[0]}\nShu javob bo'yicha davom eting.` }; }
    else if (l) { if (son && son.every(Boolean)) o = { decision: { behavior: "allow", updatedInput: { ...i, answers: Object.fromEntries(i.questions.map((q, n) => [q.question, son[n]])) } } }; }
    else if (v !== null) o = { decision: v === true ? { behavior: "allow" } : { behavior: "deny", message: "Foydalanuvchi orool'da rad etdi." } };
    r.writeHead(200, { "Content-Type": "application/json" }); r.end(!o ? "" : JSON.stringify(tugash ? o : { hookSpecificOutput: { hookEventName: "PermissionRequest", ...o } })); return true;
  }
  qoyvor() { for (const [id, k] of [...this.kut]) if (k.tugash) this.javob(id, null); } // odam Claude'ga o'tdi: javobini o'sha yerda yozadi
  hammasi() { for (const id of [...this.kut.keys()]) this.javob(id, null); }
  yop() { this.hammasi(); if (this.srv) { this.srv.close(); this.srv.closeAllConnections(); this.srv = null; } }
}
module.exports = { Claude, tanlov, chat, bor, ulangan, ula, yangiToken: () => crypto.randomBytes(24).toString("hex") };
