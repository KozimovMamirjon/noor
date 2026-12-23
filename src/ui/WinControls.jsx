// Oyna tugmalari — o'ngda, Windows tartibida (kichraytirish, kattalashtirish, yopish).
// Odatda kulrang to'rtburchaklar; kursor kelganda rangga kiradi (sariq, yashil, qizil).
import React from "react";

export function WinControls() {
  const act = (a) => (e) => { e.stopPropagation(); window.nur.win.act(a); };
  return (
    <div className="wc no-drag" onDoubleClick={(e) => e.stopPropagation()}>
      <button className="wc-b min" onClick={act("min")} title="Kichraytirish" aria-label="Kichraytirish">
        <svg viewBox="0 0 12 12"><path d="M3 6h6" /></svg>
      </button>
      <button className="wc-b max" onClick={act("max")} title="Kattalashtirish" aria-label="Kattalashtirish">
        <svg viewBox="0 0 12 12"><rect x="3.2" y="3.2" width="5.6" height="5.6" rx="1" /></svg>
      </button>
      <button className="wc-b close" onClick={act("close")} title="Yopish" aria-label="Yopish">
        <svg viewBox="0 0 12 12"><path d="M3.6 3.6l4.8 4.8M8.4 3.6 3.6 8.4" /></svg>
      </button>
    </div>
  );
}

// Ilovaning eng tepasidagi yupqa oyna qatori: chapda nom, o'ngda tugmalar. Ikki marta bosish — kattalashtirish.
export function WinBar({ title }) {
  return (
    <div className="winbar" onDoubleClick={onTitleDbl}>
      <span className="winbar-t">{title}</span>
      <WinControls />
    </div>
  );
}

export const onTitleDbl = (e) => {
  if (e.target instanceof Element && e.target.closest(".no-drag, button, input")) return;
  window.nur.win.act("max");
};
