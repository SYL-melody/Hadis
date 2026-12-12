import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { expect, test, type ElectronApplication, type Page, type TestInfo } from "@playwright/test";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";

type Locale = "zh-CN" | "en";
const by = (page: Page) => (id: string) => page.getByTestId(id);
async function choose(app: ElectronApplication, path: string, allow = true) {
  await app.evaluate(
    ({ dialog }, { path, allow }) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] });
      dialog.showMessageBox = async () => ({ response: allow ? 0 : 1, checkboxChecked: false });
    },
    { path, allow },
  );
}
async function snapshot(page: Page) {
  return page.evaluate(async () => {
    const data = await window.hadis.invoke({ action: "snapshot" });
    if (!data.ok) throw Error(data.error);
    return data.state;
  });
}
async function localeFor(page: Page, lang: Locale) {
  await expect(page.getByTestId("quick-locale")).toBeVisible();
  if ((await page.locator("html").getAttribute("lang")) !== lang)
    await page.getByTestId("quick-locale").click();
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
}
async function frame(app: ElectronApplication, page: Page, width: number, height: number) {
  await app.evaluate(
    ({ BrowserWindow }, { width, height }) => BrowserWindow.getAllWindows()[0].setContentSize(width, height),
    { width, height },
  );
  await expect.poll(() => page.evaluate(() => [innerWidth, innerHeight])).toEqual([width, height]);
}
async function closePanel(page: Page) {
  await page.keyboard.press("Escape");
  await expect(page.locator(".hd-modal[open]")).toHaveCount(0);
}
function observations(info: TestInfo, lang: Locale) {
  const checks: { id: string; outcome: string }[] = [];
  const images: { name: string; sha256: string; width: number; height: number; scale: number }[] = [];
  return {
    verified(outcome: string, ...ids: number[]) {
      for (const id of ids) checks.push({ id: "UI1-" + String(id).padStart(4, "0"), outcome });
    },
    async capture(page: Page, name: string) {
      await page.mouse.move(4, 100);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              document.documentElement.scrollWidth <= innerWidth &&
              document.documentElement.scrollHeight <= innerHeight,
          ),
        )
        .toBe(true);
      const metrics = await page.evaluate(() => ({
        width: innerWidth,
        height: innerHeight,
        scale: devicePixelRatio,
      }));
      const bytes = await page.screenshot({
        path: info.outputPath(name + ".png"),
        animations: "disabled",
        scale: "css",
      });
      images.push({ name, sha256: createHash("sha256").update(bytes).digest("hex"), ...metrics });
    },
    async finish(result: object) {
      await evidence(info, {
        design: "A 1.0",
        locale: lang,
        layer: process.env.HADIS_TEST_INSTALLED_APP ? "installed" : "source",
        checks,
        images,
        ...result,
      });
    },
  };
}

