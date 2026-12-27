const { contextBridge, ipcRenderer, webUtils } = require("electron");
const on = (ch) => (fn) => ipcRenderer.on("orool:" + ch, (_e, ...a) => fn(...a));
const ask = (ch) => (...a) => ipcRenderer.invoke("orool:" + ch, ...a);
contextBridge.exposeInMainWorld("orool", {
  init: ask("init"), save: ask("save"), rect: (r) => ipcRenderer.send("orool:rect", r), focus: (f) => ipcRenderer.send("orool:focus", f),
  media: ask("media"), pauseAll: ask("pauseAll"), yandex: ask("yandex"), tur: ask("tur"), copy: ask("copy"), pick: ask("pick"), scan: ask("scan"),
  translate: ask("translate"), rate: ask("rate"), apps: ask("apps"), openApp: ask("openApp"), noteOpen: ask("noteOpen"), chat: ask("chat"), center: ask("center"), answer: (id, ha) => ipcRenderer.send("orool:answer", id, ha), recent: ask("recent"), info: ask("info"),
  drag: (p) => ipcRenderer.invoke("orool:drag", p), zip: ask("zip"), small: ask("small"), toProject: ask("toProject"), toToopla: ask("toToopla"), openPath: ask("openPath"),
  folder: ask("folder"), phone: ask("phone"), prayers: ask("prayers"), pathOf: (f) => webUtils.getPathForFile(f),
  on: { sys: on("sys"), cover: on("cover"), clip: on("clip"), mouse: on("mouse"), blur: on("blur"), open: on("open"), download: on("download"), phoneFile: on("phoneFile"), settings: on("settings"), note: on("note"), icon: on("icon"), ask: on("ask"), askEnd: on("askEnd") },
  snip: { ready: ask("snip:ready"), done: (r) => ipcRenderer.send("orool:snip:done", r) },
});
