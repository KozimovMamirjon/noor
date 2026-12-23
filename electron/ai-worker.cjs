// quti AI — alohida jarayonda ishlaydi (ilova qotib qolmasin).
//  • CLIP (lokal, internetga rasm yubormaydi): rasm mazmunidan teg takliflari
//  • Tesseract: rasmdagi matnni o'qish (lotin va kirill)
const fs = require("fs");
const path = require("path");

// Oddiy Node bola-jarayoni sifatida ishlaydi (Electron utilityProcess'da Tesseract yomonroq o'qiydi).
const post = (m) => process.send && process.send(m);

const MODEL = "Xenova/clip-vit-base-patch32";

// TURLAR — tepadagi pillar. Har rasm bittasiga tushadi. Har tur bir nechta tavsif bilan
// o'rgatiladi (tavsiflarning o'rtachasi) — bitta tavsifdan ancha aniqroq.
const CATS = [
  ["ui", ["a screenshot of a mobile app user interface", "a user interface design with buttons, cards and icons", "a website landing page design", "a dashboard user interface", "a smart home app interface", "a UI design shot on Dribbble"]],
  ["social media", ["an Instagram advertising post for a brand", "a social media post design with a logo and a slogan", "a promotional banner advertising a product", "a commercial advertisement with product and brand logo", "a social media ad creative for a food brand", "a series of social media post designs shown on a computer screen", "instagram story designs advertising a smartphone", "a carousel of instagram posts for a brand campaign"]],
  ["poster", ["a graphic design poster", "a movie poster", "an event poster with a big title", "a music gig poster", "a Swiss style poster"]],
  ["typography", ["typography design with big bold letters", "a lettering artwork", "a typographic quote on a plain background", "a font specimen"]],
  ["logo", ["a logo design on a plain background", "a minimal logo mark", "a logotype", "a set of logo designs"]],
  ["branding", ["a brand identity presentation with logo and mockups", "a packaging design mockup with a brand logo", "a business card mockup with a printed logo", "a brand guidelines page with logo and colors"]],
  ["illustration", ["a digital illustration", "a flat vector illustration", "a hand drawn illustration", "a cartoon drawing", "an anime drawing", "a painting"]],
  ["3d", ["a 3d render", "a 3d cartoon character render", "a blender 3d render of an object", "a set of 3d character heads with facial expressions", "glossy 3d icons"]],
  ["photo", ["a photograph", "a photo of people", "a landscape photograph", "a still life photograph of objects on a table", "a flat lay photograph of objects from above", "a cozy lifestyle photograph", "a fashion photograph", "an interior photograph"]],
  ["collage", ["a collage artwork", "a mixed media collage with cut out paper", "a surreal photo manipulation", "a grid of many different photos"]],
  ["icons", ["a set of flat line icons", "an icon pack", "a grid of app icons", "pictograms"]],
  ["infographic", ["an infographic with charts", "a diagram explaining a process", "a data visualization", "a map"]],
];

// TEGLAR — batafsil takliflar (mavzu, uslub). Turlar bilan takrorlanmaydi.
const KIND = [
  ["mobile app", "a smartphone app screen in a tall narrow phone layout"], ["web app", "a desktop web application interface with a sidebar navigation"], ["file manager", "a file manager with folders and a list of files"], ["website", "a website landing page"], ["dashboard", "a dashboard with charts and data"],
  ["advertising", "an advertisement for a product"], ["portrait", "a portrait of a person"], ["product", "a product photo on a plain background"],
  ["packaging", "close up of product packaging design"], ["fashion", "a fashion outfit photo"], ["food", "food and drinks"], ["car", "a car"],
  ["architecture", "architecture and buildings"], ["interior", "an interior design of a room"], ["landscape", "a landscape"],
  ["nature", "nature and plants"], ["animal", "an animal"], ["abstract", "abstract shapes"], ["pattern", "a seamless pattern"],
  ["texture", "a texture background"], ["map", "a map"], ["book cover", "a book cover"], ["album cover", "a music album cover"],
  ["editorial", "a magazine editorial layout"], ["character", "a cartoon character design"], ["mascot", "a brand mascot character"],
  ["anime", "an anime drawing"], ["sketch", "a pencil sketch"], ["painting", "a painting"], ["meme", "a meme"],
  ["quote", "a text quote"], ["game", "a video game"], ["sculpture", "a sculpture"], ["space", "outer space"], ["city", "a city street"],
  ["kids", "a child"], ["people", "a group of people"], ["mockup", "a design mockup"], ["sticker", "a sticker design"],
  ["wallpaper", "a wallpaper"], ["cinematic", "a cinematic film still"], ["sky", "the sky and clouds"], ["sea", "the sea"],
  ["mountains", "mountains"], ["flowers", "flowers"], ["cat", "a cat"], ["dog", "a dog"], ["shoes", "shoes"],
  ["furniture", "furniture"], ["tech", "a gadget"], ["smartphone", "a smartphone"], ["sport", "sports"], ["music", "music"], ["craft", "sewing and handmade crafts"],
  ["smart home", "a smart home app controlling lights, temperature and devices"], ["finance", "money and finance"], ["crypto", "cryptocurrency"], ["beauty", "cosmetics and beauty products"],
];
const STYLE = [
  ["minimal", "a minimalist design"], ["vintage", "a vintage retro style image"], ["neon", "a neon glowing image"],
  ["black and white", "a black and white image"], ["colorful", "a very colorful image"], ["dark", "a dark moody image"],
  ["pastel", "a soft pastel colored image"], ["gradient", "a smooth color gradient"], ["glass", "a glassmorphism design"],
  ["brutalist", "a brutalist design"], ["futuristic", "a futuristic design"], ["hand drawn", "a hand drawn image"],
  ["flat", "a flat vector design"], ["isometric", "an isometric illustration"], ["grunge", "a grunge style image"],
  ["elegant", "an elegant luxury design"], ["playful", "a playful fun design"],
];

