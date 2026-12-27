const { contextBridge, ipcRenderer, webUtils } = require("electron");

const on = (ch, fn) => {
  const h = (_e, p) => fn(p);
  ipcRenderer.on(ch, h);
  return () => ipcRenderer.removeListener(ch, h);
};

contextBridge.exposeInMainWorld("nur", {
  info: () => ipcRenderer.invoke("app:info"),
  openApp: (id) => ipcRenderer.invoke("app:open", id),
  installApp: (id) => ipcRenderer.invoke("app:install", id),
  removeApp: (id) => ipcRenderer.invoke("app:remove", id),
  onAppProgress: (fn) => on("app:progress", fn),
  onAppChanged: (fn) => on("app:changed", fn),
  openHub: () => ipcRenderer.invoke("app:openHub"),
  yangilash: {
    holat: () => ipcRenderer.invoke("yangilash:holat"),
    tekshir: () => ipcRenderer.invoke("yangilash:tekshir"),
    ornat: () => ipcRenderer.invoke("yangilash:ornat"),
    onHolat: (fn) => on("yangilash:holat", fn),
  },
  orool: {
    toggle: (on) => ipcRenderer.invoke("orool:toggle", on),
    set: (patch) => ipcRenderer.invoke("orool:settings", patch),
    apps: () => ipcRenderer.invoke("orool:ochiq"),
  },
  setAutostart: (on) => ipcRenderer.invoke("app:autostart", on),
  pickLibrary: () => ipcRenderer.invoke("settings:pickLibrary"),
  setSettings: (p) => ipcRenderer.invoke("settings:set", p),
  openExternal: (u) => ipcRenderer.invoke("shell:openExternal", u),
  openPath: (p) => ipcRenderer.invoke("shell:openPath", p),
  pathForFile: (f) => webUtils.getPathForFile(f),
  lib: {
    list: () => ipcRenderer.invoke("lib:list"),
    importPaths: (p) => ipcRenderer.invoke("lib:importPaths", p),
    importDialog: () => ipcRenderer.invoke("lib:importDialog"),
    importUrl: (u) => ipcRenderer.invoke("lib:importUrl", u),
    importClipboard: () => ipcRenderer.invoke("lib:importClipboard"),
    update: (id, patch, silent) => ipcRenderer.invoke("lib:update", id, patch, silent),
    tagMany: (ids, add, remove) => ipcRenderer.invoke("lib:tagMany", ids, add, remove),
    remove: (ids) => ipcRenderer.invoke("lib:remove", ids),
    reveal: (id) => ipcRenderer.invoke("lib:reveal", id),
    openFile: (id) => ipcRenderer.invoke("lib:openFile", id),
    copy: (id) => ipcRenderer.invoke("lib:copy", id),
    startDrag: (id) => ipcRenderer.send("lib:startDrag", id),
  },
  win: {
    act: (a) => ipcRenderer.invoke("win:act", a),
    onState: (fn) => on("win:state", fn),
  },
  col: {
    list: () => ipcRenderer.invoke("col:list"),
    create: (name, ids) => ipcRenderer.invoke("col:create", name, ids),
    rename: (id, name) => ipcRenderer.invoke("col:rename", id, name),
    remove: (id) => ipcRenderer.invoke("col:delete", id),
    collect: (ids, colId, on) => ipcRenderer.invoke("col:collect", ids, colId, on),
    exportTo: (id) => ipcRenderer.invoke("col:export", id),
  },
  onLibraryChanged: (fn) => on("library:changed", fn),
  onBridgeSaved: (fn) => on("bridge:saved", fn),
  onFocusItem: (fn) => on("quti:focus", fn),
  tools: {
    status: () => ipcRenderer.invoke("tools:status"),
    installYtDlp: () => ipcRenderer.invoke("tools:installYtDlp"),
  },
  ooqi: {
    status: () => ipcRenderer.invoke("ooqi:status"),
    suggest: (q, pair) => ipcRenderer.invoke("ooqi:suggest", q, pair),
    lookup: (q, pair, want) => ipcRenderer.invoke("ooqi:lookup", q, pair, want),
    wod: () => ipcRenderer.invoke("ooqi:wod"),
    user: () => ipcRenderer.invoke("ooqi:user"),
    history: (item) => ipcRenderer.invoke("ooqi:history", item),
    clearHistory: () => ipcRenderer.invoke("ooqi:clearHistory"),
    toggleSaved: (item) => ipcRenderer.invoke("ooqi:toggleSaved", item),
    setPref: (p) => ipcRenderer.invoke("ooqi:setPref", p),
  },
  ai: {
    status: () => ipcRenderer.invoke("ai:status"),
    retry: () => ipcRenderer.invoke("ai:retry"),
    onStatus: (fn) => on("ai:status", fn),
  },
});
