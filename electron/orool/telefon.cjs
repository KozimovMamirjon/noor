// Telefondan fayl olish: QR ochiq turgan paytdagina ishlaydigan kichik server. Manzildagi maxfiy kalitsiz hech narsa bermaydi.
const http = require("http"), os = require("os"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const CHEK = 2e9; // bitta fayl uchun

function manzil() {
  const all = Object.entries(os.networkInterfaces()).flatMap(([n, a]) => a.filter((x) => x.family === "IPv4" && !x.internal).map((x) => ({ n, a: x.address })));
  const uy = all.filter((x) => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.a));
  return (uy.find((x) => /wi-?fi|wlan|беспровод/i.test(x.n)) || uy.find((x) => !/virtual|vethernet|vmware|vpn|tap|tun/i.test(x.n)) || uy[0] || {}).a;
}
const sahifa = `<!doctype html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>orool</title>
<style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#000;color:#fff;font:17px/1.4 -apple-system,system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
label{background:#fff;color:#000;font-weight:600;border-radius:30px;padding:17px 34px}input{display:none}p{margin:0;color:#ebebf599;max-width:300px}</style>
<label>Rasm yoki fayl tanlash<input type="file" multiple></label><p id="p">Tanlaganlaringiz kompyuterdagi orolchaga tushadi.</p>
<script>const p=document.getElementById("p");document.querySelector("input").onchange=async e=>{const f=[...e.target.files];let n=0;for(const x of f){p.textContent=(n+1)+" / "+f.length+" yuborilyapti";try{const r=await fetch(location.pathname,{method:"POST",headers:{"x-nom":encodeURIComponent(x.name)},body:x});if(!r.ok)throw 0;n++}catch(_){p.textContent="Yuborilmadi. Kompyuterda QR hali ochiqmi?";return}}p.textContent=n+" ta fayl kompyuterga tushdi";e.target.value=""}</script></html>`;

// onFile(yo'l) har fayl to'liq tushganda chaqiriladi
function telefonOch({ dir, onFile }) {
  const ip = process.env.OROOL_IP || manzil();
  if (!ip) return Promise.reject(new Error("Wi-Fi topilmadi"));
  const kalit = "/" + crypto.randomBytes(4).toString("hex");
  const srv = http.createServer((q, r) => {
    if (q.url !== kalit) { r.writeHead(404); return r.end(); }
    if (q.method === "GET") { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }); return r.end(sahifa); }
    if (q.method !== "POST") { r.writeHead(405); return r.end(); }
    let nom = "rasm";
    try { nom = decodeURIComponent(q.headers["x-nom"] || nom); } catch {}
    nom = path.basename(nom.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")).replace(/^\.+/, "").slice(-120) || "rasm";
    fs.mkdirSync(dir, { recursive: true });
    const f = bosh(path.join(dir, nom)), tmp = f + ".part", out = fs.createWriteStream(tmp);
    let hajm = 0, tamom = false;
    const yiq = () => { if (tamom) return; tamom = true; out.destroy(); fs.rm(tmp, { force: true }, () => {}); try { r.writeHead(500); r.end(); } catch {} };
    q.on("data", (d) => { if ((hajm += d.length) > CHEK) { yiq(); q.destroy(); } });
    q.on("aborted", yiq); q.on("error", yiq); out.on("error", yiq);
    out.on("finish", () => { if (tamom) return; tamom = true; fs.rename(tmp, f, (e) => { if (e) { r.writeHead(500); return r.end(); } r.writeHead(200); r.end("ok"); onFile(f); }); });
    q.pipe(out);
  });
  return new Promise((ok, no) => { srv.once("error", no); srv.listen(0, ip, () => ok({ url: `http://${ip}:${srv.address().port}${kalit}`, close: () => { srv.close(); srv.closeAllConnections(); } })); });
}
// Shu nomli fayl bo'lsa: "nom (2).jpg"
function bosh(f) {
  const { dir, name, ext } = path.parse(f); let i = 2, p = f;
  while (fs.existsSync(p) || fs.existsSync(p + ".part")) p = path.join(dir, `${name} (${i++})${ext}`);
  return p;
}
module.exports = { telefonOch, bosh, manzil };
