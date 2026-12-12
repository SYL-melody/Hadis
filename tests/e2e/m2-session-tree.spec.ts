import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createReadToolDefinition, SessionManager } from "@earendil-works/pi-coding-agent";
import { type ElectronApplication, expect, type Page, test } from "@playwright/test";
import { localModelId, localProviderId } from "../../packages/contracts/local-model.js";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";
import { assertRoundAndSave, userText } from "../support/pa11.js";

const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0,
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } };

function transcript(root: string) {
  const manager = SessionManager.inMemory(root);
  manager.appendModelChange(localProviderId, localModelId);
  manager.appendThinkingLevelChange("off");
  function turn(prompt: string, reply: string) {
    const user = manager.appendMessage({ role: "user", content: prompt, timestamp: Date.now() });
    const assistant = manager.appendMessage({ role: "assistant", content: [{ type: "text", text: reply }], api: "openai-completions", provider: localProviderId,
      model: localModelId, stopReason: "stop", usage, timestamp: Date.now() });
    return { user, assistant };
  }
  function jsonl(version = 3) {
    return `${[{ ...manager.getHeader(), version }, ...manager.getEntries()].map((entry) => JSON.stringify(entry)).join("\n")}\n`;
  }
  return { manager, turn, jsonl };
}

async function choose(app: ElectronApplication, path: string, allow = true) {
  await app.evaluate(({ dialog }, value) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [value.path] });
    dialog.showMessageBox = async () => ({ response: value.allow ? 0 : 1, checkboxChecked: false });
  }, { path, allow });
}

async function previewImport(app: ElectronApplication, page: Page, path: string) {
  await choose(app, path);
  await page.getByTestId("new-menu").click();
  await page.getByRole("button", { name: /Import session JSONL|导入会话 JSONL/ }).click();
  const preview = page.getByTestId("session-import-preview");
  await expect(preview).toContainText(path);
  return preview;
}

async function ownedFile(appData: string, id: string | null) {
  expect(id).toBeTruthy();
  const directory = join(appData, "m0-2", "sessions");
  const existing = (await readdir(directory, { recursive: true })).find((file) => file.endsWith(`${id}.jsonl`));
  expect(existing).toBeTruthy();
  return join(directory, existing ?? "");
}

async function openTree(page: Page) {
  await page.getByTestId("session-menu").click();
  await page.getByRole("button", { name: /^(Session tree|会话树)$/ }).click();
  const tree = page.getByTestId("session-tree");
  await expect(tree).toBeVisible();
  return tree;
}

