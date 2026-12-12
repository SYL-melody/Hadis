import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { _electron as electron, type ElectronApplication, expect, type Page, test } from "@playwright/test";
import { startFakeMcp } from "../support/fake-mcp.js";
import { startFakeProvider, type FakeProvider } from "../support/fake-provider.js";
import { saveM03Evidence } from "../support/m03-evidence.js";
import { saveM04Evidence } from "../support/m04-evidence.js";
import { desktopExecutable } from "../support/m1-desktop.js";
import { assertPersisted, assertRoundAndSave, createFixture, type Fixture } from "../support/pa11.js";

async function launch(fixture: Fixture, provider: FakeProvider, mcpEndpoint = "") {
  const app = await electron.launch({
    ...desktopExecutable(),
    timeout: 15_000,
    env: {
      ...process.env,
      HADIS_DATA_DIR: fixture.appData,
      HADIS_MODEL_URL: provider.endpoint,
      HADIS_MCP_URL: mcpEndpoint,
    },
  });
  try {
    // Only substitute OS dialogs. Renderer IPC, approvals, Engine and Pi keep their normal paths.
    await app.evaluate(({ dialog }, root) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [root] });
      dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false });
    }, fixture.workspace);
    const window = await app.firstWindow({ timeout: 15_000 });
    window.setDefaultTimeout(10_000);
    await window.getByTestId("pick").click();
    await expect(window.getByTestId("workspace")).toHaveText(fixture.workspace);
    const runtime = await app.evaluate(({ app }) => {
      const engine = app
        .getAppMetrics()
        .find((metric) => metric.type === "Utility" && metric.name === "Hadis Agent Engine");
      return {
        electron: process.versions.electron,
        node: process.versions.node,
        platform: process.platform,
        arch: process.arch,
        separateEngineProcess: Boolean(engine && engine.pid !== process.pid),
        packaged: app.isPackaged,
      };
    });
    expect(runtime.separateEngineProcess).toBe(true);
    return { app, window, runtime };
  } catch (error) {
    await app.close();
    throw error;
  }
}

async function desktopCase(
  run: (
    fixture: Fixture,
    provider: FakeProvider,
    open: (mcpEndpoint?: string) => ReturnType<typeof launch>,
    close: () => Promise<void>,
  ) => Promise<void>,
) {
  const fixture = await createFixture();
  const provider = await startFakeProvider();
  let app: ElectronApplication | undefined;
  async function close() {
    const previous = app;
    app = undefined;
    await previous?.close();
  }
  try {
    await run(
      fixture,
      provider,
      async (mcpEndpoint) => {
        const launched = await launch(fixture, provider, mcpEndpoint);
        app = launched.app;
        return launched;
      },
      close,
    );
  } finally {
    try {
      await close();
    } finally {
      await provider.close();
      await fixture.close();
    }
  }
}

async function send(window: Page, text: string) {
  await window.getByTestId("prompt").fill(text);
  await window.getByTestId("send").click();
}

async function completed(window: Page, text: string) {
  await expect(window.getByTestId("status")).toHaveAttribute("data-result", "completed");
  await expect(window.getByTestId("status")).toHaveAttribute("data-phase", "idle");
  await expect(window.getByTestId("message").last()).toContainText(text);
  await expect(window.getByTestId("stream")).toHaveCount(0);
}

test("P-A11.1 Desktop new session uses the real Pi read round trip", async () => {
  await desktopCase(async (fixture, provider, open) => {
    const { window, runtime } = await open();
    await window.getByTestId("new").click();
    const gate = Promise.withResolvers<void>();
    const round = provider.planRead("sample.txt", undefined, gate.promise);
    await send(window, "Read the sample in a new desktop session.");
    await expect(window.getByTestId("stream")).toBeVisible();
    const partial = await window.getByTestId("stream").locator("p").textContent();
    expect(partial).toBe(round.response.slice(0, Math.floor(round.response.length / 2)));
    gate.resolve();
    await completed(window, round.response);
    const id = await window.getByTestId("status").getAttribute("data-session-id");
    expect(id).toBeTruthy();
    const persisted = await assertPersisted(join(fixture.appData, "m0-2"), id ?? "");
    await assertRoundAndSave(
      fixture,
      provider,
      round,
      "P-A11.1",
      "e2e",
      {},
      {
        desktop: runtime,
        persisted,
        stream: { partial, final: round.response, result: "completed" },
      },
    );
  });
});

