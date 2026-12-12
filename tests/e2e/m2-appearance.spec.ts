import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { completed, evidence, m1Desktop } from "../support/m1-desktop.js";

async function preferences(page: Page) {
  await page.getByTestId("settings-menu").click();
  await page.getByRole("button", { name: /^(Appearance and shortcuts|外观与快捷键)$/ }).click();
  const pane = page.getByRole("dialog", { name: /^(Appearance and shortcuts|外观与快捷键)$/ });
  await expect(pane).toBeVisible();
  return pane;
}

test("P-A07 switches workbench language and appearance, records keys, and preserves IME composition", async () => {
  const info = test.info();
  await m1Desktop(async ({ launch, close, provider }) => {
    let { app, page } = await launch();
    let pane = await preferences(page);
    await pane.getByLabel(/^(Language|语言)/).selectOption("en");
    await pane.getByLabel(/^(Interface theme|界面主题)/).selectOption("dark");
    await pane.getByLabel(/^(Interface font size|界面字号)/).fill("125");
    await pane.getByLabel(/^(Reduce motion|减少动画)$/).check();
    const sendRow = pane.getByRole("listitem").filter({ hasText: /Send message|发送消息/ });
    await sendRow.getByRole("button", { name: /^(Clear|清除)$/ }).click();
    await sendRow.getByRole("button", { name: /^(Record|录制)/ }).click();
    await page.keyboard.press("ControlOrMeta+K");
    await expect(pane.getByRole("alert")).toContainText(/Conflicting|冲突/);
    await expect(pane.getByRole("button", { name: /^(Save appearance and shortcuts|保存外观与快捷键)$/ })).toBeDisabled();
    await sendRow.getByRole("button", { name: /^(Clear|清除)$/ }).click();
    await sendRow.getByRole("button", { name: /^(Record|录制)/ }).click();
    await page.keyboard.press("F6");
    await pane.getByRole("button", { name: /^(Save appearance and shortcuts|保存外观与快捷键)$/ }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
    await expect(page.locator("html")).toHaveCSS("font-size", "18.75px");
    expect(await app.evaluate(({ Menu }) => Menu.getApplicationMenu()?.items.some(({ label }) => label === "Edit"))).toBe(true);
    await pane.getByRole("button", { name: "Close", exact: true }).click();
    await page.getByTestId("new").click();
    const prompt = page.getByTestId("prompt");
    await page.keyboard.press("ControlOrMeta+Shift+L");
    await expect(prompt).toBeFocused();
    await prompt.fill("输入法测试");
    await prompt.dispatchEvent("keydown", { key: "F6", isComposing: true, bubbles: true });
    expect(provider.requests).toHaveLength(0);
    await expect(prompt).toHaveValue("输入法测试");
    provider.planText("Hadis appearance reply");
    await prompt.press("F6");
    await completed(page, "Hadis appearance reply");
    await page.keyboard.press("ControlOrMeta+K");
    await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Command palette" })).toHaveCount(0);

    pane = await preferences(page);
    await pane.getByLabel(/^Language/).selectOption("zh-CN");
    await pane.getByRole("button", { name: "Save appearance and shortcuts" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    await expect(pane.getByRole("button", { name: "关闭", exact: true })).toBeVisible();
    expect(await app.evaluate(({ Menu }) => Menu.getApplicationMenu()?.items.some(({ label }) => label === "编辑"))).toBe(true);
    await close();
    ({ app, page } = await launch());
    await expect(page.getByTestId("new")).toHaveText("新对话");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveCSS("font-size", "18.75px");
    pane = await preferences(page);
    await expect(pane.getByRole("button", { name: "移除 发送消息 F6" })).toBeVisible();
    await evidence(info, { languages: ["en", "zh-CN"], localizedMenus: true, persisted: { theme: "dark", fontPercent: 125,
      reduceMotion: true, sendBinding: "F6" }, modelRequestCount: provider.requests.length, compositionEvent: "synthetic DOM keydown" });
  });
});

test("P-A07 imports and exports Pi colors and applies a separate binding in the real compatibility terminal", async () => {
  test.skip(process.platform !== "darwin", "The macOS compatibility terminal is required for this scenario.");
  const info = test.info();
  await m1Desktop(async ({ fixture, launch, provider }) => {
    const { app, page } = await launch();
    const input = join(fixture.directory, "theme.json");
    const output = join(fixture.directory, "theme-out.json");
    const builtin = new URL("modes/interactive/theme/dark.json", import.meta.resolve("@earendil-works/pi-coding-agent"));
    const base = JSON.parse(await readFile(builtin, "utf8"));
    base.name = "Hadis Fixture";
    base.vars.customAccent = "#ff00ff";
    base.colors.accent = "customAccent";
    base.colors.borderMuted = "customAccent";
    await writeFile(input, JSON.stringify(base));
    await app.evaluate(({ dialog }, paths) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [paths.input] });
      dialog.showSaveDialog = async () => ({ canceled: false, filePath: paths.output });
    }, { input, output });
    const pane = await preferences(page);
    await pane.getByRole("button", { name: /^(Pi theme|Pi 主题)$/ }).click();
    await pane.getByRole("button", { name: /^(Import theme JSON|导入主题 JSON)$/ }).click();
    await expect(pane.getByRole("textbox", { name: /^(Theme JSON|主题 JSON)$/ })).toHaveValue(/Hadis Fixture/);
    await expect(pane.getByLabel("accent color picker", { exact: true }).or(pane.getByLabel("accent 色板", { exact: true }))).toHaveValue("#ff00ff");
    await pane.getByText(/^(Color variables|颜色变量)$/).click();
    await pane.getByLabel("customAccent", { exact: true }).fill("#33cc99");
    await expect(pane.getByLabel("accent color picker", { exact: true }).or(pane.getByLabel("accent 色板", { exact: true }))).toHaveValue("#33cc99");
    await pane.getByRole("button", { name: /^(Pi TUI bindings|Pi TUI 快捷键)$/ }).click();
    await pane.getByRole("searchbox", { name: /^(Filter Pi actions|查找 Pi 动作)$/ }).fill("tui.input.submit");
    const row = pane.getByRole("listitem").filter({ hasText: "tui.input.submit" });
    await row.getByRole("button", { name: /^(Clear|清除)$/ }).click();
    await row.getByRole("button", { name: /^(Record|录制) tui.input.submit$/ }).click();
    await page.keyboard.press("F6");
    await expect(row).toContainText("f6");
    await pane.getByRole("button", { name: /^(Save appearance and shortcuts|保存外观与快捷键)$/ }).click();
    await expect(pane.getByRole("status")).toHaveText(/Saved|已保存/);
    await pane.getByRole("button", { name: /^(Pi theme|Pi 主题)$/ }).click();
    await pane.getByRole("button", { name: /^(Export saved theme|导出已保存主题)$/ }).click();
    await expect(pane.getByRole("status")).toHaveText(/Theme exported|主题已导出/);
    expect(JSON.parse(await readFile(output, "utf8")).vars.customAccent).toBe("#33cc99");
    await pane.getByRole("button", { name: /^(Close|关闭)$/ }).click();

    await page.getByTestId("terminal-menu").click();
    await page.getByTestId("open-compatibility-terminal").click();
    const screen = page.getByTestId("compatibility-screen");
    const launchError = page.locator(".error[role=alert]");
    await expect(screen.or(launchError)).toBeVisible({ timeout: 15_000 });
    expect(await launchError.allTextContents(), "Pi compatibility terminal startup errors").toEqual([]);
    await expect(screen).toContainText(/Trust project folder\?|1\.8\.0/, { timeout: 15_000 });
    if ((await screen.textContent())?.includes("Trust project folder?")) {
      for (let index = 0; index < 4; index += 1) await page.keyboard.press("ArrowDown");
      await expect(screen).toContainText(/→\s*Do not trust \(this session only\)/);
      await page.keyboard.press("Enter");
    }
    await expect(screen).toContainText("1.8.0");
    const dataDir = join(fixture.appData, "m0-2");
    const tempProfile = (await readdir(dataDir)).find((name) => name.startsWith("compatibility-tui-"));
    expect(tempProfile).toBeTruthy();
    const activeTheme = JSON.parse(await readFile(join(dataDir, tempProfile ?? "", "previewed-theme.json"), "utf8"));
    expect(activeTheme.vars.customAccent).toBe("#33cc99");
    provider.planText("P12 native terminal answer");
    await page.keyboard.type("P12 TUI alternate submit");
    await page.keyboard.press("Enter");
    expect(provider.requests).toHaveLength(0);
    await page.keyboard.press("F6");
    await expect(screen).toContainText("P12 native terminal answer");
    expect(JSON.stringify(provider.requests[0]?.messages)).toContain("P12 TUI alternate submit");
    await page.keyboard.type("/settings");
    await page.keyboard.press("F6");
    await expect(screen).toContainText("Auto-compact");
    await page.keyboard.type("theme");
    await expect(screen).toContainText(/Theme\s+Hadis Fixture/);
    await expect.poll(() => screen.locator(".xterm-rows span").evaluateAll((spans) =>
      [...new Set(spans.map((span) => getComputedStyle(span).color))]), { timeout: 5_000 }).toContain("rgb(51, 204, 153)");
    await page.keyboard.press("Control+c");
    await page.keyboard.press("Control+d");
    await expect(page.getByTestId("compatibility-exit")).toHaveAttribute("data-code", "0");
    await expect.poll(async () => (await readdir(dataDir)).some((name) => name.startsWith("compatibility-tui-"))).toBe(false);
    await evidence(info, { customTheme: activeTheme.name, renderedAccent: "rgb(51, 204, 153)", exportedAccent: activeTheme.vars.customAccent,
      terminalSubmit: ["f6"], providerRequests: provider.requests.length, terminalExit: 0, isolatedProfileRemoved: true });
  });
});
