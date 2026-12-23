// APK yig'ish vositalarini rasmiy manbalardan yuklaydi, nazorat summasini tekshiradi, android/tools ga ochadi.
// JDK 17 — Eclipse Adoptium; Android build-tools / platform 34, platform-tools — Google (Android SDK litsenziyasi).
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { execFileSync } = require("child_process");
const T = path.join(__dirname, "..", "..", "android", "tools"), G = "https://dl.google.com/android/repository/";
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + " " + u); return r; };
(async () => {
  fs.mkdirSync(T, { recursive: true });
  const xml = await (await get(G + "repository2-3.xml")).text();
  const google = (dir, file) => {
    const i = xml.indexOf("<url>" + file + "</url>");
    if (i < 0) throw new Error("ro'yxatda yo'q: " + file);
    const sums = [...xml.slice(xml.lastIndexOf("<complete>", i), i).matchAll(/<checksum[^>]*>([0-9a-f]{40})</g)];
    return { dir, url: G + file, algo: "sha1", sum: sums.pop()[1] };
  };
  const pt = [...xml.matchAll(/<url>(platform-tools_r[\d.]+-win(?:dows)?\.zip)<\/url>/g)].pop()[1];
  const [jdk] = await (await get("https://api.adoptium.net/v3/assets/latest/17/hotspot?os=windows&architecture=x64&image_type=jdk")).json();
  const list = [{ dir: "jdk", url: jdk.binary.package.link, algo: "sha256", sum: jdk.binary.package.checksum },
    google("build-tools", "build-tools_r34-windows.zip"), google("platform", "platform-34-ext7_r03.zip"), google("platform-tools", pt)];
  await Promise.all(list.map(async (x) => {
    const dst = path.join(T, x.dir);
    if (fs.existsSync(dst)) return console.log("bor:", x.dir);
    const buf = Buffer.from(await (await get(x.url)).arrayBuffer());
    if (crypto.createHash(x.algo).update(buf).digest("hex") !== x.sum) throw new Error("nazorat summasi mos emas: " + x.url);
    const zip = path.join(T, x.dir + ".zip"), tmp = path.join(T, x.dir + ".tmp");
    fs.writeFileSync(zip, buf);
    fs.mkdirSync(tmp);
    execFileSync("C:\\Windows\\System32\\tar.exe", ["-xf", zip, "-C", tmp]);
    fs.renameSync(path.join(tmp, fs.readdirSync(tmp)[0]), dst); // arxiv ichida bitta papka bor
    fs.rmdirSync(tmp);
    fs.rmSync(zip);
    console.log("tayyor:", x.dir, (buf.length / 1048576).toFixed(0) + " MB", "summa mos");
  }));
})().catch((e) => { console.error("XATO:", e.message); process.exit(1); });