test("P-A11.2 Desktop restores the saved JSONL v3 from a restarted application", async () => {
  await desktopCase(async (fixture, provider, open, close) => {
    const first = await open();
    await first.window.getByTestId("new").click();
    const seed = "A user message persisted before restarting";
    provider.planText("Saved before restart");
    await send(first.window, seed);
    await completed(first.window, "Saved before restart");
    const id = await first.window.getByTestId("status").getAttribute("data-session-id");
    expect(id).toBeTruthy();
    const persisted = await assertPersisted(join(fixture.appData, "m0-2"), id ?? "");
    await close();

    const { window, runtime } = await open();
    await window.getByTestId("search-menu").click();
    await window.getByTestId("saved").selectOption(id ?? "");
    await window.getByTestId("restore").click();
    await expect(window.getByTestId("status")).toHaveAttribute("data-session-id", id ?? "");
    await expect(window.getByTestId("message").first()).toContainText(seed);
    const round = provider.planRead("sample.txt");
    await send(window, "Read the sample after restoring.");
    await completed(window, round.response);
    await assertRoundAndSave(
      fixture,
      provider,
      round,
      "P-A11.2",
      "e2e",
      { priorUserText: seed },
      { desktop: runtime, persisted },
    );
  });
});

test("P-A11.3 Desktop resource reload replaces the two current workspace markers", async () => {
  await desktopCase(async (fixture, provider, open) => {
    const { window, runtime } = await open();
    await window.getByTestId("new").click();
    const before = provider.planRead("sample.txt", "Read before reloading");
    await send(window, "Read the sample before reload.");
    await completed(window, before.response);
    await assertRoundAndSave(fixture, provider, before, "P-A11.3-before", "e2e", {}, { desktop: runtime });

    const id = await window.getByTestId("status").getAttribute("data-session-id");
    const beforeAppearance = await window.evaluate(async () => {
      const data = await globalThis.window.hadis.invoke({ action: "snapshot" });
      return data.ok ? data.state.session : null;
    });
    await window.getByTestId("quick-locale").click();
    await window.getByTestId("quick-theme").click();
    await window.getByTestId("sidebar-toggle").click();
    await window.getByTestId("sidebar-toggle").click();
    expect(await window.evaluate(async () => {
      const data = await globalThis.window.hadis.invoke({ action: "snapshot" });
      return data.ok ? data.state.session : null;
    })).toEqual(beforeAppearance);
    expect(provider.requests).toHaveLength(2);
    await fixture.alterInstructions();
    await window.getByTestId("session-menu").click();
    await window.getByTestId("reload").click();
    await expect(window.getByTestId("status")).toHaveAttribute("data-session-id", id ?? "");
    const after = provider.planRead("sample.txt", "Read after reloading");
    await send(window, "Read the sample after reload.");
    await completed(window, after.response);
    await assertRoundAndSave(
      fixture,
      provider,
      after,
      "P-A11.3",
      "e2e",
      { reloaded: true },
      { desktop: runtime },
    );
  });
});

test("Desktop Stop waits for cancellation and accepts a fresh turn", async () => {
  await desktopCase(async (_fixture, provider, open) => {
    const { window } = await open();
    await window.getByTestId("new").click();
    const gate = Promise.withResolvers<void>();
    provider.planText("Responding until stopped. LATE_CHUNK", gate.promise);
    await send(window, "Wait for cancellation");
    await expect(window.getByTestId("stream")).toBeVisible();
    await window.getByTestId("stop").click();
    await expect(window.getByTestId("status")).toHaveAttribute("data-result", "cancelled");
    await expect(window.getByTestId("stream")).toHaveCount(0);
    gate.resolve();
    provider.planText("Fresh response after stop");
    await send(window, "Send a fresh message");
    await completed(window, "Fresh response after stop");
    await expect(window.getByText("LATE_CHUNK", { exact: false })).toHaveCount(0);
    provider.assertDrained();
  });
});

