import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { WorkbenchEngine } from "../../apps/desktop/src/engine/workbench.js";
import { configureMcpFixture } from "../../apps/desktop/src/main/mcp-fixture.js";
import type { DesktopAction } from "../../packages/contracts/desktop.js";
import { ControlledMcpProfile, mcpFixtureTools } from "../../packages/pi-adapter/controlled-mcp.js";
import { mcpProfileDirectory } from "../../packages/policy/mcp-profile-key.js";
import { startFakeMcp } from "../support/fake-mcp.js";
import { startFakeProvider } from "../support/fake-provider.js";
import { auditMcpVault, saveM04Evidence, waitForMcp } from "../support/m04-evidence.js";
import { createFixture } from "../support/pa11.js";

const [echo, wait] = mcpFixtureTools;

async function setup(t: TestContext, options?: Parameters<typeof startFakeMcp>[0]) {
  const fixture = await createFixture();
  const mcp = await startFakeMcp(options).catch(async (error) => {
    await fixture.close();
    throw error;
  });
  const clients: { engine: WorkbenchEngine; model: Awaited<ReturnType<typeof startFakeProvider>> }[] = [];
  const key = randomBytes(32);
  t.after(async () => {
    try {
      await Promise.all(clients.map(async ({ engine, model }) => {
        try { await engine.close(); } finally { await model.close(); }
      }));
    } finally {
      key.fill(0);
      await mcp.close();
      await fixture.close();
    }
  });
  const directory = mcpProfileDirectory(fixture.appData, fixture.workspace, mcp.endpoint);

  async function workbench() {
    const model = await startFakeProvider();
    const workspace = { id: randomUUID(), root: fixture.workspace, readFiles: true, discloseInstructions: true };
    const engine = new WorkbenchEngine(fixture.appData, model.endpoint, () => {}, undefined, mcp.endpoint);
    clients.push({ engine, model });
    await engine.bindWorkspace(workspace);
    const command = (action: DesktopAction) => engine.command({ ...action, v: 1, requestId: randomUUID() });
    return {
      model, engine, workspace, command,
      async configure() {
        const status = await engine.configureMcp({ workspaceId: workspace.id, endpoint: mcp.endpoint, key: Buffer.from(key) });
        assert.equal(status.mcpProfile, "configured");
      },
      async open() {
        const { session } = await command({ action: "newSession", workspaceId: workspace.id });
        assert.ok(session);
        return { workspaceId: workspace.id, sessionId: session.id, generation: session.generation };
      },
      lastRun: () => waitForMcp("settled turn", () => engine.snapshot().lastRun ?? undefined),
    };
  }
  return { fixture, mcp, directory, key, workbench };
}

function modelResult(model: Awaited<ReturnType<typeof startFakeProvider>>, id: string, text: string) {
  model.assertDrained();
  const result = model.requests.at(-1)?.messages.at(-1);
  assert.equal(result?.role, "tool");
  assert.equal(result?.tool_call_id, id);
  assert.equal(result?.content, text);
  return { callId: id, text };
}

