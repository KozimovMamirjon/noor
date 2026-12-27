// orool yordamchisi: Windows bilan gaplashadigan kichik dastur (C# 5, .NET Framework, scripts/orool/helper.cjs yig'adi).
// Chiqish (har biri bitta qator): M [..] media | L 0..100 ovoz sathi | V 0..100 0|1 [1] ovoz balandligi (1 = tugma bosildi) | K uz til |
// N {..} bildirishnoma | G id png dastur belgisi | D nom ovoz qurilmasi almashdi | E 0|1 % quvvat | U 0|1 Caps Lock |
// Y 0..100 ekran yorug'ligi | T 0..100 klaviatura yoritqichi | S 0|1 samolyot rejimi | I 0|1 mikrofon (1 = o'chiq) | F 0|1 to'liq ekran | A yo'l oldindagi dastur | Z 0|1 oyna surilyapti | B 0|1 yoyilgan oyna | C 0|1 nusxa olindi (0 = maxfiy, o'qilmasin) | R id {..} buyruq javobi
// Kirish: "id buyruq argument". Kirish yopilsa (noor tugasa) dastur ham tugaydi.
using System; using System.Collections.Generic; using System.Diagnostics; using System.IO; using System.Linq;
using System.Runtime.InteropServices; using System.Text; using System.Text.RegularExpressions; using System.Threading; using System.Threading.Tasks;
using Microsoft.Win32; using Windows.Foundation; using Windows.Media.Control; using Windows.UI.Notifications; using Windows.UI.Notifications.Management; using Windows.Storage.Streams;
using Session = Windows.Media.Control.GlobalSystemMediaTransportControlsSession;

static class Dastur {
  static readonly object Q = new object();
  static void Say(string s) { lock (Q) { Console.Out.Write(s + "\n"); Console.Out.Flush(); } }
  static string J(string s) {
    if (s == null) return "null";
    var b = new StringBuilder("\"");
    foreach (var c in s) { if (c == '"' || c == '\\') b.Append('\\').Append(c); else if (c < 32) b.Append("\\u").Append(((int)c).ToString("x4")); else b.Append(c); }
    return b.Append('"').ToString();
  }
  static T Wait<T>(IAsyncOperation<T> o) {
    var t = Stopwatch.StartNew();
    while (o.Status == AsyncStatus.Started) { if (t.ElapsedMilliseconds > 3000) { o.Cancel(); throw new TimeoutException(); } Thread.Sleep(2); }
    return o.GetResults();
  }

