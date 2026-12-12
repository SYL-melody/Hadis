import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { _electron as electron, type ElectronApplication, expect, type Page, type TestInfo } from "@playwright/test";
import { startFakeProvider, type FakeProvider } from "./fake-provider.js";
import { createFixture, type Fixture } from "./pa11.js";

export function desktopExecutable(nativeKeychain = false) {
  const installed = process.env.HADIS_TEST_INSTALLED_APP;
  const executablePath: string | undefined = installed ?? (nativeKeychain ? createRequire(import.meta.url)("electron") : undefined);
  // The default Playwright Electron loader injects mock keychain flags.
  return { executablePath, args: installed ? [] : ["."] };
}

export async function m1Desktop(run: (context: {
  fixture: Fixture;
  provider: FakeProvider;
  launch: (withEndpoint?: boolean, openWorkspace?:boolean) => Promise<{ app: ElectronApplication; page: Page }>;
  close: () => Promise<void>;
}) => Promise<void>, options: { nativeKeychain?: boolean; environment?: NodeJS.ProcessEnv } = {}) {
  const fixture = await createFixture();
  const provider = await startFakeProvider();
  let app: ElectronApplication | undefined;
  async function close() {
    const previous = app;
    app = undefined;
    await previous?.close();
  }
  try {
    await run({ fixture, provider, close, async launch(withEndpoint = true, openWorkspace = true) {
      app = await electron.launch({ ...desktopExecutable(options.nativeKeychain), env: { ...process.env, ...options.environment,
        ...(options.nativeKeychain && process.env.HADIS_TEST_KEYCHAIN_HOME ? { HOME: process.env.HADIS_TEST_KEYCHAIN_HOME } : {}),
        HADIS_DATA_DIR: fixture.appData, HADIS_MODEL_URL: withEndpoint ? provider.endpoint : "", HADIS_MCP_URL: "",
      } });
      await app.evaluate(({ dialog }, workspace) => {
        dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [workspace] });
        dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false });
      }, fixture.workspace);
      const page = await app.firstWindow();
      if (process.env.HADIS_TEST_INSTALLED_APP) {
        expect(await app.evaluate(({ app }) => ({ packaged: app.isPackaged, executable: process.execPath }))).toEqual({
          packaged: true, executable: process.env.HADIS_TEST_INSTALLED_APP,
        });
      }
      if(openWorkspace){
        await page.getByTestId("pick").click();
        await expect(page.getByTestId("workspace")).toHaveText(fixture.workspace);
      }
      return { app, page };
    } });
    provider.assertDrained();
  } finally {
    try {
      await close();
    } finally {
      try { await provider.close(); }
      finally { await fixture.close(); }
    }
  }
}

export async function send(page: Page, text: string) {
  await page.getByTestId("prompt").fill(text);
  await page.getByTestId("send").click();
}

export async function editMonaco(page: Page, value: string) {
  const editor = page.getByTestId("code-editor");
  await expect(editor.locator(".monaco-editor")).toBeVisible();
  await editor.locator(".view-lines").first().click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Backspace");
  await page.keyboard.insertText(value);
}

export async function completed(page: Page, finalText: string) {
  await expect(page.getByTestId("status")).toHaveAttribute("data-result", "completed");
  await expect(page.getByTestId("message").last()).toContainText(finalText);
}

export async function evidence(info: TestInfo, result: object) {
  const path = info.outputPath("observations.json");
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify({ environment: { platform: process.platform, arch: process.arch, node: process.version }, ...result }, null, 2));
  await info.attach("observations", { path, contentType: "application/json" });
}
