import React, { createContext, useCallback, useContext, useState } from "react";

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

export function ToastHost({ children }) {
  const [list, setList] = useState([]);
  // toast(text, {kind: "ok"|"err"|"busy", id, ms})  — bir xil id bilan chaqirsangiz, almashtiradi
  const toast = useCallback((text, opts = {}) => {
    const id = opts.id || Math.random().toString(36).slice(2);
    setList((l) => [...l.filter((t) => t.id !== id), { id, text, kind: opts.kind || "ok" }]);
    if (opts.kind !== "busy") setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), opts.ms || 2600);
    return id;
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="toasts">
        {list.map((t) => (
          <div key={t.id} className={"toast " + t.kind}>
            <span className="dot" />
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