let T, tok, textModel, proc, visionModel, kindEmb, styleEmb, catEmb, ocr;
let ready = null;

function normalize(arr, dim) {
  const out = [];
  for (let i = 0; i < arr.length; i += dim) {
    const v = arr.slice(i, i + dim);
    let n = 0;
    for (const x of v) n += x * x;
    n = Math.sqrt(n) || 1;
    out.push(v.map((x) => x / n));
  }
  return out;
}

async function init({ modelsDir, tessDir, langs }) {
  const progress = {};
  const onProgress = (p) => {
    if (p.status === "progress" && p.file) {
      progress[p.file] = [p.loaded || 0, p.total || 0];
      let a = 0, b = 0;
      for (const [l, t] of Object.values(progress)) { a += l; b += t; }
      post({ type: "status", state: "download", progress: b ? a / b : 0 });
    }
  };
  T = await import("@huggingface/transformers");
  T.env.cacheDir = modelsDir;
  T.env.allowLocalModels = false;
    tok = await T.AutoTokenizer.from_pretrained(MODEL, { progress_callback: onProgress });
  proc = await T.AutoProcessor.from_pretrained(MODEL, { progress_callback: onProgress });
  // Sinovda: matn modeli to'liq aniqlikda (fp32) bo'lsa teglar ancha to'g'ri chiqadi, rasm modeli esa siqilgan (q8) ham yetarli.
  // Jami ~330 MB, bir marta yuklanadi.
  textModel = await T.CLIPTextModelWithProjection.from_pretrained(MODEL, { dtype: process.env.NUR_AI_TXT || "fp32", progress_callback: onProgress });
  visionModel = await T.CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: process.env.NUR_AI_VIS || "q8", progress_callback: onProgress });

  const embed = async (list) => {
    const inputs = tok(list.map((x) => x[1]), { padding: true, truncation: true });
    const { text_embeds } = await textModel(inputs);
    return normalize(Array.from(text_embeds.data), text_embeds.dims[1]);
  };
  kindEmb = await embed(KIND);
  // Tur = tavsiflar o'rtachasi
  catEmb = [];
  for (const [, prompts] of CATS) {
    const e = await embed(prompts.map((p) => [0, p]));
    const avg = e[0].map((_, i) => e.reduce((a, v) => a + v[i], 0) / e.length);
    catEmb.push(normalize(avg, avg.length)[0]);
  }
  styleEmb = await embed(STYLE);

  // Tesseract til fayllarini bitta papkaga yig'amiz
  fs.mkdirSync(tessDir, { recursive: true });
  for (const l of langs) {
    const dst = path.join(tessDir, l + ".traineddata.gz");
    if (!fs.existsSync(dst)) {
      const src = path.join(path.dirname(require.resolve(`@tesseract.js-data/${l}/package.json`)), "4.0.0_best_int", l + ".traineddata.gz");
      fs.copyFileSync(src, dst);
    }
  }
  const { createWorker } = require("tesseract.js");
  ocr = await createWorker(langs, 1, { langPath: tessDir, cachePath: tessDir, gzip: true });
  // tesseract.js standarti "bitta blok" — dizayn rasmlarida matn tarqoq, shuning uchun avtomatik joylashuv
  await ocr.setParameters({ tessedit_pageseg_mode: "3" });
  post({ type: "status", state: "ready" });
}

function softmax(sims, scale = 100) {
  const m = Math.max(...sims);
  const e = sims.map((s) => Math.exp((s - m) * scale));
  const z = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / z);
}

