// orool yordamchisini yig'adi: node scripts/orool/helper.cjs → release/orool/yordamchi.exe
// Kompilyator Windows'ning o'zida bor (.NET Framework 4), hech narsa yuklanmaydi.
const { execFileSync } = require("child_process"), fs = require("fs"), path = require("path");
const W = process.env.SystemRoot || "C:\\Windows", FW = path.join(W, "Microsoft.NET", "Framework64", "v4.0.30319"), MD = path.join(W, "System32", "WinMetadata");
const out = path.join(__dirname, "..", "..", "release", "orool", "yordamchi.exe");
fs.mkdirSync(path.dirname(out), { recursive: true });
const md = ["Foundation", "Media", "Storage", "Graphics", "Globalization", "UI", "ApplicationModel", "System"].map((n) => "/r:" + path.join(MD, `Windows.${n}.winmd`));
execFileSync(path.join(FW, "csc.exe"), ["/nologo", "/r:System.Drawing.dll", "/target:exe", "/platform:x64", "/optimize+", "/out:" + out, ...md,
  ...["System.Runtime.dll", "System.Runtime.InteropServices.WindowsRuntime.dll", "System.Threading.Tasks.dll", "System.Runtime.WindowsRuntime.dll"].map((f) => "/r:" + path.join(FW, f)),
  path.join(__dirname, "..", "..", "electron", "orool", "yordamchi.cs")], { stdio: "inherit" });
console.log("yordamchi.exe", fs.statSync(out).size, "bayt");