  static IntPtr own; static volatile bool playing;
  static int Main(string[] a) {
    Console.SetOut(new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)));
    SetProcessDPIAware();
    if (a.Length > 1) { rec = a[1]; Recall(); }
    if (a.Length > 1 && a[0] == "--tikla") { Give(); return 0; }
    if (a.Length > 0) own = new IntPtr(long.Parse(a[0]));
    Go(Media); Go(Sound); Go(Screen); Go(VolKeys); Go(Osd); Go(Notes);
    var r = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false)); string s;
    while ((s = r.ReadLine()) != null) { var line = s; Task.Run(() => Run(line)); }
    stop = true; Alpha(255); Give(); return 0;
  }
  static void Go(Action f) { var t = new Thread(() => { while (true) { try { f(); } catch (Exception e) { Say("X " + J(e.Message)); Thread.Sleep(2000); } } }); t.IsBackground = true; t.SetApartmentState(ApartmentState.MTA); t.Start(); }

  static void Run(string line) {
    var p = line.Split(new[] { ' ' }, 3); string res;
    try { res = p[1] == "media" ? Act(p[2]) : p[1] == "ocr" ? Ocr(p[2]) : p[1] == "yandex" ? Yandex() : p[1] == "pause" ? PauseAll() : p[1] == "open" ? OpenApps() : p[1] == "keys" ? Keys(p[2] == "1") : p[1] == "note" ? Note(p[2] == "1") : p[1] == "icon" ? B(Icon(p[2])) : p[1] == "seen" ? Seen(uint.Parse(p[2])) : p[1] == "goto" ? B(Goto(uint.Parse(p[2]))) : p[1] == "chat" ? B(Chat(p[2])) : p[1] == "tur" ? Tur() : "null"; }
    catch (Exception e) { res = "{\"error\":" + J((e.InnerException ?? e).Message) + "}"; }
    Say("R " + p[0] + " " + res);
  }

  // ---- qo'shiqning turi: chiqayotgan ovoz 10 soniya tahlil qilinadi. Ovoz hech qayerga yozilmaydi, faqat beshta raqam qaytadi ----
  static volatile bool turda;
  static string Tur() {
    if (turda || !playing) return "null"; turda = true; IAudioClient cl = null;
    try {
      var en = (IMMDeviceEnumerator)new MMDeviceEnumerator(); IMMDevice d; Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(0, 1, out d)); object o; var g = typeof(IAudioClient).GUID; Marshal.ThrowExceptionForHR(d.Activate(ref g, 23, IntPtr.Zero, out o)); cl = (IAudioClient)o;
      IntPtr w; Marshal.ThrowExceptionForHR(cl.GetMixFormat(out w)); int ch = Marshal.ReadInt16(w, 2), sr = Marshal.ReadInt32(w, 4), bit = Marshal.ReadInt16(w, 14); if (bit != 32) { Marshal.FreeCoTaskMem(w); return "null"; }
      int hr = cl.Initialize(0, 0x20000, 2000000, 0, w, IntPtr.Zero); Marshal.FreeCoTaskMem(w); Marshal.ThrowExceptionForHR(hr); g = typeof(IAudioCaptureClient).GUID; Marshal.ThrowExceptionForHR(cl.GetService(ref g, out o)); var ca = (IAudioCaptureClient)o; Marshal.ThrowExceptionForHR(cl.Start());
      int hop = sr / 100, c = 0; double l1 = 0, l2 = 0, h1 = 0, al = 1 - Math.Exp(-2 * Math.PI * 150 / sr), ah = 1 - Math.Exp(-2 * Math.PI * 3000 / sr), eL = 0, eM = 0, eH = 0; var L = new List<double>(); var M = new List<double>(); var T = new List<double>(); var buf = new float[sr * ch]; var sw = System.Diagnostics.Stopwatch.StartNew();
      while (sw.ElapsedMilliseconds < 10000) {
        if (!playing || stop) return "null"; int n; if (ca.GetNextPacketSize(out n) != 0) return "null";
        while (n > 0) {
          IntPtr p; int k, f; long x, y; if (ca.GetBuffer(out p, out k, out f, out x, out y) != 0) return "null"; int kk = Math.Min(k, sr); if ((f & 2) == 0) Marshal.Copy(p, buf, 0, kk * ch); else Array.Clear(buf, 0, kk * ch); ca.ReleaseBuffer(k);
          for (int i = 0; i < kk; i++) { double s = buf[i * ch]; if (ch > 1) s = (s + buf[i * ch + 1]) / 2; l1 += al * (s - l1); l2 += al * (l1 - l2); h1 += ah * (s - h1); double hi = s - h1, mi = h1 - l2; eL += l2 * l2; eM += mi * mi; eH += hi * hi; if (++c == hop) { L.Add(eL / hop); M.Add(eM / hop); T.Add(eH / hop); eL = eM = eH = 0; c = 0; } }
          if (ca.GetNextPacketSize(out n) != 0) return "null";
        }
        Thread.Sleep(30);
      }
      int N = L.Count; if (N < 600) return "null"; double tL = L.Sum(), tM = M.Sum(), tH = T.Sum(), J0 = tL + tM + tH + 1e-12; var q = Enumerable.Range(0, N).Select(i => L[i] + M[i] + T[i]).OrderBy(v => v).ToArray(); var on = new double[N]; double e = 1e-7;
      for (int i = 1; i < N; i++) on[i] = Math.Max(0, Math.Log((L[i] + e) / (L[i - 1] + e))) + Math.Max(0, Math.Log((M[i] + e) / (M[i - 1] + e))) + Math.Max(0, Math.Log((T[i] + e) / (T[i - 1] + e))); double av = on.Average(); int z = 0; for (int i = 1; i < N - 1; i++) if (on[i] - av > 1.2 && on[i] >= on[i - 1] && on[i] >= on[i + 1]) z++;
      return string.Format(System.Globalization.CultureInfo.InvariantCulture, "{{\"k\":{0:0.0},\"b\":{1:0.0},\"o\":{2:0.0},\"t\":{3:0.0},\"f\":{4:0.0},\"z\":{5:0.0}}}", 10 * Math.Log10(J0 / N + 1e-12), 100 * tL / J0, 100 * tM / J0, 100 * tH / J0, 10 * Math.Log10((q[(int)(N * .95)] + 1e-9) / (q[(int)(N * .1)] + 1e-9)), z / (N / 100.0));
    } finally { if (cl != null) cl.Stop(); turda = false; }
  }

  // ---- media ----
  static GlobalSystemMediaTransportControlsSessionManager mgr;
  static byte[] Cover(IRandomAccessStreamReference r) {
    if (r == null) return null;
    try { using (var s = Wait(r.OpenReadAsync())) { if (s.Size == 0 || s.Size > 4000000) return null; using (var d = new DataReader(s)) { Wait(d.LoadAsync((uint)s.Size)); var b = new byte[d.UnconsumedBufferLength]; d.ReadBytes(b); return b; } } } catch (Exception) { return null; }
  }
  static void Media() {
    mgr = Wait(GlobalSystemMediaTransportControlsSessionManager.RequestAsync());
    string prev = null; var song = new Dictionary<string, string>(); var left = new Dictionary<string, int>(); var hash = new Dictionary<string, int>();
    while (true) {
      var o = new List<string>(); bool any = false;
      foreach (var s in mgr.GetSessions()) {
        try {
          var q = Wait(s.TryGetMediaPropertiesAsync()); if (string.IsNullOrEmpty(q.Title)) continue;
          var f = s.GetPlaybackInfo(); var t = s.GetTimelineProperties(); var id = s.SourceAppUserModelId; var on = f.PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing; any |= on;
          var key = q.Title + "|" + q.Artist; string old; int n;
          if (!song.TryGetValue(id, out old) || old != key) { song[id] = key; left[id] = 12; hash.Remove(id); }
          // Muqova qo'shiq nomidan kechroq keladi: almashgandan keyin bir necha marta qarab chiqamiz
          if (left.TryGetValue(id, out n) && n > 0) {
            left[id] = n - 1; var c = Cover(q.Thumbnail);
            if (c != null) { int h = c.Length; foreach (var b in c.Where((_, i) => i % 97 == 0)) h = unchecked(h * 31 + b); int was; if (!hash.TryGetValue(id, out was) || was != h) { hash[id] = h; Say("P " + J(id) + " " + Convert.ToBase64String(c)); } }
          }
          o.Add("{\"app\":" + J(id) + ",\"t\":" + J(q.Title) + ",\"a\":" + J(q.Artist) + ",\"on\":" + (on ? "true" : "false") + ",\"pos\":" + (long)t.Position.TotalMilliseconds + ",\"d\":" + (long)(t.EndTime - t.StartTime).TotalMilliseconds + ",\"at\":" + t.LastUpdatedTime.ToUnixTimeMilliseconds() + ",\"next\":" + (f.Controls.IsNextEnabled ? "true" : "false") + "}");
        } catch (Exception) { }
      }
      playing = any; var j = "[" + string.Join(",", o) + "]"; if (j != prev) Say("M " + (prev = j));
      Thread.Sleep(any ? 350 : 600);
    }
  }
  static string Act(string arg) {
    var i = arg.IndexOf(' '); var c = arg.Substring(0, i); var id = arg.Substring(i + 1);
    var s = mgr.GetSessions().FirstOrDefault(x => x.SourceAppUserModelId == id); if (s == null) return "false";
    if (c.StartsWith("seek:")) return B(Wait(s.TryChangePlaybackPositionAsync(long.Parse(c.Substring(5)) * 10000L)));
    if (c == "fwd" || c == "back") { var t = s.GetTimelineProperties(); var now = t.Position.Ticks + (s.GetPlaybackInfo().PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing ? (DateTimeOffset.Now - t.LastUpdatedTime).Ticks : 0); return B(Wait(s.TryChangePlaybackPositionAsync(Math.Max(0, now + (c == "fwd" ? 100000000L : -100000000L))))); }
    return B(Wait(c == "play" ? s.TryPlayAsync() : c == "pause" ? s.TryPauseAsync() : c == "next" ? s.TrySkipNextAsync() : s.TrySkipPreviousAsync()));
  }
  static string B(bool b) { return b ? "true" : "false"; }
  static string PauseAll() { int n = 0; foreach (var s in mgr.GetSessions()) if (s.GetPlaybackInfo().PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing && Wait(s.TryPauseAsync())) n++; return n.ToString(); }

  // ---- ovoz: balandligi va haqiqiy sathi (to'lqin shunga qarab qimirlaydi) ----
  static void Sound() {
    var en = (IMMDeviceEnumerator)new MMDeviceEnumerator(); IMMDevice d; Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(0, 1, out d)); string id; d.GetId(out id);
    object o; var gm = typeof(IAudioMeterInformation).GUID; d.Activate(ref gm, 23, IntPtr.Zero, out o); var meter = (IAudioMeterInformation)o;
    var gv = typeof(IAudioEndpointVolume).GUID; d.Activate(ref gv, 23, IntPtr.Zero, out o); var vol = (IAudioEndpointVolume)o; VOL = vol;
    if (dev != null && dev != id) Say("D " + J(NameOf(d))); dev = id;
    int last = -1, tick = 0; pv = null;
    while (true) {
      if (playing) { float p; meter.GetPeakValue(out p); int l = (int)Math.Round(p * 100); if (l != last) Say("L " + (last = l)); }
      else if (last > 0) Say("L " + (last = 0));
      if (tick % 2 == 0) { float v; bool m; Marshal.ThrowExceptionForHR(vol.GetMasterVolumeLevelScalar(out v)); vol.GetMute(out m); var s = "V " + (int)Math.Round(v * 100) + " " + (m ? 1 : 0); if (s != pv) Say(pv = s); }
      if (++tick % 40 == 0) { IMMDevice d2; string id2; en.GetDefaultAudioEndpoint(0, 1, out d2); d2.GetId(out id2); if (id2 != id) return; } // quloqchin ulandi: boshidan
      Thread.Sleep(playing ? 55 : 120);
    }
  }

  static string dev; static volatile string pv; static volatile IAudioEndpointVolume VOL;
  static string NameOf(IMMDevice d) { try { IPropertyStore s; d.OpenPropertyStore(0, out s); var k = new PKEY { id = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"), n = 14 }; PVAR v; s.GetValue(ref k, out v); return v.vt == 31 ? Marshal.PtrToStringUni(v.p) : ""; } catch (Exception) { return ""; } }
  // Ovoz tugmalarini orolcha ushlaydi: shunda Windows o'z oynachasini chiqarmaydi. Orolcha yashiringanda tugmalar Windows'ga qaytadi
  static uint keyThread; static volatile bool wantKeys;
  static string Keys(bool on) { wantKeys = on; if (keyThread != 0) PostThreadMessage(keyThread, 0x8001, IntPtr.Zero, IntPtr.Zero); return "true"; }
  static void VolKeys() {
    MSG m; PeekMessage(out m, IntPtr.Zero, 0, 0, 0); keyThread = GetCurrentThreadId(); bool on = false; PostThreadMessage(keyThread, 0x8001, IntPtr.Zero, IntPtr.Zero);
    while (GetMessage(out m, IntPtr.Zero, 0, 0) > 0) {
      if (m.m == 0x8001 && wantKeys != on) { on = wantKeys; for (uint i = 0; i < 3; i++) if (on) RegisterHotKey(IntPtr.Zero, (int)i + 1, 0, 0xAD + i); else UnregisterHotKey(IntPtr.Zero, (int)i + 1); }
      if (m.m == 0x312) try { Press((int)m.w); } catch (Exception) { }
    }
  }
  static void Press(int k) { // 1 ovozsiz, 2 past, 3 baland
    var vol = VOL; if (vol == null) return; var no = Guid.Empty; bool m; vol.GetMute(out m); float v; vol.GetMasterVolumeLevelScalar(out v);
    if (k == 1) vol.SetMute(m = !m, ref no);
    else { v = (float)Math.Max(0, Math.Min(1, (Math.Round(v * 50) + (k == 3 ? 1 : -1)) / 50)); vol.SetMasterVolumeLevelScalar(v, ref no); if (k == 3 && m) vol.SetMute(m = false, ref no); }
    pv = "V " + (int)Math.Round(v * 100) + " " + (m ? 1 : 0); Say(pv + " 1");
  }

  // ---- Windows'ning kichik oynachasi (ovoz, yorug'lik, samolyot rejimi, mikrofon, kamera...): hammasi explorer'dagi bitta oynada chiqadi ----
  // Oynacha chiqqan zahoti nima o'zgarganiga qaraymiz. O'zimiz ko'rsatadigani bo'lsa oynacha shaffof qoladi, tanimasak Windows'niki ko'rinadi.
  // Shuning uchun yorug'lik faqat Windows ko'rsatmoqchi bo'lganda aytiladi: ekran o'zi xiralashganda orolcha chiqmaydi.
  static IntPtr osd; static volatile bool stop; static readonly object OL = new object();
  static void Alpha(byte a) {
    lock (OL) {
      if (osd == IntPtr.Zero || a == 0 && stop) return; int x = GetWindowLong(osd, -20);
      if (a == 0) { SetWindowLong(osd, -20, x | 0x80000); SetLayeredWindowAttributes(osd, 0, 0, 2); }
      else if ((x & 0x80000) != 0) { SetLayeredWindowAttributes(osd, 0, 255, 2); SetWindowLong(osd, -20, x & ~0x80000); }
    }
  }
  static IntPtr FindOsd() { // Alt+Tab ham shu nomli oynada, lekin u fokus oladi va katta
    IntPtr h = IntPtr.Zero; while ((h = FindWindowEx(IntPtr.Zero, h, "XamlExplorerHostIslandWindow", null)) != IntPtr.Zero) { RECT r; GetWindowRect(h, out r); int d = Math.Max(96, GetDpiForWindow(h)); if ((GetWindowLong(h, -20) & 0x8000000) != 0 && r.b - r.t > 0 && (r.b - r.t) * 96 / d < 100 && (r.r - r.l) * 96 / d < 420) return h; }
    return IntPtr.Zero;
  }
  sealed class Kuz { public char K; public Func<string> O; public string V; public int At = Environment.TickCount - 9999; public bool Yangi; public void Qara() { string v; try { v = O(); } catch (Exception) { return; } if (V != null && V != "-1" && v != V) { At = Environment.TickCount; Yangi = true; } V = v; } }
  static volatile int yor = -1; static PowerCb pcb;
  static uint Yorug(IntPtr c, uint t, IntPtr p) { if (t == 0x8013) yor = Marshal.ReadInt32(p, 20); return 0; }
  static IAudioEndpointVolume Mik() { var en = (IMMDeviceEnumerator)new MMDeviceEnumerator(); IMMDevice d; if (en.GetDefaultAudioEndpoint(1, 0, out d) != 0) return null; object o; var g = typeof(IAudioEndpointVolume).GUID; d.Activate(ref g, 23, IntPtr.Zero, out o); return (IAudioEndpointVolume)o; }
  static void Osd() {
    if (pcb == null) { pcb = Yorug; var g = new Guid("aded5e82-b909-4619-9949-f5d71dac0bcb"); var q = new DNSP { cb = Marshal.GetFunctionPointerForDelegate(pcb) }; IntPtr hp; PowerSettingRegisterNotification(ref g, 2, ref q, out hp); }
    IAudioEndpointVolume mik = null; int mt = 0, n = 0, t0 = 0; bool vis = false, on = false, aniq = false;
    var k = new[] {
      new Kuz { K = 'Y', O = () => yor.ToString() },
      new Kuz { K = 'S', O = () => { using (var r = Registry.LocalMachine.OpenSubKey(@"SYSTEM\CurrentControlSet\Control\RadioManagement\SystemRadioState")) return r == null ? "0" : Convert.ToInt32(r.GetValue("")) != 0 ? "1" : "0"; } },
      new Kuz { K = 'I', O = () => { if (mik == null || Environment.TickCount - mt > 5000) { mt = Environment.TickCount; mik = Mik(); } bool m = false; if (mik != null) mik.GetMute(out m); return m ? "1" : "0"; } },
      new Kuz { K = 'V', O = () => { float v; bool m; VOL.GetMasterVolumeLevelScalar(out v); VOL.GetMute(out m); return Math.Round(v * 100) + " " + m; } } }; // ovozni Sound() aytadi, bu yerda faqat taniymiz
    while (!stop) {
      if (osd == IntPtr.Zero || !IsWindow(osd)) { osd = FindOsd(); vis = false; on = !wantKeys; /* holatini darrov o'rnatamiz */ if (osd == IntPtr.Zero) { Thread.Sleep(250); continue; } }
      if (on != wantKeys) { on = wantKeys; Alpha((byte)(on ? 0 : 255)); }
      bool v = IsWindowVisible(osd); int now = Environment.TickCount; if (v && !vis) { t0 = now; aniq = false; if (on) Alpha(0); }
      if (v || n++ % 8 == 0) foreach (var x in k) x.Qara();
      if (v && on) {
        foreach (var x in k) if (x.Yangi && x.At - t0 > -700) { x.Yangi = false; if (x.K != 'V' && x.V != "-1") Say(x.K + " " + x.V); aniq = true; Alpha(0); }
        if (!aniq && now - t0 > 100) { aniq = true; if (!Ichi()) { foreach (var x in k) x.Qara(); if (!k.Any(x => x.Yangi && x.At - t0 > -700)) Alpha(255); } } // tanish emas: Windows'niki ko'rinsin
      } else if (!v) { if (vis && on) Alpha(0); foreach (var x in k) if (x.Yangi && now - x.At > 700) x.Yangi = false; }
      vis = v; Thread.Sleep(v ? 20 : 30);
    }
  }
  // Son o'zgarmagan bo'lsa (masalan, yorug'lik 100 da turib yana bosildi), oynachaning ichidagi surgichning nomini o'qiymiz
  static bool Ichi() {
    try {
      var u = (IUIAutomation)new CUIAutomation(); IUIAutomationCondition c; u.CreatePropertyCondition(30003, 50015, out c); IUIAutomationElement r; u.ElementFromHandle(osd, out r); IUIAutomationElementArray all; r.FindAll(4, c, out all); int n; all.get_Length(out n); if (n != 1) return false;
      IUIAutomationElement e; all.GetElement(0, out e); object id, q; e.GetCurrentPropertyValue(30011, out id); e.GetCurrentPropertyValue(30047, out q); var s = ((string)id).ToLowerInvariant(); int p = (int)Math.Round(Convert.ToDouble(q));
      if (s == "brightnessslider") Say("Y " + p); else if (s == "keyboardbrightnessslider") Say("T " + p); else if (s == "volumeslider") { bool m; VOL.GetMute(out m); Say("V " + p + " " + (m ? 1 : 0) + " 1"); } else return false;
      return true;
    } catch (Exception) { return false; }
  }
  delegate uint PowerCb(IntPtr c, uint t, IntPtr p); [StructLayout(LayoutKind.Sequential)] struct DNSP { public IntPtr cb, ctx; }
  [DllImport("powrprof.dll")] static extern uint PowerSettingRegisterNotification(ref Guid g, uint f, ref DNSP r, out IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr p, IntPtr a, string c, string t); [DllImport("user32.dll")] static extern bool IsWindow(IntPtr h); [DllImport("user32.dll")] static extern int GetDpiForWindow(IntPtr h);
  [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr h, int i, int v); [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr h, uint c, byte a, uint f);

  // ---- bildirishnomalar: orolcha ko'rsatadi, Windows burchakdagi oynachasini chiqarmaydi (xabarlar markazida baribir turadi) ----
  // Har bir o'zgartirilgan dastur avval rec fayliga yoziladi. orool to'xtasa hammasi qaytadi; kompyuter birdan o'chsa, keyingi kirishda RunOnce qaytaradi.
  const string BK = @"Software\Microsoft\Windows\CurrentVersion\Notifications\Settings", RO = @"Software\Microsoft\Windows\CurrentVersion\RunOnce", RN = "noorBildirishnoma";
  static string rec; static volatile bool note; static readonly Dictionary<string, string> ours = new Dictionary<string, string>();
  // Bular Windows'da qoladi: himoya va tizim xabarlari, telefon qo'ng'irog'i (javob tugmasi o'sha oynachada)
  static readonly Regex QOLSIN = new Regex(@"^windows\.|inputswitchtoast|call|^Microsoft\.YourPhone_[^!]+!(App|YourPhoneSetup)$", RegexOptions.IgnoreCase);
  static void Recall() { try { if (File.Exists(rec)) foreach (var l in File.ReadAllLines(rec)) { var i = l.IndexOf('\t'); if (i > 0) ours[l.Substring(i + 1)] = l.Substring(0, i); } } catch (Exception) { } }
  static void Walk(RegistryKey k, string p, List<string> o) { foreach (var n in k.GetSubKeyNames()) using (var s = k.OpenSubKey(n)) { if (s == null) continue; if (s.ValueCount > 0) o.Add(p + n); Walk(s, p + n + "\\", o); } }
  static bool Zero(RegistryKey k, string v) { var x = k.GetValue(v); return x is int && (int)x == 0; }
  static void Take() {
    lock (ours) {
      if (!note || rec == null) return; var add = new List<string>(); var all = new List<string>();
      using (var b = Registry.CurrentUser.OpenSubKey(BK, true)) {
        if (b == null) return; Walk(b, "", all);
        foreach (var n in all) { if (QOLSIN.IsMatch(n)) continue; using (var k = b.OpenSubKey(n)) { if (ours.ContainsKey(n)) { if (k.GetValue("ShowBanner") == null) add.Add(n); continue; } // yozuvi yo'qolgan = dastur qayta o'rnatilgan; 1 bo'lsa odam o'zi yoqqan
          if (Zero(k, "ShowBanner") || Zero(k, "Enabled")) continue; // odamning o'zi o'chirgan: tegmaymiz
          var v = k.GetValue("ShowBanner"); ours[n] = v == null ? "-" : v.ToString(); add.Add(n); } }
        if (add.Count > 0) File.WriteAllLines(rec, ours.Select(x => x.Value + "\t" + x.Key));
        if (ours.Count > 0) using (var r = Registry.CurrentUser.CreateSubKey(RO)) r.SetValue(RN, "\"" + Process.GetCurrentProcess().MainModule.FileName + "\" --tikla \"" + rec + "\"");
        foreach (var n in add) using (var k = b.OpenSubKey(n, true)) k.SetValue("ShowBanner", 0, RegistryValueKind.DWord);
      }
    }
  }
  static void Give() {
    lock (ours) {
      if (rec == null || ours.Count == 0) return;
      using (var b = Registry.CurrentUser.OpenSubKey(BK, true)) foreach (var x in ours) using (var k = b.OpenSubKey(x.Key, true)) { if (k == null || !Zero(k, "ShowBanner")) continue; int v; if (int.TryParse(x.Value, out v)) k.SetValue("ShowBanner", v, RegistryValueKind.DWord); else k.DeleteValue("ShowBanner", false); }
      ours.Clear(); File.Delete(rec); using (var r = Registry.CurrentUser.OpenSubKey(RO, true)) if (r != null) r.DeleteValue(RN, false);
    }
  }
  static string Note(bool on) { note = on; if (!on) Give(); return "true"; }
  static string Seen(uint id) { UserNotificationListener.Current.RemoveNotification(id); return "true"; }
  // Dasturning Boshlash menyusidagi o'z belgisi (do'kondan yoki oddiy o'rnatilgan, farqi yo'q)
  static readonly HashSet<string> icons = new HashSet<string>();
  static bool Icon(string id) {
    lock (icons) if (!icons.Add(id)) return true; byte[] c = null;
    foreach (var n in new[] { "shell:AppsFolder\\" + id, id }) try {
      IShellItemImageFactory f; var g = typeof(IShellItemImageFactory).GUID; if (SHCreateItemFromParsingName(n, IntPtr.Zero, ref g, out f) != 0 || f == null) continue;
      IntPtr h; if (f.GetImage(new SIZE { x = 64, y = 64 }, 4, out h) != 0) continue; // 4 = faqat belgi
      try { DIB d; if (GetObject(h, Marshal.SizeOf(typeof(DIB)), out d) == 0 || d.bits == IntPtr.Zero || d.bpp != 32) continue;
        using (var src = new System.Drawing.Bitmap(d.w, d.h, d.stride, System.Drawing.Imaging.PixelFormat.Format32bppPArgb, d.bits)) using (var b = new System.Drawing.Bitmap(src)) { if (d.bh > 0) b.RotateFlip(System.Drawing.RotateFlipType.RotateNoneFlipY); using (var m = new MemoryStream()) { b.Save(m, System.Drawing.Imaging.ImageFormat.Png); c = m.ToArray(); } } } finally { DeleteObject(h); }
      break;
    } catch (Exception) { }
    if (c == null) return false; Say("G " + J(id) + " " + Convert.ToBase64String(c)); return true;
  }
  static bool Quiet() { ulong w = 0xD83063EA3BF1C75; uint st, n = 4; int v; return NtQueryWnfStateData(ref w, IntPtr.Zero, IntPtr.Zero, out st, out v, ref n) == 0 && v != 0; } // "Bezovta qilinmasin" yoqilgan
  // Xabar qaysi yozuvga tegishli: Phone Link hamma xabarini bitta nom bilan beradi, aslini oxirgi kelgan vaqtidan topamiz
  static string KeyOf(string id, long at) {
    var all = new List<string>(); string best = null; long bd = long.MaxValue; var pre = id.Contains("!") ? id.Substring(0, id.IndexOf('!') + 1) : null;
    using (var b = Registry.CurrentUser.OpenSubKey(BK)) {
      if (b == null) return null; Walk(b, "", all);
      foreach (var n in all) {
        bool same = string.Equals(n.Replace('/', '\\'), id, StringComparison.OrdinalIgnoreCase); if (!same && (pre == null || !n.StartsWith(pre, StringComparison.OrdinalIgnoreCase))) continue;
        using (var k = b.OpenSubKey(n)) { var t = k.GetValue("LastNotificationAddedTime"); long d = t is long ? Math.Abs((long)t - at) : long.MaxValue - 9; if (d > 40000000L) { if (same && best == null) best = n; continue; } if (QOLSIN.IsMatch(n)) d += 50000000L; if (d < bd) { bd = d; best = n; } }
      }
    }
    return best;
  }
  static bool Mine(string key) { // Windows ko'rsatmaganini biz ko'rsatamiz; odam o'zi o'chirib qo'yganini esa yo'q
    if (key == null) return false; using (var k = Registry.CurrentUser.OpenSubKey(BK + "\\" + key)) { if (k == null || !Zero(k, "ShowBanner")) return false; } lock (ours) return ours.ContainsKey(key) || key.StartsWith("Claude_");
  }
  // Har xabarda Windows shu kalitga vaqtini yozadi: o'zgarsa darrov qaraymiz, bo'lmasa siyrak
  [DllImport("advapi32.dll")] static extern int RegNotifyChangeKeyValue(Microsoft.Win32.SafeHandles.SafeRegistryHandle k, bool sub, int filter, Microsoft.Win32.SafeHandles.SafeWaitHandle ev, bool async);
  static void Notes() {
    HashSet<uint> seen = null; var ev = new AutoResetEvent(false); var bk = Registry.CurrentUser.OpenSubKey(BK); bool armed = false; int fast = 0;
    try {
      var l = UserNotificationListener.Current; if (l.GetAccessStatus() != UserNotificationListenerAccessStatus.Allowed && Wait(l.RequestAccessAsync()) != UserNotificationListenerAccessStatus.Allowed) { Say("X \"bildirishnomaga ruxsat yo'q\""); Thread.Sleep(600000); return; }
      while (true) {
        if (!note) { seen = null; Thread.Sleep(700); continue; }
        var all = Wait(l.GetNotificationsAsync(NotificationKinds.Toast)); var now = new HashSet<uint>(all.Select(x => x.Id));
        if (seen == null) Take();
        else foreach (var x in all.Where(q => !seen.Contains(q.Id))) {
          try {
            var id = x.AppInfo.AppUserModelId; Thread.Sleep(120); var key = KeyOf(id, x.CreationTime.UtcDateTime.ToFileTimeUtc()); bool mine = Mine(key); Take(); if (!mine || Quiet()) continue;
            var t = x.Notification.Visual.GetBinding("ToastGeneric").GetTextElements().Select(e => e.Text).Where(e => !string.IsNullOrWhiteSpace(e)).ToList(); if (t.Count == 0) continue;
            if (!Icon(id)) { var c = Cover(x.AppInfo.DisplayInfo.GetLogo(new Size(64, 64))); if (c != null) Say("G " + J(id) + " " + Convert.ToBase64String(c)); }
            var row = Row(x.Id); if (row != null) { if (row[1] != null && row[2] != "protocol") Clsid(id, x.AppInfo); lock (joy) { if (joy.Count > 60) joy.Clear(); joy[x.Id] = new[] { id, row[1], row[2] }; } }
            Say("N {\"id\":" + x.Id + ",\"tag\":" + J(row != null && id.StartsWith("Claude_") ? row[0] : null) + ",\"app\":" + J(id) + ",\"n\":" + J(x.AppInfo.DisplayInfo.DisplayName) + ",\"key\":" + J(key) + ",\"t\":[" + string.Join(",", t.Select(J)) + "]}");
          } catch (Exception e) { Say("X " + J(e.Message)); }
        }
        seen = now; if (!armed && bk != null) armed = RegNotifyChangeKeyValue(bk.Handle, true, 5, ev.SafeWaitHandle, true) == 0;
        if (ev.WaitOne(fast > 0 ? 350 : armed ? 2500 : 800)) { armed = false; fast = 4; Thread.Sleep(60); } else if (fast > 0) fast--;
      }
    } catch (Exception) { Give(); throw; } // o'qiy olmasak, Windows o'zi ko'rsataversin
  }

  // ---- xabarning aniq joyi: dastur xabarga ochilish manzilini yozib qo'yadi, Windows ham bosilganda shuni ishlatadi ----
  static readonly Dictionary<uint, string[]> joy = new Dictionary<uint, string[]>(); static readonly Dictionary<string, Guid> clsids = new Dictionary<string, Guid>();
  const string SQ = "winsqlite3.dll";
  [DllImport(SQ)] static extern int sqlite3_open_v2(byte[] f, out IntPtr db, int flags, IntPtr vfs); [DllImport(SQ)] static extern int sqlite3_close(IntPtr db); [DllImport(SQ)] static extern int sqlite3_busy_timeout(IntPtr db, int ms);
  [DllImport(SQ)] static extern int sqlite3_prepare_v2(IntPtr db, byte[] q, int n, out IntPtr st, IntPtr tail); [DllImport(SQ)] static extern int sqlite3_bind_int64(IntPtr st, int i, long v); [DllImport(SQ)] static extern int sqlite3_step(IntPtr st); [DllImport(SQ)] static extern int sqlite3_finalize(IntPtr st);
  [DllImport(SQ)] static extern IntPtr sqlite3_column_blob(IntPtr st, int i); [DllImport(SQ)] static extern int sqlite3_column_bytes(IntPtr st, int i);
  static byte[] Z(string s) { return Encoding.UTF8.GetBytes(s + "\0"); }
  static string[] Row(uint id) { // tag, manzil, turi. Faqat o'qiladi, matni olinmaydi
    IntPtr db, st; var f = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Microsoft\Windows\Notifications\wpndatabase.db");
    for (int k = 0; k < 4; k++, Thread.Sleep(150)) {
      if (sqlite3_open_v2(Z(f), out db, 1, IntPtr.Zero) != 0) { sqlite3_close(db); return null; }
      try {
        sqlite3_busy_timeout(db, 300); if (sqlite3_prepare_v2(db, Z("select Tag, Payload from Notification where Id=?1 and Type='toast'"), -1, out st, IntPtr.Zero) != 0) return null;
        try {
          sqlite3_bind_int64(st, 1, id); if (sqlite3_step(st) != 100) continue;
          var c = new string[2]; for (int i = 0; i < 2; i++) { var b = new byte[sqlite3_column_bytes(st, i)]; if (b.Length > 0) Marshal.Copy(sqlite3_column_blob(st, i), b, 0, b.Length); c[i] = Encoding.UTF8.GetString(b); }
          var h = Regex.Match(c[1], "<toast[^>]*>").Value; return new[] { c[0], Attr(h, "launch"), Attr(h, "activationType") };
        } finally { sqlite3_finalize(st); }
      } finally { sqlite3_close(db); }
    }
    return null;
  }
  static string Attr(string h, string n) { var m = Regex.Match(h, "\\s" + n + "\\s*=\\s*(\"([^\"]*)\"|'([^']*)')"); return m.Success ? System.Net.WebUtility.HtmlDecode(m.Groups[2].Value + m.Groups[3].Value) : null; }
  // Dasturning "xabar bosildi" manzili: reyestrda, Start menyusi yorlig'ida yoki do'kon paketida yoziladi
  static Guid Clsid(string app, Windows.ApplicationModel.AppInfo ai) {
    Guid g; lock (clsids) if (clsids.TryGetValue(app, out g)) return g;
    foreach (var root in new[] { Registry.CurrentUser, Registry.LocalMachine }) using (var k = root.OpenSubKey(@"Software\Classes\AppUserModelId\" + app)) if (k != null && Guid.TryParse(k.GetValue("CustomActivator") as string, out g)) goto bor;
    if (app.Contains("!")) { try { if (ai != null) Guid.TryParse(Regex.Match(File.ReadAllText(Path.Combine(ai.Package.InstalledLocation.Path, "AppxManifest.xml")), "ToastActivatorCLSID=\"([^\"]+)\"").Groups[1].Value, out g); } catch (Exception) { } }
    else foreach (var d in new[] { Environment.SpecialFolder.StartMenu, Environment.SpecialFolder.CommonStartMenu }) try {
      foreach (var f in Directory.GetFiles(Environment.GetFolderPath(d), "*.lnk", SearchOption.AllDirectories)) if (Prop(f, 5) as string == app) { var v = Prop(f, 26); if (v is Guid && (Guid)v != Guid.Empty) { g = (Guid)v; goto bor; } }
    } catch (Exception) { }
    bor: lock (clsids) clsids[app] = g; return g;
  }
  [DllImport("shell32.dll", CharSet = CharSet.Unicode)] static extern int SHGetPropertyStoreFromParsingName(string f, IntPtr b, int fl, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore o);
  [DllImport("ole32.dll")] static extern int PropVariantClear(ref PVAR v);
  static object Prop(string f, int n) {
    var iid = typeof(IPropertyStore).GUID; IPropertyStore o; if (SHGetPropertyStoreFromParsingName(f, IntPtr.Zero, 0, ref iid, out o) != 0) return null;
    PVAR v; var k = new PKEY { id = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), n = n }; if (o.GetValue(ref k, out v) != 0) return null;
    try { return v.vt == 31 ? Marshal.PtrToStringUni(v.p) : v.vt == 72 ? Marshal.PtrToStructure(v.p, typeof(Guid)) : null; } finally { PropVariantClear(ref v); Marshal.ReleaseComObject(o); }
  }
  [ComImport, Guid("53E31837-6600-4A81-9395-75CFFE746F94"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface INotificationActivationCallback { [PreserveSig] int Activate([MarshalAs(UnmanagedType.LPWStr)] string app, [MarshalAs(UnmanagedType.LPWStr)] string arg, IntPtr data, uint n); }
  [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int pid); [DllImport("user32.dll")] static extern void mouse_event(int f, int x, int y, int d, UIntPtr e);
  static void Front() { mouse_event(1, 0, 0, 0, UIntPtr.Zero); AllowSetForegroundWindow(-1); } // odam bosgani uchun ochilyapti: dastur oldinga chiqa olsin
  static bool Goto(uint id) {
    string[] j; lock (joy) joy.TryGetValue(id, out j); if (j == null || string.IsNullOrEmpty(j[1])) return false;
    Guid g; lock (clsids) clsids.TryGetValue(j[0], out g); Front();
    if (j[2] != "protocol" && g != Guid.Empty) { var o = (INotificationActivationCallback)Activator.CreateInstance(Type.GetTypeFromCLSID(g)); try { return o.Activate(j[0], j[1], IntPtr.Zero, 0) >= 0; } finally { Marshal.ReleaseComObject(o); } }
    Uri u; if (!Uri.TryCreate(j[1], UriKind.Absolute, out u) || u.IsFile || u.Scheme.Length < 3 || Wait(Windows.System.Launcher.QueryUriSupportAsync(u, Windows.System.LaunchQuerySupportType.Uri)) != Windows.System.LaunchQuerySupportStatus.Available) return false;
    return Wait(Windows.System.Launcher.LaunchUriAsync(u));
  }
  // Claude dasturining o'z havolasi aynan shu chatni ochadi. Oyna yig'ilgan yoki orqada qolgan bo'lsa, oldinga chiqaramiz
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
  static bool Chat(string id) {
    if (!Regex.IsMatch(id, "^local_[A-Za-z0-9-]{1,64}$")) return false; Front();
    using (Process.Start(new ProcessStartInfo("claude://code/continue?session=" + id) { UseShellExecute = true })) { }
    for (int k = 0; k < 24; k++) { // dastur yopiq bo'lsa, ochilib olguncha 6 soniyagacha
      Thread.Sleep(250); foreach (var p in Process.GetProcessesByName("claude")) using (p) {
        IntPtr h; try { h = p.MainWindowHandle; } catch (Exception) { continue; } if (h == IntPtr.Zero || !IsWindowVisible(h)) continue;
        if (GetForegroundWindow() == h && !IsIconic(h)) return true; Front(); if (IsIconic(h)) ShowWindow(h, 9); SetForegroundWindow(h);
      }
    }
    return true;
  }

  // ---- ekran: to'liq ekran, yoyilgan oyna, klaviatura tili, nusxa ----
  static void Screen() {
    int full = -1, big = -1, move = -1, ac = -1, caps = -1, n1 = 0, win = -99999; string lang = null, app = null; IntPtr was = IntPtr.Zero; uint seq = GetClipboardSequenceNumber();
    uint x1 = RegisterClipboardFormat("ExcludeClipboardContentFromMonitorProcessing"), x2 = RegisterClipboardFormat("Clipboard Viewer Ignore"), x3 = RegisterClipboardFormat("CanIncludeInClipboardHistory");
    while (true) {
      var h = GetForegroundWindow();
      if (h != IntPtr.Zero && h != own) {
        var sb = new StringBuilder(99); GetClassName(h, sb, 99); var c = sb.ToString(); var desk = c == "Progman" || c == "WorkerW";
        if (c != "Shell_TrayWnd" && c != "XamlExplorerHostIslandWindow" && c != "ForegroundStaging") {
          RECT r; GetWindowRect(h, out r); bool prim = r.l < GetSystemMetrics(0) && r.r > 0 && r.t < GetSystemMetrics(1), z = IsZoomed(h);
          int f = !desk && Full(h) || Behind(h) || Exclusive() ? 1 : 0, g = !desk && prim && z && f == 0 ? 1 : 0;
          if (f != full) Say("F " + (full = f)); if (g != big) Say("B " + (big = g));
          var e = Exe(h); if (e != null && e != app) Say("A " + (app = e));
        }
        uint pid; var k = ((int)(GetKeyboardLayout(GetWindowThreadProcessId(h, out pid)).ToInt64() & 0xffff)).ToString("x4");
        if ((GetAsyncKeyState(0x5B) & 0x8001) != 0) win = Environment.TickCount; // Win+Space: Windows o'zi ko'rsatadi
        if (lang != null && k != lang && h == was && Environment.TickCount - win > 2000) Say("K " + k); // oyna almashgani uchun emas, odam almashtirgani uchun
        lang = k; was = h;
      }
      var gi = new GUIINFO(); gi.size = Marshal.SizeOf(typeof(GUIINFO)); int mv = GetGUIThreadInfo(0, ref gi) && (gi.flags & 2) != 0 ? 1 : 0; if (mv != move) Say("Z " + (move = mv));
      var n = GetClipboardSequenceNumber(); if (n != seq) { seq = n; Say("C " + (IsClipboardFormatAvailable(x1) || IsClipboardFormatAvailable(x2) || IsClipboardFormatAvailable(x3) && !CanHistory(x3) ? 0 : 1)); }
      int cl = Console.CapsLock ? 1 : 0; if (cl != caps) Say("U " + (caps = cl));
      if (n1++ % 5 == 0) { POWER q; if (GetSystemPowerStatus(out q) && (q.flag & 128) == 0 && q.ac != 255 && q.ac != ac) Say("E " + (ac = q.ac) + " " + q.pct); }
      Thread.Sleep(180);
    }
  }
  // Butun asosiy ekranni egallagan va sarlavhasiz (yoki yoyilmagan) oyna: o'yin, video, taqdimot
  static bool Full(IntPtr h) {
    RECT r; if (!GetWindowRect(h, out r)) return false; int w = GetSystemMetrics(0), t = GetSystemMetrics(1);
    return r.l <= 0 && r.t <= 0 && r.r >= w && r.b >= t && r.l < w && r.t < t && (!IsZoomed(h) || (GetWindowLong(h, -16) & 0xC00000) != 0xC00000);
  }
  // Bosib turilgan oyna boshqa ekranda yoki kichik bo'lsa ham, asosiy ekran tepasida nima ko'rinib turganiga qaraymiz
  static bool Behind(IntPtr fg) {
    bool res = false; int x = GetSystemMetrics(0) / 2;
    EnumWindows((h, _) => {
      if (h == own || !IsWindowVisible(h) || IsIconic(h)) return true; int ex = GetWindowLong(h, -20), cl; if ((ex & 0x080800A0) != 0) return true; // qoplama, asbob oynasi, bosilmaydigan
      if (DwmGetWindowAttribute(h, 14, out cl, 4) == 0 && cl != 0) return true; RECT r; GetWindowRect(h, out r); if (r.l > x || r.r <= x || r.t > 2 || r.b <= 2) return true;
      var sb = new StringBuilder(99); GetClassName(h, sb, 99); var c = sb.ToString(); res = c != "Progman" && c != "WorkerW" && Full(h); return false;
    }, IntPtr.Zero); return res;
  }
  static bool Exclusive() { int s; return SHQueryUserNotificationState(out s) == 0 && (s == 3 || s == 4); } // D3D to'liq ekran, taqdimot rejimi
  static string Exe(IntPtr h) {
    uint pid; GetWindowThreadProcessId(h, out pid); var p = PathOf(pid);
    if (p != null && p.EndsWith("ApplicationFrameHost.exe", StringComparison.OrdinalIgnoreCase)) { uint sub = 0; EnumChildWindows(h, (c, _) => { uint q; GetWindowThreadProcessId(c, out q); if (q != pid) { sub = q; return false; } return true; }, IntPtr.Zero); if (sub != 0) p = PathOf(sub); } // Store dasturlari
    return p;
  }
  static string PathOf(uint pid) { var h = OpenProcess(0x1000, false, pid); if (h == IntPtr.Zero) return null; try { var sb = new StringBuilder(1024); int n = 1024; return QueryFullProcessImageName(h, 0, sb, ref n) ? sb.ToString() : null; } finally { CloseHandle(h); } }
  static string OpenApps() {
    var o = new Dictionary<string, string>();
    EnumWindows((h, _) => {
      if (h == own || !IsWindowVisible(h) || GetWindowTextLength(h) == 0 || GetWindow(h, 4) != IntPtr.Zero || (GetWindowLong(h, -20) & 0x08000080) != 0) return true; int cl; if (DwmGetWindowAttribute(h, 14, out cl, 4) == 0 && cl != 0) return true;
      var p = Exe(h); if (p == null) return true; var k = Path.GetFileName(p).ToLowerInvariant(); if (o.ContainsKey(k)) return true;
      string n = null; try { n = FileVersionInfo.GetVersionInfo(p).FileDescription; } catch (Exception) { } o[k] = string.IsNullOrWhiteSpace(n) ? Path.GetFileNameWithoutExtension(p) : n.Trim(); return true;
    }, IntPtr.Zero);
    return "[" + string.Join(",", o.Select(x => "{\"exe\":" + J(x.Key) + ",\"n\":" + J(x.Value) + "}")) + "]";
  }
  static bool CanHistory(uint f) { if (!OpenClipboard(IntPtr.Zero)) return false; try { var h = GetClipboardData(f); if (h == IntPtr.Zero) return false; var p = GlobalLock(h); if (p == IntPtr.Zero) return false; var v = Marshal.ReadInt32(p); GlobalUnlock(h); return v != 0; } finally { CloseClipboard(); } }

  // ---- rasmdagi matn (Windows'ning o'z vositasi, internetsiz) ----
  static string Ocr(string file) {
    var e = Windows.Media.Ocr.OcrEngine.TryCreateFromUserProfileLanguages(); if (e == null) return "{\"error\":\"til\"}";
    var f = Wait(Windows.Storage.StorageFile.GetFileFromPathAsync(file));
    using (var s = Wait(f.OpenAsync(Windows.Storage.FileAccessMode.Read))) {
      var d = Wait(Windows.Graphics.Imaging.BitmapDecoder.CreateAsync(s)); var b = Wait(d.GetSoftwareBitmapAsync());
      return "{\"text\":" + J(string.Join("\n", Wait(e.RecognizeAsync(b)).Lines.Select(l => l.Text))) + "}";
    }
  }

  // ---- Yandex Music hali hech narsa chalmagan bo'lsa, uning o'z "chalish" tugmasi bosiladi ----
  static string Yandex() {
    var rx = new Regex("^(Play|Playback|Воспроизведение|Воспроизвести|Слушать)$"); var t = Stopwatch.StartNew();
    var u = (IUIAutomation)new CUIAutomation(); IUIAutomationCondition c; u.CreatePropertyCondition(30003, 50000, out c);
    while (t.ElapsedMilliseconds < 15000) {
      foreach (var p in Process.GetProcesses().Where(x => (x.ProcessName.Contains("Музыка") || x.ProcessName.ToLower().Contains("yandexmusic") || x.ProcessName == "Yandex Music") && x.MainWindowHandle != IntPtr.Zero)) {
        try {
          IUIAutomationElement r; u.ElementFromHandle(p.MainWindowHandle, out r); IUIAutomationElementArray all; r.FindAll(4, c, out all); int n; all.get_Length(out n);
          for (int i = 0; i < n; i++) { IUIAutomationElement el; all.GetElement(i, out el); object name, ok; el.GetCurrentPropertyValue(30005, out name); el.GetCurrentPropertyValue(30010, out ok); if (rx.IsMatch(name as string ?? "") && (bool)ok) { object pat; el.GetCurrentPattern(10000, out pat); ((IUIAutomationInvokePattern)pat).Invoke(); return "true"; } }
        } catch (Exception) { }
      }
      Thread.Sleep(300);
    }
    return "false";
  }

  [StructLayout(LayoutKind.Sequential)] struct RECT { public int l, t, r, b; }
  [StructLayout(LayoutKind.Sequential)] struct GUIINFO { public int size, flags; public IntPtr a, b, c, d, e, f; public RECT r; }
  [StructLayout(LayoutKind.Sequential)] struct MSG { public IntPtr h; public uint m; public IntPtr w, l; public uint t; public int x, y; }
  [StructLayout(LayoutKind.Sequential)] struct POWER { public byte ac, flag, pct, saver; public int left, all; }
  [DllImport("user32.dll")] static extern int GetMessage(out MSG m, IntPtr h, uint a, uint b);
  [DllImport("user32.dll")] static extern bool PeekMessage(out MSG m, IntPtr h, uint a, uint b, uint r);
  [DllImport("user32.dll")] static extern bool PostThreadMessage(uint t, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr h, int id, uint mod, uint vk);
  [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h, int id);
  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int k);
  [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
  [DllImport("kernel32.dll")] static extern bool GetSystemPowerStatus(out POWER p);
  [DllImport("ntdll.dll")] static extern int NtQueryWnfStateData(ref ulong s, IntPtr t, IntPtr e, out uint c, out int b, ref uint n);
  [StructLayout(LayoutKind.Sequential)] public struct SIZE { public int x, y; }
  [StructLayout(LayoutKind.Sequential)] struct DIB { public int type, w, h, stride; public short planes, bpp; public IntPtr bits; public int bs, bw, bh; public short p2, b2; public int comp, size, xp, yp, used, imp, r, g, b; public IntPtr sec; public int off; }
  [DllImport("shell32.dll", CharSet = CharSet.Unicode)] static extern int SHCreateItemFromParsingName(string n, IntPtr c, ref Guid g, out IShellItemImageFactory f);
  [DllImport("gdi32.dll")] static extern int GetObject(IntPtr h, int n, out DIB d);
  [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr h);
  delegate bool WinProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(WinProc f, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h, WinProc f, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr h);
  [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint k);
  [DllImport("user32.dll")] static extern bool GetGUIThreadInfo(uint t, ref GUIINFO i);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int n);
  [DllImport("shell32.dll")] static extern int SHQueryUserNotificationState(out int s);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint a, bool b, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, int f, StringBuilder s, ref int n);
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern int GetSystemMetrics(int i);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern IntPtr GetKeyboardLayout(uint thread);
  [DllImport("user32.dll")] static extern uint GetClipboardSequenceNumber();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern uint RegisterClipboardFormat(string s);
  [DllImport("user32.dll")] static extern bool IsClipboardFormatAvailable(uint f);
  [DllImport("user32.dll")] static extern bool OpenClipboard(IntPtr h);
  [DllImport("user32.dll")] static extern bool CloseClipboard();
  [DllImport("user32.dll")] static extern IntPtr GetClipboardData(uint f);
  [DllImport("kernel32.dll")] static extern IntPtr GlobalLock(IntPtr h);
  [DllImport("kernel32.dll")] static extern bool GlobalUnlock(IntPtr h);
}

// Windows interfeyslari: faqat kerakli chaqiriqlar, qolgan o'rinlar tartib buzilmasligi uchun bo'sh
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumerator { }
[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMMDeviceEnumerator { [PreserveSig] int _1(); [PreserveSig] int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice d); }
[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMMDevice { [PreserveSig] int Activate(ref Guid id, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); [PreserveSig] int OpenPropertyStore(int a, out IPropertyStore s); [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string s); }
[ComImport, Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAudioClient { [PreserveSig] int Initialize(int m, uint f, long d, long p, IntPtr w, IntPtr s); [PreserveSig] int _2(); [PreserveSig] int _3(); [PreserveSig] int _4(); [PreserveSig] int _5(); [PreserveSig] int GetMixFormat(out IntPtr w); [PreserveSig] int _7(); [PreserveSig] int Start(); [PreserveSig] int Stop(); [PreserveSig] int _10(); [PreserveSig] int _11(); [PreserveSig] int GetService(ref Guid id, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
[ComImport, Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAudioCaptureClient { [PreserveSig] int GetBuffer(out IntPtr p, out int n, out int f, out long a, out long b); [PreserveSig] int ReleaseBuffer(int n); [PreserveSig] int GetNextPacketSize(out int n); }
[ComImport, Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAudioMeterInformation { [PreserveSig] int GetPeakValue(out float p); }
[ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAudioEndpointVolume { [PreserveSig] int _1(); [PreserveSig] int _2(); [PreserveSig] int _3(); [PreserveSig] int _4(); [PreserveSig] int SetMasterVolumeLevelScalar(float v, ref Guid c); [PreserveSig] int _6(); [PreserveSig] int GetMasterVolumeLevelScalar(out float v); [PreserveSig] int _8(); [PreserveSig] int _9(); [PreserveSig] int _10(); [PreserveSig] int _11(); [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid c); [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m); }
[StructLayout(LayoutKind.Sequential)] struct PKEY { public Guid id; public int n; }
[StructLayout(LayoutKind.Sequential)] struct PVAR { public ushort vt, a, b, c; public IntPtr p, q; }
[ComImport, Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IPropertyStore { [PreserveSig] int _1(); [PreserveSig] int _2(); [PreserveSig] int GetValue(ref PKEY k, out PVAR v); }
[ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IShellItemImageFactory { [PreserveSig] int GetImage(Dastur.SIZE s, int f, out IntPtr h); }
[ComImport, Guid("ff48dba4-60ef-4201-aa87-54103eef594e")] class CUIAutomation { }
[ComImport, Guid("352ffba8-0973-437c-a61f-f64cafd81df9"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IUIAutomationCondition { }
[ComImport, Guid("30cbe57d-d9d0-452a-ab13-7ac5ac4825ee"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IUIAutomation { void _3(); void _4(); void _5(); void ElementFromHandle(IntPtr h, out IUIAutomationElement e); void _7(); void _8(); void _9(); void _10(); void _11(); void _12(); void _13(); void _14(); void _15(); void _16(); void _17(); void _18(); void _19(); void _20(); void _21(); void _22(); void CreatePropertyCondition(int id, [MarshalAs(UnmanagedType.Struct)] object v, out IUIAutomationCondition c); }
[ComImport, Guid("d22108aa-8ac5-49a5-837b-37bbb3d7591e"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IUIAutomationElement { void _3(); void _4(); void _5(); void FindAll(int scope, IUIAutomationCondition c, out IUIAutomationElementArray a); void _7(); void _8(); void _9(); void GetCurrentPropertyValue(int id, [MarshalAs(UnmanagedType.Struct)] out object v); void _11(); void _12(); void _13(); void _14(); void _15(); void GetCurrentPattern(int id, [MarshalAs(UnmanagedType.IUnknown)] out object p); }
[ComImport, Guid("14314595-b4bc-4055-95f2-58f2e42c9855"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IUIAutomationElementArray { void get_Length(out int n); void GetElement(int i, out IUIAutomationElement e); }
[ComImport, Guid("fb377fbe-8ea6-46d5-9c73-6499642d3059"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IUIAutomationInvokePattern { void Invoke(); }
