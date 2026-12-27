// Boshqa dastur oldinda turganda oroolga bosish yetib keladimi: npx electron scripts/orool/bosish-sinov.cjs → "BOSISH OK"
// Sichqonchaga tegmaydi: ekrandan tashqaridagi oynaga Windows'ning o'zi yuboradigan xabarlar ketma-ket jo'natiladi.
const { app, BrowserWindow, screen } = require("electron"), cp = require("child_process"), path = require("path"), fs = require("fs"), os = require("os");
app.setPath("userData", fs.mkdtempSync(path.join(os.tmpdir(), "orool-bosish-")));
const z = (ms) => new Promise((r) => setTimeout(r, ms)), kut = setTimeout(() => { console.log("XATO vaqt tugadi"); app.exit(1); }, 30000);
const XABAR = String.raw`Add-Type 'using System;using System.Runtime.InteropServices;public class M{[DllImport("user32.dll")]static extern IntPtr SendMessage(IntPtr h,uint m,IntPtr w,IntPtr l);[DllImport("user32.dll")]static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);public static string Go(long n){var h=new IntPtr(n);var a=SendMessage(h,0x21,h,(IntPtr)((0x201<<16)|1));Func<int,IntPtr> P=x=>(IntPtr)((40<<16)|x);if(a!=(IntPtr)4)PostMessage(h,0x201,(IntPtr)1,P(50));System.Threading.Thread.Sleep(80);foreach(var x in new[]{80,120,160}){PostMessage(h,0x200,(IntPtr)1,P(x));System.Threading.Thread.Sleep(40);}PostMessage(h,0x202,IntPtr.Zero,P(160));return a.ToString();}}';[M]::Go(HWND)`;
app.on("window-all-closed", () => {});
app.whenReady().then(async () => {
  const { Orool } = require("../../electron/orool/orool.cjs"), b = new BrowserWindow({ width: 300, height: 100, x: -500, y: 0, frame: false, transparent: true, resizable: false, focusable: false, skipTaskbar: true, show: false, opacity: 0.01, webPreferences: { backgroundThrottling: false } });
  await b.loadURL("data:text/html,<body style='margin:0;height:100px;background:red'><script>F=[];for(const t of ['pointerdown','pointermove','pointerup','click'])addEventListener(t,e=>{F.push(t+'@'+Math.round(e.clientX));if(t=='pointerdown')document.body.setPointerCapture(e.pointerId)})</script>");
  b.showInactive(); const o = b.getBounds(); screen.getCursorScreenPoint = () => ({ x: o.x + 50, y: o.y + 40 });
  Orool.prototype.bosish.call({}, b); await z(300);
  const a = await new Promise((r) => cp.execFile("powershell", ["-NoProfile", "-Command", XABAR.replace("HWND", b.getNativeWindowHandle().readUInt32LE(0))], (e, s) => r(e ? e.message : s.trim()))); await z(300);
  const f = await b.webContents.executeJavaScript("F.join(' ')"), ok = (f.match(/pointerdown/g) || []).length === 1 && /^pointerdown@50 .*pointermove@120 .*pointerup@160 click@160$/.test(f);
  console.log("Windows javobi", a, a === "4" ? "(bosish boshi yutildi)" : "", "\nsahifaga keldi:", f, "\n" + (ok ? "BOSISH OK" : "XATO")); clearTimeout(kut); app.exit(ok ? 0 : 1);
});
