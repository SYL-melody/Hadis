import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import type { McpAction } from "../../packages/contracts/mcp-servers.js";
import { vaultFor } from "../../packages/pi-adapter/managed-mcp.js";
import { startFakeMcp } from "../support/fake-mcp.js";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";
import { auditMcpVault } from "../support/m04-evidence.js";

const script = join(import.meta.dirname, "../support/p10-stdio.js");
async function invoke(page: Page, operation: McpAction) {
  return page.evaluate(async (operation) => {
    const snapshot = await window.hadis.invoke({ action: "snapshot" });
    if (!snapshot.ok || !snapshot.state.workspace) throw new Error("Missing workspace");
    return window.hadis.invoke({ action: "mcpServers", workspaceId: snapshot.state.workspace.id, operation });
  }, operation);
}
async function panel(page: Page) {
  const result = await invoke(page, { kind: "list" });
  if (!result.ok || !result.mcpPanel) throw new Error("Missing MCP panel.");
  return result.mcpPanel;
}

test("P-A06 P-A09 F19 F51 F53 MCP GUI separates approval from drafts, connects stdio, reads resources and revokes", async () => {
  await m1Desktop(
    async ({ launch, fixture, provider }) => {
      const { page, app } = await launch();
      const trace = join(fixture.workspace, "p10.jsonl");
      const get = (id: string) => page.getByTestId("mcp-" + id);
      await page.getByTestId("new").click();
      await page.getByTestId("tools-menu").click();
      await get("servers").click();
      await get("add").click();
      await get("name").fill("workshop");
      await get("command").fill(process.execPath);
      await get("add-arg").click();
      await page.getByLabel("argv 1").fill(script);
      await get("add-arg").click();
      await page.getByLabel("argv 2").fill("literal argument");
      await page.getByLabel("exposure", { exact: true }).selectOption("direct");
      await get("save").click();
      await expect(get("state")).toHaveAttribute("data-status", "pending");
      expect(existsSync(trace)).toBe(false);
      await app.evaluate(({ dialog }) => {
        dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false });
      });
      await get("connect").click();
      await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
      expect(existsSync(trace)).toBe(false);
      await app.evaluate(({ dialog }) => {
        dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false });
      });
      await get("test").click();
      await expect(get("state")).toHaveAttribute("data-status", "closed");
      await get("connect").click();
      await expect(get("state")).toHaveAttribute("data-status", "online");
      const modal = page.getByRole("dialog", { name: "MCP" });
      await expect(modal).toContainText("2025-11-25");
      await modal.getByRole("button", { name: /fixture:\/\/sample/ }).click();
      await get("read").click();
      await expect(modal).toContainText("P10_RESOURCE");
      await get("close").click();
      const call = provider.planTool("mcp__workshop__echo", {}, "P10_TOOL_RETURNED");
      await send(page, "Run the approved tool.");
      await completed(page, "P10_TOOL_RETURNED");
      const result = provider.requests.at(-1)?.messages.at(-1);
      expect(result).toMatchObject({ role: "tool", tool_call_id: call.id, content: "RECEIVED_echo" });
      await page.getByTestId("tools-menu").click();
      await get("servers").click();
      await expect(modal).toContainText("fresh");
      await get("edit").click();
      await page.getByLabel("exposure", { exact: true }).selectOption("hidden");
      await get("save").click();
      await expect(get("state")).toHaveAttribute("data-status", "pending");
      await get("toggle").click();
      await expect(get("connect")).toHaveCount(0);
      await get("toggle").click();
      await expect(get("connect")).toBeVisible();
      await get("remove").click();
      await expect(get("state")).toHaveCount(0);
      const events = (await readFile(trace, "utf8"))
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line));
      expect(events.filter((entry) => entry.pid)).toHaveLength(2);
      expect(events.filter((entry) => entry.method === "tools/call")).toHaveLength(1);
      expect(events[0]).toMatchObject({ argv: ["literal argument"], inherited: false });
      await evidence(test.info(), {
        events,
        toolId: call.id,
        returned: result,
        removed: (await panel(page)).entries.length === 0,
      });
    },
    { nativeKeychain: true, environment: { HADIS_TEST_PARENT: "must-not-inherit" } },
  );
});

