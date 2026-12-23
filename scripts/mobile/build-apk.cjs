// ooqi.apk yig'ish (Gradle'siz): ekran → resurslar → Java → dex → imzo.
//   node scripts/mobile/build-apk.cjs            (baza o'zgargan bo'lsa avval: node scripts/mobile/build-mobile-db.cjs)
// Vositalar: android/tools/{jdk,build-tools,platform}. Imzo kaliti: android/key — YO'QOTMANG, u bo'lmasa ilovani yangilab bo'lmaydi.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..", ".."), A = path.join(ROOT, "android"), T = path.join(A, "tools"), OUT = path.join(A, "out");
const jdk = path.join(T, "jdk"), bt = path.join(T, "build-tools"), jar = path.join(T, "platform", "android.jar");
const env = { ...process.env, JAVA_HOME: jdk };
const run = (exe, args) => execFileSync(exe, args, { stdio: ["ignore", "inherit", "inherit"], env });
const java = (...a) => run(path.join(jdk, "bin", "java.exe"), a);
for (const f of [jdk, bt, jar, path.join(A, "assets", "ooqi.pack")]) if (!fs.existsSync(f)) { console.error("yetishmaydi: " + f); process.exit(1); }

const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const code = Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 60000); // har yig'ishda o'sadi — ustidan yangilash uchun
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "classes"), { recursive: true });

run(process.execPath, [path.join(ROOT, "node_modules", "vite", "bin", "vite.js"), "build", "-c", path.join(ROOT, "vite.mobile.config.mjs"), "--logLevel", "warn"]);
// Windows'dagi aapt2 ichki papkalarni "\\" bilan yozadi va Android ularni topolmaydi: shuning uchun www keyin jar bilan qo'shiladi
const stage = path.join(OUT, "stage");
fs.mkdirSync(path.join(stage, "top"), { recursive: true });
for (const f of ["ooqi.pack", "ooqi.json"]) fs.copyFileSync(path.join(A, "assets", f), path.join(stage, "top", f));
fs.cpSync(path.join(A, "assets", "www"), path.join(stage, "web", "assets", "www"), { recursive: true });
run(path.join(bt, "aapt2.exe"), ["compile", "--dir", path.join(A, "res"), "-o", path.join(OUT, "res.zip")]);
run(path.join(bt, "aapt2.exe"), ["link", "-I", jar, "--manifest", path.join(A, "AndroidManifest.xml"), "-A", path.join(stage, "top"), "-0", "pack",
  "--min-sdk-version", "26", "--target-sdk-version", "34", "--version-code", String(code), "--version-name", version, "-o", path.join(OUT, "a.apk"), path.join(OUT, "res.zip")]);
const src = path.join(A, "src", "uz", "noor", "ooqi");
run(path.join(jdk, "bin", "javac.exe"), ["-Xlint:-options", "-encoding", "UTF-8", "-source", "11", "-target", "11", "-classpath", jar, "-d", path.join(OUT, "classes"), ...fs.readdirSync(src).map((f) => path.join(src, f))]);
const cls = fs.readdirSync(path.join(OUT, "classes"), { recursive: true }).filter((f) => f.endsWith(".class")).map((f) => path.join(OUT, "classes", f));
java("-cp", path.join(bt, "lib", "d8.jar"), "com.android.tools.r8.D8", "--release", "--min-api", "26", "--lib", jar, "--output", OUT, ...cls);
run(path.join(jdk, "bin", "jar.exe"), ["uf", path.join(OUT, "a.apk"), "-C", OUT, "classes.dex", "-C", path.join(stage, "web"), "assets"]);
const names = execFileSync(path.join(jdk, "bin", "jar.exe"), ["tf", path.join(OUT, "a.apk")], { encoding: "utf8" });
if (names.includes("\\") || !names.includes("assets/www/index.html")) throw new Error("APK ichida fayl yo'llari noto'g'ri:\n" + names);
run(path.join(bt, "zipalign.exe"), ["-f", "4", path.join(OUT, "a.apk"), path.join(OUT, "b.apk")]);

const key = path.join(A, "key", "ooqi.jks"), pass = path.join(A, "key", "parol.txt");
if (!fs.existsSync(key)) {
  fs.mkdirSync(path.dirname(key), { recursive: true });
  fs.writeFileSync(pass, crypto.randomBytes(18).toString("base64url"));
  run(path.join(jdk, "bin", "keytool.exe"), ["-genkeypair", "-keystore", key, "-storepass:file", pass, "-alias", "ooqi", "-keyalg", "RSA", "-keysize", "2048", "-validity", "18250", "-dname", "CN=ooqi"]);
}
const apk = path.join(A, "ooqi.apk"), signer = path.join(bt, "lib", "apksigner.jar");
java("-jar", signer, "sign", "--ks", key, "--ks-pass", "file:" + pass, "--ks-key-alias", "ooqi", "--out", apk, path.join(OUT, "b.apk"));
java("-jar", signer, "verify", "--min-sdk-version", "26", apk);
fs.rmSync(OUT, { recursive: true, force: true });
console.log("tayyor:", apk, (fs.statSync(apk).size / 1e6).toFixed(1), "MB, versiya", version, code);
