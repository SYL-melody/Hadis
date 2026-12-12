// Explicit local build. No development server, application HTML or product entry point.
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "vite";
import assert from "node:assert/strict";

export const preview = resolve("test-results/m3-5/preview");
export const file = resolve(preview, "index.html");
const bundle = await build({
  configFile: false,
  publicDir: false,
  logLevel: "error",
  build: {
    write: false,
    cssCodeSplit: false,
    minify: true,
    rollupOptions: {
      input: resolve(import.meta.dirname, "studio.tsx"),
      output: { format: "iife" },
    },
  },
});
const { output } = Array.isArray(bundle) ? bundle[0] : bundle;
const js = output.find((f) => f.type === "chunk").code.replaceAll(/<\/script/gi, "<\\/script");
const css = output.find((f) => f.fileName.endsWith(".css")).source;
assert.equal(output.length, 2);
const digest = createHash("sha256").update(js).digest("base64");
await mkdir(preview, { recursive: true });
await writeFile(
  file,
  `<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';script-src 'sha256-${digest}';form-action 'none';base-uri 'none'">
<title>Hadis · 组件预览 · A 1.0</title><style>${css}</style><div id="root"></div><script>${js}</script></html>`,
);
console.log("Hadis A 1.0 ·", file);