test("P-A06 P-A09 F52 MCP GUI imports HTTP, signs in via PKCE, seals credentials, reconnects and signs out", async () => {
  const mcp = await startFakeMcp({ streamable: true });
  try {
    await m1Desktop(
      async ({ launch, fixture, close }) => {
        const { page, app } = await launch();
        const file = join(fixture.workspace, "import.json");
        const secret = "P10_PRIVATE_HEADER_FIXTURE";
        await writeFile(
          file,
          JSON.stringify({
            mcpServers: {
              sample: {
                url: mcp.endpoint,
                headers: { "X-Private": secret },
                oauth: { clientId: "hadis-local-fixture", scope: "fixture:read" },
                exposure: "hidden",
                toolExposure: { echo: "direct" },
              },
            },
          }),
        );
        await app.evaluate(({ dialog, shell }, file) => {
          dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] });
          shell.openExternal = async (url) => {
            if (new URL(url).hostname !== "127.0.0.1") throw new Error("Only local OAuth is allowed in this test.");
            const response = await fetch(url);
            if (!response.ok) throw new Error("OAuth callback rejected.");
          };
        }, file);
        await page.getByTestId("tools-menu").click();
        await page.getByTestId("mcp-servers").click();
        await page.getByTestId("mcp-import-global").click();
        await expect(page.getByTestId("mcp-state")).toHaveAttribute("data-status", "pending");
        expect(mcp.routes).toHaveLength(0);
        await page.getByTestId("mcp-login").click();
        await expect(page.getByTestId("mcp-state")).toHaveAttribute("data-status", "online");
        const view = await panel(page);
        expect(view.live[0].tools.map(({ name, exposure }) => [name, exposure])).toEqual([
          ["echo", "direct"],
          ["wait", "hidden"],
          ["unapproved", "hidden"],
        ]);
        for (const value of [secret, ...mcp.secrets]) expect(JSON.stringify(view).includes(value)).toBe(false);
        await close();
        const reopened = await launch();
        await reopened.page.getByTestId("tools-menu").click();
        await reopened.page.getByTestId("mcp-servers").click();
        await reopened.page.getByTestId("mcp-connect").click();
        await expect(reopened.page.getByTestId("mcp-state")).toHaveAttribute("data-status", "online");
        expect(mcp.counts().exchanges).toBe(1);
        const audit = await auditMcpVault(
          fixture.appData,
          vaultFor(join(fixture.appData, "m0-2"), fixture.workspace),
          [secret, ...mcp.secrets],
          true,
        );
        await reopened.page.getByTestId("mcp-login").click();
        await expect(reopened.page.getByTestId("mcp-state")).toHaveAttribute("data-status", "closed");
        expect((await panel(reopened.page)).live[0].signedIn).toBe(false);
        mcp.assertHealthy();
        await evidence(test.info(), {
          counts: mcp.counts(),
          routes: mcp.routes,
          audit,
          logout: true,
          tools: view.live[0].tools,
        });
      },
      { nativeKeychain: true },
    );
  } finally {
    await mcp.close();
  }
});

test("P-A09 F51 project MCP requires trust, overrides without credential inheritance and fails closed without secure storage", async () => {
  await m1Desktop(async ({ fixture, launch }) => {
    const file = join(fixture.workspace, ".pi", "mcp.json");
    await writeFile(file, JSON.stringify({ mcpServers: { sample: { command: process.execPath, args: [script] } } }));
    const { page, app } = await launch();
    await app.evaluate(({ safeStorage }) => {
      safeStorage.isAsyncEncryptionAvailable = async () => false;
    });
    const view = await panel(page);
    expect(view.entries).toHaveLength(0);
    const untrusted = await invoke(page, { kind: "remove", name: "sample", scope: "project", revision: view.revision });
    expect(untrusted.ok).toBe(false);
    expect((await invoke(page, { kind: "trust", allow: true })).ok).toBe(true);
    const trusted = await panel(page);
    expect(trusted.entries[0].scope).toBe("project");
    const result = await invoke(page, { kind: "connect", name: "sample", revision: trusted.revision });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/安全存储|storage unavailable/);
    expect(existsSync(join(fixture.workspace, "p10.jsonl"))).toBe(false);
    await invoke(page, { kind: "trust", allow: false });
    expect((await panel(page)).entries).toHaveLength(0);
    await evidence(test.info(), { untrusted: untrusted.ok, storage: result.ok, started: false, trustRevoked: true });
  });
});

