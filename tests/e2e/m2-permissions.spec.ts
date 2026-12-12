import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";
import { assertRoundAndSave, MARKERS } from "../support/pa11.js";

async function permissions(page: Page) {
  const section = page.locator(".workspace-access");
  await page.getByTestId("tools-menu").click();
  await page.getByTestId("access-menu").click();
  await section.getByRole("button", { name: /Manage permissions and audit|管理权限与审计/ }).click();
  const pane = page.getByTestId("permissions-pane");
  await expect(pane.getByTestId("permission-read")).toBeVisible();
  return pane;
}

test("P-A03 audits a denied and applied file write and exports only the selected redacted records", async () => {
  await m1Desktop(async ({ fixture, provider, launch }) => {
    const { app, page } = await launch();
    await page.getByTestId("new-menu").click();
    await page.getByTestId("new-edit").click();
    const source = "P11_PRIVATE_FILE_BYTES";
    const name = "p11-private-target.txt";
    const final = "P11 write inspected";
    await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false }); });
    const denied = provider.planTool("write", { path: name, content: source }, final);
    await send(page, "P11 private request content");
    await completed(page, denied.response);
    expect(await readFile(join(fixture.workspace, name), "utf8").catch(() => "missing")).toBe("missing");
    await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false }); });
    const allowed = provider.planTool("write", { path: name, content: source }, "P11 approved tool reply");
    await send(page, "P11 second private request");
    await completed(page, allowed.response);
    expect(await readFile(join(fixture.workspace, name), "utf8")).toBe(source);

    const pane = await permissions(page);
    const events = pane.getByTestId("permission-event");
    await expect(events.and(pane.locator('[data-action="file.write"][data-result="denied"]'))).toHaveCount(1);
    await expect(events.and(pane.locator('[data-action="file.write"][data-result="allowed"]'))).toHaveCount(1);
    await expect(events.and(pane.locator('[data-action="file.write"][data-result="applied"]'))).toHaveCount(1);
    await pane.getByLabel(/Filter results|按结果筛选/).selectOption("applied");
    await pane.getByLabel(/Current session|当前会话/).check();
    await pane.getByRole("button", { name: /^(Filter|筛选)$/ }).click();
    await expect(events).toHaveCount(1);
    const destination = join(fixture.directory, "audit.json");
    await app.evaluate(({ dialog }, filePath) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath }); }, destination);
    await pane.getByRole("button", { name: /Export displayed audit|导出所列脱敏记录/ }).click();
    await expect(pane.getByRole("status")).toContainText(/Redacted audit saved|脱敏审计已保存/);
    const exported = await readFile(destination, "utf8");
    expect(JSON.parse(exported)).toMatchObject({ version: 1, records: [{ action: "file.write", result: "applied" }] });
    for (const forbidden of [source, name, fixture.workspace, "P11 private request", "P11 approved tool reply", allowed.id]) {
      expect(exported).not.toContain(forbidden);
    }
    await evidence(test.info(), { deniedUnchanged: true, exactToolBytesApplied: true, approvalAndExecutionSeparatelyAudited: true,
      filteredAuditRedacted: true });
  });
});

