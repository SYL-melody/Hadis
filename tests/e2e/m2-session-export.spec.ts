import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createReadToolDefinition, SessionManager } from "@earendil-works/pi-coding-agent";
import { type ElectronApplication, expect, type Locator, type Page, test } from "@playwright/test";
import { localModelId, localProviderId } from "../../packages/contracts/local-model.js";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";

const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0,
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } };
const marker = { live: "P13_SELECTED_REPLY", sibling: "P13_PRIVATE_SIBLING", tool: "P13_PRIVATE_TOOL_RESULT",
  config: "P13_SYNTHETIC_CONFIG_SECRET", olderSystem: "P13_HISTORIC_SYSTEM" };
const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

function fixtureTree(root: string) {
  const manager = SessionManager.inMemory(root);
  manager.appendModelChange(localProviderId, localModelId);
  manager.appendThinkingLevelChange("off");
  const { name, description, parameters } = createReadToolDefinition(root);
  manager.appendMessage({ role: "system", content: marker.olderSystem, timestamp: 1, toolsAdded: [{ name, description, parameters }] });
  function answer(text: string) {
    return manager.appendMessage({ role: "assistant", content: [{ type: "text", text }], api: "openai-completions", provider: localProviderId,
      model: localModelId, stopReason: "stop", usage, timestamp: Date.now() });
  }
  manager.appendMessage({ role: "user", content: "P13 shared conversation", timestamp: 2 });
  const shared = answer("P13 shared response");
  manager.appendMessage({ role: "user", content: "P13 selected branch", timestamp: 3 });
  const selected = answer(marker.live);
  manager.branch(shared);
  manager.appendMessage({ role: "user", content: marker.sibling, timestamp: 4 });
  const call = "call_p13_private";
  manager.appendMessage({ role: "assistant", content: [{ type: "toolCall", id: call, name, arguments: { path: "sample.txt" } }],
    api: "openai-completions", provider: localProviderId, model: localModelId, stopReason: "toolUse", usage, timestamp: 5 });
  manager.appendMessage({ role: "toolResult", toolCallId: call, toolName: name, content: [{ type: "text", text: marker.tool }],
    isError: false, details: { test: true }, timestamp: 6 });
  const saved = answer("P13 saved sibling reply");
  manager.appendCustomEntry("export-fixture", { preserved: true });
  return { selected, saved, leaf: manager.getLeafId(),
    text: `${[manager.getHeader(), ...manager.getEntries()].map((entry) => JSON.stringify(entry)).join("\n")}\n` };
}

async function owned(page: Page, appData: string) {
  const id = await page.getByTestId("status").getAttribute("data-session-id");
  expect(id).toBeTruthy();
  const dir = join(appData, "m0-2", "sessions");
  const path = (await readdir(dir, { recursive: true })).find((entry) => entry.endsWith(`${id}.jsonl`));
  expect(path).toBeTruthy();
  return { id, path: join(dir, path ?? "") };
}

async function chooseDestination(app: ElectronApplication, filePath?: string) {
  await app.evaluate(({ dialog }, destination) => {
    dialog.showSaveDialog = async () => ({ canceled: !destination, filePath: destination ?? "" });
  }, filePath);
}

async function exporter(page: Page) {
  await page.getByRole("button", { name: /^(Export session|会话导出)$/ }).click();
  return page.getByRole("dialog", { name: /^(Export session|会话导出)$/ });
}

async function preview(pane: Locator, label: RegExp) {
  await pane.getByRole("button", { name: label }).click();
  const view = pane.getByTestId("session-export-preview");
  await expect(view.getByRole("heading", { name: label })).toBeVisible();
  return view;
}

async function save(pane: Locator, app: ElectronApplication, file: string) {
  const sha256 = await pane.getByTestId("export-sha").textContent();
  await chooseDestination(app, file);
  await pane.getByRole("button", { name: /Choose save location|选择保存位置/ }).click();
  await expect(pane.getByRole("status")).toHaveText(/Session exported|会话已导出/);
  const bytes = await readFile(file);
  expect(digest(bytes)).toBe(sha256);
  return bytes;
}

function payload(html: Buffer) {
  const encoded = /<script id="session-data" type="application\/json">([^<]+)<\/script>/.exec(html.toString("utf8"))?.[1];
  expect(encoded).toBeTruthy();
  return JSON.parse(Buffer.from(encoded ?? "", "base64").toString("utf8"));
}