for (const lang of ["zh-CN", "en"] as const) {
  const zh = lang === "zh-CN";
  test("UI-03 workspace · " + lang, async () => {
    const obs = observations(test.info(), lang);
    await m1Desktop(async ({ launch, fixture, provider }) => {
      const { app, page } = await launch(false, false);
      const el = by(page);
      await localeFor(page, lang);
      await expect(
        page.getByRole("heading", { name: zh ? "欢迎使用 Hadis" : "Welcome to Hadis" }),
      ).toBeVisible();
      const config = join(fixture.directory, "config");
      await mkdir(config);
      const file = join(config, "settings.json");
      await writeFile(file, JSON.stringify({ steeringMode: "all", token: "UI03_SENTINEL" }));
      await writeFile(join(config, "auth.json"), '{"token":"UI03_SENTINEL"}');
      await choose(app, config);
      await el("import-open").click();
      await el("import-directory").click();
      const preview = el("import-preview");
      await expect(preview).toContainText("auth.json");
      await expect(preview).not.toContainText("UI03_SENTINEL");
      await preview.getByRole("checkbox").uncheck();
      await expect(el("commit-import")).toBeDisabled();
      await el("cancel-import").click();
      await expect(preview).toHaveCount(0);
      const imported = () =>
        page.evaluate(async () => {
          const data = await window.hadis.invoke({ action: "snapshot" });
          return data.ok && data.library?.preferences.steeringMode;
        });
      expect(await imported()).toBeUndefined();
      obs.verified(
        "directory preview, safe selection and cancellation left preferences unchanged",
        447,
        448,
        450,
        451,
      );
      await choose(app, file);
      await el("import-open").click();
      await el("import-file").click();
      await expect(preview).toContainText("steeringMode");
      await expect(preview).not.toContainText("UI03_SENTINEL");
      await el("commit-import").click();
      await expect.poll(imported).toBe("all");
      await expect(preview).toHaveCount(0);
      obs.verified("file import changed only the reviewed preference", 449, 452);

      await choose(app, fixture.workspace, false);
      await el("pick").click();
      await expect(el("workspace")).toHaveText(fixture.workspace);
      await el("home-access").click();
      await expect(page.locator(".workspace-access")).toContainText(zh ? "已禁止读取" : "Read denied");
      await expect(page.locator(".workspace-access")).toContainText(
        zh ? "已禁止发送指令" : "Instruction disclosure denied",
      );
      await expect(page.locator(".workspace-access")).toContainText("APPEND_SYSTEM.md");
      await closePanel(page);
      obs.verified("selected canonical folder, saw both denied grants and discovered resources", 8, 9);
      const input = el("prompt");
      await input.fill("private draft A");
      await expect(el("send")).toBeDisabled();
      const second = join(fixture.directory, "Engineering — " + "work area ".repeat(9));
      await mkdir(second);
      await choose(app, second);
      await el("workspace-menu").click();
      await el("pick").click();
      await expect(el("workspace")).toHaveText(second);
      await expect(input).toHaveValue("");
      expect((await snapshot(page)).workspace?.readFiles).toBe(true);
      await input.fill("private draft B");
      await el("workspace-menu").click();
      const recent = el("recent-workspaces");
      const firstRow = recent
        .getByRole("listitem")
        .filter({ has: page.getByRole("button", { name: fixture.workspace, exact: true }) });
      await choose(app, fixture.workspace, false);
      await firstRow.getByRole("button", { name: fixture.workspace, exact: true }).click();
      await expect(input).toHaveValue("private draft A");
      expect((await snapshot(page)).workspace?.readFiles).toBe(false);
      obs.verified("recent A restored its own draft and required fresh trust after B", 443, 444);
      const moved = join(fixture.directory, "relocated");
      await rename(second, moved);
      await el("workspace-menu").click();
      await recent.getByRole("button", { name: second, exact: true }).click();
      await expect(page.getByRole("alert")).toContainText(/moved|移动/);
      await choose(app, moved);
      await recent
        .getByRole("listitem")
        .filter({ has: page.getByRole("button", { name: second, exact: true }) })
        .getByRole("button", { name: /Locate|重新定位/ })
        .click();
      await expect(el("workspace")).toHaveText(moved);
      await expect(input).toHaveValue("");
      obs.verified("unavailable folder rejected, relocated path opened without the old draft", 445);
      await el("workspace-menu").click();
      await firstRow.getByRole("button", { name: /Remove|移除记录/ }).click();
      await expect(firstRow).toHaveCount(0);
      expect(await readFile(join(fixture.workspace, "sample.txt"), "utf8")).toContain(
        "HADIS_FIXTURE_READ_CONTENT",
      );
      obs.verified("record removed with confirmation and underlying file retained", 446);
      expect(provider.requests).toHaveLength(0);
      await obs.finish({ draftIsolation: true, denied: true, externalRequests: 0 });
    });
  });

  test("UI-03 dialog hints and draft focus · " + lang, async () => {
    test.setTimeout(90_000);
    const samples: string[] = [];
    const images: { name: string; sha256: string }[] = [];
    const capture = async (page: Page, name: string) => {
      const bytes = await page.screenshot({
        path: test.info().outputPath(name + ".png"),
        animations: "disabled",
        scale: "css",
      });
      images.push({ name, sha256: createHash("sha256").update(bytes).digest("hex") });
    };
    await m1Desktop(async ({ launch, close, provider }) => {
      for (const connected of [false, true]) {
        const { app, page } = await launch(connected);
        await localeFor(page, lang);
        const el = by(page),
          draft = el("prompt");
        if (connected) {
          await el("new").click();
          await expect(el("not-saved")).toBeVisible();
        }
        const stage = page.locator(connected ? ".composer" : ".wb-stage");
        const sample = zh ? "梳理这次变更，列出需要复核的部分。" : "Review the latest changes.";
        for (const mode of ["system", "light", "dark"]) {
          await frame(app, page, 1040, 760);
          if (mode === "system") {
            await page.emulateMedia({ colorScheme: "light" });
            await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
            await page.emulateMedia({ colorScheme: "dark" });
          } else if ((await page.locator("html").getAttribute("data-theme")) !== mode)
            await el("quick-theme").click();
          await expect(page.locator("html")).toHaveAttribute("data-theme", mode === "system" ? "dark" : mode);
          if (mode !== "system") await expect(draft).toHaveValue(sample);
          for (const [w, h] of [
            [1040, 760],
            [680, 560],
          ]) {
            await frame(app, page, w, h);
            const key = [connected ? "online" : "offline", mode, w].join("-");
            await draft.fill("");
            await draft.click();
            await expect(draft).toBeFocused();
            await expect(draft).toHaveCSS("outline-style", "none");
            await expect(draft).toHaveCSS("box-shadow", "none");
            await expect(stage).toHaveCSS("outline-style", "solid");
            await expect(stage).toHaveCSS("outline-width", "2px");
            expect(
              await stage.evaluate((e) => Number.parseFloat(getComputedStyle(e).borderRadius)),
            ).toBeGreaterThan(10);
            await page.keyboard.insertText(sample);
            await expect(draft).toHaveCSS("outline-style", "none");
            await expect(stage).toHaveCSS("outline-style", "solid");
            await page.mouse.move(390, 405);
            await capture(page, "draft-" + key);
            await page.keyboard.press("Tab");
            await expect(stage.locator("button:focus-visible")).toHaveCount(1);
            await expect(stage.locator("button:focus-visible")).toHaveCSS("outline-style", "solid");
            await expect(stage).not.toHaveCSS("outline-style", "solid");
            const trigger = el(w === 1040 ? "settings-menu" : "sidebar-toggle");
            for (const keyboard of [false, true]) {
              await page.mouse.move(390, 405);
              if (keyboard) await trigger.press("Enter");
              else await trigger.click();
              const dialog = page.locator("dialog.hd-modal[open]");
              const label = zh ? "关闭" : "Close";
              const button = dialog.getByRole("button", { name: label, exact: true });
              const tip = dialog.getByRole("tooltip");
              await expect(button).toBeFocused();
              await page.waitForTimeout(420);
              expect(await button.evaluate((b) => b.matches(":hover"))).toBe(false);
              await expect(tip).toHaveCount(0);
              if (!keyboard) await capture(page, "overlay-" + key);
              await button.hover();
              await expect(tip).toHaveText(label);
              await page.mouse.move(5, 400);
              await expect(tip).toHaveCount(0);
              await page.keyboard.press("Tab");
              await page.keyboard.press("Shift+Tab");
              await expect(button).toBeFocused();
              await expect(tip).toHaveText(label);
              await closePanel(page);
              await expect(trigger).toBeFocused();
              await expect(draft).toHaveValue(sample);
              samples.push(key + "-" + (keyboard ? "key" : "mouse"));
            }
          }
        }
        await frame(app, page, 1040, 760);
        await el("settings-menu").click();
        await page.locator("dialog.hd-modal select").selectOption("system");
        await expect(page.locator("dialog.hd-modal select")).toHaveValue("system");
        await closePanel(page);
        await close();
      }
      expect(provider.requests).toHaveLength(0);
      await evidence(test.info(), {
        locale: lang,
        layer: process.env.HADIS_TEST_INSTALLED_APP ? "installed" : "source",
        samples,
        images,
      });
    });
  });

  test("UI-03 connection · " + lang, async () => {
    const obs = observations(test.info(), lang);
    await m1Desktop(async ({ launch, fixture, provider }) => {
      const { app, page } = await launch(false);
      const el = by(page);
      const draft = "keep this unsubmitted draft";
      await localeFor(page, lang);
      await el("prompt").fill(draft);
      await el("draft-attachment-input").setInputFiles({
        name: "before-connection.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("UI03_PENDING_FILE"),
      });
      await expect(page.locator(".attachments")).toContainText("before-connection.txt");
      await el("connect-open").click();
      const pane = el("model-settings");
      const profiles = el("model-profile");
      await expect(pane).toBeVisible();
      await expect(profiles).toHaveValue("");
      async function fill() {
        await el("profile-name").fill("Orchard");
        await el("profile-model").fill("orchard-local");
        await el("profile-endpoint").fill(provider.endpoint);
        await pane.getByLabel(/Accepts images|接受图片/).check();
        await pane.getByLabel(/Supports thinking levels|支持思考级别/).check();
      }
      await fill();
      await choose(app, fixture.workspace, false);
      await el("connect-model").click();
      await expect(el("connect-model")).toBeEnabled();
      await expect(pane.getByText(/Test passed and saved|测试通过，已保存/)).toHaveCount(0);
      expect(provider.requests).toHaveLength(0);
      await closePanel(page);
      await expect(el("prompt")).toHaveValue(draft);
      await el("connect-open").click();
      await fill();
      await choose(app, fixture.workspace);
      provider.planError(401, "synthetic reject");
      await el("connect-model").click();
      await expect(page.getByRole("alert")).toContainText("did not return a usable streaming reply");
      expect((await snapshot(page)).modelConfigured).toBe(false);
      await expect(el("prompt")).toHaveValue(draft);
      provider.planText("Connection verified");
      await el("connect-model").click();
      await expect(pane.getByText(/Test passed and saved|测试通过，已保存/)).toBeVisible();
      expect(provider.requests).toHaveLength(2);
      expect(provider.requests[1].model).toBe("orchard-local");
      expect(JSON.stringify(provider.requests)).not.toContain(draft);
      expect(JSON.stringify(provider.requests)).not.toContain("UI03_PENDING_FILE");
      const state = await snapshot(page);
      expect(state.activeModel).toBeNull();
      expect(state.modelProfiles).toHaveLength(1);
      const profile = state.modelProfiles[0];
      expect(profile).toMatchObject({
        name: "Orchard",
        modelId: "orchard-local",
        images: true,
        reasoning: true,
      });
      expect(profile.endpoint).toContain(new URL(provider.endpoint).host);
      expect(profile.verifiedAt).toBeTruthy();
      obs.verified(
        "native denial, rejected probe and successful retry preserved the draft; receiver and profile fields checked",
        238,
        240,
        242,
        243,
        244,
        245,
        246,
        247,
        248,
      );
      await profiles.selectOption(profile.provider);
      await expect(el("model-verified")).toBeVisible();
      await expect(el("profile-name")).toHaveValue("Orchard");
      await expect(el("model-current")).toContainText(zh ? "未选择" : "No model selected");
      obs.verified("selected verified profile, no active session model implied", 239, 241);
      const pattern = profile.provider + "/orchard-local";
      await el("model-scope").fill(pattern);
      await el("save-model-scope").click();
      await expect
        .poll(() =>
          page.evaluate(async () => {
            const data = await window.hadis.invoke({ action: "snapshot" });
            return data.ok && data.library?.preferences.enabledModels;
          }),
        )
        .toEqual([pattern]);
      obs.verified("model scope stored through confirmed preferences", 250, 251, 252);
      await closePanel(page);
      await expect(el("prompt")).toHaveValue(draft);
      await el("new").click();
      await expect(el("active-model")).toHaveValue(profile.provider);
      await expect(el("prompt")).toHaveValue(draft);
      await expect(page.locator(".attachments")).toContainText("before-connection.txt");
      const original = await snapshot(page);
      await el("quick-theme").click();
      await el("quick-locale").click();
      await expect(page.locator("html")).toHaveAttribute("lang", zh ? "en" : "zh-CN");
      await localeFor(page, lang);
      await expect(el("prompt")).toHaveValue(draft);
      expect((await snapshot(page)).session).toEqual(original.session);
      expect(provider.requests).toHaveLength(2);
      provider.planText("Actual conversation");
      await el("send").click();
      await completed(page, "Actual conversation");
      expect(JSON.stringify(provider.requests[2])).toContain("UI03_PENDING_FILE");
      await expect(page.locator(".attachments")).toHaveCount(0);
      expect(provider.requests).toHaveLength(3);
      await el("settings-menu").click();
      await el("models-menu").click();
      await profiles.selectOption(profile.provider);
      await el("remove-model").click();
      await expect(profiles.locator("option", { hasText: "Orchard" })).toHaveCount(0);
      expect((await snapshot(page)).modelProfiles).toHaveLength(0);
      obs.verified("approved removal cleared the saved profile", 249);
      await obs.finish({
        cancelRequests: 0,
        probes: 2,
        messages: 1,
        sessionPreserved: true,
        attachmentIsolated: true,
      });
    });
  });

  test("UI-03 history · " + lang, async () => {
    test.setTimeout(80_000);
    const obs = observations(test.info(), lang);
    await m1Desktop(async ({ launch, fixture, provider, close }) => {
      const { app, page } = await launch();
      const el = by(page);
      await localeFor(page, lang);
      await el("new").click();
      await expect(el("not-saved")).toBeVisible();
      provider.planText("first reply");
      await send(page, "history alpha");
      await completed(page, "first reply");
      const first = (await snapshot(page)).savedSessions[0];
      expect(first).toBeTruthy();
      await el("prompt").fill("draft A");
      await el("session-menu").click();
      await el("session-name").fill("First saved chat");
      await el("name-session").click();
      await expect(el("history")).toContainText("First saved chat");
      const history = el("history").locator("li");
      await history.first().getByRole("button").first().click({ button: "right" });
      await expect(page.locator(".wb-meta")).toContainText(first.id);
      await closePanel(page);
      await expect(history.first().getByRole("button").last()).toBeFocused();
      obs.verified(
        "ordinary chat persisted; renamed via submitted form; context action returned focus",
        12,
        30,
        31,
        32,
      );
      await el("new-menu").click();
      await el("new-temporary").click();
      await expect(el("temporary-note")).toBeVisible();
      await expect(el("prompt")).toHaveValue("");
      provider.planText("Temporary reply");
      await send(page, "Transient chat");
      await completed(page, "Temporary reply");
      const temporary = (await snapshot(page)).session?.id;
      expect(temporary).toBeTruthy();
      await el("prompt").fill("private temporary draft");
      await el("new-menu").click();
      await el("new-edit").click();
      await expect(el("not-saved")).toBeVisible();
      await expect(el("prompt")).toHaveValue("");
      expect((await snapshot(page)).session?.fileEdits).toBe(true);
      const hold = Promise.withResolvers<void>();
      provider.planText("controlled reply", hold.promise);
      await send(page, "history beta");
      try {
        await expect(el("stream")).toBeVisible();
        await expect(el("new")).toBeDisabled();
        await expect(history.first().getByRole("button").first()).toBeDisabled();
        await el("workspace-menu").click();
        await expect(el("pick")).toBeDisabled();
        await closePanel(page);
      } finally {
        hold.resolve();
      }
      await completed(page, "controlled reply");
      const second = (await snapshot(page)).session?.id;
      await el("prompt").fill("draft B");
      await history.filter({ hasText: "First saved chat" }).getByRole("button").first().click();
      await expect(el("prompt")).toHaveValue("draft A");
      await expect(el("message").last()).toContainText("first reply");
      await history.filter({ hasText: "history beta" }).getByRole("button").first().click();
      await expect(el("prompt")).toHaveValue("draft B");
      await expect(el("message").last()).toContainText("controlled reply");
      await el("search-menu").click();
      await el("session-query").fill("missing status");
      await expect(el("saved")).toBeDisabled();
      await expect(el("saved")).toContainText(zh ? "无匹配" : "No matching");
      await el("session-query").fill("");
      await el("history-sort").selectOption("asc");
      await expect(el("saved").locator("option").first()).toHaveAttribute("value", first.id);
      await el("history-sort").selectOption("desc");
      await expect(el("saved").locator("option").first()).toHaveAttribute("value", second ?? "");
      await el("saved").selectOption(first.id);
      await expect(page.locator(".wb-meta")).toContainText(first.id);
      await el("session-library").getByRole("checkbox").check();
      await expect(el("saved").locator("option")).toHaveCount(1);
      await el("restore").click();
      await expect(el("status")).toHaveAttribute("data-session-id", first.id);
      await expect(el("prompt")).toHaveValue("draft A");
      obs.verified(
        "empty query outcome, both sort orders, selection, named filter and metadata; restored session and draft",
        355,
        356,
        357,
        358,
        359,
        361,
      );
      await el("search-menu").click();
      await el("session-library").locator("summary").click();
      await el("restore-latest").click();
      await expect(el("status")).toHaveAttribute("data-session-id", second ?? "");
      await el("search-menu").click();
      await el("session-library").locator("summary").click();
      await el("session-locator").fill(first.path);
      await el("restore-locator").click();
      await expect(el("status")).toHaveAttribute("data-session-id", first.id);
      obs.verified("advanced open resumed newest then opened exact owned path", 362, 363, 364, 365, 366);

      const original = await readFile(first.path, "utf8");
      expect(JSON.parse(original.split("\n")[0]).version).toBe(3);
      const external = join(fixture.directory, "independent.jsonl");
      await writeFile(external, original);
      await choose(app, external);
      await el("new-menu").click();
      await el("session-import-open").click();
      const review = el("session-import-preview");
      await expect(review).toContainText(external);
      await review.getByRole("button", { name: /Create copy|创建副本/ }).click();
      await expect(el("status")).not.toHaveAttribute("data-session-id", first.id);
      await expect(el("message").last()).toContainText("first reply");
      expect(await readFile(external, "utf8")).toBe(original);
      obs.verified("imported an independent v3 copy after preview; external bytes unchanged", 15);
      const another = join(fixture.directory, "different");
      await mkdir(another);
      await choose(app, another);
      await el("workspace-menu").click();
      await el("pick").click();
      await expect(el("workspace")).toHaveText(another);
      await el("search-menu").click();
      const all = el("session-library").getByRole("button", {
        name: zh ? "全部" : "All folders",
        exact: true,
      });
      await all.click();
      await expect(el("saved")).toContainText("First saved chat");
      await el("session-library")
        .getByRole("button", { name: zh ? "当前目录" : "Current folder", exact: true })
        .click();
      await expect(el("saved")).toBeDisabled();
      obs.verified("all folders returned owned chats, current empty folder excluded them", 353, 354);
      const moved = join(fixture.directory, "relocated-history");
      await rename(fixture.workspace, moved);
      await choose(app, moved);
      await all.click();
      await el("session-library")
        .getByRole("button", { name: /Locate workspace|重新定位工作区/ })
        .click();
      await expect(el("workspace")).toHaveText(moved);
      obs.verified("missing search result workspace relocated through the system picker", 360);
      await rename(moved, fixture.workspace);
      await close();
      const restart = await launch();
      await expect(restart.page.getByTestId("history")).toContainText("First saved chat");
      expect((await snapshot(restart.page)).savedSessions.some((item) => item.id === temporary)).toBe(false);
      await restart.page.getByTestId("search-menu").click();
      await restart.page.getByTestId("session-library").locator("summary").click();
      await restart.page.getByTestId("session-locator").fill(first.id);
      await restart.page.getByTestId("restore-locator").click();
      await expect(restart.page.getByTestId("message").last()).toContainText("first reply");
      await expect(restart.page.getByTestId("prompt")).toHaveValue("");
      obs.verified(
        "transient chat absent on restart; controlled edit scope and running lock verified",
        13,
        14,
      );
      await obs.finish({ version: 3, draftsIsolated: true, temporaryPersisted: false, restartById: true });
    });
  });

  test("UI-03 frames · " + lang, async () => {
    test.setTimeout(90_000);
    const obs = observations(test.info(), lang);
    await m1Desktop(async ({ launch, fixture, provider, close }) => {
      const seed = await launch();
      const first = by(seed.page);
      await first("new").click();
      await expect(first("not-saved")).toBeVisible();
      provider.planText("Seed content");
      await send(seed.page, "Workbench history");
      await completed(seed.page, "Seed content");
      const item = (await snapshot(seed.page)).savedSessions[0];
      const raw = await readFile(item.path, "utf8");
      await close();
      const words = zh
        ? [
            "改进首次启动体验",
            "统一设置页图标",
            "梳理组件使用规范",
            "重构侧栏导航",
            "整理发布说明",
            "登录按钮的文案",
          ]
        : [
            "Refine first launch",
            "Align settings icons",
            "Review component usage",
            "Revisit sidebar navigation",
            "Collect release notes",
            "Sign-in button labels",
          ];
      for (let i = 0; i < 72; i++) {
        const id = randomUUID(),
          ago = (i < 3 ? 0 : i < 6 ? 1 : i < 15 ? 3 : 8) * 86_400_000 + i * 1000;
        const title =
          i === 71
            ? "工程记录 " + "Very long session name ".repeat(5)
            : words[i % words.length] + (i >= 6 ? " " + i : "");
        const lines = raw
          .trim()
          .split("\n")
          .map((line) => {
            const record = JSON.parse(line);
            if (record.type === "session") {
              record.id = id;
              record.timestamp = new Date(Date.now() - ago).toISOString();
            }
            if (record.type === "message") {
              record.message.timestamp = Date.now() - ago;
              if (record.message.role === "user") record.message.content = title;
            }
            return JSON.stringify(record);
          });
        await writeFile(join(dirname(item.path), id + ".jsonl"), lines.join("\n") + "\n");
      }
      const { app, page } = await launch(false, false);
      const el = by(page);
      await localeFor(page, lang);
      const native = await app.evaluate(({ BrowserWindow, app }) => {
        const win = BrowserWindow.getAllWindows()[0];
        return {
          minimum: win.getMinimumSize(),
          size: win.getSize(),
          packaged: app.isPackaged,
          fullscreen: win.isFullScreenable(),
          maximizable: win.isMaximizable(),
          minimizable: win.isMinimizable(),
          resizable: win.isResizable(),
        };
      });
      expect(native).toMatchObject({
        minimum: [680, 560],
        size: [1040, 760],
        packaged: Boolean(process.env.HADIS_TEST_INSTALLED_APP),
        fullscreen: true,
        maximizable: true,
        minimizable: true,
        resizable: true,
      });
      const matrix = async (scene: string) => {
        for (const [w, h] of [
          [1040, 760],
          [680, 560],
        ]) {
          await frame(app, page, w, h);
          for (const theme of ["light", "dark"]) {
            if (w === 680 && scene === "offline") await el("sidebar-toggle").click();
            if ((await page.locator("html").getAttribute("data-theme")) !== theme)
              await el("quick-theme").click();
            await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
            if (w === 680 && scene === "offline") await closePanel(page);
            await obs.capture(page, [scene, lang, theme, w].join("-"));
          }
        }
        await frame(app, page, 1040, 760);
      };
      await matrix("start");
      await el("pick").click();
      await expect(el("workspace")).toHaveText(fixture.workspace);
      await expect(el("history").locator("li")).toHaveCount(73);
      await matrix("offline");
      const menu = el("settings-menu");
      const fixed = await menu.boundingBox();
      const rows = el("history").locator("li");
      await rows.first().getByRole("button").first().focus();
      await page.keyboard.press("End");
      await expect(rows.last().getByRole("button").first()).toBeFocused();
      expect(await el("history").evaluate((node) => node.scrollTop)).toBeGreaterThan(100);
      expect(await menu.boundingBox()).toEqual(fixed);
      await page.keyboard.press("Shift+F10");
      await expect(page.locator(".wb-meta")).toBeVisible();
      await closePanel(page);
      await el("sidebar-toggle").click();
      await expect(menu).toHaveCount(0);
      await expect(el("sidebar-toggle")).toBeFocused();
      await el("sidebar-toggle").click();
      await expect(menu).toBeVisible();
      await frame(app, page, 900, 640);
      await expect(menu).toBeInViewport();
      await frame(app, page, 680, 560);
      await expect(menu).toHaveCount(0);
      await el("sidebar-toggle").click();
      await expect(menu).toBeInViewport();
      await el("settings-menu").click();
      await page.getByRole("button", { name: /Appearance and shortcuts|外观与快捷键/ }).click();
      const pane = page.locator(".appearance-dialog");
      await pane.getByLabel(/^(Interface font size|界面字号)/).fill("150");
      await pane.getByRole("button", { name: /^(Save appearance and shortcuts|保存外观与快捷键)$/ }).click();
      await expect(page.locator("html")).toHaveCSS("font-size", "22.5px");
      await pane.getByRole("button", { name: /^(Close|关闭)$/ }).click();
      await el("sidebar-toggle").click();
      await expect(menu).toBeInViewport();
      await obs.capture(page, "drawer-150-" + lang);
      await closePanel(page);
      await expect(el("sidebar-toggle")).toBeFocused();
      await expect(el("send")).toBeInViewport();
      await obs.capture(page, "offline-150-" + lang);
      expect(provider.requests).toHaveLength(1);
      await obs.finish({ native, history: 73, fixedFooter: true, drawer: true, largeType: 1.5 });
    });
  });
}

