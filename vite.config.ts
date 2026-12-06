import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  root: resolve(import.meta.dirname, "apps/desktop/src/renderer"),
  base: "./",
  build: {
    outDir: resolve(import.meta.dirname, "dist/apps/desktop/src/renderer"),
    emptyOutDir: true,
  },
});