test("M0-3 desktop confirms the Pi edit and starts a separately labelled compatibility probe", async () => {
  await desktopCase(async (fixture, provider, open) => {
    const { app, window, runtime } = await open();
    const before = "M0-3 GUI fixture before";
    const after = "M0-3 GUI fixture after";
    const file = join(fixture.workspace, "sample.txt");
    await writeFile(file, before);
    await app.evaluate(
      ({ dialog }, expected) => {
        dialog.showMessageBox = async (...args: unknown[]) => {
          const options = args.at(-1) as Electron.MessageBoxOptions;
          const preview = options.detail ?? "";
          const reviewedEdit =
            preview.includes("sample.txt") &&
            preview.includes(expected.before) &&
            preview.includes(expected.after);
          const reviewedCompatibility = preview.includes("Pi --version");
          return { response: reviewedEdit || reviewedCompatibility ? 0 : 1, checkboxChecked: false };
        };
      },
      { before, after },
    );
    await window.getByTestId("terminal-menu").click();
    await expect(window.getByTestId("shell-status")).toBeVisible();
    await window.keyboard.press("Escape");
    await window.getByTestId("new-menu").click();
    await window.getByTestId("new-edit").click();
    const round = provider.planTool(
      "edit",
      { path: "sample.txt", edits: [{ oldText: before, newText: after }] },
      "Reviewed edit complete",
    );
    await send(window, "Propose the synthetic sample edit.");
    await completed(window, round.response);
    const actual = await readFile(file, "utf8");
    expect(actual).toBe(after);
    const wire = provider.requests.at(-1)?.messages.at(-1);
    expect(wire?.tool_call_id).toBe(round.id);
    expect(wire?.content).toEqual(expect.stringMatching(/Successfully replaced/));
    provider.assertDrained();
    await window.getByTestId("terminal-menu").click();
    await window.getByTestId("compatibility").click();
    const compatibility = window.getByTestId("compatibility-result");
    await expect(compatibility).toContainText("1.8.0");
    await expect(window.getByTestId("shell-status")).toBeVisible();
    await saveM03Evidence("e2e", "M0-3-desktop", {
      runtime,
      previewDecision: "approved-once",
      path: "sample.txt",
      before,
      after: actual,
      callId: wire?.tool_call_id,
      modelResult: wire?.content,
      compatibility: await compatibility.textContent(),
      controlledShell: "disabled",
    });
  });
});

test("M0-4 desktop requires approval and keeps MCP closed when only mock storage is available", async () => {
  const mcp = await startFakeMcp();
  try {
    await desktopCase(async (fixture, provider, open) => {
      const { app, window, runtime } = await open(mcp.endpoint);
      await app.evaluate(({ dialog }, expected) => {
        let attempts = 0;
        dialog.showMessageBox = async (...args: unknown[]) => {
          const { detail } = args.at(-1) as Electron.MessageBoxOptions;
          if (!detail?.includes(expected.root) || !detail.includes(expected.endpoint) || !detail.includes("echo") || !detail.includes("wait")) {
            throw new Error("The MCP approval preview is missing its scope.");
          }
          attempts += 1;
          return { response: attempts === 1 ? 1 : 0, checkboxChecked: false };
        };
      }, { root: fixture.workspace, endpoint: mcp.endpoint });
      await window.getByTestId("terminal-menu").click();
      const connect = window.getByTestId("connect-mcp");
      await connect.click();
      await expect(connect).toBeEnabled();
      await expect(window.getByTestId("mcp-status")).toHaveCount(0);
      expect(mcp.routes).toEqual([]);
      await connect.click();
      await expect(window.getByTestId("mcp-status")).toHaveAttribute("data-profile", "secure-storage-unavailable");
      await window.keyboard.press("Escape");
      await window.getByTestId("new").click();
      provider.planText("MCP stayed disabled.");
      await send(window, "Verify the unavailable MCP backend.");
      await completed(window, "MCP stayed disabled.");
      expect(provider.requests[0].tools?.map((tool) => tool.function.name)).toEqual(["read"]);
      expect(mcp.routes).toEqual([]);
      provider.assertDrained();
      await saveM04Evidence("e2e", "M0-4-desktop-approval", {
        runtime, decisions: ["denied", "approved"], storageStatus: "secure-storage-unavailable", serverRequestCount: 0,
        modelTools: ["read"],
      });
    });
  } finally {
    await mcp.close();
  }
});