test("P-A10 exports the active branch, original tree, native HTML and redacted HTML with matching previews", async () => {
  await m1Desktop(async ({ fixture, provider, launch }) => {
    await writeFile(join(fixture.workspace, ".pi", "settings.json"), JSON.stringify({ customCredential: marker.config }));
    const { app, page } = await launch();
    const transcript = fixtureTree(fixture.directory);
    const input = join(fixture.directory, "incoming.jsonl");
    await writeFile(input, transcript.text);
    await app.evaluate(({ clipboard, dialog }, source) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [source] });
      clipboard.writeText = async (text) => { Reflect.set(globalThis, "hadisTestClipboard", text); };
    }, input);
    await page.getByRole("button", { name: /Import session JSONL|导入会话 JSONL/ }).click();
    await page.getByRole("button", { name: /Create copy|创建副本/ }).click();
    await expect(page.getByTestId("message").last()).toContainText("P13 saved sibling reply");
    const { id, path } = await owned(page, fixture.appData);
    const savedBytes = await readFile(path);
    await page.getByRole("button", { name: /^(Session tree|会话树)$/ }).click();
    const tree = page.getByTestId("session-tree");
    await tree.getByTestId("tree-node").filter({ hasText: marker.live }).click();
    await tree.getByRole("button", { name: /Switch to this entry|切换到此处/ }).click();
    await expect(tree.getByTestId("active-tree-leaf")).toHaveAttribute("data-entry", transcript.selected);
    await tree.getByRole("button", { name: /^(Close|关闭)$/ }).click();

    const pane = await exporter(page);
    await pane.getByRole("button", { name: /Copy last reply|复制最后回复/ }).click();
    await expect(pane.getByRole("status")).toHaveText(/Last reply copied|已复制最后回复/);
    expect(await app.evaluate(() => Reflect.get(globalThis, "hadisTestClipboard"))).toBe(marker.live);
    let viewed = await preview(pane, /Export active branch JSONL|导出活动分支 JSONL/);
    await expect(viewed.getByTestId("export-leaf")).toHaveText(transcript.selected);
    await expect(viewed.getByTestId("export-tips")).toHaveText("1");
    const branchPath = join(fixture.directory, "active.jsonl");
    const branch = await save(pane, app, branchPath);
    const reopened = SessionManager.open(branchPath);
    expect(reopened.getHeader()).toMatchObject({ version: 3, cwd: fixture.workspace, id });
    expect(reopened.getLeafId()).toBe(transcript.selected);
    expect(branch.toString()).toContain(marker.live);
    expect(branch.toString()).not.toContain(marker.sibling);
    expect(branch.toString()).not.toContain(marker.tool);

    viewed = await preview(pane, /Back up the whole tree|备份整棵会话树/);
    await expect(viewed.getByTestId("export-leaf")).toHaveText(transcript.leaf ?? transcript.saved);
    await expect(viewed.getByTestId("export-tips")).toHaveText("2");
    const backup = await save(pane, app, join(fixture.directory, "tree.jsonl"));
    expect(backup.equals(savedBytes)).toBe(true);
    expect(backup.toString()).toContain(marker.tool);
    expect(backup.toString()).toContain(marker.sibling);

    viewed = await preview(pane, /Export native HTML|导出原生 HTML/);
    await expect(viewed.getByTestId("export-leaf")).toHaveText(transcript.selected);
    await expect(viewed.getByTestId("export-tips")).toHaveText("2");
    await expect(viewed.getByTestId("export-system")).toHaveText(/Included|包含/);
    await expect(viewed.getByTestId("export-tools")).toHaveText(/Included|包含/);
    const html = await save(pane, app, join(fixture.directory, "native.html"));
    const native = payload(html);
    expect(native.leafId).toBe(transcript.selected);
    expect(native.systemPrompt).toBe(marker.olderSystem);
    expect(native.tools.map(({ name }: { name: string }) => name)).toContain("read");
    expect(JSON.stringify(native)).toContain(marker.sibling);
    expect(JSON.stringify(native)).toContain(marker.tool);
    expect(JSON.stringify(native)).not.toContain(marker.config);

    viewed = await preview(pane, /Export redacted HTML|导出脱敏 HTML/);
    await expect(viewed.getByTestId("export-system")).toHaveText(/Absent|无/);
    await expect(viewed.getByTestId("export-tools")).toHaveText(/Absent|无/);
    const redacted = await save(pane, app, join(fixture.directory, "redacted.html"));
    const filtered = payload(redacted);
    expect(filtered.header.cwd).toBe("");
    expect(filtered.entries.map(({ message }: { message: { role: string } }) => message.role)).toEqual(["user", "assistant", "user", "assistant"]);
    for (const value of Object.values(marker)) expect(JSON.stringify(filtered)).not.toContain(value);
    expect(JSON.stringify(filtered)).not.toContain(fixture.workspace);
    expect(await readFile(path)).toEqual(savedBytes);
    expect(await readFile(input, "utf8")).toBe(transcript.text);
    expect(provider.requests).toHaveLength(0);
    await evidence(test.info(), { activeLeaf: transcript.selected, savedLeaf: transcript.leaf, backupMatchesDisk: true, copiedActiveReply: true,
      native: { entries: native.entries.length, system: Boolean(native.systemPrompt), tools: native.tools.map(({ name }: { name: string }) => name) },
      redacted: { entries: filtered.entries.length, hasOriginalMarkers: false },
      sha256: { branch: digest(branch), backup: digest(backup), native: digest(html), redacted: digest(redacted) },
      modelRequestsDuringExport: provider.requests.length });
  });
});

