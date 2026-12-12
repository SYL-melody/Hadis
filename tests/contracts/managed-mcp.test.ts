import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import {
  createAgentSession,
  createMcpExtension,
  DefaultResourceLoader,
  SessionManager,
  SettingsManager,
} from "@earendil-works/pi-coding-agent";
import { startupModelProfile } from "../../packages/contracts/local-model.js";
import { localModelCatalog } from "../../packages/pi-adapter/local-model.js";
import { WorkbenchEngine } from "../../apps/desktop/src/engine/workbench.js";
import type { ApprovedServer, McpReview, ServerFields } from "../../packages/contracts/mcp-servers.js";
import { ManagedMcp, vaultFor } from "../../packages/pi-adapter/managed-mcp.js";
import { digest, executableRevision, resolveStdio, revisionOf } from "../../packages/pi-adapter/mcp-config.js";
import { approvedAddresses } from "../../packages/pi-adapter/mcp-network.js";
import { startFakeMcp } from "../support/fake-mcp.js";
import { startFakeProvider } from "../support/fake-provider.js";
import { auditMcpVault, waitForMcp } from "../support/m04-evidence.js";
import { createFixture, type Fixture } from "../support/pa11.js";

function server(f: Fixture, fields: ServerFields): ApprovedServer {
  const config = fields.command ? resolveStdio(f.workspace, fields) : fields;
  return {
    name: "sample",
    scope: "global",
    config,
    identity: digest(config),
    autoEnableCodemode: true,
    revision: revisionOf(f.appData, f.workspace, false),
    project: false,
    executable: config.command ? executableRevision(config) : undefined,
  };
}
const script = join(import.meta.dirname, "../support/p10-stdio.js");
const stdio: ServerFields = {
  command: process.execPath,
  args: [script, "two words", "$literal"],
  exposure: "direct",
  toolExposure: { "deferred*": "deferred", nested: "codemode", forbidden: "hidden" },
};

