import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { completed, editMonaco, evidence, m1Desktop, send } from "../support/m1-desktop.js";
import { startFakeProvider } from "../support/fake-provider.js";
import { assertRoundAndSave } from "../support/pa11.js";

test("P-A04 previews a mixed Pi configuration import without reading credentials or activating resources", async () => {
  await m1Desktop(async ({ fixture, launch }) => {
    const source = join(fixture.directory, "pi-import");
    await mkdir(join(source, "extensions"), { recursive: true });
    const old = '{"queueMode":"all","unknownSetting":"retained"}';
    await Promise.all([
      writeFile(join(source, "settings.json"), old),
      writeFile(join(source, "models.json"), "{malformed"),
      writeFile(join(source, "keybindings.json"), "{}"),
      writeFile(join(source, "mcp.json"), '{"mcpServers":{}}'),
      writeFile(join(source, "auth.json"), '{"token":"P08_CREDENTIAL_MUST_STAY_PRIVATE"}'),
    ]);
    const { app, page } = await launch();
    await app.evaluate(({ dialog }, root) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [root] }); }, source);
    await page.getByTestId("workspace-menu").click();
    await page.getByTestId("import-open").click();
    await page.getByTestId("import-directory").click();
    const review = page.getByTestId("import-preview");
    await expect(review).toContainText("steeringMode");
    await expect(review.getByRole("listitem").filter({ hasText: "models.json" })).toContainText(/Unreadable or invalid|无法读取或解析/);
    await expect(review.getByRole("listitem").filter({ hasText: "keybindings.json" })).toContainText(/Configure or approve separately|另行配置或授权/);
    await expect(review.getByRole("listitem").filter({ hasText: "extensions" })).toContainText(/Configure or approve separately|另行配置或授权/);
    await expect(review).not.toContainText("P08_CREDENTIAL_MUST_STAY_PRIVATE");
    await page.getByTestId("commit-import").click();
    await expect(review).toHaveCount(0);
    expect(await readFile(join(source, "settings.json"), "utf8")).toBe(old);
    expect((await readFile(join(fixture.appData, "m0-2", "workbench.sqlite"))).includes("P08_CREDENTIAL_MUST_STAY_PRIVATE")).toBe(false);
    await evidence(test.info(), { migratedQueueMode: true, malformedModelsDiagnosed: true, resourcesAwaitApproval: true, originalFilesUnchanged: true });
  });
});

