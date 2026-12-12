import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { _electron as electron, expect } from "@playwright/test";
import type { FakeProvider } from "../support/fake-provider.js";
import { completed, send } from "../support/m1-desktop.js";
import { assertPersisted, type Fixture } from "../support/pa11.js";

export async function verifyInstalledWorkbench(executablePath: string, env: NodeJS.ProcessEnv, fixture: Fixture, provider: FakeProvider) {
  async function open() {
    const app = await electron.launch({ executablePath, env: { ...env, HADIS_MODEL_URL: provider.endpoint },
      cwd: fixture.workspace, timeout: 25_000 });
    try {
      await app.evaluate(({ dialog }, workspace) => {
        dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [workspace] });
        dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false });
      }, fixture.workspace);
      const page = await app.firstWindow();
      return { app, page };
    } catch (error) {
      await app.close();
      throw error;
    }
  }

  const data = join(fixture.appData, "m0-2");
  const first = await open();
  let sessionId: string | null;
  let tempId: string | null;
  const final = "The installed Hadis workbench finished streaming this response.";
  try {
    await first.page.getByTestId("pick").click();
    await expect(first.page.getByTestId("workspace")).toHaveText(fixture.workspace);
    await first.page.getByTestId("new").click();
    const gate = Promise.withResolvers<void>();
    provider.planText(final, gate.promise);
    await send(first.page, "M1_INSTALLED_NORMAL_PROMPT");
    await expect(first.page.getByTestId("stream").locator("p")).toHaveText(final.slice(0, Math.floor(final.length / 2)));
    gate.resolve();
    await completed(first.page, final);
    sessionId = await first.page.getByTestId("status").getAttribute("data-session-id");
    assert.ok(sessionId);
    await first.page.getByTestId("new-menu").click();
    await first.page.getByTestId("new-temporary").click();
    await expect(first.page.getByTestId("temporary-note")).toBeVisible();
    tempId = await first.page.getByTestId("status").getAttribute("data-session-id");
    assert.ok(tempId && tempId !== sessionId);
    provider.planText("M1_INSTALLED_PRIVATE_REPLY");
    await send(first.page, "M1_INSTALLED_PRIVATE_PROMPT");
    await completed(first.page, "M1_INSTALLED_PRIVATE_REPLY");
    await first.page.getByTestId("prompt").fill("M1_INSTALLED_PRIVATE_DRAFT");
  } finally {
    await first.app.close();
  }

  const reopened = await open();
  try {
    const recent = reopened.page.getByTestId("recent-workspaces");
    await recent.getByRole("button", { name: fixture.workspace, exact: true }).click();
    await expect(reopened.page.getByTestId("workspace")).toHaveText(fixture.workspace);
    await reopened.page.getByTestId("search-menu").click();
    await reopened.page.getByTestId("saved").selectOption(sessionId);
    await reopened.page.getByTestId("restore").click();
    await expect(reopened.page.getByTestId("message").last()).toContainText(final);
    await reopened.page.getByTestId("search-menu").click();
    await expect(reopened.page.getByTestId("saved").locator(`option[value="${tempId}"]`)).toHaveCount(0);
    await reopened.page.keyboard.press("Escape");
    await expect(reopened.page.getByTestId("prompt")).toHaveValue("");
    const files = await readdir(join(data, "sessions"), { recursive: true });
    assert.ok(!files.some((file) => file.endsWith(`${tempId}.jsonl`)));
    const index = await readFile(join(data, "workbench.sqlite"));
    assert.ok(!index.includes("M1_INSTALLED_PRIVATE"));
    provider.assertDrained();
    return {
      result: "passed", case: "P-A01", resumed: await assertPersisted(data, sessionId), temporarySessionIndexed: false,
      temporaryDraftRestored: false, final, received: provider.requests.slice(-2),
    };
  } finally {
    await reopened.app.close();
  }
}
