import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { SessionManager } from "@earendil-works/pi-coding-agent";
import { type ElectronApplication, expect, type Locator, type Page, test } from "@playwright/test";
import { fixtureTree, marker, owned, payload } from "../support/session-output.js";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

async function chooseDestination(app: ElectronApplication, filePath?: string) {
  await app.evaluate(({ dialog }, destination) => {
    dialog.showSaveDialog = async () => ({ canceled: !destination, filePath: destination ?? "" });
  }, filePath);
}

async function exporter(page: Page) {
  await page.getByTestId("session-menu").click();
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
    await page.getByTestId("new-menu").click();
    await page.getByRole("button", { name: /Import session JSONL|导入会话 JSONL/ }).click();
    await page.getByRole("button", { name: /Create copy|创建副本/ }).click();
    await expect(page.getByTestId("message").last()).toContainText("P13 saved sibling reply");
    const { id, path } = await owned(page, fixture.appData);
    const savedBytes = await readFile(path);
    await page.getByTestId("session-menu").click();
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
    await page.getByTestId("new-menu").click();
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
    await reopened.getByTestId("search-menu").click();
    await expect(reopened.getByTestId("restore")).toBeDisabled();
    expect(await reopened.evaluate(async () => {
      const snapshot = await window.hadis.invoke({ action: "snapshot" });
      return snapshot.ok ? snapshot.state.savedSessions.length : null;
    })).toBe(0);
    expect(await readFile(file)).toEqual(bytes);
    await evidence(test.info(), { explicitTemporaryExport: digest(bytes), reopenedInLibrary: false, modelRequests: provider.requests.length });
  });
});
