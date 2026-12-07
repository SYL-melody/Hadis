import { mkdir, readFile, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";
import { assertRoundAndSave, MARKERS } from "../support/pa11.js";

async function edit(page: Page, value: string) {
  const editor = page.getByTestId("code-editor");
  await expect(editor.locator(".monaco-editor")).toBeVisible();
  await editor.locator(".view-lines").first().click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText(value);
}

test("P-A03 workspace editor previews changes, rejects stale drafts and protects undo", async () => {
  await m1Desktop(async ({ fixture, launch }) => {
    const { app, page } = await launch();
    const notes = join(fixture.workspace, "notes");
    await mkdir(notes);
    const path = join(notes, "readme.txt");
    await writeFile(path, "synthetic 麦穗 original");
    await writeFile(join(notes, "ignored.txt"), "麦穗 ignored result");
    await writeFile(join(fixture.workspace, ".gitignore"), "notes/ignored.txt\n");
    await writeFile(join(notes, "blob.dat"), Buffer.from([0, 244, 90]));
    await writeFile(join(notes, "example.json"), '{"synthetic":');
    await symlink(fixture.directory, join(fixture.workspace, "outside"), process.platform === "win32" ? "junction" : "dir");
    const boundary = await page.evaluate(async () => {
      const initial = await window.hadis.invoke({ action: "snapshot" });
      if (!initial.ok || !initial.state.workspace) throw new Error("Missing workspace");
      const workspaceId = initial.state.workspace.id;
      return Promise.all([
        window.hadis.invoke({ action: "openFile", workspaceId, path: "../outside.txt" }),
        window.hadis.invoke({ action: "openFile", workspaceId, path: "outside/outside.txt" }),
      ]);
    });
    expect(boundary.map(({ ok }) => ok)).toEqual([false, false]);
    await page.getByRole("button", { name: /^(Files|文件)$/ }).click();
    const pane = page.getByTestId("workspace-files");
    await expect(pane.getByRole("button", { name: "outside", exact: true })).toBeDisabled();
    await pane.getByRole("button", { name: "notes/" }).click();
    await pane.getByRole("button", { name: "blob.dat" }).click();
    await expect(pane).toContainText(/Binary file|二进制/);
    await pane.getByRole("button", { name: "example.json" }).click();
    await expect.poll(() => page.workers().length).toBeGreaterThan(0);
    await pane.getByLabel(/Search mode|查询方式/).selectOption("content");
    await pane.getByLabel(/File query|文件查询/).fill("麦穗");
    await pane.getByRole("button", { name: /^(Search|搜索)$/ }).click();
    await expect(pane.getByRole("list", { name: /File list|文件列表/ })).toContainText("麦穗");
    await expect(pane.getByRole("button", { name: "ignored.txt" })).toHaveCount(0);
    await pane.getByLabel(/Search mode|查询方式/).selectOption("name");
    await pane.getByLabel(/File query|文件查询/).fill("*.TXT");
    await pane.getByRole("button", { name: /^(Search|搜索)$/ }).click();
    await expect(pane.getByRole("button", { name: "readme.txt" })).toHaveCount(0);
    await pane.getByLabel(/File query|文件查询/).fill("*.txt");
    await pane.getByRole("button", { name: /^(Search|搜索)$/ }).click();
    await pane.getByRole("button", { name: "readme.txt" }).click();
    await edit(page, "M2 approved draft");
    await pane.getByRole("button", { name: /Preview changes|预览差异/ }).click();
    await expect(pane.getByTestId("code-diff").locator(".monaco-diff-editor")).toBeVisible();
    await writeFile(path, "external version");
    await pane.getByRole("button", { name: /Review and save|审批并保存/ }).click();
    await expect(pane.getByRole("alert")).toContainText(/changed on disk|外部更改/);
    expect(await readFile(path, "utf8")).toBe("external version");
    await pane.getByRole("button", { name: /Reload file|重新读取文件/ }).click();
    await pane.getByRole("button", { name: /Keep editing|继续编辑/ }).click();
    await expect(pane.getByTestId("code-editor").locator(".view-lines")).toContainText("M2 approved draft");
    await pane.getByRole("button", { name: /Reload file|重新读取文件/ }).click();
    await pane.getByRole("button", { name: /Discard draft|丢弃草稿/ }).click();
    await expect(pane.getByTestId("code-editor").locator(".view-lines")).toContainText("external version");

    await edit(page, "M2 approved revision");
    await pane.getByRole("button", { name: /Preview changes|预览差异/ }).click();
    await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false }); });
    await pane.getByRole("button", { name: /Review and save|审批并保存/ }).click();
    await expect(pane.getByRole("alert")).toContainText(/declined|拒绝/);
    expect(await readFile(path, "utf8")).toBe("external version");
    await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false }); });
    await pane.getByRole("button", { name: /Review and save|审批并保存/ }).click();
    await expect(pane.getByRole("button", { name: /Undo file save|撤销文件保存/ })).toBeVisible();
    expect(await readFile(path, "utf8")).toBe("M2 approved revision");
    await writeFile(path, "external after save");
    await pane.getByRole("button", { name: /Undo file save|撤销文件保存/ }).click();
    await expect(pane.getByRole("alert")).toContainText("Undo conflict");
    expect(await readFile(path, "utf8")).toBe("external after save");
    await pane.getByLabel(/New file name|新文件名称/).fill("new.txt");
    await pane.getByRole("button", { name: /New text file|新建文本/ }).click();
    await edit(page, "M2 new file");
    await pane.getByRole("button", { name: /Preview changes|预览差异/ }).click();
    await pane.getByRole("button", { name: /Review and save|审批并保存/ }).click();
    await expect.poll(() => readFile(join(notes, "new.txt"), "utf8").catch(() => "")).toBe("M2 new file");
    await pane.getByRole("button", { name: /Undo file save|撤销文件保存/ }).click();
    await expect.poll(() => readFile(join(notes, "new.txt"), "utf8").catch(() => "missing")).toBe("missing");
    await evidence(test.info(), { binaryPreview: true, unicodeSearch: true, smartCaseGlob: true, ignoredFileHiddenFromSearch: true,
      editorWorkerLoaded: true, escapeRejected: true, symlinkRejected: true,
      monacoDiff: true, conflictPreserved: true, deniedUnchanged: true, appliedThenConflictingUndoRejected: true, createdAndUndidNewText: true });
  });
});

