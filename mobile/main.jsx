import "./bridge.js";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../src/styles/tokens.css";
import Phone from "./Phone.jsx";
import { AppIcon } from "../src/brand.jsx";
import { ToastHost } from "../src/ui/toast.jsx";
import "./mobile.css";

const api = window.nur.ooqi;

function Boot() {
  const [p, setP] = useState(() => api.progress());
  useEffect(() => {
    if (p === 100 || p < 0) return;
    const t = setInterval(() => setP(api.progress()), 200);
    return () => clearInterval(t);
  }, [p]);
  if (p === 100) return <Phone />;
  return (
    <div className="boot">
      <AppIcon app="ooqi" size={76} />
      <h1>ooqi</h1>
      {p < 0
        ? <p>Lug'atni o'rnatib bo'lmadi. Telefonda kamida 300 MB bo'sh joy qoldirib, ilovani qayta oching.</p>
        : <><div className="boot-bar"><i style={{ width: Math.max(4, p) + "%" }} /></div><p>Lug'at tayyorlanyapti — faqat birinchi marta</p></>}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<ToastHost><Boot /></ToastHost>);