test("P-A04 keeps project and user tool settings separate, merges a disk conflict and enforces the independent tool shutdown", async () => {
  await m1Desktop(async ({ fixture, provider, launch }) => {
    const profile = join(fixture.appData, "m0-2", "pi-agent");
    await mkdir(profile, { recursive: true });
    await writeFile(join(profile, "settings.json"), '{"defaultTools":["read"],"futureUserSetting":true}');
    const path = join(fixture.workspace, ".pi", "settings.json");
    await writeFile(path, '{"defaultTools":[],"futureProjectSetting":1}');
    const { page } = await launch();
    await page.getByTestId("new-menu").click();
    await page.getByTestId("new-edit").click();
    await expect(page.getByTestId("status")).toHaveAttribute("data-session-id", /[0-9a-f-]{36}/);
    const sessionId = await page.getByTestId("status").getAttribute("data-session-id");
    await page.getByTestId("settings-menu").click();
    await page.getByRole("button", { name: /^(Hadis settings|Hadis 设置)$/ }).click();
    const pane = page.getByTestId("pi-settings");
    const toolSummary = pane.getByTestId("settings-tool-summary");
    await expect(toolSummary).toContainText('["read"]');
    await pane.getByLabel(/Settings layer|设置层/).selectOption("project");
    await pane.getByRole("button", { name: /Edit JSON|编辑 JSON/ }).click();
    const proposed = { defaultTools: [], futureProjectSetting: 1, hadis: { disableAllTools: true } };
    await editMonaco(page, JSON.stringify(proposed));
    const edited = (await pane.getByTestId("code-editor").locator(".view-line").allTextContents()).join("\n").replaceAll("\u00a0", " ");
    expect(edited).toBe(JSON.stringify(proposed));
    const external = '{"defaultTools":[],"futureProjectSetting":2}';
    await writeFile(path, external);
    await pane.getByRole("button", { name: /Save settings|保存设置/ }).click();
    await expect(pane.getByRole("alert")).toContainText("changed on disk");
    expect(await readFile(path, "utf8")).toBe(external);
    await pane.getByRole("button", { name: /Read latest version|读取新版本/ }).click();
    await pane.getByRole("button", { name: /Merge non-conflicting changes|合并无冲突修改/ }).click();
    expect(await pane.getByRole("alert").allTextContents()).toEqual([]);
    await pane.getByRole("button", { name: /Save settings|保存设置/ }).click();
    await expect(toolSummary).toContainText(/All controlled tools disabled|受控工具已全部禁用/);
    await expect(toolSummary).toContainText("[]");
    expect(JSON.parse(await readFile(path, "utf8"))).toEqual({ ...proposed, futureProjectSetting: 2 });
    await pane.getByRole("button", { name: /^(Close|关闭)$/ }).click();
    await expect(page.getByTestId("status")).toHaveAttribute("data-session-id", sessionId ?? "");
    const forbidden = provider.planTool("write", { path: "blocked.txt", content: "must not be written" }, "Policy blocked the unregistered tool");
    await send(page, "Run the synthetic tool policy check.");
    await completed(page, forbidden.response);
    expect(provider.requests[forbidden.position].tools ?? []).toHaveLength(0);
    expect(await readFile(join(fixture.workspace, "blocked.txt"), "utf8").catch(() => "absent")).toBe("absent");
    const response = provider.requests[forbidden.position + 1].messages.at(-1);
    expect(response).toMatchObject({ role: "tool", tool_call_id: forbidden.id });
    expect(String(response?.content)).toMatch(/not found|unknown|not available|disabled/i);

    await writeFile(path, '{"defaultTools":[],"futureProjectSetting":2}');
    await page.getByTestId("settings-menu").click();
    await page.getByRole("button", { name: /^(Hadis settings|Hadis 设置)$/ }).click();
    await pane.getByRole("button", { name: /Reload settings|重新加载/ }).click();
    await expect(toolSummary).not.toContainText(/All controlled tools disabled|受控工具已全部禁用/);
    await pane.getByRole("button", { name: /^(Close|关闭)$/ }).click();
    const read = provider.planRead("sample.txt", "Read works after authorized settings reload");
    await send(page, "Use the restored Pi read configuration.");
    await completed(page, read.response);
    await assertRoundAndSave(fixture, provider, read, "P08.settings-reload", "e2e");
    await evidence(test.info(), { inheritedReadWithEmptyProjectTools: true, externalValuePreserved: true,
      hardDisableToolCall: forbidden.id, restoredReadCall: read.id, sessionId });
  });
});

