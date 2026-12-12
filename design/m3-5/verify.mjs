// Manually invoked design review, outside the product build and CI.
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

assert.equal(process.platform + "-" + process.arch, "darwin-arm64", "Local macOS arm64 review only");
const sha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const batch = process.argv[2] || "A-1.0-" + Date.now();
assert.match(batch, /^[a-z0-9][a-z0-9.-]+$/i);
const base = resolve("test-results/m3-5/M3.5-2A", sha),
  out = join(base, batch);
mkdirSync(base, { recursive: true });
mkdirSync(out);
mkdirSync(join(out, "visual/design"), { recursive: true });
const home = fileURLToPath(new URL("./v1.0/", import.meta.url));
const images = [],
  actions = [],
  errors = [];
const sum = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
const browser = await chromium.launch({
  executablePath:
    process.env.HADIS_DESIGN_BROWSER || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
  args: ["--disable-background-networking"],
});
const context = await browser.newContext({ offline: true, deviceScaleFactor: 1, reducedMotion: "reduce" });
context.setDefaultTimeout(3200);
const p = await context.newPage();
p.on("pageerror", (err) => errors.push(err.message));
p.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
p.on("request", (r) => {
  if (!r.url().startsWith("file:")) errors.push("External request attempted");
});
const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
const click = async (id) => {
  const target = p.locator('dialog[open] [data-act="' + id + '"]');
  await ((await target.count()) ? target.first() : act(id)).click();
};
const pref = (k) => p.locator('[data-pref="' + k + '"]');
const pageUrl = (file, params) => pathToFileURL(join(home, file)).href + "?" + new URLSearchParams(params);
async function visit(scene, lang = "zh-CN", theme = "light", width = 1040) {
  await p.setViewportSize({ width, height: width === 680 ? 560 : 760 });
  await p.goto(pageUrl("index.html", { scene, lang, theme }));
  await p.locator("#root > *").first().waitFor();
  await expect(p.locator("html")).toHaveAttribute("lang", lang);
  assert.equal(await p.locator("html.dark").count(), theme === "dark" ? 1 : 0);
}
function ok(s) {
  actions.push(s);
  console.log("OK", s);
}
async function shot(name, core = false) {
  const path = join(out, "visual/design", name + ".png");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path, animations: "disabled", scale: "css" });
  const data = await p.evaluate(() => {
    const visible = (el) => el.offsetWidth && el.offsetHeight;
    const controls = [...document.querySelectorAll("button, input, textarea, select")].filter(visible);
    const name = (el) =>
      el.getAttribute("aria-label") ||
      el.innerText.trim() ||
      el.labels?.[0]?.textContent.trim() ||
      el.placeholder;
    return {
      width: innerWidth,
      height: innerHeight,
      dpr: devicePixelRatio,
      overflow: document.documentElement.scrollWidth - innerWidth,
      unnamed: controls.filter((el) => !name(el)).map((el) => el.dataset.act || el.id),
      panels: [...document.querySelectorAll("main,.pane,.sidebar,.prefsnav,.saving,.review,.top,.composer")]
        .filter(visible)
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className),
      oldBrand: /(^|[^a-zA-Z])pi(?![a-zA-Z])/i.test(document.body.innerText.replace(/\.pi\//gi, "")),
    };
  });
  images.push({ name, core, ...data, sha256: sum(path) });
  assert.equal(data.overflow, 0, name);
  assert.deepEqual(data.unnamed, [], name);
  assert.deepEqual(data.panels, [], name);
  if (name.startsWith("automation-")) {
    await expect(p.locator("pre")).toHaveText(/^pi --mode text --no-mcp$/);
  } else assert.equal(data.oldBrand, false, name);
}
try {
  await visit("settings");
  // Check this frozen design snapshot only. No product tests or CI gates are changed.
  const mapped = await p.evaluate(() => refs.flatMap((r) => [r.id, ...(branchIds[r.id] || [])]));
  assert.deepEqual(
    mapped.sort(),
    Array.from({ length: 1627 }, (_, i) => "CFG-" + String(i + 1).padStart(4, "0")),
  );
  ok("1627 config rows addressable through 997 unique entries");
  for (const width of [1040, 680])
    for (const lang of ["zh-CN", "en"])
      for (const theme of ["light", "dark"]) {
        for (const scene of ["start", "offline", "chat", "settings"]) {
          console.log("screen", scene, lang, theme, width);
          await visit(scene, lang, theme, width);
          await shot([scene, lang, theme, width].join("-"), true);
          if (scene === "start") {
            await click("relocate");
            await click("open:Orbit");
            await expect(act("connect")).toBeVisible();
          } else if (scene === "offline") {
            const input = p.locator("#draft");
            await input.fill("A temporary draft");
            await expect(act("send")).toBeDisabled();
            if (width === 680) await click("side");
            await click("settings");
            await click("exitSettings");
            await expect(input).toHaveValue("A temporary draft");
            await click("connect");
            await click("selectCloud");
            await expect(input).toHaveValue("A temporary draft");
            await expect(act("send")).toBeEnabled();
          } else if (scene === "chat") {
            for (const key of ["deny", "approve", "send"]) {
              const box = await act(key).boundingBox();
              assert.ok(box && box.y >= 0 && box.y + box.height <= p.viewportSize().height, key);
            }
            await click("deny");
            await expect(p.locator(".tag.bad")).toContainText(/文件未更改|unchanged/);
            await expect(p.locator(".tag.good")).toHaveCount(0);
            await click("again");
            await click("approve");
            await expect(p.locator(".tag.good")).toContainText(/已应用|Applied/);
          } else {
            if (width === 680) await click("groups");
            await p.fill("#filter", "defaultModel");
            if (width === 680) await click("results");
            await expect(pref("defaultModel")).toBeVisible();
            await pref("defaultModel").selectOption("GPT-5.4");
            await click("diff");
            await expect(p.locator(".diffpref")).toContainText("GPT-5.4");
            await click("commit");
            await expect(act("save")).toBeDisabled();
          }
        }
        ok([lang, theme, width, "four scenes"].join(" "));
      }
  assert.equal(images.filter((i) => i.core).length, 32);
  await visit("start");
  await click("workspace");
  await click("open:Luma Studio");
  await p.fill("#draft", "Saved message");
  await click("history:1");
  await p.fill("#draft", "Other draft");
  await click("new");
  await expect(p.locator("#draft")).toHaveValue("Saved message");
  await click("workspace");
  await click("open:Field Notes");
  await expect(p.locator("#draft")).toHaveValue("");
  await click("workspace");
  await click("open:Luma Studio");
  await expect(p.locator("#draft")).toHaveValue("Saved message");
  await click("connect");
  await click("fail");
  await expect(p.locator(".validation")).toBeVisible();
  await click("selectLocal");
  await click("model");
  await shot("picker");
  await click("pickModel:GPT-5.4");
  await expect(act("model")).toContainText("GPT-5.4");
  await p.locator("#draft").dispatchEvent("keydown", { key: "Enter", isComposing: true, bubbles: true });
  await expect(p.locator("#draft")).toHaveValue("Saved message");
  await click("send");
  await expect(p.locator(".stream")).toBeVisible();
  await click("stop");
  await expect(p.locator("#draft")).toHaveValue("Saved message");
  await click("send");
  await expect(p.locator(".stream")).toHaveCount(0, { timeout: 5000 });
  await expect(p.locator(".conversation")).toContainText("其他文件保持原样");
  ok(
    "workspace/session draft isolation, connection recovery, model switch, IME simulation, streaming, stop, retry",
  );
  await visit("chat");
  await click("read");
  await click("expire");
  await expect(act("approve")).toHaveCount(0);
  await shot("expired");
  await click("again");
  await click("deny");
  await shot("declined");
  await click("again");
  await click("approve");
  await shot("approved");
  await click("older");
  await p.fill("#draft", "Scroll test");
  await click("send");
  await p.locator(".stream").waitFor();
  await p.locator("#feed").evaluate((el) => {
    el.scrollTop = 0;
    el.dispatchEvent(new Event("scroll"));
  });
  await expect(p.locator(".stream")).toHaveCount(0, { timeout: 5000 });
  assert.equal(await p.locator("#feed").evaluate((el) => el.scrollTop), 0);
  await expect(p.locator(".older")).toContainText("入口在 src");
  await p.keyboard.press("Meta+k");
  await expect(p.locator("#search")).toBeFocused();
  await p.fill("#search", "文件");
  await expect(p.locator("#hits button:visible")).toHaveCount(1);
  await p.keyboard.press("Escape");
  await expect(p.locator("dialog[open]")).toHaveCount(0);
  await click("attach");
  await click("attachFile:README.md");
  await click("removeFile");
  ok("expired, declined, fresh approval, history, command palette keyboard and attachments");
  await visit("settings");
  await click("scope:project");
  await click("group:model");
  await pref("defaultModel").selectOption("GPT-5.4");
  await click("scope:user");
  await expect(p.locator("dialog")).toContainText("未保存");
  await click("dismiss");
  await click("save");
  await click("commit");
  await click("details:defaultModel");
  await click("inherit:defaultModel");
  await expect(pref("defaultModel")).toHaveValue("Sonnet 4.6");
  await click("discard");
  await click("leave");
  await expect(pref("defaultModel")).toHaveValue("GPT-5.4");
  await click("json");
  await p.fill("#value", "{");
  await click("apply");
  await expect(p.locator(".validation")).toContainText("JSON");
  await p.fill("#value", '{"defaultModel":"Sonnet 4.6", "futureSetting":false}');
  await click("apply");
  await click("group:advanced");
  await click("jump:simulate");
  await shot("conflict");
  await click("keepMine");
  await click("save");
  await click("commit");
  await click("reload");
  await click("json");
  await expect(p.locator("#value")).toHaveValue(/futureSetting/);
  await click("dismiss");
  await click("jump:simulate");
  await click("takeDisk");
  await click("group:model");
  await expect(pref("defaultModel")).toHaveValue("Lumen Local");
  await p.fill("#filter", "CFG-");
  await expect(p.locator(".reference")).toHaveCount(997);
  await p.fill("#filter", "CFG-1626");
  await expect(p.locator(".reference")).toHaveCount(1);
  await p.fill("#filter", "CFG-0999");
  await expect(p.locator(".reference")).toHaveCount(1);
  await p.fill("#filter", "colors.");
  await p.locator(".reference").first().click();
  await click("locate:" + (await p.locator("#dlgTitle").innerText()));
  await click("group:net");
  await click("details:httpProxy");
  await expect(act("inherit:httpProxy")).toBeDisabled();
  await click("dismiss");
  for (const g of [
    "general",
    "look",
    "model",
    "sessions",
    "access",
    "tool",
    "display",
    "keys",
    "net",
    "resources",
    "mcp",
    "advanced",
  ]) {
    await click("group:" + g);
    await expect(p.locator("#results h2")).toBeVisible();
  }
  await click("group:keys");
  await click("jump:keyEdit");
  await p.press("#record", "ArrowDown");
  await expect(p.locator(".validation")).toContainText("冲突");
  await click("findKeys");
  assert.ok((await p.locator(".reference").count()) >= 183);
  await click("group:display");
  await click("jump:paletteEdit");
  await p.locator('[data-swatch="1"]').fill("#ffeedd");
  await expect(p.locator(".sample span")).toHaveCSS("color", "rgb(255, 238, 221)");
  await click("findColors");
  assert.ok((await p.locator(".reference").count()) > 40);
  ok(
    "12 categories, 997 references, terminal palette and key conflict, layered save, inheritance, discard, JSON validation, unknown key, conflict, reload, protected source",
  );
  for (const scene of ["files", "terminal", "extensions", "mcp", "model", "permissions", "automation"]) {
    for (const [w, l, t] of [
      [680, "en", "light"],
      [1040, "zh-CN", "dark"],
      [1040, "zh-CN", "light"],
    ]) {
      await visit(scene, l, t, w);
      await shot(scene + "-" + l + "-" + t + "-" + w);
    }
  }
  await visit("settings", "en", "dark", 680);
  await click("groups");
  await p.fill("#filter", "model");
  await click("results");
  await expect(pref("defaultModel")).toBeVisible();
  await visit("chat");
  await p.fill("#draft", "workspace theme check");
  await click("theme");
  await click("language");
  await expect(p.locator("html.dark[lang=en] #draft")).toHaveValue("workspace theme check");
  await click("mode");
  await click("compat");
  await expect(p.locator("dialog")).toContainText("Local account permissions");
  await p.keyboard.press("Escape");
  await expect(act("mode")).toBeFocused();
  await visit("files");
  await p.fill("#editor", "demo line");
  await click("reviewFile");
  await click("fileOK");
  await click("file:App.tsx");
  await click("file:Welcome.tsx");
  await expect(p.locator("#editor")).toHaveValue("demo line");
  await p.fill("#cmd", "pwd");
  await p.press("#cmd", "Enter");
  await expect(p.locator("#out")).toContainText("/Demo/Luma");
  await click("clear");
  await click("closeTerm");
  await click("closeYes");
  await visit("extensions");
  await click("resource:3");
  await click("resourceAction");
  await expect(act("resourceAction")).toHaveText("批准激活");
  await click("resourceAction");
  await expect(act("resource:3")).toHaveText("已启用");
  await visit("mcp");
  await click("server:0");
  await p.selectOption("#exposure", "hidden");
  await click("setExposure");
  await expect(act("toolInfo:read_tokens")).toHaveCount(0);
  await click("server:1");
  await click("connection");
  await expect(act("toolInfo:search_files")).toBeVisible();
  ok("editor, mock terminal, staged install & activation, MCP tool exposure and reconnect");
  await p.goto(pageUrl("alternative.html", {}));
  await shot("direction-b");
  await p.setViewportSize({ width: 1360, height: 980 });
  await p.goto(pageUrl("review.html", {}));
  await p.frameLocator("iframe").locator(".review").waitFor();
  await shot("review");
  await p.click("#b");
  await p.frameLocator("iframe").locator(".approve").waitFor();
  await p.click("#a");
  await p.click("#size");
  await p.selectOption("#scene", "settings");
  await p.selectOption("#theme", "dark");
  await p.selectOption("#lang", "en");
  const frame = p.frameLocator("iframe");
  await expect(frame.locator("html.dark[lang=en] .saving")).toBeVisible();
  await expect(frame.locator("button.mobile:visible").first()).toBeVisible();
  ok("review file, both directions and small English dark iframe");
  assert.deepEqual(errors, []);
  ok("No remote requests or renderer errors");
  console.log("PASS", images.length, "screens");
} catch (e) {
  await p.screenshot({ path: join(out, "failed.png") }).catch(() => {});
  console.error(e.message, errors);
  throw e;
} finally {
  writeFileSync(
    join(out, "manifest.json"),
    JSON.stringify(
      {
        version: "A-1.0",
        source: sha,
        arch: process.arch,
        node: process.version,
        browser: browser.version(),
        images,
        actions,
        errors,
      },
      null,
      2,
    ) + "\n",
  );
  await browser.close();
}