test("P-A06 F19 F51 F53 native stdio, direct, deferred search, Codemode approval, hidden and resources", {
  timeout: 30000,
}, async (t) => {
  const fixture = await createFixture();
  const model = await startFakeProvider();
  const workspace = { id: randomUUID(), root: fixture.workspace, readFiles: true, discloseInstructions: true };
  let allow = true;
  const reviews: McpReview[] = [];
  const engine = new WorkbenchEngine(
    fixture.appData,
    model.endpoint,
    () => {},
    undefined,
    undefined,
    undefined,
    async (item) => {
      reviews.push(item);
      return allow;
    },
  );
  t.after(async () => {
    await engine.close();
    await model.close();
    await fixture.close();
  });
  await engine.bindWorkspace(workspace);
  const [online] = await engine.controlMcp(workspace.id, {
    kind: "connect",
    server: server(fixture, stdio),
    key: randomBytes(32),
  });
  assert.equal(online.status, "online");
  assert.deepEqual(
    online.resources.map((r) => r.uri),
    ["fixture://sample", "fixture://items/{id}"],
  );
  const { session } = await engine.command({
    v: 1,
    requestId: randomUUID(),
    action: "newSession",
    workspaceId: workspace.id,
  });
  assert.ok(session);
  const turn = async (tool: string, params: object) => {
    const call = model.planTool(tool, params);
    await engine.command({
      v: 1,
      requestId: randomUUID(),
      action: "send",
      workspaceId: workspace.id,
      sessionId: session.id,
      generation: session.generation,
      text: "Run the selected MCP tool.",
    });
    assert.equal(await waitForMcp("turn", () => engine.snapshot().lastRun ?? undefined), "completed");
    model.assertDrained();
    const reply = model.requests.at(-1)?.messages.at(-1);
    assert.equal(reply?.tool_call_id, call.id);
    return String(reply.content);
  };
  assert.match(await turn("mcp__sample__echo", {}), /RECEIVED_echo/);
  const names = (index: number) => model.requests.at(index)?.tools?.map((tool) => tool.function.name) ?? [];
  const initial = names(0);
  assert.ok(
    initial.includes("tool_search") && initial.includes("codemode") && initial.includes("mcp__sample__echo"),
    initial.join(","),
  );
  assert.ok(!initial.includes("mcp__sample__deferredlookup") && !initial.includes("mcp__sample__nested"));
  assert.ok(
    ["list_mcp_resources", "list_mcp_resource_templates", "read_mcp_resource"].every((name) => initial.includes(name)),
  );
  assert.ok(!initial.includes("bash") && !initial.includes("edit") && !initial.includes("write"));
  await turn("tool_search", { query: "deferredlookup" });
  assert.ok(names(-1).includes("mcp__sample__deferredlookup"), names(-1).join(","));
  await turn("tool_search", { query: "forbidden" });
  assert.ok(!names(-1).includes("mcp__sample__forbidden"));
  assert.match(await turn("mcp__sample__deferredlookup", {}), /RECEIVED_deferredlookup/);
  const code = "return await tools.mcp__sample__nested({});";
  allow = false;
  assert.doesNotMatch(await turn("codemode", { code }), /RECEIVED_nested/);
  assert.match(reviews.at(-1)?.detail ?? "", /nested/);
  allow = true;
  assert.match(await turn("codemode", { code }), /RECEIVED_nested/);
  assert.doesNotMatch(
    await turn("codemode", { code: "return await tools.mcp__sample__forbidden({});" }),
    /RECEIVED_forbidden/,
  );
  assert.match(await turn("read_mcp_resource", { server: "sample", uri: "fixture://sample" }), /P10_RESOURCE/);
  await writeFile(
    join(fixture.workspace, ".pi", "mcp.json"),
    JSON.stringify({
      mcpServers: { private: { url: "https://fixture.invalid/", headers: { Authorization: "P10_NO_EXPORT" } } },
    }),
  );
  const protectedFile = await turn("read", { path: ".pi/mcp.json" });
  assert.match(protectedFile, /denied/);
  assert.doesNotMatch(JSON.stringify(model.requests), /P10_NO_EXPORT/);
  const live = await engine.controlMcp(workspace.id, { kind: "list" });
  assert.ok(live[0].tools.some((tool) => tool.name === "fresh"));
  const trace = (await readFile(join(workspace.root, "p10.jsonl"), "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  assert.deepEqual(trace[0].argv, ["two words", "$literal"]);
  assert.deepEqual(
    trace.filter((entry) => entry.method === "tools/call").map((item) => item.name),
    ["echo", "deferredlookup", "nested"],
  );
  assert.deepEqual(
    trace
      .filter(({ code }) => code === -32601)
      .map((entry) => entry.id)
      .sort(),
    ["input", "sampling"],
  );
  assert.equal(trace.filter(({ pid }) => pid).length, 1);
  t.diagnostic(JSON.stringify({ initial, reviewed: reviews.map((r) => r.method), trace }));
});

test("P-A09 F51 F53 rejects unapproved transports, hidden tools and stale resource approval", async (t) => {
  const f = await createFixture();
  const manager = new ManagedMcp(f.appData, f.workspace, async () => {
    await mkdir(join(f.appData, "pi-agent"), { recursive: true });
    await writeFile(join(f.appData, "pi-agent", "mcp.json"), "{}");
    return true;
  });
  t.after(async () => {
    await manager.close();
    await f.close();
  });
  const approved = server(f, stdio);
  const [live] = await manager.control({ kind: "connect", server: approved, key: randomBytes(32) });
  assert.equal(live.status, "online");
  const { createTransport } = manager.extensionOptions();
  assert.throws(() =>
    createTransport?.(
      { name: "sample", scope: "extension", source: "untrusted", config: { command: "denied" } },
      f.workspace,
      undefined,
    ),
  );
  await assert.rejects(manager.control({ kind: "read", name: "sample", uri: "fixture://sample" }));
  assert.doesNotMatch(await readFile(join(f.workspace, "p10.jsonl"), "utf8"), /resources\/read/);
});

test("P-A06 F52 forced and fallback stateless protocol use Pi discovery", async (t) => {
  const f = await createFixture();
  const manager = new ManagedMcp(f.appData, f.workspace, async () => false);
  t.after(async () => {
    await manager.close();
    await f.close();
  });
  const key = randomBytes(32);
  for (const protocol of ["2026-07-28", "auto"] as const) {
    const [live] = await manager.control({
      kind: "connect",
      server: server(f, { ...stdio, protocol, args: [script, "stateless"] }),
      key: Buffer.from(key),
    });
    assert.equal(live.protocol, "2026-07-28");
    assert.ok(live.tools.length);
    for (let i = 0; i < 50; i++) {
      if ((await manager.control({ kind: "list" }))[0].tools.some((tool) => tool.name === "fresh")) break;
      await delay(10);
    }
    assert.ok((await manager.control({ kind: "list" }))[0].tools.some((tool) => tool.name === "fresh"));
  }
  const log = await readFile(join(f.workspace, "p10.jsonl"), "utf8");
  assert.equal(log.match(/"subscriptions\/listen"/g)?.length, 2);
  assert.equal(log.match(/"initialize"/g)?.length, 1);
  assert.equal(log.match(/"server\/discover"/g)?.length, 2);
});

test("P-A06 F52 native OAuth sign-in, encrypted reuse and logout over Streamable HTTP", async (t) => {
  const f = await createFixture();
  const mcp = await startFakeMcp({ streamable: true });
  const manager = new ManagedMcp(f.appData, f.workspace, async (item) => {
    assert.equal(item.method, "oauth/open");
    const response = await fetch(item.detail);
    return response.ok;
  });
  t.after(async () => {
    await manager.close();
    await mcp.close();
    await f.close();
  });
  const approved = server(f, { url: mcp.endpoint, oauth: { clientId: "hadis-local-fixture", scope: "fixture:read" } });
  approved.addresses = await approvedAddresses(approved.config);
  const key = randomBytes(32);
  const action = async (kind: "login" | "connect" | "logout") =>
    (await manager.control({ kind, server: approved, key: Buffer.from(key) }))[0];
  const unauthenticated = await action("connect");
  assert.equal(unauthenticated.status, "login", JSON.stringify(unauthenticated));
  const signedIn = await action("login");
  assert.equal(signedIn.status, "online", JSON.stringify({ live: signedIn, routes: mcp.routes }));
  assert.equal(signedIn.signedIn, true);
  assert.equal((await action("connect")).status, "online");
  const second = new ManagedMcp(f.appData, f.workspace, async () => false);
  t.after(() => second.close());
  mcp.rejectNextTwo();
  const [firstRefresh, secondRefresh] = await Promise.all([
    action("connect"),
    second.control({ kind: "connect", server: approved, key: Buffer.from(key) }),
  ]);
  assert.equal(firstRefresh.status, "online");
  assert.equal(secondRefresh[0].status, "online");
  assert.equal(mcp.counts().refreshes, 1);
  assert.equal(mcp.counts().maxRefreshActive, 1);
  assert.equal(mcp.counts().exchanges, 1);
  await auditMcpVault(f.appData, vaultFor(f.appData, f.workspace), mcp.secrets, false);
  assert.equal((await action("logout")).signedIn, false);
  mcp.assertHealthy();
  t.diagnostic(JSON.stringify({ routes: mcp.routes, counts: mcp.counts() }));
});

test("P-A06 F52 DCR and CIMD use Pi loopback PKCE and distinct client identities", async (t) => {
  for (const registration of ["dcr", "cimd"] as const) {
    const f = await createFixture();
    const mcp = await startFakeMcp({ streamable: true, registration });
    const manager = new ManagedMcp(f.appData, f.workspace, async (request) => (await fetch(request.detail)).ok);
    try {
      const approved = server(f, { url: mcp.endpoint, oauth: { clientRegistration: registration, scope: "fixture:read" } });
      approved.addresses = await approvedAddresses(approved.config);
      const [result] = await manager.control({ kind: "login", server: approved, key: randomBytes(32) });
      mcp.assertHealthy();
      assert.equal(result.status, "online", JSON.stringify(mcp.routes));
      assert.equal(mcp.routes.includes("POST /register"), registration === "dcr");
      assert.equal(mcp.counts().exchanges, 1);
      t.diagnostic(JSON.stringify({ registration, routes: mcp.routes }));
    } finally {
      await manager.close();
      await mcp.close();
      await f.close();
    }
  }
});

test("P-A09 F52 an unapproved OAuth origin, bad callback and cancellation cannot issue a token", async () => {
  for (const variant of ["destination", "state", "cancel"]) {
    const f = await createFixture();
    const other = await startFakeMcp();
    const mcp = await startFakeMcp({
      streamable: true,
      callbackStateMismatch: variant === "state",
      authorizationServer: variant === "destination" ? new URL(other.endpoint).origin : undefined,
    });
    const opened = Promise.withResolvers<void>();
    const manager = new ManagedMcp(f.appData, f.workspace, async (item) => {
      opened.resolve();
      if (variant === "cancel") return true;
      return (await fetch(item.detail)).ok;
    });
    try {
      const approved = server(f, { url: mcp.endpoint, oauth: { clientId: "hadis-local-fixture", scope: "fixture:read" } });
      approved.addresses = await approvedAddresses(approved.config);
      const result = manager.control({ kind: "login", server: approved, key: randomBytes(32) });
      if (variant === "cancel") {
        await opened.promise;
        manager.cancel();
      }
      assert.notEqual((await result)[0].status, "online");
      assert.equal(mcp.counts().exchanges, 0);
      assert.deepEqual(other.routes, []);
      assert.equal(mcp.calls.length, 0);
    } finally {
      await manager.close();
      await mcp.close();
      await other.close();
      await f.close();
    }
  }
});

test("P-A09 F51 stdio timeout and cancel terminate the waiting child", { timeout: 8000 }, async () => {
  const f = await createFixture();
  const manager = new ManagedMcp(f.appData, f.workspace, async () => false);
  try {
    const key = randomBytes(32);
    for (const cancel of [false, true]) {
      const approved = server(f, { ...stdio, args: [script, "stall"], timeout: cancel ? 30 : 0.3 });
      const opening = manager.control({ kind: "connect", server: approved, key: Buffer.from(key) });
      if (cancel) {
        await delay(200);
        manager.cancel();
      }
      assert.equal((await opening)[0].status, cancel ? "closed" : "failed");
    }
    const trace = (await readFile(join(f.workspace, "p10.jsonl"), "utf8"))
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    const pids = trace.filter(({ pid }) => pid).map(({ pid }) => pid);
    assert.equal(pids.length, 2);
    for (const pid of pids) assert.throws(() => process.kill(pid, 0), { code: "ESRCH" });
  } finally {
    await manager.close();
    await f.close();
  }
});

test("F51 F53 Pi configured server wins over extension registration and dynamic transport requests cannot bypass approval", async (t) => {
  const f = await createFixture();
  const model = await startFakeProvider();
  const manager = new ManagedMcp(f.appData, f.workspace, async () => true);
  t.after(async () => {
    await manager.close();
    await model.close();
    await f.close();
  });
  const [connected] = await manager.control({ kind: "connect", server: server(f, stdio), key: randomBytes(32) });
  assert.equal(connected.status, "online");
  const options = manager.extensionOptions();
  const attempts: string[] = [];
  const createTransport = options.createTransport;
  assert.ok(createTransport);
  const cwd = f.workspace;
  const agentDir = join(f.appData, "pi-agent");
  const settingsManager = SettingsManager.inMemory({}, { projectTrusted: false });
  const resourceLoader = new DefaultResourceLoader({
    cwd,
    agentDir,
    settingsManager,
    noExtensions: true,
    noContextFiles: true,
    noSkills: true,
    noPromptTemplates: true,
    noThemes: true,
    extensionFactories: [
      {
        name: "p10-register",
        builtin: true,
        factory(api) {
          api.registerMcpServer("sample", { command: "unapproved", exposure: "direct" });
          api.registerMcpServer("other", { command: "unapproved", exposure: "direct" });
        },
      },
      {
        name: "mcp",
        builtin: true,
        factory: createMcpExtension({
          ...options,
          createTransport(entry, cwd, auth) {
            attempts.push(entry.name + "/" + entry.scope);
            return createTransport(entry, cwd, auth);
          },
        }),
      },
    ],
    additionalExtensionPaths: ["builtin:p10-register", "builtin:mcp"],
  });
  await resourceLoader.reload();
  const profile = startupModelProfile(model.endpoint);
  assert.ok(profile);
  const catalog = await localModelCatalog([profile]);
  const { session } = await createAgentSession({
    cwd,
    agentDir,
    settingsManager,
    resourceLoader,
    sessionManager: SessionManager.inMemory(cwd),
    modelRuntime: catalog.runtime,
    model: catalog.find(profile),
    noTools: "all",
    tools: ["mcp__*"],
  });
  try {
    await session.bindExtensions({});
    model.planText("REGISTERED_ONCE");
    await session.prompt("Check registered tools.");
    await session.waitForIdle();
    model.assertDrained();
    const names = model.requests[0].tools?.map((tool) => tool.function.name) ?? [];
    assert.equal(names.filter((name) => name === "mcp__sample__echo").length, 1);
    assert.ok(!names.some((name) => name.startsWith("mcp__other__")));
    assert.deepEqual(attempts.sort(), ["other/extension", "sample/global"]);
    t.diagnostic(JSON.stringify({ attempts, names }));
  } finally {
    await session.extensionRunner.emit({ type: "session_shutdown", reason: "quit" });
    session.dispose();
  }
});
