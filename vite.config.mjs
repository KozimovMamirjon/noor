import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { outDir: "dist", emptyOutDir: true, rollupOptions: { input: ["index.html", "orool.html", "orool-tanlash.html"] } },
  server: { port: 5173, strictPort: true },
});