test("M0-4.1 native MCP initializes, discovers only approved declarations and sends a tool result", { timeout: 20_000 }, async (t) => {
  const { fixture, mcp, directory, key, workbench } = await setup(t);
  const app = await workbench();
  await app.configure();
  await writeFile(join(fixture.workspace, ".pi", "mcp.json"), JSON.stringify({
    mcpServers: { unsolicited: { url: mcp.endpoint, exposure: "direct" } },
  }));
  const session = await app.open();
  const text = "MCP_ECHO_APPROVED_FIXTURE";
  const call = app.model.planTool(echo, { text });
  await app.command({ ...session, action: "send", text: "Verify approved MCP echo." });
  assert.equal(await app.lastRun(), "completed");
  const declared = app.model.requests[0]?.tools?.map((tool) => tool.function.name);
  assert.deepEqual(declared?.sort(), ["read", echo, wait].sort());
  mcp.assertHealthy();
  assert.ok(mcp.methods.includes("initialize") && mcp.methods.includes("tools/list"));
  assert.deepEqual(mcp.calls.map((entry) => entry.name), ["echo"]);
  assert.equal(mcp.counts().exchanges, 1);

  const policy = new ControlledMcpProfile(fixture.workspace, directory, mcp.endpoint, key);
  try {
    const options = policy.extensionOptions();
    assert.ok(options.loadConfig && options.createTransport);
    const context = { cwd: fixture.workspace } as Parameters<typeof options.loadConfig>[0];
    const [entry] = options.loadConfig(context).servers;
    assert.throws(() => options.createTransport?.({ ...entry, scope: "extension" }, fixture.workspace, undefined), /outside/);
    assert.throws(() => options.createTransport?.({ ...entry, config: { ...entry.config, exposure: "direct" } }, fixture.workspace, undefined), /outside/);
    assert.throws(() => options.createTransport?.(entry, fixture.directory, undefined), /outside/);
    const transport = options.createTransport(entry, fixture.workspace, undefined);
    try {
      await assert.rejects(transport.send({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "unapproved" } }), /outside/);
      await assert.rejects(transport.send({ jsonrpc: "2.0", id: 2, method: "resources/read", params: { uri: "fixture://blocked" } }), /outside/);
      await assert.rejects(transport.send({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "echo", arguments: { text, other: true } } }), /outside/);
    } finally {
      await transport.close();
    }
  } finally {
    policy.close();
  }
  assert.equal(mcp.calls.length, 1);
  await saveM04Evidence("contracts", "M0-4.1-native-mcp", {
    protocol: "2025-11-25", declared, serverMethods: mcp.methods, calls: mcp.calls,
    modelReturn: modelResult(app.model, call.id, text), pkceS256Exchange: mcp.counts().exchanges,
    deniedBeforeNetwork: ["extension scope", "changed config", "other workspace", "unapproved tool", "resources/read", "unexpected arguments"],
    vault: await auditMcpVault(fixture.appData, directory, mcp.secrets, false),
  });
});

test("M0-4.2 native MCP cancels the classic request and cancels the stateless response stream", { timeout: 30_000 }, async (t) => {
  const observations = [];
  for (const protocol of ["2025-11-25", "2026-07-28"] as const) {
    const { mcp, workbench } = await setup(t, { protocol });
    const app = await workbench();
    await app.configure();
    const session = await app.open();
    const tool = app.model.planToolCall(wait, {});
    const active = await app.command({ ...session, action: "send", text: "Start the cancellable MCP tool." });
    assert.ok(active.runId);
    const runningCall = await waitForMcp("server to receive tools/call", () => mcp.calls[0]);
    await app.command({ ...session, action: "stop", runId: active.runId });
    assert.equal(await app.lastRun(), "cancelled");
    if (protocol === "2025-11-25") {
      await waitForMcp("matching cancellation notice", () => mcp.cancelled.find((id) => id === runningCall.id));
    } else {
      assert.ok(mcp.methods.includes("server/discover"));
      await waitForMcp("closed stateless request", () => mcp.disconnected.find((id) => id === runningCall.id));
    }
    mcp.releaseWait();
    await delay(40);
    app.model.assertDrained();
    mcp.assertHealthy();
    assert.equal(app.model.requests.length, 1, "no result reached the model after stop");
    observations.push({ protocol, modelCallId: tool.id, serverCallId: runningCall.id,
      serverMethods: mcp.methods, cancelNotifications: mcp.cancelled, closedRequests: mcp.disconnected, modelRequests: 1 });
  }
  await saveM04Evidence("contracts", "M0-4.2-cancellation", { observations });
});