test("P-A04 saves a legacy Pi settings layer, unseals the real macOS backup and reloads the restored bytes", async () => {
  test.skip(process.platform !== "darwin", "This case exercises the actual macOS Keychain backend.");
  test.setTimeout(90_000);
  await m1Desktop(async ({ fixture, provider, launch, close }) => {
    const path = join(fixture.workspace, ".pi", "settings.json");
    const marker = "P08_SYNTHETIC_BACKUP_CREDENTIAL";
    const original = Buffer.from(`{\n  "queueMode": "all", "futureSetting": {"apiKey": "${marker}", "keep": true}\n}\n`);
    await writeFile(path, original);
    const originalSha256 = createHash("sha256").update(original).digest("hex");
    const { app, page } = await launch();
    expect(await app.evaluate(async ({ app, safeStorage }) => ({
      mock: app.commandLine.hasSwitch("use-mock-keychain") || app.commandLine.hasSwitch("password-store"),
      available: await safeStorage.isAsyncEncryptionAvailable(),
    }))).toEqual({ mock: false, available: true });
    await page.getByTestId("settings-menu").click();
    await page.getByRole("button", { name: /^(Hadis settings|Hadis 设置)$/ }).click();
    const pane = page.getByTestId("pi-settings");
    await pane.getByLabel(/Settings layer|设置层/).selectOption("project");
    await expect(pane).toContainText(/Saving writes the migrated values|保存时会写入迁移后的值/);
    await pane.getByRole("button", { name: /Edit JSON|编辑 JSON/ }).click();
    await expect(pane.getByTestId("code-editor")).toBeVisible();
    await expect(pane.getByTestId("code-editor")).not.toContainText(marker);
    await pane.getByRole("button", { name: /Save settings|保存设置/ }).click();
    await expect.poll(async () => {
      const alert = await pane.getByRole("alert").textContent({ timeout: 50 }).catch(() => "");
      const current = JSON.parse(await readFile(path, "utf8"));
      return { alert, steeringMode: current.steeringMode, credentialPreserved: current.futureSetting?.apiKey === marker && current.futureSetting?.keep === true };
    }, { timeout: 5_000 }).toEqual({ alert: "", steeringMode: "all", credentialPreserved: true });
    const migrated = JSON.parse(await readFile(path, "utf8"));
    expect(migrated.queueMode).toBeUndefined();
    const backup = join(fixture.appData, "m0-2", "config-backups", `project-${originalSha256}.bin`);
    const sealed = await readFile(backup);
    expect(sealed.length).toBeGreaterThan(0);
    expect(sealed.includes(original) || sealed.includes(original.toString("base64"))).toBe(false);

    const result = await app.evaluate(async ({ app, safeStorage }, options) => {
      const { readFile, writeFile } = process.getBuiltinModule("node:fs/promises");
      const { createHash } = process.getBuiltinModule("node:crypto");
      const available = !app.commandLine.hasSwitch("use-mock-keychain") && !app.commandLine.hasSwitch("password-store") &&
        await safeStorage.isAsyncEncryptionAvailable();
      if (!available) throw new Error("This recovery check needs the native Keychain.");
      const decoded = await safeStorage.decryptStringAsync(await readFile(options.backup));
      const recovered = Buffer.from(decoded.result, "base64");
      const sha256 = createHash("sha256").update(recovered).digest("hex");
      if (sha256 !== options.originalSha256) throw new Error("The recovered bytes did not match the selected fixture.");
      await writeFile(options.path, recovered);
      return { available, sha256 };
    }, { backup, path, originalSha256 });
    expect(result).toEqual({ available: true, sha256: originalSha256 });
    expect(await readFile(path)).toEqual(original);
    await pane.getByRole("button", { name: /Reload settings|重新加载/ }).click();
    await expect(pane).toContainText(/Saving writes the migrated values|保存时会写入迁移后的值/);
    await expect(pane).not.toContainText(marker);
    await close();
    const { page: reopened } = await launch();
    await reopened.getByTestId("settings-menu").click();
    await reopened.getByRole("button", { name: /^(Hadis settings|Hadis 设置)$/ }).click();
    const reopenedPane = reopened.getByTestId("pi-settings");
    await reopenedPane.getByLabel(/Settings layer|设置层/).selectOption("project");
    await expect(reopenedPane).toContainText(/Saving writes the migrated values|保存时会写入迁移后的值/);
    expect(await readFile(path)).toEqual(original);
    expect(provider.requests).toHaveLength(0);
    await evidence(test.info(), { nativeKeychain: result.available, originalSha256, restoredSha256: result.sha256,
      backupSha256: createHash("sha256").update(sealed).digest("hex"), backupBytes: sealed.length,
      credentialMasked: true, restoredLegacyLayerReloaded: true, reopenedLegacyLayer: true });
  }, { nativeKeychain: true });
});

