import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/fonts.css";
import "./styles/tokens.css";
import Hub from "./hub/Hub.jsx";
import Quti from "./quti/Quti.jsx";
import Ooqi from "./ooqi/Ooqi.jsx";
import { ToastHost } from "./ui/toast.jsx";

// Oynaga tasodifan tashlangan fayl sahifani almashtirib yubormasin
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", (e) => e.preventDefault());

const route = (location.hash.replace(/^#\/?/, "") || "hub").split("?")[0];
document.title = route === "quti" ? "toopla" : route === "ooqi" ? "ooqi" : "noor apps";

createRoot(document.getElementById("root")).render(
  <ToastHost>{route === "quti" ? <Quti /> : route === "ooqi" ? <Ooqi /> : <Hub />}</ToastHost>
);
