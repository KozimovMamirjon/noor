// Bo'sh sahifalar uchun 3D animatsiyalar: o'z shaderimiz → harakatli webp (telefonda video dekoder, kod va internet kerak emas)
// npx electron scripts/3d/render.cjs [test]
const { app, BrowserWindow } = require("electron"), fs = require("fs"), path = require("path"), sharp = require("sharp");
const OUT = path.join(__dirname, "..", "..", "mobile", "art"), test = process.argv.includes("test"), S = 1280, D = 640;
const SCENES = [["saqlangan", 60, 60], ["mashq", 26, 42], ["izlash", 48, 70]];
app.commandLine.appendSwitch("use-angle", process.env.ANGLE || "gl");
const ONLY = process.env.SCENE ? [Number(process.env.SCENE)] : [0, 1, 2];
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 400, height: 300, webPreferences: { offscreen: true, backgroundThrottling: false } });
  await w.loadURL("data:text/html,<canvas></canvas>");
  const js = (c) => w.webContents.executeJavaScript(c);
    const load = (s) => js(`(()=>{const c=document.querySelector("canvas");c.width=c.height=${S};const g=window.g=c.getContext("webgl",{premultipliedAlpha:true,preserveDrawingBuffer:true,alpha:true});if(!g)return "webgl yo'q";
    const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);const l=g.getShaderInfoLog(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw new Error(l);return x};
    try{const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,"attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));g.attachShader(p,sh(g.FRAGMENT_SHADER,${JSON.stringify("#define SCENE " + s + "\n" + fs.readFileSync(path.join(__dirname, "shader.glsl"), "utf8"))}));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))return g.getProgramInfoLog(p);g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.viewport(0,0,${S},${S});
    window.U=n=>g.getUniformLocation(p,n);g.uniform2f(U("res"),${S},${S});window.C=c;return ""}catch(e){return e.message}})()`);
  fs.mkdirSync(OUT, { recursive: true });
  for (const s of ONLY) {
    const t0 = Date.now(), err = await load(s); if (err) { console.log("XATO", s, err); app.exit(1); return; } console.log(s, "shader", Date.now() - t0, "ms");
    const [name, n, ms] = SCENES[s], pages = [];
    for (const i of test ? [0, 0.18, 0.4, 0.65].map((x) => x * n) : [...Array(n).keys()]) {
      const url = await js(`g.uniform1f(U("t"),${i / n});g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.SCISSOR_TEST);for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.scissor(x*${S / 4},y*${S / 4},${S / 4},${S / 4});g.drawArrays(g.TRIANGLES,0,3);g.finish()}g.disable(g.SCISSOR_TEST);C.toDataURL("image/png")`);
      pages.push(await sharp(Buffer.from(url.split(",")[1], "base64")).resize(D, D, { kernel: "lanczos3" }).ensureAlpha().raw().toBuffer());
    }
    if (test) { const T = process.env.TOUT; const im = await Promise.all(pages.map((b) => sharp(b, { raw: { width: D, height: D, channels: 4 } }).png().toBuffer())); await sharp({ create: { width: D * 4, height: D, channels: 4, background: s === 1 ? "#e6e2f4" : "#dcd9f7" } }).composite(im.map((input, k) => ({ input, left: k * D, top: 0 }))).png().toFile(path.join(T, "3d-" + s + ".png")); continue; }
    const f = path.join(OUT, name + ".webp");
    await sharp(Buffer.concat(pages), { raw: { width: D, height: D * pages.length, channels: 4, pageHeight: D } }).webp({ quality: 72, alphaQuality: 80, effort: 5, loop: 0, delay: pages.map(() => ms) }).toFile(f);
    await sharp(pages[0], { raw: { width: D, height: D, channels: 4 } }).webp({ quality: 80 }).toFile(path.join(OUT, name + "-0.webp"));
    console.log(name, n, "kadr", (fs.statSync(f).size / 1024).toFixed(0), "KB", JSON.stringify(await sharp(f).metadata().then((m) => [m.width, m.pageHeight, m.pages])));
  }
  app.exit(0);
});
