// Ekran surati ustidan tanlash: "rang" (kattalashtirgich bilan bitta nuqta) yoki "matn" (to'rtburchak). Esc yoki o'ng tugma: bekor.
const { snip } = window.orool;
document.body.innerHTML = `<style>*{box-sizing:border-box;margin:0}html,body{height:100%;overflow:hidden;background:#000;cursor:crosshair;user-select:none;font:700 13px "Segoe UI",sans-serif;color:#fff}canvas{display:block}#k{position:fixed;inset:0;width:100vw;height:100vh}#d{position:fixed;inset:0;background:#0006}#d.on{background:none}#r{position:fixed;display:none;border-radius:4px;box-shadow:0 0 0 1.5px #fff,0 0 0 9999px #0006}#l{position:fixed;display:none;width:124px;border-radius:20px;overflow:hidden;background:#000;box-shadow:0 0 0 1px #fff4,0 12px 30px #0009;pointer-events:none;text-align:center;line-height:30px;font-variant-numeric:tabular-nums}#l canvas{width:124px;height:110px;image-rendering:pixelated}#l::after{content:"";position:absolute;left:57px;top:50px;width:10px;height:10px;box-shadow:0 0 0 1.5px #fff,0 0 0 2.5px #0008}</style><canvas id="k"></canvas><div id="d"></div><div id="r"></div><div id="l"><canvas width="13" height="11"></canvas><span></span></div>`;
const $ = (s) => document.querySelector(s);
snip.ready().then((d) => {
  if (!d) return snip.done(null);
  const k = $("#k"), g = k.getContext("2d", { willReadFrequently: true }), px = new Uint8ClampedArray(d.bits); k.width = d.w; k.height = d.h;
  for (let i = 0; i < px.length; i += 4) { const t = px[i]; px[i] = px[i + 2]; px[i + 2] = t; px[i + 3] = 255; } g.putImageData(new ImageData(px, d.w, d.h), 0, 0);
  const hex = (x, y) => { const i = (y * d.w + x) * 4; return "#" + [px[i], px[i + 1], px[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase(); }, at = (e) => [Math.min(d.w - 1, Math.floor((e.clientX * d.w) / innerWidth)), Math.min(d.h - 1, Math.floor((e.clientY * d.h) / innerHeight))];
  addEventListener("keydown", (e) => e.key === "Escape" && snip.done(null)); addEventListener("contextmenu", (e) => { e.preventDefault(); snip.done(null); });
  if (d.mode === "rang") {
    const l = $("#l"), z = $("#l canvas").getContext("2d"); $("#d").className = "on"; document.body.style.cursor = "none";
    onpointermove = (e) => { const [x, y] = at(e); l.style.display = "block"; l.style.left = Math.min(innerWidth - 134, Math.max(10, e.clientX - 62)) + "px"; l.style.top = (e.clientY < 170 ? e.clientY + 18 : e.clientY - 158) + "px"; z.fillStyle = "#000"; z.fillRect(0, 0, 13, 11); z.drawImage(k, x - 6, y - 5, 13, 11, 0, 0, 13, 11); $("#l span").textContent = hex(x, y); };
    onclick = (e) => snip.done({ color: hex(...at(e)) });
  } else {
    let s; const r = $("#r"), b = (e) => [Math.min(s[0], e.clientX), Math.min(s[1], e.clientY), Math.abs(e.clientX - s[0]), Math.abs(e.clientY - s[1])];
    onpointerdown = (e) => { if (!e.button) { s = [e.clientX, e.clientY]; $("#d").className = "on"; } };
    onpointermove = (e) => { if (!s) return; const [x, y, w, h] = b(e); r.style.cssText = `display:block;left:${x}px;top:${y}px;width:${w}px;height:${h}px`; };
    onpointerup = (e) => { if (!s) return; const [x, y, w, h] = b(e); s = null; if (w < 8 || h < 8) { r.style.display = "none"; $("#d").className = ""; return; } snip.done({ x, y, w, h }); };
  }
});
