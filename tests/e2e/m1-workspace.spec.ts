import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { _electron as electron, type ElectronApplication, expect, test } from "@playwright/test";
import { createFixture, type Fixture } from "../support/pa11.js";

async function open(fixture: Fixture) {
  const app = await electron.launch({ args: ["."], env: { ...process.env,
    HADIS_DATA_DIR: fixture.appData, HADIS_MODEL_URL: "", HADIS_MCP_URL: "",
  } });
  const window = await app.firstWindow();
  return { app, window };
}

async function selectPath(app: ElectronApplication, path: string) {
  await app.evaluate(({ dialog }, selected) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [selected] });
    dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false });
  }, path);
}

test("P01 reopens recent workspaces, retains drafts and relocates a missing directory", async () => {
  const fixture = await createFixture();
  let app: ElectronApplication | undefined;
  try {
    const first = await open(fixture);
    app = first.app;
    const { window } = first;
    await selectPath(app, fixture.workspace);
    await window.getByTestId("pick").click();
    await expect(window.getByTestId("workspace")).toHaveText(fixture.workspace);
    await window.getByTestId("prompt").fill("A draft before connecting any model");
    await expect(window.getByTestId("send")).toBeDisabled();
    const secondDir = join(fixture.directory, "second");
    await mkdir(secondDir);
    await selectPath(app, secondDir);
    await window.getByTestId("workspace-menu").click();
    await window.getByTestId("pick").click();
    await expect(window.getByTestId("workspace")).toHaveText(secondDir);
    const recent = window.getByTestId("recent-workspaces");
    await window.getByTestId("workspace-menu").click();
    await recent.getByRole("button", { name: fixture.workspace, exact: true }).click();
    await expect(window.getByTestId("prompt")).toHaveValue("A draft before connecting any model");
    await app.close();
    app = undefined;

    const moved = join(fixture.directory, "renamed workspace");
    await rename(fixture.workspace, moved);
    const reopened = await open(fixture);
    app = reopened.app;
    const history = reopened.window.getByTestId("recent-workspaces");
    const row = history.locator("li").filter({ has: reopened.window.getByRole("button", { name: fixture.workspace, exact: true }) });
    await row.getByRole("button", { name: fixture.workspace, exact: true }).click();
    await expect(reopened.window.getByRole("alert")).toContainText(/moved|移动/);
    await selectPath(app, moved);
    await row.getByRole("button", { name: /Locate|重新定位/ }).click();
    await expect(reopened.window.getByTestId("workspace")).toHaveText(moved);
    await reopened.window.getByTestId("workspace-menu").click();
    const relocated = history.locator("li").filter({ has: reopened.window.getByRole("button", { name: moved, exact: true }) });
    await relocated.getByRole("button", { name: /Remove|移除记录/ }).click();
    await expect(reopened.window.getByTestId("workspace")).toHaveCount(0);
    await expect(history.getByRole("button", { name: moved, exact: true })).toHaveCount(0);
    expect(await readFile(join(moved, "sample.txt"), "utf8")).toContain("HADIS_FIXTURE_READ_CONTENT");
  } finally {
    await app?.close();
    await fixture.close();
  }
});

test("P01 previews selected safe Pi settings, rejects changes to the source and leaves credentials out", async () => {
  const fixture = await createFixture();
  let app: ElectronApplication | undefined;
  try {
    const launched = await open(fixture);
    app = launched.app;
    const { window } = launched;
    const directory = join(fixture.directory, "pi-source");
    await mkdir(directory);
    const settings = join(directory, "settings.json");
    const source = JSON.stringify({ steeringMode: "all", credential: "M1_SYNTHETIC_SECRET", packages: ["synthetic-package"] });
    await writeFile(settings, source);
    await writeFile(join(directory, "auth.json"), '{"token":"M1_SYNTHETIC_SECRET"}');
    await selectPath(app, directory);
    await window.getByTestId("import-open").click();
    await window.getByTestId("import-directory").click();
    const preview = window.getByTestId("import-preview");
    await expect(preview).toContainText("auth.json");
    await expect(preview).toContainText("steeringMode");
    await expect(preview).not.toContainText("M1_SYNTHETIC_SECRET");
    await writeFile(settings, `${source}\n`);
    await window.getByTestId("commit-import").click();
    await expect(window.getByRole("alert")).toContainText("source changed");
    await window.getByTestId("import-directory").click();
    await window.getByTestId("commit-import").click();
    await expect(preview).toHaveCount(0);
    const snapshot = await window.evaluate(() => globalThis.window.hadis.invoke({ action: "snapshot" }));
    expect(snapshot.ok && snapshot.library?.preferences).toEqual({ steeringMode: "all" });
    expect(await readFile(settings, "utf8")).toBe(`${source}\n`);
    const persisted = await readFile(join(fixture.appData, "m0-2", "workbench.sqlite"));
    expect(persisted.includes("M1_SYNTHETIC_SECRET")).toBe(false);
  } finally {
    await app?.close();
    await fixture.close();
  }
});
