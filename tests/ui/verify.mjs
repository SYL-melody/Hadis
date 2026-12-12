import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, writeFile, readFile, copyFile } from "node:fs/promises";
import { resolve, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, expect } from "@playwright/test";
import { compare, gallery } from "./compare.mjs";
import { file } from "./build.mjs";

assert.equal(`${process.platform}-${process.arch}`, "darwin-arm64");
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const head = git("rev-parse", "HEAD"),
  dirty = !!git("status", "--porcelain");
const root = resolve("test-results/m3-5/M3.5-2B", head);
const batch = process.argv[2] || `ui-${Date.now()}`;
assert.match(batch, /^[a-z0-9][a-z0-9.-]+$/i);
const out = join(root, batch),
  images = join(out, "visual/components");
await mkdir(root, { recursive: true });
await mkdir(out);
await mkdir(images, { recursive: true });
await copyFile(file, join(out, "index.html"));
const digest = async (path) =>
  createHash("sha256")
    .update(await readFile(path))
    .digest("hex");
const manifest = {
  head,
  dirty,
  os: execFileSync("sw_vers", ["-productVersion"], { encoding: "utf8" }).trim(),
  arch: process.arch,
  preview: await digest(file),
  checks: [],
  compare: [],
  screens: {},
  errors: [],
  result: "failed",
};
const browser = await chromium.launch({
  executablePath:
    process.env.HADIS_DESIGN_BROWSER || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
  args: ["--disable-background-networking"],
});
manifest.browser = browser.version();
const test = async (dpr = 1) => {
  const p = await browser.newPage({
    offline: true,
    deviceScaleFactor: dpr,
    viewport: { width: 1040, height: 760 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(2500);
  p.on("pageerror", (e) => manifest.errors.push(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") manifest.errors.push(e.text().slice(0, 250));
  });
  p.on("request", (r) => {
    if (!r.url().startsWith("file:")) manifest.errors.push("Attempted external request");
  });
  await p.goto(pathToFileURL(join(out, "index.html")).href);
  await p.locator(".hd").waitFor();
  return p;
};
let page;
const shot = async (name) => {
  const path = join(images, `${name}.png`);
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path, animations: "disabled" });
  manifest.screens[name] = await digest(path);
};
const ok = (label) => {
  manifest.checks.push(label);
  console.log("OK", label);
};
const role = (r, name) => page.getByRole(r, { name, exact: true });
const btn = (name) => role("button", name);
const click = (name) => btn(name).click();
const radio = (label, name) => role("radiogroup", label).getByText(name, { exact: true }).click();
const key = (k) => page.keyboard.press(k);
const view = (width) => page.setViewportSize({ width, height: width === 680 ? 560 : 760 });
const words = (name) => page.getByText(name, { exact: true }).filter({ visible: true }).first();
const see = async (name) => expect(words(name)).toBeVisible({ timeout: 2200 });
async function fit() {
  const violations = await page.evaluate(() => {
    const bad = [];
    for (const el of document.querySelectorAll(
      ".frame,.bar,main,.content,.hd-review,button,.hd-setting,.hd-panel,.hd-actions,.hd-card,.hd-segment,.hd-notice,.hd-modal,.hd-drawer,.row",
    )) {
      if (el.clientWidth && el.scrollWidth > el.clientWidth + 2)
        bad.push([el.className, el.clientWidth, el.scrollWidth]);
    }
    if (document.documentElement.scrollWidth > innerWidth) bad.push("document");
    return bad;
  });
  assert.deepEqual(violations, []);
}
try {
  page = await test();
  const roles = ["工具与审批", "按钮与输入", "菜单与弹层", "导航与设置", "反馈与状态", "视觉规范"];
  const english = [
    "Tools & approvals",
    "Buttons & inputs",
    "Menus & overlays",
    "Navigation & settings",
    "Feedback & states",
    "Foundations",
  ];
  const ids = ["review", "controls", "overlays", "settings", "feedback", "tokens"];
  for (const en of [false, true]) {
    if (en) await click("EN");
    const labels = en ? english : roles;
    for (const dark of [false, true]) {
      await radio(en ? "Preview theme" : "预览主题", dark ? (en ? "Dark" : "深色") : en ? "Light" : "浅色");
      await expect(page.locator(".hd")).toHaveAttribute("data-palette", dark ? "dark" : "light");
      for (const [i, label] of labels.entries()) {
        await click(label);
        await expect(role("heading", label)).toBeVisible();
        for (const width of [1040, 680]) {
          await view(width);
          await fit();
          if (i === 0) {
            const card = page.locator(".hd-review");
            const colors = await card.evaluate((el) =>
              [
                el,
                el.querySelector(".hd-primary"),
                el.querySelector("[data-kind=removed]"),
                el.querySelector("[data-kind=added]"),
              ].map((x) => getComputedStyle(x).backgroundColor),
            );
            assert.deepEqual(
              colors,
              dark
                ? ["rgb(35, 40, 39)", "rgb(34, 109, 87)", "rgb(56, 38, 37)", "rgb(32, 57, 47)"]
                : ["rgb(255, 255, 255)", "rgb(22, 94, 77)", "rgb(255, 241, 238)", "rgb(237, 248, 241)"],
            );
            const approve = btn(en ? "Allow once" : "允许一次");
            await expect(approve).toBeInViewport({ ratio: 1 });
            assert.equal((await approve.boundingBox()).height, 34);
            manifest.compare.push(await compare({ page, out, en, dark, width, card, approve, digest }));
            assert.equal(await card.evaluate((el) => getComputedStyle(el).borderRadius), "13px");
          }
          await shot([ids[i], en ? "en" : "zh-CN", dark ? "dark" : "light", width].join("-"));
        }
        await view(1040);
      }
      ok(
        labels[0] +
          " / " +
          (dark ? "dark" : "light") +
          " · six sections, two sizes, palette, geometry and fit",
      );
    }
  }
  await click("中文");
  await radio("预览主题", "浅色");
  await click("工具与审批");
  await page.locator("summary:visible").click();
  await see("第 18–21 行 · 工作区内只读");
  await click("拒绝");
  await see("已拒绝，文件保持原样。");
  await shot("denied");
  await click("重置");
  await radio("模拟状态", "处理中");
  await expect(btn("允许一次")).toHaveCount(0);
  await see("处理中");
  await click("重置");
  await btn("允许一次").evaluate((el) => {
    el.click();
    el.click();
  });
  await see("已授权一次");
  await see("本次决定次数 · 1");
  await expect(btn("允许一次")).toHaveCount(0);
  await radio("模拟状态", "目标变化");
  await see("审批已失效");
  await expect(btn("允许一次")).toHaveCount(0);
  await shot("expired");
  await click("重新预览");
  const draft = role("textbox", "草稿");
  await draft.fill("草稿不丢失");
  await radio("模拟状态", "提交失败");
  await click("允许一次");
  await see("操作失败");
  await expect(draft).toHaveValue("草稿不丢失");
  await shot("failure");
  await click("重新预览");
  await expect(draft).toHaveValue("草稿不丢失");
  await role("checkbox", "长路径与代码").check();
  await view(680);
  await fit();
  await shot("long");
  await view(1040);
  ok("tool details, deny, double activation, expiry, failure, retained input and long local scroll");
  await click("按钮与输入");
  await btn("打开终端").focus();
  await expect(btn("打开终端")).toBeDisabled();
  await expect(btn("打开终端")).toHaveAccessibleDescription("请先选择工作区");
  await expect(page.getByRole("tooltip")).toHaveText("请先选择工作区");
  await key("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await btn("复制内容").hover();
  await expect(page.getByRole("tooltip")).toHaveText("复制内容");
  await click("置顶");
  await expect(btn("置顶")).toHaveAttribute("aria-pressed", "true");
  await role("textbox", "工作区名称").fill("示例");
  await click("模拟保存失败");
  await click("恢复编辑");
  await expect(role("textbox", "工作区名称")).toHaveValue("示例");
  const input = role("textbox", "多行消息");
  const start = (await input.boundingBox()).height;
  await input.fill("草稿\nHello\nWorld\nHadis");
  assert.ok((await input.boundingBox()).height > start);
  await input.dispatchEvent("compositionstart");
  await key("Enter");
  await input.dispatchEvent("compositionend");
  await key("Shift+Enter");
  await see("Enter 记录，Shift + Enter 换行。次数 · 0");
  await key("Enter");
  await see("Enter 记录，Shift + Enter 换行。次数 · 1");
  await role("switch", "自动保存").focus();
  await key("Space");
  await expect(role("switch", "自动保存")).toBeChecked();
  await role("radio", "当前会话").focus();
  await key("ArrowRight");
  await expect(role("radio", "当前工作区")).toBeChecked();
  ok(
    "accessible reason, tooltip, pressed state, recovery, textarea growth, synthetic IME and keyboard choices",
  );
  await click("菜单与弹层");
  const drop = btn("会话操作");
  await drop.focus();
  await key("ArrowDown");
  await expect(page.getByRole("menuitem").first()).toBeFocused();
  await key("End");
  await expect(role("menuitem", "移除")).toBeFocused();
  await key("Escape");
  await expect(drop).toBeFocused();
  const ctx = btn("右键点这里");
  await ctx.click({ button: "right" });
  await expect(page.getByRole("menu")).toBeVisible();
  await shot("context");
  await key("Escape");
  await expect(ctx).toBeFocused();
  await key("Shift+F10");
  await expect(page.getByRole("menu")).toBeVisible();
  await key("Escape");
  await click("快捷键");
  await see("键盘导航");
  await key("Escape");
  await expect(btn("快捷键")).toBeFocused();
  for (const label of ["打开对话框", "危险操作确认", "打开抽屉"]) {
    await click(label);
    const el = page.getByRole("dialog");
    await expect(el).toBeVisible();
    const close = el.getByRole("button", { name: "关闭" });
    await expect(close).toBeFocused();
    await page.waitForTimeout(420);
    await expect(el.getByRole("tooltip")).toHaveCount(0);
    await close.hover();
    await expect(el.getByRole("tooltip")).toHaveText("关闭");
    await page.mouse.move(5, 400);
    await expect(el.getByRole("tooltip")).toHaveCount(0);
    await key("Shift+Tab");
    await expect(el.getByRole("button").last()).toBeFocused();
    await key("Tab");
    await expect(close).toBeFocused();
    await expect(el.getByRole("tooltip")).toHaveText("关闭");
    await shot(label === "打开对话框" ? "dialog" : label === "打开抽屉" ? "drawer" : "confirm");
    await key("Escape");
    await expect(el).toHaveCount(0);
    await expect(btn(label)).toBeFocused();
  }
  ok("dropdown, context menu, popover, modal containment, safe default, Escape and focus restoration");
  await click("导航与设置");
  const motion = role("switch", "减少动画效果");
  await expect(btn("保存")).toBeDisabled();
  await motion.check();
  await expect(btn("保存")).toBeEnabled();
  await radio("作用域", "项目");
  await expect(motion).not.toBeChecked();
  await radio("作用域", "用户");
  await expect(motion).toBeChecked();
  await click("保存");
  await expect(btn("保存")).toBeDisabled();
  await radio("作用域", "项目");
  await expect(motion).toBeChecked();
  await motion.uncheck();
  await click("放弃");
  await expect(motion).toBeChecked();
  await expect(role("radiogroup", "作用域")).toHaveCSS("justify-self", "start");
  ok("separate scope drafts, inheritance and discarding preview values");
  await role("tab", "通用").focus();
  await key("ArrowRight");
  await expect(role("tab", "会话")).toHaveAttribute("aria-selected", "true");
  await click("统一设置页图标");
  await expect(btn("统一设置页图标")).toHaveAttribute("aria-current", "true");
  await click("反馈与状态");
  await click("重试");
  await see("连接已恢复");
  await click("打开示例");
  await see("Luma Studio");
  await radio("预览主题", "系统");
  for (const colorScheme of ["dark", "light"]) {
    await page.emulateMedia({ colorScheme, reducedMotion: "no-preference" });
    await expect(page.locator(".hd")).toHaveAttribute("data-palette", colorScheme);
  }
  await click("显示选项");
  await role("combobox", "字号").selectOption("1.5");
  await role("switch", "减少动画").check();
  await key("Escape");
  assert.equal(
    await page
      .locator(".hd-spin:visible")
      .first()
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  await click("EN");
  for (const name of english) {
    await click(name);
    await view(680);
    await fit();
    await view(1040);
  }
  await click("Narrow preview");
  await fit();
  ok("tabs, lists, recovery, system palette, explicit reduced motion, 150% English at minimum width");
  await page.close();
  page = await test(2);
  await view(680);
  await fit();
  await shot("retina-2x");
  await click("工具与审批");
  await role("menuitem", "导航与设置").click();
  await expect(role("heading", "导航与设置")).toBeVisible();
  ok("2x device scale emulation and compact navigation");
  assert.deepEqual(manifest.errors, []);
  await gallery(out, manifest);
  manifest.result = "passed";
  console.log("PASS", Object.keys(manifest.screens).length, "screens", relative(process.cwd(), out));
} catch (error) {
  console.error(manifest.errors);
  if (page && !page.isClosed()) await shot("failed");
  throw error;
} finally {
  await browser.close();
  await writeFile(join(out, "manifest.json"), JSON.stringify(manifest, null, 2));
}
