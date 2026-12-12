import { writeFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { expect } from "@playwright/test";

// Only compare the approved shared pattern. The gallery is not a redesigned workbench.
export async function compare({ page, out, en, dark, width, card, approve, digest }) {
  const ref = await page
    .context()
    .browser()
    .newPage({ offline: true, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const params = { scene: "chat", lang: en ? "en" : "zh-CN", theme: dark ? "dark" : "light" };
  await ref.setViewportSize(page.viewportSize());
  const url = pathToFileURL(resolve("design/m3-5/v1.0/index.html"));
  url.search = new URLSearchParams(params).toString();
  await ref.goto(url.href);
  const specimen = ref.locator(".review");
  await expect(specimen).toBeVisible();
  await ref.evaluate(() => document.fonts.ready);
  const sample = async (node, action) => {
    const metrics = await node.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        surface: style.backgroundColor,
        border: style.borderTopColor,
        radius: style.borderRadius,
        rows: el.querySelectorAll("code").length,
      };
    });
    return {
      ...metrics,
      button: await action.evaluate((el) => getComputedStyle(el).backgroundColor),
      buttonHeight: (await action.boundingBox()).height,
      height: (await node.boundingBox()).height,
    };
  };
  const approved = await sample(specimen, ref.locator('[data-act="approve"]')),
    actual = await sample(card, approve);
  const folder = join(out, "visual/diff"),
    id = [params.lang, params.theme, width].join("-");
  await mkdir(folder, { recursive: true });
  const paths = ["a1", "react"].map((s) => join(folder, `${id}-${s}.png`));
  await specimen.screenshot({ path: paths[0], animations: "disabled" });
  await card.screenshot({ path: paths[1], animations: "disabled" });
  await ref.close();
  for (const key of ["surface", "border", "radius", "button", "buttonHeight", "rows"]) {
    assert.equal(actual[key], approved[key], `${id} approval ${key}`);
  }
  assert.ok(Math.abs(approved.height - actual.height) < 1, JSON.stringify({ id, approved, actual }));
  return { id, approved, actual, images: await Promise.all(paths.map(digest)) };
}
export async function gallery(out, manifest) {
  const links = Object.keys(manifest.screens)
    .map((s) => `<a href="visual/components/${s}.png">${s}</a>`)
    .join(" ");
  const cards = manifest.compare
    .map(
      ({ id, actual, approved }) => `
 <h2>${id} · ${Math.round(approved.height)} / ${Math.round(actual.height)} px</h2>
 <div>${["a1", "react"].map((name, i) => `<figure><figcaption>${i ? "React · 组件" : "A 1.0 · 原稿"}</figcaption><a href="visual/diff/${id}-${name}.png"><img alt="${name}" src="visual/diff/${id}-${name}.png"></a></figure>`).join("")}</div>`,
    )
    .join("");
  await writeFile(
    join(out, "comparison.html"),
    `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Hadis · A 1.0 对照</title><style>
 body{font:14px/1.65 system-ui;margin:36px auto;max-width:1540px;padding:0 24px;color:#202623;background:#f4f5f3}h2{font-size:16px;margin:32px 0 12px}div{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:0}figcaption{margin-bottom:8px}img{width:100%;border-radius:12px}a{color:#176552;margin-right:12px} @media(max-width:950px){div{display:block}}
 </style><h1>Hadis · 文件审批</h1><a href="index.html">打开组件预览</a> · ${manifest.head.slice(0, 12)} · 点击图片查看原尺寸。仅比较可复用组件，未迁移工作台。${cards}<h2>全部组件截图</h2>${links}</html>`,
  );
}
