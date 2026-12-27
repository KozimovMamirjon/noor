// O'rnatilgan (yig'ilgan) ilova ichida ishlaydigan qisqa sinov: hub, ooqi, toopla, AI.
// scripts/run-packed-smoke.cjs orqali ishga tushadi.
const fs = require("fs");
const path = require("path");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = async ({ app, windows, openApp }) => {
  const log = [], t0 = Date.now();
  const check = (name, ok, extra = "") => { log.push((ok ? "ok   " : "XATO ") + ((Date.now() - t0) / 1000).toFixed(1) + "s " + name + (extra ? " — " + extra : "")); fs.writeFileSync(process.env.NOOR_SMOKE_OUT, log.join("\n") + "\n"); };
  const js = async (w, code) => {
    if (w.webContents.isLoading()) await new Promise((r) => w.webContents.once("did-finish-load", r));
    return w.webContents.executeJavaScript(code);
  };
  try {
    check("yig'ilgan ilova", app.isPackaged, process.platform + " " + process.arch);
    const hub = windows.hub;
    let cards = 0;
    for (let i = 0; i < 40 && !cards; i++) { await wait(250); cards = await js(hub, `document.querySelectorAll('.app-card').length`); }
    check("hub ochildi", cards === 4, cards + " ta karta (toopla, ooqi, orool, keyingisi)");
    check("Inter shrifti ilova ichidan", await js(hub, `document.fonts.load("700 12px Inter").then((f) => f.length === 1 && f[0].status === "loaded")`));
    check("o'rnatilmagan ilova iz qoldirmaydi", !fs.existsSync(process.env.NUR_LIBRARY) && !openApp("ooqi").webContents.getURL().includes("ooqi"));
    const shot = async (n) => process.env.NOOR_SMOKE_SHOTS && fs.writeFileSync(path.join(process.env.NOOR_SMOKE_SHOTS, n + ".png"), (await hub.webContents.capturePage()).toPNG());
    const card = (name) => `[...document.querySelectorAll('.app-card')].find((c) => c.querySelector('.app-name').textContent === "${name}")`;
    const install = async (name) => {
      await js(hub, card(name) + ".querySelector('button').click()");
      let shown = false;
      for (let i = 0; i < 200; i++) {
        const b = await js(hub, card(name) + ".querySelector('button').textContent");
        if (b === "Kuting" && !shown) { shown = true; await wait(400); await shot("hub-yuklanmoqda-" + name); }
        if (b === "Ochish" || b === "O'chirish") break; // orool o'rnatilgach darrov yoqiladi
        if (b === "O'rnatish" && shown) break;
        await wait(250);
      }
      const st = (await js(hub, "window.nur.info()")).apps.find((a) => a.name === name);
      check(name + " o'rnatildi", st.installed && !st.update);
    };
    await wait(300); await shot("hub-bosh");
    await install("ooqi");
    await install("orool");
    await install("toopla");
    await wait(300); await shot("hub-tayyor");
    await js(hub, "document.querySelector('.hub-head button').click()"); await wait(300); await shot("hub-sozlamalar");
    if (process.env.NOOR_SMOKE_TOOLS) {
      const t = await js(hub, `window.nur.tools.installYtDlp()`);
      const s = await js(hub, `window.nur.tools.status()`);
      const ver = (f) => { try { return require("child_process").execFileSync(f, [f.includes("ffmpeg") ? "-version" : "--version"], { encoding: "utf8" }).split("\n")[0].slice(0, 40); } catch (e) { return ""; } };
      check("video vositalari", t.ok && [s.ytdlp, s.ffmpeg].every((f) => f && f.startsWith(app.getPath("userData")) && ver(f)), t.error || ver(s.ytdlp) + " / " + ver(s.ffmpeg));
    }
    const info = await js(hub, `window.nur.info()`);
    check("kengaytma papkasi", fs.existsSync(path.join(info.extensionDir, "manifest.json")));
    check("litsenziya fayli", fs.existsSync(path.join(process.resourcesPath, "LICENSE-DATA.md")));

    const ooqi = openApp("ooqi");
    const st = await js(ooqi, `window.nur.ooqi.status()`);
    check("lug'at bazasi", st.ok && st.dbFile.startsWith(app.getPath("userData")));
    const r = await js(ooqi, `window.nur.ooqi.lookup("decision", "en")`);
    check("so'z qidirish", JSON.stringify(r).includes("qaror"), "decision → qaror");

    const quti = openApp("quti");
    const pic = path.join(__dirname, "..", "build", "quti.png");
    const add = await js(quti, `window.nur.lib.importPaths([${JSON.stringify(pic)}])`);
    check("rasm qo'shish", add.added.length === 1 && !!add.added[0].thumb);
    let ai = await js(quti, `window.nur.ai.status()`);
    if (process.env.NOOR_SMOKE_AI) {
      // holatga emas, natijaga qaraymiz: "ready" rasm navbatga tushmasidan oldin ham ko'rinadi
      const item = async () => (await js(quti, `window.nur.lib.list()`))[0];
      let it = await item();
      for (let i = 0; i < 500 && !it.ai; i++) { await wait(500); it = await item(); }
      ai = await js(quti, `window.nur.ai.status()`);
      check("AI tahlil", !!(it.ai && it.ai.v), JSON.stringify(it.ai || ai));
    } else log.push("--   AI sinalmadi (holati: " + ai.state + ")");
    check("sinov tugadi", true);
  } catch (e) {
    check("sinov to'xtadi", false, e.stack);
  }
  app.exit(0);
};
