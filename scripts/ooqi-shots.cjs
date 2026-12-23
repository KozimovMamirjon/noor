// ooqi vizual sinovi: oynani ochadi, so'zlarni qidiradi, skrinshot oladi.
// Ishga tushirish: node scripts/run-ooqi-shots.cjs  (natija: test-output/ooqi-*.png)
const fs = require("fs");
const path = require("path");
const OUT = path.join(__dirname, "..", "test-output");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = async ({ app, windows, openApp }) => {
  fs.mkdirSync(OUT, { recursive: true });
  const errors = [];
  try {
    const w = openApp("ooqi");
    w.setSize(1180, 860);
    w.webContents.on("console-message", (_e, level, msg) => { if (level >= 2) errors.push(msg); });
    if (w.webContents.isLoading()) await new Promise((r) => w.webContents.once("did-finish-load", r));
    w.webContents.setBackgroundThrottling(false);
    await wait(900);
    const js = (code) => w.webContents.executeJavaScript(code);
    const shot = async (name, scroll = 0) => {
      if (scroll) await js(`document.querySelector('.oq-main').scrollTop=${scroll}`);
      await wait(350);
      w.webContents.invalidate();
      const img = await w.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, "ooqi-" + name + ".png"), img.toPNG());
    };
    const type = async (text) => {
      await js(`(()=>{const i=document.querySelector('.oq-search input');i.focus();const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(i,${JSON.stringify(text)});i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
      await wait(400);
    };
    const enter = async () => { await js(`document.querySelector('.oq-search input').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))`); await wait(700); };
    const steps = (process.env.OOQI_STEPS || "home,sug:beau,run,run@900,went,happy,olma,kitob,ru:книга,miss:ubiquitus,night:decision").split(",");
    let n = 0;
    for (const st of steps) {
      n++;
      const tag = String(n).padStart(2, "0");
      if (st === "home") { await shot(tag + "-home"); continue; }
      if (st.startsWith("sug:")) { await type(st.slice(4)); await shot(tag + "-suggest"); continue; }
      if (st.startsWith("ru:")) { await js(`[...document.querySelectorAll('.oq-pair button')][1].click()`); await wait(300); await type(st.slice(3)); await enter(); await shot(tag + "-ru-" + st.slice(3)); await js(`[...document.querySelectorAll('.oq-pair button')][0].click()`); await wait(300); continue; }
      if (st.startsWith("miss:")) { await type(st.slice(5)); await enter(); await shot(tag + "-miss"); continue; }
      if (st.startsWith("night:")) { await js(`document.querySelectorAll('.oq-actions .oq-ib')[1].click()`); await type(st.slice(6)); await enter(); await shot(tag + "-night"); continue; }
      const [word, sc] = st.split("@");
      await type(word); await enter();
      await shot(tag + "-" + word + (sc ? "-scroll" : ""), sc ? +sc : 0);
    }
  } catch (e) { errors.push("XATO: " + e.stack); }
  fs.writeFileSync(path.join(OUT, "ooqi-errors.json"), JSON.stringify(errors, null, 1));
  console.log("ooqi shots done, errors:", errors.length);
  app.exit(0);
};