test("P-A09 F52 MCP provider and Authorization header require the exact receiving endpoint", async () => {
  const provider = await startFakeMcp({ streamable: true, expectedHeader: "Bearer hadis-synthetic-key" });
  const header = await startFakeMcp({ streamable: true, expectedHeader: "Bearer synthetic-P10-Header" });
  try {
    await m1Desktop(
      async ({ launch, fixture }) => {
        const { app, page } = await launch();
        const save = async (name: string, config: Extract<McpAction, { kind: "save" }>["config"]) =>
          invoke(page, { kind: "save", name, scope: "global", edit: false, config, revision: (await panel(page)).revision });
        const connect = async (name: string) =>
          invoke(page, { kind: "connect", name, revision: (await panel(page)).revision });
        expect((await save("user", { url: provider.endpoint, auth: { provider: "hadis-local" } })).ok).toBe(true);
        await app.evaluate(({ dialog }, endpoint) => {
          let count = 0;
          dialog.showMessageBox = async (...args: unknown[]) => {
            const options = args.at(-1) as Electron.MessageBoxOptions;
            if (++count === 2 && options.detail?.includes(endpoint) && options.detail.includes("hadis-local"))
              return { response: 1, checkboxChecked: false };
            return { response: 0, checkboxChecked: false };
          };
        }, provider.endpoint);
        expect((await connect("user")).ok).toBe(false);
        expect(provider.routes).toHaveLength(0);
        expect((await connect("user")).ok).toBe(true);
        expect((await panel(page)).live[0].status).toBe("online");
        expect(
          (await save("authheader", { url: header.endpoint, headers: { Authorization: "Bearer synthetic-P10-Header" } })).ok,
        ).toBe(true);
        expect((await connect("authheader")).ok).toBe(true);
        expect((await panel(page)).live[0].status).toBe("online");
        const config = await readFile(join(fixture.appData, "m0-2", "pi-agent", "mcp.json"), "utf8");
        expect(config).not.toContain("synthetic-P10-Header");
        expect(config).not.toContain("hadis-synthetic-key");
        expect((await save("evaluate", { url: header.endpoint, headers: { Authorization: "!unapproved" } })).ok).toBe(false);
        provider.assertHealthy();
        header.assertHealthy();
        await evidence(test.info(), {
          provider: provider.methods,
          authorization: header.methods,
          rejectedBeforeNetwork: true,
          commandDisabled: true,
        });
      },
      { nativeKeychain: true },
    );
  } finally {
    await provider.close();
    await header.close();
  }
});

test("P-A09 interrupted MCP tools report uncertain effects and never replay on restart", async () => {
  await m1Desktop(
    async ({ launch, provider }) => {
      const mcp = await startFakeMcp({ streamable: true, expectedHeader: "Bearer P10_CRASH_SYNTHETIC" });
      try {
        const { app, page } = await launch();
        const save = await invoke(page, {
          kind: "save",
          name: "pending",
          scope: "global",
          edit: false,
          revision: (await panel(page)).revision,
          config: { url: mcp.endpoint, headers: { Authorization: "Bearer P10_CRASH_SYNTHETIC" }, exposure: "direct" },
        });
        expect(save.ok).toBe(true);
        expect((await invoke(page, { kind: "connect", name: "pending", revision: (await panel(page)).revision })).ok).toBe(
          true,
        );
        await page.getByTestId("new").click();
        provider.planToolCall("mcp__pending__wait", {});
        await send(page, "Keep one call in flight.");
        await expect.poll(() => mcp.calls.length).toBe(1);
        const exited = app.waitForEvent("close");
        expect(app.process().pid).toBe(await app.evaluate(() => process.pid));
        expect(app.process().kill("SIGKILL")).toBe(true);
        await exited;
        const restored = await launch();
        await restored.page.getByTestId("tools-menu").click();
        await restored.page.getByTestId("mcp-servers").click();
        await expect(restored.page.getByTestId("mcp-interrupted")).toBeVisible();
        const recovery = await panel(restored.page);
        expect(recovery.uncertain).toBe(1);
        expect(recovery.live).toHaveLength(0);
        expect(mcp.calls).toHaveLength(1);
        await restored.page.getByTestId("mcp-interrupted").getByRole("button").click();
        await expect(restored.page.getByTestId("mcp-interrupted")).toHaveCount(0);
        expect(mcp.calls).toHaveLength(1);
        await evidence(test.info(), {
          unconfirmed: recovery.uncertain,
          restoredConnections: recovery.live.length,
          calls: mcp.calls,
        });
      } finally {
        await mcp.close();
      }
    },
    { nativeKeychain: true },
  );
});
