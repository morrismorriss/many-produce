import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The phone quick add (mobile.html), built on its own as a static site for
// GitHub Pages. Relative paths so it works at any address.
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    target: "es2021",
    outDir: "dist-mobile",
    rollupOptions: { input: { index: "mobile.html" } },
  },
});