for (const lang of ["zh-CN", "en"] as const) {
  test("UI-03 continuity · " + lang, async () => {
    const obs = observations(test.info(), lang);
    await m1Desktop(async ({ launch, provider }) => {
      const { app, page } = await launch();
      const el = by(page);
      await localeFor(page, lang);
      await el("new").click();
      await expect(el("not-saved")).toBeVisible();
      const read = provider.planRead("sample.txt", "Workspace read complete.");
      await send(page, "Read sample.txt");
      await completed(page, read.response);
      const before = await snapshot(page);
      const draft = "preserve scope and text";
      await el("prompt").fill(draft);
      await expect(page.locator(".wb-bar")).toHaveCSS("-webkit-app-region", "drag");
      await expect(el("session-menu")).toHaveCSS("-webkit-app-region", "no-drag");
      for (const [width, height] of [
        [1040, 760],
        [680, 560],
      ]) {
        await frame(app, page, width, height);
        for (const theme of ["light", "dark"]) {
          if (width === 680) await el("sidebar-toggle").click();
          if ((await page.locator("html").getAttribute("data-theme")) !== theme)
            await el("quick-theme").click();
          await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
          if (width === 680) await closePanel(page);
          await expect(el("prompt")).toHaveValue(draft);
          await obs.capture(page, ["chat", lang, theme, width].join("-"));
          if (width === 680) await el("sidebar-toggle").click();
          await el("settings-menu").click();
          await page.getByRole("button", { name: /Hadis settings|Hadis 设置/ }).click();
          await expect(el("settings-tool-summary")).toBeVisible();
          await obs.capture(page, ["settings", lang, theme, width].join("-"));
          await el("pi-settings")
            .getByRole("button", { name: /^(Close|关闭)$/ })
            .click();
        }
      }
      await frame(app, page, 1040, 760);
      expect((await snapshot(page)).session).toEqual(before.session);
      await expect(el("prompt")).toHaveValue(draft);
      expect(provider.requests).toHaveLength(2);
      expect(provider.requests[1].messages.at(-1)).toMatchObject({ role: "tool", tool_call_id: read.id });
      await obs.finish({
        unchangedSession: true,
        readCalls: 1,
        requests: 2,
        legacyScreens: ["chat", "settings"],
      });
    });
  });
}