test("P11 an inherited read grant is scoped by the closest remembered rule and revocation takes effect on the receiver", async () => {
  await m1Desktop(async ({ fixture, provider, launch }) => {
    const { app, page } = await launch();
    const parentPane = await permissions(page);
    await parentPane.getByLabel(/Remember for this workspace|记住此项目/).check();
    await parentPane.getByLabel(/Include descendant workspaces|包括子工作区/).check();
    await parentPane.getByTestId("permission-read").getByRole("button", { name: /^(Allow|允许)$/ }).click();
    await expect(parentPane.getByTestId("permission-read")).toContainText(fixture.workspace);
    await parentPane.getByRole("button", { name: /^(Close|关闭)$/ }).click();
    const child = join(fixture.workspace, "nested");
    await mkdir(join(child, ".pi"), { recursive: true });
    await Promise.all([
      writeFile(join(child, "sample.txt"), MARKERS.file),
      writeFile(join(child, "AGENTS.md"), MARKERS.agents),
      writeFile(join(child, ".pi", "APPEND_SYSTEM.md"), MARKERS.append),
    ]);
    await app.evaluate(({ dialog }, file) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] }); }, child);
    await page.getByTestId("workspace-menu").click();
    await page.getByTestId("pick").click();
    await expect(page.getByTestId("workspace")).toHaveText(child);
    await page.getByTestId("new").click();
    const first = provider.planRead("sample.txt", "P11 inherited Pi read");
    await send(page, "Use the inherited read permission.");
    await completed(page, first.response);
    await assertRoundAndSave(fixture, provider, first, "P11.inherited-read", "e2e");

    const childPane = await permissions(page);
    const read = childPane.getByTestId("permission-read");
    await expect(read).toContainText(/Inherited|继承/);
    await childPane.getByLabel(/Remember for this workspace|记住此项目/).check();
    await read.getByRole("button", { name: /Deny or revoke|拒绝或撤销/ }).click();
    await expect(read.getByTestId("permission-state")).toHaveAttribute("data-allowed", "false");
    await expect(read).toContainText(child);
    await childPane.getByRole("button", { name: /^(Close|关闭)$/ }).click();
    const blocked = provider.planTool("read", { path: "sample.txt" }, "P11 read permission revoked");
    await send(page, "Check the restricted read path.");
    await completed(page, blocked.response);
    expect(provider.requests[blocked.position].tools ?? []).toHaveLength(0);
    const rejected = provider.requests[blocked.position + 1].messages.at(-1);
    expect(rejected?.tool_call_id).toBe(blocked.id);
    expect(String(rejected?.content)).not.toContain(MARKERS.file);
    await page.getByTestId("workspace-menu").click();
    await page.getByTestId("pick").click();
    const reopened = await permissions(page);
    await expect(reopened.getByTestId("permission-read").getByTestId("permission-state")).toHaveAttribute("data-allowed", "false");
    await reopened.getByTestId("permission-read").getByRole("button", { name: /Revoke rule|撤销规则/ }).click();
    await expect(reopened.getByTestId("permission-read").getByRole("button", { name: /Revoke rule|撤销规则/ })).toHaveCount(0);
    await evidence(test.info(), { inheritedGrant: true, nearestDenyPersisted: true, oldReadDidNotReturnBytes: true, deniedReadCallId: blocked.id });
  });
});

test("P11 replacing a remembered directory requires a fresh permission decision", async () => {
  await m1Desktop(async ({ fixture, launch }) => {
    const { app, page } = await launch();
    const pane = await permissions(page);
    await pane.getByLabel(/Remember for this workspace|记住此项目/).check();
    await pane.getByTestId("permission-read").getByRole("button", { name: /^(Allow|允许)$/ }).click();
    await expect(pane.getByTestId("permission-read").getByRole("button", { name: /Revoke rule|撤销规则/ })).toBeVisible();
    await pane.getByRole("button", { name: /^(Close|关闭)$/ }).click();
    await rename(fixture.workspace, join(fixture.directory, "previous-workspace"));
    await mkdir(fixture.workspace);
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false });
    });
    await page.getByTestId("workspace-menu").click();
    await page.getByTestId("pick").click();
    const replaced = await permissions(page);
    await expect(replaced.getByTestId("permission-read").getByTestId("permission-state")).toHaveAttribute("data-allowed", "false");
    await expect(replaced.getByTestId("permission-read").getByRole("button", { name: /Revoke rule|撤销规则/ })).toHaveCount(0);
    await evidence(test.info(), { formerPermissionWasRemembered: true, replacementDenied: true, staleRuleHidden: true });
  });
});
