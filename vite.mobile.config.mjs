// Telefon uchun yig'ish: mobile/ → android/assets/www (eski WebView ham tushunadigan kod)
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
const root = path.join(import.meta.dirname, "mobile");
export default defineConfig({
  root, plugins: [react()], base: "./",
  build: { outDir: path.join(import.meta.dirname, "android", "assets", "www"), emptyOutDir: true, target: "chrome66", cssTarget: "chrome66" },
});