test("P-A10 export handles a cancelled destination, collisions and a changed saved session before publication", async () => {
  await m1Desktop(async ({ fixture, provider, launch }) => {
    const staging = join(fixture.appData, "m0-2", "session-export-staging");
    await mkdir(join(staging, "snapshot-a1b2c3"), { recursive: true });
    await writeFile(join(staging, "snapshot-a1b2c3", "old.jsonl"), "abandoned synthetic preview");
    const { app, page } = await launch();
    expect(await readdir(staging)).toEqual([]);
    await page.getByTestId("new").click();
    provider.planText("P13 snapshot reply");
    await send(page, "P13 export approval fixture");
    await completed(page, "P13 snapshot reply");
    const { path } = await owned(page, fixture.appData);
    const pane = await exporter(page);
    const format = /Back up the whole tree|备份整棵会话树/;
    await preview(pane, format);
    const publish = pane.getByRole("button", { name: /Choose save location|选择保存位置/ });
    const before = await readFile(path);
    await chooseDestination(app);
    await publish.click();
    await expect(publish).toBeEnabled();
    await expect(pane.getByRole("status")).toHaveText("");
    const existing = join(fixture.directory, "existing.jsonl");
    await writeFile(existing, "unchanged");
    await chooseDestination(app, existing);
    await publish.click();
    await expect(pane.getByRole("alert")).toHaveText(/destination already exists/);
    expect(await readFile(existing, "utf8")).toBe("unchanged");

    const records = before.toString().trim().split("\n");
    const previous = JSON.parse(records.at(-1) ?? "{}").id;
    await appendFile(path, `${JSON.stringify({ type: "custom", customType: "p13-test", id: "12f0a222", parentId: previous,
      data: { fixture: true }, timestamp: new Date().toISOString() })}\n`);
    const fresh = await readFile(path);
    const target = join(fixture.directory, "new-backup.jsonl");
    await chooseDestination(app, target);
    await publish.click();
    await expect(pane.getByRole("alert")).toHaveText(/session changed/);
    await expect(readFile(target)).rejects.toMatchObject({ code: "ENOENT" });
    await preview(pane, format);
    expect((await save(pane, app, target)).equals(fresh)).toBe(true);
    expect(provider.requests).toHaveLength(1);
    expect(await readdir(staging)).toEqual([]);
    await evidence(test.info(), { destinationCancelled: true, collisionPreserved: true, stalePreviewBlocked: true, freshBackupSha256: digest(fresh),
      privateStagingRemoved: true, abandonedStagingPurgedOnStartup: true });
  });
});

test("P-A10 exports a temporary branch only after selection and leaves no workbench transcript", async () => {
  await m1Desktop(async ({ fixture, provider, launch, close }) => {
    const { app, page } = await launch();
    await page.getByTestId("new-temporary").click();
    await expect(page.getByTestId("temporary-note")).toBeVisible();
    provider.planText("P13 temporary answer");
    await send(page, "P13 temporary prompt");
    await completed(page, "P13 temporary answer");
    const pane = await exporter(page);
    await expect(pane.getByRole("button", { name: /Back up the whole tree|备份整棵会话树/ })).toBeDisabled();
    await expect(pane.getByRole("button", { name: /Export native HTML|导出原生 HTML/ })).toBeDisabled();
    await preview(pane, /Export active branch JSONL|导出活动分支 JSONL/);
    const file = join(fixture.directory, "temporary-export.jsonl");
    const bytes = await save(pane, app, file);
    expect(bytes.toString()).toContain("P13 temporary answer");
    await close();
    const { page: reopened } = await launch();
    await expect(reopened.getByTestId("restore")).toBeDisabled();
    expect(await reopened.evaluate(async () => {
      const snapshot = await window.hadis.invoke({ action: "snapshot" });
      return snapshot.ok ? snapshot.state.savedSessions.length : null;
    })).toBe(0);
    expect(await readFile(file)).toEqual(bytes);
    await evidence(test.info(), { explicitTemporaryExport: digest(bytes), reopenedInLibrary: false, modelRequests: provider.requests.length });
  });
});