test("UI-03 native window transitions", async () => {
  await m1Desktop(async ({ launch, provider }) => {
    const { app, page } = await launch(false);
    const input = page.getByTestId("prompt");
    await input.fill("retain during system transitions");
    const transitions: string[] = [];
    for (const [method, field, expected] of [
      ["minimize", "isMinimized", true],
      ["restore", "isMinimized", false],
      ["maximize", "isMaximized", true],
      ["unmaximize", "isMaximized", false],
    ] as const) {
      await app.evaluate(
        ({ BrowserWindow }, operation) => BrowserWindow.getAllWindows()[0][operation](),
        method,
      );
      await expect
        .poll(() => app.evaluate(({ BrowserWindow }, key) => BrowserWindow.getAllWindows()[0][key](), field))
        .toBe(expected);
      transitions.push(method);
    }
    for (const full of [true, false]) {
      await app.evaluate(async ({ BrowserWindow }, value) => {
        const win = BrowserWindow.getAllWindows()[0];
        await new Promise<void>((resolve) => {
          if (value) win.once("enter-full-screen", () => resolve());
          else win.once("leave-full-screen", () => resolve());
          win.setFullScreen(value);
        });
      }, full);
      expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen())).toBe(
        full,
      );
      transitions.push(full ? "enter-full-screen" : "leave-full-screen");
    }
    await expect(input).toHaveValue("retain during system transitions");
    expect(provider.requests).toHaveLength(0);
    await evidence(test.info(), { transitions, draftPreserved: true });
  });
});