test("P-A05 Pi uses the per-model compaction budget and applies the automatic threshold after reload", async () => {
  await m1Desktop(async ({ fixture, provider, launch }) => {
    const path = join(fixture.workspace, ".pi", "settings.json");
    await writeFile(path, JSON.stringify({ compaction: { enabled: false, keepRecentTokens: 20_000,
      modelOverrides: { "hadis-local/hadis-test": { keepRecentTokens: 64 } } } }));
    const { page } = await launch();
    await page.getByTestId("new").click();
    for (let round = 0; round < 5; round++) {
      const reply = `P08 reply ${round}`;
      provider.planText(reply);
      await send(page, `P08 test turn ${round} ${"short local fixture ".repeat(80)}`);
      await completed(page, reply);
    }
    expect(provider.requests).toHaveLength(5);
    await page.getByTestId("session-menu").click();
    await page.getByRole("button", { name: /^(Session tree|会话树)$/ }).click();
    const tree = page.getByTestId("session-tree");
    await tree.getByLabel(/Summary instructions|摘要指令/).fill("P08_COMPACTION_OVERRIDE");
    provider.planText("P08 configured compaction summary");
    await tree.getByRole("button", { name: /Compact active branch|压缩活动分支/ }).click();
    await expect(tree.getByTestId("tree-node").filter({ hasText: "P08 configured compaction summary" })).toBeVisible();
    expect(provider.requests).toHaveLength(6);
    expect(JSON.stringify(provider.requests[5].messages)).toContain("P08_COMPACTION_OVERRIDE");
    await tree.getByRole("button", { name: /^(Close|关闭)$/ }).click();
    await writeFile(path, JSON.stringify({ compaction: { enabled: true, reserveTokens: 32_700, keepRecentTokens: 64 } }));
    await page.getByTestId("settings-menu").click();
    await page.getByRole("button", { name: /^(Hadis settings|Hadis 设置)$/ }).click();
    const settings = page.getByTestId("pi-settings");
    await settings.getByRole("button", { name: /Reload settings|重新加载/ }).click();
    await settings.getByRole("button", { name: /^(Close|关闭)$/ }).click();
    provider.planText("P08 response before automatic compaction");
    provider.planText("P08 automatic threshold summary");
    await send(page, `P08 threshold input ${"local context fixture ".repeat(100)}`);
    await completed(page, "P08 response before automatic compaction");
    expect(provider.requests).toHaveLength(8);
    await page.getByTestId("session-menu").click();
    await page.getByRole("button", { name: /^(Session tree|会话树)$/ }).click();
    await expect(tree.getByTestId("tree-node").filter({ hasText: "P08 automatic threshold summary" })).toBeVisible();
    await evidence(test.info(), { globalKeepRecent: 20_000, modelKeepRecent: 64, messagesBeforeCompaction: 10,
      initiallyDisabledAutomaticCompaction: true, manualModelRequests: 1, automaticAfterReload: true });
  });
});

test("P08 recovers a real provider overflow and keeps the loopback model on its HTTP streaming route", async () => {
  await m1Desktop(async ({ fixture, provider, launch }) => {
    const proxy = await startFakeProvider();
    try {
      const profile = join(fixture.appData, "m0-2", "pi-agent");
      await mkdir(profile, { recursive: true });
      await writeFile(join(profile, "settings.json"), JSON.stringify({
        httpProxy: new URL(proxy.endpoint).origin,
        transport: "websocket-cached",
        cacheWarming: "idle",
        compaction: { enabled: true, reserveTokens: 1024, keepRecentTokens: 96 },
      }));
      const { page } = await launch();
      await page.getByTestId("new").click();
      await expect(page.getByTestId("status")).toHaveAttribute("data-session-id", /[0-9a-f-]{36}/);
      for (let round = 0; round < 4; round++) {
        provider.planText(`P08 network seed reply ${round}`);
        await send(page, `P08 seed ${round} ${"older test context ".repeat(70)}`);
        await completed(page, `P08 network seed reply ${round}`);
      }
      expect(provider.requests).toHaveLength(4);
      provider.planError(400, "The request exceeds the model's maximum context length of 32768 tokens.");
      provider.planText("P08 overflow compaction summary");
      provider.planText("P08 overflow recovered");
      await send(page, "P08 question after the older turns");
      await completed(page, "P08 overflow recovered");
      expect(provider.requests).toHaveLength(7);
      const [, summary, retry] = provider.requests.slice(4);
      expect(JSON.stringify(summary.messages)).toContain("P08 seed 0");
      expect(JSON.stringify(retry.messages)).toContain("P08 overflow compaction summary");
      expect(JSON.stringify(retry.messages)).toContain("P08 question after the older turns");
      expect(JSON.stringify(retry.messages)).not.toContain("P08 seed 0");
      proxy.assertDrained();
      expect(proxy.requests).toHaveLength(0);
      await evidence(test.info(), { transportSetting: "websocket-cached", modelRoute: "POST /v1/chat/completions (SSE)",
        overflowStatus: 400, compactionCalls: 1, retryCalls: 1, matchedCurrentQuestion: true, proxyHttpRequests: 0 });
    } finally {
      await proxy.close();
    }
  });
});
