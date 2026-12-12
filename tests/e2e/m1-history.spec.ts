import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";
import { assertPersisted } from "../support/pa11.js";

test("P-A01 source workbench restores an owned session after restart and does not index a temporary one", async () => {
  await m1Desktop(async ({ fixture, provider, launch, close }) => {
    const { page } = await launch();
    const status = page.getByTestId("status");
    const data = join(fixture.appData, "m0-2");
    await page.getByTestId("new").click();
    await expect(page.getByTestId("not-saved")).toBeVisible();
    await page.getByTestId("search-menu").click();
    await expect(page.getByTestId("saved")).toBeDisabled();
    await page.keyboard.press("Escape");
    const gate = Promise.withResolvers<void>();
    const final = "The entire response is visible after the final event.";
    provider.planText(final, gate.promise);
    await send(page, "Normal history fixture");
    await expect(page.getByTestId("stream").locator("p")).toHaveText(final.slice(0, Math.floor(final.length / 2)));
    gate.resolve();
    await completed(page, final);
    const id = await status.getAttribute("data-session-id");
    expect(id).toBeTruthy();
    const persisted = await assertPersisted(data, id ?? "");
    await page.getByTestId("session-menu").click();
    await page.getByTestId("session-name").fill("M1 named history");
    await page.getByTestId("name-session").click();
    await page.getByTestId("search-menu").click();
    await expect(page.getByTestId("saved")).toContainText("M1 named history");
    await page.keyboard.press("Escape");

    await page.getByTestId("new-menu").click();
    await page.getByTestId("new-temporary").click();
    await expect(page.getByTestId("temporary-note")).toBeVisible();
    const privateId = await status.getAttribute("data-session-id");
    expect(privateId).not.toBe(id);
    provider.planText("M1_TEMPORARY_ASSISTANT");
    await send(page, "M1_TEMPORARY_PROMPT");
    await completed(page, "M1_TEMPORARY_ASSISTANT");
    await page.getByTestId("prompt").fill("M1_TEMPORARY_DRAFT");
    await close();

    const reopened = await launch();
    await reopened.page.getByTestId("search-menu").click();
    const library = reopened.page.getByTestId("session-library");
    const query = library.getByTestId("session-query");
    await query.fill("M1_TEMPORARY");
    await expect(library.getByTestId("saved")).toBeDisabled();
    await query.fill("named history");
    await library.getByLabel(/Named only|只看已命名/).check();
    await expect(library.getByTestId("saved")).toHaveValue(id ?? "");
    await library.getByTestId("restore").click();
    await expect(reopened.page.getByTestId("status")).toHaveAttribute("data-session-id", id ?? "");
    await expect(reopened.page.getByTestId("message").last()).toContainText(final);
    await expect(reopened.page.getByTestId("prompt")).toHaveValue("");
    const files = (await readdir(join(data, "sessions"), { recursive: true })).filter((file) => file.endsWith(".jsonl"));
    expect(files).toHaveLength(1);
    expect(files[0]).toContain(id);
    expect(await readFile(join(data, "sessions", files[0]), "utf8")).not.toContain("M1_TEMPORARY");
    expect((await readFile(join(data, "workbench.sqlite"))).includes("M1_TEMPORARY")).toBe(false);
    await evidence(test.info(), { persisted, privateId, sessionFiles: files.length, temporaryFoundAfterRestart: false, final });
  });
});

test("P03 resolves unique session prefixes and paths and reauthorizes a different workspace", async () => {
  await m1Desktop(async ({ fixture, provider, launch }) => {
    const { app, page } = await launch();
    const status = page.getByTestId("status");
    await page.getByTestId("new").click();
    provider.planText("First workspace reply");
    await send(page, "First workspace history");
    await completed(page, "First workspace reply");
    const id = await status.getAttribute("data-session-id");
    expect(id).toBeTruthy();

    const other = join(fixture.directory, "second-workspace");
    await mkdir(other);
    await app.evaluate(({ dialog }, selected) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [selected] });
    }, other);
    await page.getByTestId("workspace-menu").click();
    await page.getByTestId("pick").click();
    await expect(page.getByTestId("workspace")).toHaveText(other);
    await page.getByTestId("search-menu").click();
    await expect(page.getByTestId("saved")).toBeDisabled();
    await page.keyboard.press("Escape");
    await page.getByTestId("new").click();
    provider.planText("Second workspace reply");
    await send(page, "Second workspace history");
    await completed(page, "Second workspace reply");
    await page.getByTestId("search-menu").click();
    await page.getByRole("button", { name: /All folders|全部/, exact: true }).click();
    await expect(page.getByTestId("saved")).toContainText("First workspace history");
    await page.getByTestId("session-query").fill("First workspace history");
    await app.evaluate(({ dialog }) => {
      const state = globalThis as typeof globalThis & { m1Grants: number };
      state.m1Grants = 0;
      dialog.showMessageBox = async () => {
        state.m1Grants += 1;
        return { response: 0, checkboxChecked: false };
      };
    });
    await page.getByTestId("restore").click();
    await expect(page.getByTestId("workspace")).toHaveText(fixture.workspace);
    await expect(status).toHaveAttribute("data-session-id", id ?? "");
    expect(await app.evaluate(() => (globalThis as { m1Grants?: number }).m1Grants)).toBe(2);

    const sessions = join(fixture.appData, "m0-2", "sessions");
    const file = (await readdir(sessions, { recursive: true })).find((file) => file.endsWith(`${id}.jsonl`));
    expect(file).toBeTruthy();
    const path = join(sessions, file ?? "");
    const contents = await readFile(path, "utf8");
    const prefix = id?.slice(0, 8) ?? "";
    const collision = join(path, "..", "fixture-collision.jsonl");
    const otherId = `${prefix}-feed-4cab-8c00-000000000001`;
    await writeFile(collision, contents.replace(id ?? "", otherId));
    await page.getByTestId("search-menu").click();
    const library = page.getByTestId("session-library");
    await library.locator("summary").click();
    const locator = library.getByTestId("session-locator");
    await locator.fill(prefix);
    await library.getByTestId("restore-locator").click();
    await expect(page.getByRole("alert")).toContainText("Multiple sessions");
    await locator.fill(collision);
    await library.getByTestId("restore-locator").click();
    await expect(status).toHaveAttribute("data-session-id", otherId);
    const foreign = join(fixture.directory, "external-copy.jsonl");
    await writeFile(foreign, contents);
    await page.getByTestId("search-menu").click();
    await library.locator("summary").click();
    await locator.fill(foreign);
    await library.getByTestId("restore-locator").click();
    await expect(page.getByRole("alert")).toContainText("No saved session matches");
    expect(await readFile(foreign, "utf8")).toBe(contents);
    await locator.fill(id ?? "");
    await library.getByTestId("restore-locator").click();
    await expect(status).toHaveAttribute("data-session-id", id ?? "");

    const moved = join(fixture.directory, "moved-second-workspace");
    await rename(other, moved);
    await page.getByTestId("search-menu").click();
    await library.getByRole("button", { name: /All folders|全部/, exact: true }).click();
    await library.getByTestId("session-query").fill("Second workspace history");
    await expect(library.getByRole("button", { name: /Locate workspace|重新定位工作区/ })).toBeVisible();
    await evidence(test.info(), { id, otherId, prefixCollisionReported: true, exactPathRestored: true, crossWorkspaceGrantCount: 2, outsideCopyUnchanged: true, movedFolderReportsUnavailable: true });
  });
});