test("P-A05 imports a branched Pi copy, separates active and saved leaves, and sends the selected context", async () => {
  await m1Desktop(async ({ fixture, provider, launch, close }) => {
    const { app, page } = await launch();
    const { manager, turn, jsonl } = transcript(fixture.directory);
    const { name, description, parameters } = createReadToolDefinition(fixture.directory);
    const stalePrompt = "M2_STALE_IMPORTED_SYSTEM";
    manager.appendMessage({ role: "system", content: stalePrompt, timestamp: Date.now(), toolsAdded: [{ name, description, parameters }] });
    const root = turn("M2 shared question", "M2 shared reply");
    const left = turn("M2 left question", "M2 left reply");
    manager.branch(root.assistant);
    const right = turn("M2 right question", "M2 right reply");
    const source = join(fixture.directory, "external-v2.jsonl");
    const input = `${jsonl(2)}{"type":"message"`;
    await writeFile(source, input);
    const review = await previewImport(app, page, source);
    await expect(review.getByTestId("skipped-tail")).toBeVisible();
    await review.getByRole("button", { name: /Create copy|创建副本/ }).click();
    await expect(page.getByTestId("message").last()).toContainText("M2 right reply");
    const importedId = await page.getByTestId("status").getAttribute("data-session-id");
    expect(importedId).not.toBe(manager.getSessionId());
    const saved = await ownedFile(fixture.appData, importedId);
    const before = await readFile(saved, "utf8");
    expect(JSON.parse(before.split("\n")[0])).toMatchObject({ version: 3, cwd: fixture.workspace });
    expect(before.endsWith("\n")).toBe(true);
    const tree = await openTree(page);
    await expect(tree.getByTestId("active-tree-leaf")).toHaveAttribute("data-entry", right.assistant);
    await tree.getByRole("button", { name: /List view|列表/ }).click();
    await tree.getByLabel(/Search entries|搜索节点/).fill("left reply");
    await tree.getByTestId("tree-node").focus();
    await page.keyboard.press("Enter");
    await expect(tree.getByTestId("tree-context-preview")).toContainText("M2 left reply");
    await expect(tree.getByTestId("tree-context-preview")).not.toContainText("M2 right reply");
    await tree.getByRole("button", { name: /Switch to this entry|切换到此处/ }).click();
    await expect(tree.getByTestId("active-tree-leaf")).toHaveAttribute("data-entry", left.assistant);
    await expect(tree.getByTestId("saved-tree-leaf")).toHaveAttribute("data-entry", right.assistant);
    expect(await readFile(saved, "utf8")).toBe(before);
    await close();

    const reopened = (await launch()).page;
    await reopened.getByTestId("search-menu").click();
    await reopened.getByTestId("restore").click();
    await expect(reopened.getByTestId("message").last()).toContainText("M2 right reply");
    const branches = await openTree(reopened);
    await branches.getByTestId("tree-node").filter({ hasText: "M2 left question" }).click();
    await expect(branches.getByTestId("tree-context-preview")).toContainText(/editor|编辑器/);
    await branches.getByRole("button", { name: /Switch to this entry|切换到此处/ }).click();
    await expect(branches.getByTestId("active-tree-leaf")).toHaveAttribute("data-entry", root.assistant);
    await branches.getByTestId("tree-node").filter({ hasText: "M2 left reply" }).click();
    await expect(branches.getByTestId("tree-context-preview")).toContainText("M2 left reply");
    await branches.getByRole("button", { name: /Switch to this entry|切换到此处/ }).click();
    await expect(branches.getByTestId("active-tree-leaf")).toHaveAttribute("data-entry", left.assistant);
    await branches.getByRole("button", { name: /^(Close|关闭)$/ }).click();
    await expect(reopened.getByTestId("prompt")).toHaveValue("M2 left question");
    const round = provider.planRead("sample.txt", "M2 selected branch read reply");
    await send(reopened, "M2 append to left branch");
    await completed(reopened, round.response);
    const observed = provider.requests[round.position].messages.filter(({ role }) => role === "user").map(({ content }) => userText(content));
    expect(observed).toEqual(["M2 shared question", "M2 left question", "M2 append to left branch"]);
    expect(JSON.stringify(provider.requests.slice(round.position))).not.toContain(stalePrompt);
    await assertRoundAndSave(fixture, provider, round, "P-A05.tree-read", "e2e", { priorUserText: "M2 left question" });
    const labeled = await openTree(reopened);
    await labeled.getByTestId("tree-node").filter({ hasText: "M2 left reply" }).click();
    await labeled.getByLabel(/Entry label|节点标签/).fill("M2 bookmark");
    await labeled.getByRole("button", { name: /Save label|保存标签/ }).click();
    await labeled.getByLabel(/Entry filter|节点筛选/).selectOption("labels");
    await expect(labeled.getByTestId("tree-node")).toHaveText(/M2 bookmark/);
    await close();
    const final = (await launch()).page;
    await final.getByTestId("search-menu").click();
    await final.getByTestId("restore").click();
    await expect(final.getByTestId("message").last()).toContainText(round.response);
    await expect(final.getByTestId("message").filter({ hasText: "M2 right reply" })).toHaveCount(0);
    expect(await readFile(source, "utf8")).toBe(input);
    expect(SessionManager.open(saved).getLabel(left.assistant)).toBe("M2 bookmark");
    await evidence(test.info(), { version: 2, importedVersion: 3, malformedTailRepairedInCopy: true, externalSourceUnchanged: true,
      savedLeafAfterPureSwitch: right.assistant, activeLeafAfterPureSwitch: left.assistant, modelUserMessages: observed,
      readCallId: round.id, restoredAppendedBranch: importedId, persistedLabel: "M2 bookmark", foreignSystemTextExcluded: true });
  });
});