test("P-A11 desktop context sources follow active disclosure and the model receiver sees the same approved content", async () => {
  await m1Desktop(async ({ fixture, provider, launch }) => {
    const { app, page } = await launch();
    const user = join(fixture.directory, "synthetic-user");
    await mkdir(user);
    await writeFile(join(user, "AGENTS.md"), "P05_APPROVED_USER_SOURCE");
    await writeFile(join(user, "SYSTEM.md"), MARKERS.custom);
    await writeFile(join(user, "APPEND_SYSTEM.md"), "P05_SHADOWED_USER_ADDENDUM");
    await writeFile(join(fixture.directory, "AGENTS.override.md"), "P05_APPROVED_ANCESTOR_SOURCE");
    await page.getByTestId("new").click();
    const open = () => page.getByRole("button", { name: /View context|查看上下文/ }).click();
    await open();
    const pane = page.getByTestId("workspace-context");
    const sources = (kind: string) => pane.getByTestId("context-source").and(pane.locator(`[data-kind="${kind}"]`));
    await expect(sources("identity")).toHaveAttribute("data-status", "loaded");
    await expect(sources("project")).toContainText(MARKERS.agents);
    await expect(sources("ancestor")).toHaveAttribute("data-status", "unread");
    await expect(sources("templates")).toHaveAttribute("data-status", "unread");
    await app.evaluate(({ dialog }, selected) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [selected] }); }, user);
    await pane.getByRole("button", { name: /Approve user instruction folder|授权用户指令目录/ }).click();
    await expect(sources("user")).toContainText("P05_APPROVED_USER_SOURCE");
    await app.evaluate(({ dialog }, selected) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [selected] }); }, fixture.directory);
    await pane.getByRole("button", { name: /Approve ancestor folder|授权祖先目录/ }).click();
    await expect(sources("ancestor")).toContainText("P05_APPROVED_ANCESTOR_SOURCE");
    await expect(sources("append")).toContainText(MARKERS.append);
    await expect(sources("system")).toContainText(MARKERS.custom);
    await pane.getByRole("button", { name: /^(Close|关闭)$/ }).click();
    const first = provider.planRead("sample.txt", "P05 approved context reply");
    await send(page, "Use the approved context and read the file.");
    await completed(page, first.response);
    for (const request of provider.requests.slice(first.position)) {
      const text = String(request.messages.find(({ role }) => role === "system")?.content);
      expect(text).toContain("P05_APPROVED_USER_SOURCE");
      expect(text).toContain("P05_APPROVED_ANCESTOR_SOURCE");
      expect(text.indexOf("P05_APPROVED_USER_SOURCE")).toBeLessThan(text.indexOf("P05_APPROVED_ANCESTOR_SOURCE"));
      expect(text.indexOf("P05_APPROVED_ANCESTOR_SOURCE")).toBeLessThan(text.indexOf(MARKERS.agents));
      expect(text).not.toContain("P05_SHADOWED_USER_ADDENDUM");
    }
    await assertRoundAndSave(fixture, provider, first, "P05.approved-sources", "e2e", { custom: true });
    await open();
    await pane.getByTestId("disclose-instructions").click();
    await expect(pane.getByTestId("disclose-instructions")).not.toBeChecked();
    await expect(sources("project")).toHaveAttribute("data-status", "unread");
    await expect(sources("identity")).toHaveAttribute("data-status", "loaded");
    await pane.getByRole("button", { name: /^(Close|关闭)$/ }).click();
    const second = provider.planRead("sample.txt", "P05 read still authorized");
    await send(page, "Check the read permission after turning instructions off.");
    await completed(page, second.response);
    await assertRoundAndSave(fixture, provider, second, "P05.disclosure-disabled", "e2e", { disclose: false });
    for (const request of provider.requests.slice(second.position)) {
      expect(String(request.messages.find(({ role }) => role === "system")?.content)).not.toContain("P05_APPROVED_");
    }
    await evidence(test.info(), { fiveInstructionSources: true, projectOverridesUserAppend: true, trackedResourceKinds: true,
      disclosedCallId: first.id, disabledDisclosureReadCallId: second.id });
  });
});
