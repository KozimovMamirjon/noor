// Ilova paketlarini yig'adi: release/packs/<ilova>-<summa>.zip va electron/packs.json.
// Ishlatish: npm run packs -- ooqi   (nomsiz — hammasi). Faqat o'zgargan ilovani yig'ing: yangi summa
// foydalanuvchida "Yangilash" tugmasini chiqaradi. Keyin zip "ilovalar" reliziga yuklanadi, eskisi o'chirilmaydi
// (eski noor o'sha faylni so'raydi).
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { execFileSync } = require("child_process");
const R = path.join(__dirname, ".."), OUT = path.join(R, "release", "packs"), JSONF = path.join(R, "electron", "packs.json");
const NM = path.join(R, "node_modules");
const SKIP = [/^onnxruntime-web(\/|$)/, /napi-v6\/(linux|darwin|win32\/arm64)(\/|$)/, /^@tesseract\.js-data\/\w+\/4\.0\.0(\/|$)/];
const old = JSON.parse(fs.readFileSync(JSONF, "utf8"));

// Berilgan paketlar va ularning barcha bog'liqliklari (node_modules ichidagi joyi bilan)
function deps(roots) {
  const seen = new Set();
  const visit = (name, from) => {
    for (let d = from; ; d = path.dirname(d)) {
      const p = path.join(d, "node_modules", name);
      if (fs.existsSync(path.join(p, "package.json"))) {
        const rel = path.relative(NM, p).replace(/\\/g, "/");
        if (seen.has(rel) || SKIP.some((s) => s.test(rel))) return;
        seen.add(rel);
        const j = JSON.parse(fs.readFileSync(path.join(p, "package.json"), "utf8"));
        for (const n of Object.keys({ ...j.dependencies, ...j.optionalDependencies })) visit(n, p);
        return;
      }
      if (d === R) return; // boshqa tizim uchun ixtiyoriy paket — o'rnatilmagan
    }
  };
  roots.forEach((n) => visit(n, R));
  return [...seen];
}
function pack(id, fill) {
  const tmp = path.join(OUT, id);
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  fill(tmp);
  const zip = path.join(OUT, id + ".zip");
  fs.rmSync(zip, { force: true });
  execFileSync(path.join(process.env.SystemRoot, "System32", "tar.exe"), ["-a", "-cf", zip, "-C", tmp, ...fs.readdirSync(tmp)]);
  const sha256 = crypto.createHash("sha256").update(fs.readFileSync(zip)).digest("hex");
  const file = `${id}-${sha256.slice(0, 10)}.zip`;
  fs.renameSync(zip, path.join(OUT, file));
  fs.rmSync(tmp, { recursive: true, force: true });
  const size = fs.statSync(path.join(OUT, file)).size;
  console.log(file, (size / 1e6).toFixed(1) + " MB");
  return { file, size, sha256 };
}
const only = process.argv.slice(2);
const license = (d) => fs.copyFileSync(path.join(R, "LICENSE-DATA.md"), path.join(d, "LICENSE-DATA.md"));
const FILL = {
  quti: (d) => {
    fs.copyFileSync(path.join(R, "electron", "ai-worker.cjs"), path.join(d, "ai-worker.cjs"));
    for (const rel of deps(["@huggingface/transformers", "tesseract.js", "@tesseract.js-data/eng", "@tesseract.js-data/rus"])) {
      const src = path.join(NM, rel);
      fs.cpSync(src, path.join(d, "node_modules", rel), { recursive: true, filter: (s) => {
        const inner = path.relative(src, s).replace(/\\/g, "/");
        return !/^node_modules(\/|$)/.test(inner) && !SKIP.some((x) => x.test(path.relative(NM, s).replace(/\\/g, "/")));
      } });
    }
  },
  orool: (d) => { require("./orool/helper.cjs"); fs.copyFileSync(path.join(R, "release", "orool", "yordamchi.exe"), path.join(d, "yordamchi.exe")); },
  ooqi: (d) => { fs.copyFileSync(path.join(R, "lugat-data", "ooqi.db"), path.join(d, "ooqi.db")); license(d); },
};
const apps = { ...old.apps };
for (const id of only.length ? only : Object.keys(FILL)) apps[id] = pack(id, FILL[id]);
fs.writeFileSync(JSONF, JSON.stringify({ base: old.base, apps }, null, 2) + "\n");