test("P-A05 forks before a user message, clones one branch, and copies the full tree with new folder grants", async () => {
  await m1Desktop(async ({ fixture, launch }) => {
    const { app, page } = await launch();
    const { manager, turn, jsonl } = transcript(fixture.directory);
    const root = turn("M2 trunk", "M2 trunk reply");
    turn("M2 sibling", "M2 sibling reply");
    manager.branch(root.assistant);
    turn("M2 active", "M2 active reply");
    const source = join(fixture.directory, "branched.jsonl");
    await writeFile(source, jsonl());
    const review = await previewImport(app, page, source);
    await review.getByRole("button", { name: /Create copy|创建副本/ }).click();
    await expect(page.getByTestId("message").last()).toContainText("M2 active reply");
    const status = page.getByTestId("status");
    const imported = await status.getAttribute("data-session-id");
    const original = await ownedFile(fixture.appData, imported);
    const before = await readFile(original, "utf8");

    let tree = await openTree(page);
    await tree.getByTestId("tree-node").filter({ has: page.getByText("M2 active", { exact: true }) }).click();
    await tree.getByRole("button", { name: /Fork before|在此前分叉/ }).click();
    await expect(page.getByTestId("message").last()).toContainText("M2 trunk reply");
    const forked = await status.getAttribute("data-session-id");
    expect(forked).not.toBe(imported);

    await page.getByTestId("search-menu").click();
    await page.getByTestId("saved").selectOption(imported ?? "");
    await page.getByTestId("restore").click();
    await expect(status).toHaveAttribute("data-session-id", imported ?? "");
    tree = await openTree(page);
    await tree.getByRole("button", { name: /Clone active branch|克隆活动分支/ }).click();
    await expect(status).not.toHaveAttribute("data-session-id", imported ?? "");
    const cloneId = await status.getAttribute("data-session-id");
    const clone = await readFile(await ownedFile(fixture.appData, cloneId), "utf8");
    expect(clone).toContain("M2 active reply");
    expect(clone).not.toContain("M2 sibling reply");

    await page.getByTestId("search-menu").click();
    await page.getByTestId("saved").selectOption(imported ?? "");
    await page.getByTestId("restore").click();
    await expect(status).toHaveAttribute("data-session-id", imported ?? "");
    const destination = join(fixture.directory, "destination");
    await mkdir(destination);
    await choose(app, destination, false);
    tree = await openTree(page);
    await tree.getByRole("button", { name: /Copy full tree|跨目录复制整树/ }).click();
    await expect(tree).not.toBeVisible();
    await expect(status).toHaveAttribute("data-session-id", imported ?? "");

    await choose(app, destination);
    tree = await openTree(page);
    await tree.getByRole("button", { name: /Copy full tree|跨目录复制整树/ }).click();
    await expect(page.getByTestId("workspace")).toHaveText(destination);
    const acrossId = await status.getAttribute("data-session-id");
    const across = await readFile(await ownedFile(fixture.appData, acrossId), "utf8");
    expect(across).toContain("M2 active reply");
    expect(across).toContain("M2 sibling reply");
    expect(JSON.parse(across.split("\n")[0])).toMatchObject({ cwd: destination, id: acrossId, parentSession: original });
    expect(await readFile(original, "utf8")).toBe(before);
    await evidence(test.info(), { sourceId: imported, forked, cloneId, acrossId, denialKeptSource: true,
      activeCloneExcludedSibling: true, destinationHasFullTree: true, sourceUnchanged: true });
  });
});

test("P-A05 records a Pi branch summary and compacts an imported long active branch", async () => {
  await m1Desktop(async ({ fixture, provider, launch }) => {
    const { app, page } = await launch();
    const { turn, jsonl } = transcript(fixture.directory);
    const trunk = turn("M2 summary root", "M2 root answer");
    for (let index = 0; index < 26; index++) turn(`M2 turn ${index} ${"fixture words ".repeat(670)}`, `M2 reply ${index}`);
    const source = join(fixture.directory, "long.jsonl");
    await writeFile(source, jsonl());
    const review = await previewImport(app, page, source);
    await review.getByRole("button", { name: /Create copy|创建副本/ }).click();
    await expect(page.getByTestId("message").last()).toContainText("M2 reply 25");
    const id = await page.getByTestId("status").getAttribute("data-session-id");
    const tree = await openTree(page);
    await tree.getByLabel(/Summary instructions|摘要指令/).fill("M2_COMPACTION_FOCUS");
    provider.planText("M2 durable compaction summary");
    await tree.getByRole("button", { name: /Compact active branch|压缩活动分支/ }).click();
    await expect(tree.getByTestId("tree-node").filter({ hasText: "M2 durable compaction summary" })).toBeVisible();
    expect(JSON.stringify(provider.requests[0].messages)).toContain("M2_COMPACTION_FOCUS");
    await tree.getByTestId("tree-node").filter({ hasText: "M2 root answer" }).click();
    await tree.getByLabel(/Summarize when switching|切换时生成摘要/).check();
    await tree.getByLabel(/Summary instructions|摘要指令/).fill("M2_BRANCH_FOCUS");
    const delayed = Promise.withResolvers<void>();
    provider.planText("M2 cancelled summary", delayed.promise);
    await tree.getByRole("button", { name: /Switch to this entry|切换到此处/ }).click();
    await expect.poll(() => provider.requests.length).toBe(2);
    await tree.getByRole("button", { name: /Cancel summary or compaction|取消摘要或压缩/ }).click();
    await expect(tree.getByRole("button", { name: /Switch to this entry|切换到此处/ })).toBeEnabled();
    const saved = await ownedFile(fixture.appData, id);
    expect(await readFile(saved, "utf8")).not.toContain("M2 cancelled summary");
    provider.planText("M2 durable branch summary");
    await tree.getByRole("button", { name: /Switch to this entry|切换到此处/ }).click();
    await expect(tree.getByTestId("tree-node").filter({ hasText: "M2 durable branch summary" })).toBeVisible();
    expect(JSON.stringify(provider.requests[2].messages)).toContain("M2_BRANCH_FOCUS");
    const native = SessionManager.open(saved);
    expect(native.getLeafEntry()).toMatchObject({ type: "branch_summary", parentId: trunk.assistant });
    const compaction = native.getEntries().find(({ type }) => type === "compaction");
    expect(compaction).toMatchObject({ summary: expect.stringContaining("M2 durable compaction summary"), firstKeptEntryId: expect.any(String) });
    await evidence(test.info(), { compaction, leaf: native.getLeafEntry(), summaryCancelledWithoutEntry: true, modelRequests: provider.requests.length });
  });
});
