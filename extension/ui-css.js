// Kengaytma interfeysi uslublari (Shadow DOM ichida, sayt CSP'si ta'sir qilmaydi).
self.__qutiCSS = `
:host { all: initial; }
* { box-sizing: border-box; }
button { all: unset; cursor: pointer; box-sizing: border-box; }
svg { display: block; flex: none; }
.hover-btn, .panel, .toast { font: 500 13px/1.35 "Inter", "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, sans-serif; color: #f4f4f5; -webkit-font-smoothing: antialiased; letter-spacing: -0.005em; }

/* ---- rasm ustidagi tugma ---- */
.hover-btn {
  position: fixed; display: flex; align-items: center; justify-content: center; gap: 0;
  width: 34px; height: 34px; padding: 0; border-radius: 999px;
  background: rgba(16,16,18,.78); color: #fff;
  backdrop-filter: blur(14px) saturate(1.4); -webkit-backdrop-filter: blur(14px) saturate(1.4);
  box-shadow: 0 0 0 1px rgba(255,255,255,.14) inset, 0 8px 24px rgba(0,0,0,.35);
  opacity: 0; transform: scale(.85); pointer-events: none;
  transition: opacity .14s, transform .18s cubic-bezier(.2,.9,.3,1.2), background .15s, padding .18s, gap .18s;
}
.hover-btn svg { width: 21px; height: 21px; }
.hover-btn.show { opacity: 1; transform: none; pointer-events: auto; }
.hover-btn:hover { background: linear-gradient(135deg, #4f6bff, #7b5cff); transform: scale(1.08); }
.hover-btn.busy svg { animation: pulse .8s ease-in-out infinite; }
@keyframes pulse { 50% { opacity: .35; } }

/* ---- saqlash paneli ---- */
.panel {
  position: fixed; top: 14px; right: 14px; width: 312px; max-height: calc(100vh - 28px); overflow: hidden auto;
  background: rgba(22,22,25,.94); border-radius: 18px;
  backdrop-filter: blur(24px) saturate(1.3); -webkit-backdrop-filter: blur(24px) saturate(1.3);
  box-shadow: 0 0 0 1px rgba(255,255,255,.09) inset, 0 24px 70px rgba(0,0,0,.55), 0 2px 8px rgba(0,0,0,.3);
  opacity: 0; transform: translateY(-10px) scale(.98); pointer-events: none;
  transition: opacity .18s, transform .22s cubic-bezier(.2,.9,.3,1);
  scrollbar-width: none;
}
.panel.show { opacity: 1; transform: none; pointer-events: auto; }
.hero { position: relative; height: 168px; margin: 6px 6px 0; border-radius: 13px; overflow: hidden; background: #2a2a30; }
.hero img { width: 100%; height: 100%; object-fit: cover; display: block; }
.hero .ph { width: 100%; height: 100%; display: grid; place-items: center; color: #7c7c86; }
.hero .ph svg { width: 40px; height: 40px; }
.shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,.78)); }
.cap { position: absolute; left: 12px; right: 12px; bottom: 10px; display: flex; flex-direction: column; gap: 1px; }
.cap b { font-weight: 650; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 1px 8px rgba(0,0,0,.5); }
.cap span { font-size: 12px; color: rgba(255,255,255,.72); }
.status { display: flex; align-items: center; gap: 10px; padding: 14px 12px 6px 16px; }
.st { width: 18px; height: 18px; display: grid; place-items: center; color: #fff; flex: none; }
.panel[data-state="err"] .st { color: #ff6b70; }
.panel[data-state="dup"] .st { color: #a5b4ff; }
.st svg { width: 18px; height: 18px; }
.msg { flex: 1; font-weight: 600; font-size: 13.5px; min-width: 0; }
.panel[data-state="err"] .msg { color: #ffb3b5; font-weight: 500; font-size: 12.5px; }
.x { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; color: #8d8d96; transition: background .12s, color .12s; }
.x:hover { background: rgba(255,255,255,.08); color: #fff; }
.x svg { width: 15px; height: 15px; }
.spin { width: 15px; height: 15px; border-radius: 50%; border: 2px solid rgba(255,255,255,.18); border-top-color: #fff; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.body { padding: 0 6px 6px; }
.note { margin: 2px 12px 8px 44px; padding: 8px 10px; border-radius: 10px; font-size: 12px; line-height: 1.4; color: #ffe2a8; background: rgba(255,190,70,.1); box-shadow: inset 0 0 0 1px rgba(255,190,70,.25); }
.sec { padding: 4px 0 6px; }
.sub { padding: 6px 10px 4px 38px; color: #7c7c86; font-size: 12.5px; }
.sh { display: flex; align-items: center; gap: 8px; padding: 6px 10px 8px; color: #b9b2ff; font-size: 12px; font-weight: 600; }
.sh svg { width: 15px; height: 15px; }
.ai.wait .sh { color: #7c7c86; }
.ai.wait .sh svg { animation: pulse 1s ease-in-out infinite; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 10px; }
.chips:empty { display: none; }
.chip { display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 10px 0 7px; border-radius: 999px; font-size: 12.5px; font-weight: 550;
  background: rgba(123,92,255,.16); color: #d6d0ff; box-shadow: 0 0 0 1px rgba(150,130,255,.28) inset; transition: background .12s, transform .12s; }
.chip svg { width: 13px; height: 13px; }
.chip:hover { background: rgba(123,92,255,.32); }
.chip:active { transform: scale(.96); }
.rows { display: flex; flex-direction: column; }
.row { display: flex; align-items: center; gap: 12px; height: 36px; padding: 0 10px; border-radius: 10px; color: #e4e4e7; font-size: 13.5px; transition: background .12s; }
.row svg { width: 16px; height: 16px; color: #8d8d96; }
.row span { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.row i { opacity: 0; color: #8fa0ff; transition: opacity .12s; }
.row i svg { color: inherit; }
.row:hover { background: rgba(255,255,255,.06); }
.row.on i { opacity: 1; }
.row.on span { color: #fff; font-weight: 600; }
.row.on svg { color: #8fa0ff; }
.rows { max-height: 216px; overflow-y: auto; scrollbar-width: thin; }
.sec.ai .sh span { color: #a9b4ff; }
.new { display: flex; align-items: center; gap: 12px; height: 36px; padding: 0 10px; border-radius: 10px; color: #8d8d96; cursor: text; }
.new svg { width: 16px; height: 16px; }
.new input { all: unset; flex: 1; font: inherit; color: #f4f4f5; font-size: 13.5px; }
.new input::placeholder { color: #6b6b74; }
.new:focus-within { background: rgba(255,255,255,.05); }
.view { margin: 6px 4px 4px; height: 38px; border-radius: 11px; display: flex; align-items: center; justify-content: center; gap: 8px;
  background: rgba(255,255,255,.07); color: #f4f4f5; font-weight: 600; font-size: 13px; width: calc(100% - 8px); transition: background .12s; }
.view svg { width: 15px; height: 15px; }
.view:hover { background: rgba(255,255,255,.12); }
.life { position: sticky; bottom: 0; height: 3px; margin: 0 40px 6px; border-radius: 3px; background: rgba(255,255,255,.08); overflow: hidden; }
.life::after { content: ""; position: absolute; inset: 0; background: rgba(255,255,255,.55); transform-origin: left; transform: scaleX(0); }
.panel.ticking .life::after { animation: life var(--life, 3.5s) linear forwards; }
.panel.hold .life::after { animation-play-state: paused; }
@keyframes life { from { transform: scaleX(1); } to { transform: scaleX(0); } }

/* ---- pastdagi bildirishnoma ---- */
.toast {
  position: fixed; left: 50%; bottom: 22px; display: flex; align-items: center; gap: 10px;
  padding: 8px 8px 8px 10px; min-width: 280px; border-radius: 14px; overflow: hidden;
  background: rgba(22,22,25,.95); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
  box-shadow: 0 0 0 1px rgba(255,255,255,.1) inset, 0 18px 50px rgba(0,0,0,.5);
  transform: translate(-50%, 14px); opacity: 0; transition: all .22s cubic-bezier(.2,.9,.3,1);
}
.toast.show { transform: translate(-50%, 0); opacity: 1; }
.toast .logo { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: linear-gradient(135deg, #4f7cff, #2a2fb8); color: #fff; flex: none; }
.toast .logo svg { width: 20px; height: 20px; }
.toast.err .logo { background: #3a1d20; color: #ff6b70; }
.toast .tx { flex: 1; font-weight: 600; }
.toast .go { height: 28px; padding: 0 12px; border-radius: 9px; background: rgba(255,255,255,.1); font-weight: 600; font-size: 12.5px; }
.toast .go:hover { background: rgba(255,255,255,.17); }
.toast .bar { position: absolute; left: 48px; right: 60px; bottom: 5px; height: 2px; border-radius: 2px; background: rgba(255,255,255,.5); transform-origin: left; animation: life 3s linear forwards; }
`;