async function tagsFor(buf) {
  const image = await T.RawImage.fromBlob(new Blob([buf]));
  const { pixel_values } = await proc(image);
  const { image_embeds } = await visionModel({ pixel_values });
  const [v] = normalize(Array.from(image_embeds.data), image_embeds.dims[1]);
  const score = (embs, list) => {
    const sims = embs.map((e) => e.reduce((a, x, i) => a + x * v[i], 0));
    return softmax(sims).map((p, i) => ({ t: list[i][0], p })).sort((a, b) => b.p - a.p);
  };
  const cats = score(catEmb, CATS);
  // Teglar boshqa turlar bilan "raqobatlashadi": rasm aniq poster bo'lsa, "website" kabi
  // eng yaqin, lekin noto'g'ri teg yutib chiqmaydi. O'z turi raqobatga qo'shilmaydi.
  const rivals = CATS.map((c, i) => [i, c[0]]).filter(([, n]) => n !== cats[0].t);
  const kinds = score([...kindEmb, ...rivals.map(([i]) => catEmb[i])], [...KIND, ...rivals.map(([, n]) => ["#" + n])]).filter((k) => k.t[0] !== "#");
  const styles = score(styleEmb, STYLE);
  const out = [];
  kinds.slice(0, 3).forEach((k) => { if (k.p >= 0.25) out.push(k); });
  styles.slice(0, 1).forEach((s) => { if (s.p >= 0.45) out.push(s); });
  const r2 = (x) => Math.round(x * 100) / 100;
  // Juda ishonchsiz bo'lsa — turga ajratmaymiz (keyin foydalanuvchi o'zi tanlaydi)
  const cat = cats[0].p >= 0.3 ? { c: cats[0].t, p: r2(cats[0].p) } : null;
  if (dbg) dbg.push("CATS " + cats.slice(0, 3).map((c) => c.t + ":" + r2(c.p)).join(" "), "KINDS " + kinds.slice(0, 5).map((c) => c.t + ":" + r2(c.p)).join(" "));
  return { cat, tags: out.filter((x) => !cat || x.t !== cat.c).map((x) => ({ t: x.t, p: r2(x.p) })) };
}

let dbg = null;
// Bitta o'qish: ishonchli so'zlar qatorlari. "every-" + "thing" kabi bo'lingan so'zlar birlashtiriladi.
async function readLines(buf) {
  const { data } = await ocr.recognize(buf, {}, { blocks: true, text: false });
  const lines = [];
  let carry = "";
  for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
    const line = [];
    let minConf = 100;
    const ws = l.words || [];
    ws.forEach((w, i) => {
      let t = (w.text || "").trim();
      if (dbg) dbg.push(t + ":" + Math.round(w.confidence));
      // Faqat ishonchli va ma'noli so'zlar (rasm "shovqini"ni tashlab yuboramiz)
      if (w.confidence < 70 || !/\p{L}{2,}|\d{2,}/u.test(t)) return;
      const hyph = i === ws.length - 1 && /\p{L}-$/u.test(t);
      t = t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      if (carry) { t = carry + t; carry = ""; }
      if (hyph) carry = t; else if (t) { line.push(t); minConf = Math.min(minConf, w.confidence); }
    });
    // Yolg'iz qisqa "so'z" odatda rasm shovqini — faqat juda ishonchli bo'lsa qoldiramiz
    if (line.length && (line.join(" ").length >= 3 || minConf >= 88)) lines.push(line.join(" "));
  }
  if (carry) lines.push(carry);
  return lines;
}

async function textFor(buf) {
  dbg = process.env.NUR_AI_DEBUG ? [] : null;
  const lines = await readLines(buf);
  // Juda katta harflar (poster sarlavhalari) kichraytirilganda yaxshiroq o'qiladi — ikkinchi o'qish
  try {
    const sharp = require("sharp");
    const meta = await sharp(buf).metadata();
    if (meta.width > 900) {
      const small = await sharp(buf).resize({ width: Math.round(meta.width / 2.2) }).jpeg({ quality: 92 }).toBuffer();
      const seen = new Set(lines.join(" ").toLowerCase().split(/\s+/));
      for (const l of await readLines(small)) {
        const extra = l.split(" ").filter((w) => !seen.has(w.toLowerCase()));
        if (extra.length) { lines.push(extra.join(" ")); extra.forEach((w) => seen.add(w.toLowerCase())); }
      }
    }
  } catch (_) {}
  return lines.join("\n").slice(0, 4000);
}

// Har qanday formatni (webp, avif, png, svg, gif) bir xil ko'rinishga keltiramiz: EXIF bo'yicha buriladi, ≤1600px JPEG
async function prepare(buf) {
  try {
    const sharp = require("sharp");
    return await sharp(buf, { animated: false, limitInputPixels: 2e8 }).rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" }).jpeg({ quality: 92 }).toBuffer();
  } catch (_) {
    return buf;
  }
}

process.on("disconnect", () => process.exit(0));
process.on("message", async (m) => {
  if (m.type === "init") {
    ready = init(m).catch((err) => { post({ type: "status", state: "error", error: String(err && err.message || err) }); throw err; });
    return;
  }
  if (m.type === "job") {
    try {
      await ready;
      const buf = await prepare(Buffer.from(m.buf));
      const text = await textFor(buf);
      const { tags, cat } = await tagsFor(buf);
      post({ type: "result", id: m.id, tags, cat, text, dbg });
    } catch (err) {
      post({ type: "result", id: m.id, error: String(err && err.message || err) });
    }
  }
});
