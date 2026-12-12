// Standalone supplement to the UI-03 Playwright batch. Run after npm run build.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect } from "@playwright/test";
import { m1Desktop, send, completed } from "../../dist/tests/support/m1-desktop.js";

assert.equal(process.platform, "darwin");
assert.equal(process.arch, "arm64");
const installed = process.env.HADIS_TEST_INSTALLED_APP;
const candidate = process.argv[2];
assert.match(candidate, /^[a-f0-9]{64}$/);
if (installed) {
  const build = JSON.parse(readFileSync(resolve(installed, "../../Resources/hadis-build.json"), "utf8"));
  assert.equal(build.sourceCommit, candidate);
  assert.equal(build.dirty, false);
}

await m1Desktop(async ({ launch, provider }) => {
  const { page, app } = await launch(true, false);
  const el = (id) => page.getByTestId(id);
  await expect(el("pick")).toBeVisible();
  const geometry = [];
  const languages = [];
  const colors = [];
  // Only the test app's media query changes. Keep the user's macOS preferences intact.
  for (const colorScheme of ["dark", "light"]) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
    colors.push(colorScheme);
  }
  const checkLabels = async () => {
    const labels = await page
      .locator(".hd")
      .evaluateAll((roots) =>
        roots
          .flatMap((root) => [
            root.textContent,
            ...[...root.querySelectorAll("[aria-label],[title],[placeholder]")].flatMap((node) =>
              ["aria-label", "title", "placeholder"].map((name) => node.getAttribute(name)),
            ),
          ])
          .filter(Boolean),
      );
    assert(labels.length > 2);
    for (const label of labels) assert.doesNotMatch(label, /(^|[^a-z])pi([^a-z]|$)/i);
  };
  await checkLabels();
  await el("pick").click();
  await expect(el("workspace")).toBeAttached();
  for (const [width, height] of [
    [1040, 760],
    [900, 640],
    [851, 600],
    [850, 600],
    [680, 560],
    [1040, 760],
  ]) {
    const metrics = await app.evaluate(
      async ({ BrowserWindow, app }, { width, height }) => {
        const win = BrowserWindow.getAllWindows()[0];
        win.setSize(width, height);
        return {
          frame: win.getSize(),
          content: win.getContentSize(),
          buttons: win.getWindowButtonPosition(),
          packaged: app.isPackaged,
        };
      },
      { width, height },
    );
    assert.deepEqual(metrics.frame, [width, height]);
    assert.deepEqual(metrics.content, metrics.frame);
    assert.deepEqual(metrics.buttons, { x: 18, y: 20 });
    assert.equal(metrics.packaged, Boolean(installed));
    await expect.poll(() => page.evaluate(() => [innerWidth, innerHeight])).toEqual(metrics.content);
    await expect(el("history")).toHaveCount(width > 850 ? 1 : 0);
    const side = await el("sidebar-toggle").boundingBox();
    assert(side && side.x >= 75);
    await expect(el("sidebar-toggle")).toHaveCSS("-webkit-app-region", "no-drag");
    await expect(page.locator(".wb-bar")).toHaveCSS("-webkit-app-region", "drag");
    geometry.push({ ...metrics, deviceScale: await page.evaluate(() => devicePixelRatio) });
  }
  await checkLabels();
  await el("new").click();
  await expect(el("not-saved")).toBeVisible();
  provider.planText("Fixture reply");
  await send(page, "Metainfo");
  await completed(page, "Fixture reply");
  const active = await page.evaluate(async () => {
    const result = await window.hadis.invoke({ action: "snapshot" });
    return result.state.savedSessions[0];
  });
  // Keep real clipboard contents untouched. Test the adapter boundary and its rejection fallback.
  await page.evaluate(() => {
    const writes = [];
    Object.defineProperty(navigator, "clipboard", {
      value: {
        async writeText(value) {
          if (writes.length >= 2) throw new Error("denied");
          writes.push(value);
        },
        writes,
      },
      configurable: true,
    });
  });
  for (const locale of ["zh-CN", "en"]) {
    const html = page.locator("html");
    if ((await html.getAttribute("lang")) !== locale) await el("quick-locale").click();
    await expect(html).toHaveAttribute("lang", locale);
    await el("history").locator("li").first().getByRole("button").first().click({ button: "right" });
    await expect(page.locator(".wb-meta")).toContainText(active.id);
    await checkLabels();
    await page.evaluate(() => {
      navigator.clipboard.writes.length = 0;
    });
    const copyId = page.getByRole("button", { name: /^(复制 ID|Copy ID)$/ });
    await copyId.click();
    await page.getByRole("button", { name: /^(复制路径|Copy path)$/ }).click();
    assert.deepEqual(await page.evaluate(() => navigator.clipboard.writes), [active.id, active.path]);
    await copyId.click();
    await expect(page.getByText(/无法写入剪贴板|Clipboard unavailable/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".wb-meta")).toHaveCount(0);
    languages.push(locale);
  }
  assert.equal(provider.requests.length, 1);
  console.log(
    JSON.stringify({
      candidate,
      layer: installed ? "installed" : "source",
      geometry,
      colors,
      languages,
      clipboard: "adapter ID/path and rejection only",
      productBrandScan: "sampled workbench",
      requests: provider.requests.length,
    }),
  );
});
