// Supplemental M3 audit against an already built candidate. No workbench sessions or platform credentials.
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import {
  createAgentSession,
  DefaultResourceLoader,
  SettingsManager,
  SessionManager,
} from "@earendil-works/pi-coding-agent";
const { createFixture } = await import(resolve("dist/tests/support/pa11.js"));
const { startFakeProvider } = await import(resolve("dist/tests/support/fake-provider.js"));
const { localModelCatalog } = await import(resolve("dist/packages/pi-adapter/local-model.js"));
const { startupModelProfile } = await import(resolve("dist/packages/contracts/local-model.js"));
const sdk = import.meta.resolve("@earendil-works/pi-coding-agent");
const { resolveProjectTrusted } = await import(new URL("core/project-trust.js", sdk));
const { CacheWarmer } = await import(new URL("core/cache-warmer.js", sdk));
const [input, dest] = process.argv.slice(2);
assert.ok(input && dest, "Pass the contract evidence directory and a new output file.");
const rpc = JSON.parse(await readFile(join(input, "rpc.json"), "utf8"));
const hooks = Array.from(
  (await readFile(new URL("core/extensions/types.d.ts", sdk), "utf8")).matchAll(/on\(event: "(\w+)"/g),
  (match) => match[1],
);
assert.equal(hooks.length, 41);
assert.deepEqual(rpc.lifecycle.hooks, hooks);
assert.equal(rpc.exit, 0);
assert.equal(new Set(rpc.calls.map((item) => item.command)).size, 33);
assert.ok(rpc.lifecycle.actual.includes("REGISTERED"));
const fixture = await createFixture();
const provider = await startFakeProvider();
const observed = [];
let api, session, warmer;
try {
  const cwd = fixture.workspace;
  const agentDir = join(fixture.appData, "test-sdk");
  await mkdir(agentDir);
  await writeFile(join(cwd, ".pi", "settings.json"), '{"defaultTools":["read"]}');
  const settingsManager = SettingsManager.inMemory(
    { cacheWarming: "off", retry: { enabled: false }, compaction: { enabled: false } },
    { projectTrusted: false },
  );
  const loader = new DefaultResourceLoader({
    cwd,
    agentDir,
    settingsManager,
    noContextFiles: true,
    noThemes: true,
    noSkills: true,
    noPromptTemplates: true,
    noExtensions: true,
    extensionFactories: [
      {
        name: "p14-record",
        builtin: true,
        factory(pi) {
          api = pi;
          for (const name of rpc.lifecycle.hooks)
            pi.on(name, () => {
              observed.push(name);
              if (name === "project_trust") return { trusted: "no", remember: false };
              if (name === "cache_warming_decision") return { action: "stop" };
            });
          pi.registerTool({
            name: "pulse",
            label: "Pulse",
            description: "Synthetic status",
            parameters: { type: "object", properties: {} },
            async execute(_id, _args, _signal, update) {
              update({ content: [{ type: "text", text: "IN_PROGRESS" }], details: {} });
              return { content: [{ type: "text", text: "PULSE_COMPLETE" }], details: {} };
            },
          });
          pi.registerCommand("fixture-dialog", {
            handler: async (_, ctx) => {
              await ctx.ui.confirm("Fixture", "Reject this prompt.");
            },
          });
        },
      },
    ],
    additionalExtensionPaths: ["builtin:p14-record"],
  });
  await loader.reload();
  const trusted = await resolveProjectTrusted({
    cwd,
    extensionsResult: loader.getExtensions(),
    trustStore: {
      get() {
        return null;
      },
    },
    projectTrustContext: { hasUI: false },
  });
  assert.equal(trusted, false);
  const first = startupModelProfile(provider.endpoint);
  const second = { ...first, provider: `hadis-local-${"1".repeat(32)}`, modelId: "test-reasoner", reasoning: true };
  const catalog = await localModelCatalog([first, second]);
  const manager = SessionManager.inMemory(cwd);
  ({ session } = await createAgentSession({
    cwd,
    agentDir,
    settingsManager,
    sessionManager: manager,
    modelRuntime: catalog.runtime,
    resourceLoader: loader,
    model: catalog.find(first),
    tools: ["pulse"],
    noTools: "all",
  }));
  const notices = [];
  await session.bindExtensions({
    mode: "rpc",
    uiContext: { confirm: async () => false, notify: () => {} },
    onError: (e) => notices.push(e.event),
  });
  api.registerMcpServer("no-connect", { url: "http://127.0.0.1:1/mcp" });
  api.unregisterMcpServer("no-connect");
  await session.prompt("/fixture-dialog");
  await session.setModel(catalog.find(second));
  session.setThinkingLevel("high");
  session.setThinkingLevel("off");
  await session.setModel(catalog.find(first));
  const call = provider.planTool("pulse", {}, "RECORDED");
  await session.prompt("progress");
  await session.waitForIdle();
  const end = provider.requests.at(-1).messages.at(-1);
  assert.equal(end.tool_call_id, call.id);
  assert.match(JSON.stringify(end), /PULSE_COMPLETE/);
  const target = manager.getBranch().find((e) => e.type === "message" && e.message.role === "user");
  assert.ok(target);
  const moved = await session.navigateTree(target.id, { summarize: false });
  assert.equal(moved.cancelled, false);
  warmer = new CacheWarmer(
    catalog.runtime,
    manager,
    () => "idle",
    (event) => session.extensionRunner.emitCacheWarmingDecision(event),
  );
  warmer.start(
    {
      model: { ...catalog.find(first), promptCache: { short: 10.05 } },
      context: { messages: [] },
      options: { cacheRetention: "short" },
    },
    () => true,
  );
  for (let i = 0; i < 100 && !observed.includes("cache_warming_decision"); i++) await delay(20);
  assert.equal(provider.requests.length, 2);
  provider.assertDrained();
  const all = new Set([...rpc.lifecycle.actual, ...observed]);
  const missing = rpc.lifecycle.hooks.filter((name) => !all.has(name));
  assert.deepEqual(notices, []);
  const result = {
    platform: process.platform,
    arch: process.arch,
    trusted,
    observed: [...new Set(observed)],
    messages: provider.requests.length,
    call: call.id,
    resultId: end.tool_call_id,
    notices,
    missed: missing,
    combined: rpc.lifecycle.hooks.length - missing.length,
  };
  console.log(JSON.stringify(result));
  await writeFile(dest, JSON.stringify(result, null, 2), { flag: "wx" });
  assert.deepEqual(missing, []);
} finally {
  warmer?.cancel();
  session?.dispose();
  await provider.close();
  await fixture.close();
}
