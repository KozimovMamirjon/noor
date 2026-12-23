// Telefon ko'rinishi sinovi (Galaxy A7 2018 o'lchami: 412×822). Ishga tushirish:
//   npx vite build -c vite.mobile.config.mjs && npx electron scripts/mobile/shots.cjs
const { app, BrowserWindow } = require("electron");
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", ".."), OUT = path.join(ROOT, "test-output");
process.env.OOQI_DB ||= path.join(ROOT, "lugat-data", "ooqi.db");
app.setPath("userData", fs.mkdtempSync(path.join(require("os").tmpdir(), "ooqi-m-")));
app.commandLine.appendSwitch("force-device-scale-factor", "1.2");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const errors = [];
  const w = new BrowserWindow({ width: 412, height: 822, useContentSize: true, frame: false, show: false, webPreferences: { preload: path.join(__dirname, "shots-preload.cjs"), sandbox: false, backgroundThrottling: false } });
  w.webContents.on("console-message", (e) => { if (e.level === "error" || e.level === "warning") errors.push(e.message); });
  if (process.env.SLOW) { w.webContents.debugger.attach(); await w.loadURL("about:blank"); await w.webContents.debugger.sendCommand("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW }); }
  const js = (c) => w.webContents.executeJavaScript(c);
  let n = 0;
  const shot = async (name) => { await wait(350); await w.webContents.capturePage(); w.webContents.invalidate(); await wait(120); const img = await w.webContents.capturePage(); fs.writeFileSync(path.join(OUT, `m-${String(++n).padStart(2, "0")}-${name}.png`), img.toPNG()); };
  // telefonda chiqib ketgan (o'ngga toshgan) va barmoq uchun kichik elementlarni topadi
  const audit = (name) => js(`(()=>{const o=[];for(const e of document.querySelectorAll('.oq *')){const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;let p=e.parentElement,sc=false;while(p){if(/auto|scroll|hidden/.test(getComputedStyle(p).overflowX)&&!p.matches('.ph-main')){sc=true;break}p=p.parentElement}if(!sc&&r.right>413)o.push('toshgan '+e.className);if(e.tagName==='BUTTON'&&(r.height<34||r.width<34))o.push('kichik '+e.className+' '+Math.round(r.width)+'x'+Math.round(r.height));}return [...new Set(o)].slice(0,8)})()`).then((a) => a.length && console.log("  !", name, a.join(" | ")));
  const type = async (t) => {
    if (!(await js("!!document.querySelector('.ph-find')"))) { await js("(document.querySelector('.ph-nav [aria-label=\"Yangi qidiruv\"]')||document.querySelectorAll('.ph-tabs button')[0]).click()"); await wait(150); await js("document.querySelector('.ph-search input').focus()"); await wait(150); }
    await js(`(()=>{const i=document.querySelector('.ph-search input');const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(i,${JSON.stringify(t)});i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  };
  const stat = async (name) => { const r = await js("DroidTest.take()"); console.log(name.padEnd(18), `so'rov ${r.n}, ${r.ms} ms, ${r.kb} KB`, r.spoken.join(" ")); };
  try {
    await w.loadFile(path.join(ROOT, "android", "assets", "www", "index.html"));
    await wait(900);
    for (const st of (process.env.STEPS || "home,sug:beau,think,think@700,think@1700,go,went,olma,ru:книга,miss:ubiquitus,save,saved,back,night:decision,kb:hap").split(",")) {
      const [k, v] = st.split(":");
      if (k === "home") await js("document.querySelector('.ph-tabs button').click()");
      else if (k === "sug") { await type(v); await wait(400); }
      else if (k === "edit") await js("document.querySelector('.ph-large .ph-text').click()");
      else if (k === "saved") await js("document.querySelectorAll('.ph-tabs button')[1].click()");
      else if (k === "train") await js("document.querySelectorAll('.ph-tabs button')[2].click()");
      else if (k === "save") { await js("document.querySelector('.ph-nav [aria-pressed]').click()"); continue; }
      else if (k === "back") console.log("orqaga:", await js("window.ooqiBack()"));
      else if (k === "say") { await js("document.querySelector('.ph-say').click()"); }
      else if (k === "kb") { w.setContentSize(412, 500); await wait(300); await type(v); await wait(400); }
      else if (k === "jump") { await js(`[...document.querySelectorAll(".ph-jump button")][${v}].click()`); await wait(900); console.log("  bo'lim:", await js("document.querySelector('.ph-jump .on').textContent+' | shisha: '+!document.querySelector('.ph-solid')")); }
      else if (k === "narrow") { w.setContentSize(+v, 640); await wait(300); }
      else if (k.includes("@")) await js(`document.querySelector('.ph-main').scrollTop=${k.split("@")[1]}`);
      else {
        if (k === "ru") { await type(""); await js("document.querySelectorAll('.ph-seg button')[1].click()"); }
        if (k === "en") { await type(""); await js("document.querySelectorAll('.ph-seg button')[0].click()"); }
        if (k === "night") { await js("document.querySelectorAll('.ph-tabs button')[0].click()"); await wait(150); await js("document.querySelector('.ph-large .ph-ib').click()"); }
        await type(v || k); await wait(300); await js("DroidTest.take()");
        await js(`document.querySelector('.ph-search input').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))`);
        await wait(700);
      }
      await stat(st); await audit(st);
      await shot(st.replace(/[^\wа-я-]+/gi, "_"));
    }
  } catch (e) { errors.push("XATO: " + e.stack); }
  console.log("xatolar:", JSON.stringify(errors));
  app.exit(0);
});