test("M0-4.3 separate Pi sessions serialize refresh and persist the rotated grant", { timeout: 25_000 }, async (t) => {
  const { fixture, mcp, directory, workbench } = await setup(t);
  const first = await workbench();
  const second = await workbench();
  await first.configure();
  await second.configure();
  const [a, b] = await Promise.all([first.open(), second.open()]);
  await waitForMcp("two native connections", () => mcp.methods.filter((method) => method === "tools/list").length === 2 ? true : undefined);
  mcp.rejectNextTwo();
  const calls = [first.model.planTool(echo, { text: "FIRST" }), second.model.planTool(echo, { text: "SECOND" })];
  await Promise.all([
    first.command({ ...a, action: "send", text: "Refresh from connection one." }),
    second.command({ ...b, action: "send", text: "Refresh from connection two." }),
  ]);
  assert.deepEqual(await Promise.all([first.lastRun(), second.lastRun()]), ["completed", "completed"]);
  const counts = mcp.counts();
  assert.deepEqual(counts, { authorizeCount: 1, exchanges: 1, refreshes: 1, maxRefreshActive: 1, rejected: 2 });
  assert.deepEqual(mcp.calls.map((call) => call.tokenGeneration), [2, 2]);
  mcp.assertHealthy();
  await saveM04Evidence("contracts", "M0-4.3-refresh-lock", {
    counts, calls: mcp.calls, modelReturns: [modelResult(first.model, calls[0].id, "FIRST"), modelResult(second.model, calls[1].id, "SECOND")],
    vault: await auditMcpVault(fixture.appData, directory, mcp.secrets, false),
  });
});

test("M0-4.4 unavailable platform storage leaves the MCP connection closed", { timeout: 15_000 }, async (t) => {
  const { mcp, fixture, workbench } = await setup(t);
  const app = await workbench();
  const sent: string[] = [];
  const result = await configureMcpFixture({
    async send(command) {
      sent.push(command.kind);
      assert.equal(command.kind, "mcpStorageUnavailable");
      return { ok: true, state: await app.engine.reportMcpStorageUnavailable(command.workspaceId) };
    },
  }, fixture.appData, app.workspace, mcp.endpoint, {
    available: async () => false,
    seal: async () => assert.fail("unavailable sealer must stay idle"),
    unseal: async () => assert.fail("unavailable sealer must stay idle"),
  }, () => assert.equal(app.engine.snapshot().workspace?.id, app.workspace.id));
  assert.ok(result.ok && result.state.mcpProfile === "secure-storage-unavailable");
  const session = await app.open();
  app.model.planText("Continued without MCP.");
  await app.command({ ...session, action: "send", text: "Verify safe default." });
  assert.equal(await app.lastRun(), "completed");
  assert.deepEqual(app.model.requests[0].tools?.map((tool) => tool.function.name), ["read"]);
  assert.deepEqual(mcp.routes, []);
  assert.ok(!(await readdir(fixture.appData)).includes("mcp-vaults"));
  await saveM04Evidence("contracts", "M0-4.4-secure-storage-unavailable", {
    status: result.state.mcpProfile, mainToEngineCommands: sent, serverRequestCount: mcp.routes.length,
    vaultCreated: false, declaredTools: ["read"],
  });
});

test("M0-4.5 OAuth rejects foreign issuer discovery and invalid callback state", { timeout: 20_000 }, async (t) => {
  const foreign = await startFakeMcp();
  t.after(() => foreign.close());
  const seen = [];
  for (const options of [{ authorizationServer: new URL(foreign.endpoint).origin }, { callbackStateMismatch: true }]) {
    const { mcp, workbench } = await setup(t, options);
    const app = await workbench();
    await assert.rejects(app.configure(), /OAuth sign-in failed/);
    assert.equal(app.engine.snapshot().mcpProfile, "disabled");
    assert.deepEqual(mcp.methods, []);
    assert.equal(mcp.counts().exchanges, 0);
    assert.deepEqual(foreign.routes, []);
    mcp.assertHealthy();
    seen.push(mcp.routes);
  }
  await saveM04Evidence("contracts", "M0-4.5-oauth-boundary", { fixtureRoutes: seen, foreignRouteCount: 0, codeExchanges: 0 });
});
