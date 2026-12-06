import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { mcpFixtureTools } from "../../packages/pi-adapter/controlled-mcp.js";
import { mcpProfileDirectory } from "../../packages/policy/mcp-profile-key.js";
import { startFakeMcp } from "../support/fake-mcp.js";
import { startFakeProvider } from "../support/fake-provider.js";
import { auditMcpVault, saveM04Evidence } from "../support/m04-evidence.js";
import { createFixture } from "../support/pa11.js";

test("M0-4.6 raw Electron seals and reopens the MCP profile with native system storage", {
  timeout: 130_000,
  skip: !["darwin", "win32"].includes(process.platform),
}, async (t) => {
  const fixture = await createFixture();
  const mcp = await startFakeMcp();
  const model = await startFakeProvider();
  t.after(async () => {
    await Promise.all([mcp.close(), model.close()]);
    await fixture.close();
  });
  const launcher = join(fixture.directory, "launcher");
  const userData = join(fixture.appData, "electron-profile");
  const unavailableData = join(fixture.directory, "unavailable-data");
  await Promise.all([mkdir(launcher), mkdir(userData), mkdir(unavailableData)]);
  const main = new URL("./mcp-electron-main.js", import.meta.url).href;
  await Promise.all([
    writeFile(join(launcher, "package.json"), JSON.stringify({ name: "hadis-mcp-platform-probe", main: "start.cjs" })),
    writeFile(join(launcher, "start.cjs"), `void import(${JSON.stringify(main)});\n`),
  ]);
  const electron: string = createRequire(import.meta.url)("electron");
  async function launch(dataDir: string, flags: string[] = [], modelEndpoint = model.endpoint, electronData = userData) {
    const { stdout } = await promisify(execFile)(electron, [...flags, launcher], {
      timeout: 28_000,
      env: {
        ...process.env, ELECTRON_RUN_AS_NODE: "", HADIS_PROBE_DATA: dataDir, HADIS_PROBE_USER_DATA: electronData,
        HADIS_PROBE_WORKSPACE: fixture.workspace, HADIS_PROBE_MODEL: modelEndpoint, HADIS_PROBE_MCP: mcp.endpoint,
      },
    });
    return JSON.parse(stdout);
  }

  const blocked = await launch(unavailableData, ["--use-mock-keychain"]);
  assert.equal(blocked.supported, false);
  assert.equal(blocked.profile, "secure-storage-unavailable");
  assert.equal(blocked.run, null);
  assert.deepEqual(mcp.routes, []);
  assert.ok(!(await readdir(unavailableData)).includes("mcp-vaults"));
  await saveM04Evidence("platform", "M0-4.6-storage-unavailable", { electronMain: blocked, serverRequestCount: 0, vaultCreated: false });

  const launches = [];
  for (const existing of [false, true]) {
    const text = existing ? "MCP_PROFILE_REOPENED" : "MCP_PROFILE_SEALED";
    const tool = model.planTool(mcpFixtureTools[0], { text });
    const launched = await launch(fixture.appData);
    assert.ok(launched.supported, "native system secure storage is unavailable");
    assert.equal(launched.usesMockKeychain, false);
    assert.equal(launched.existingSealedKey, existing);
    assert.equal(launched.profile, "configured");
    assert.equal(launched.run, "completed");
    const response = model.requests.at(-1)?.messages.at(-1);
    assert.equal(response?.role, "tool");
    assert.equal(response?.tool_call_id, tool.id);
    assert.equal(response?.content, text);
    launches.push({ ...launched, modelToolCallId: tool.id, modelToolResult: text });
  }
  model.assertDrained();
  mcp.assertHealthy();
  assert.deepEqual(mcp.counts(), { authorizeCount: 1, exchanges: 1, refreshes: 0, maxRefreshActive: 0, rejected: 0 });
  assert.deepEqual(mcp.calls.map((call) => call.tokenGeneration), [1, 1]);
  await saveM04Evidence("platform", "M0-4.6-system-storage", {
    launches, serviceCounts: mcp.counts(), calls: mcp.calls,
    vault: await auditMcpVault(fixture.appData, mcpProfileDirectory(fixture.appData, fixture.workspace, mcp.endpoint), mcp.secrets, true),
  });

  const secondModel = await startFakeProvider();
  t.after(() => secondModel.close());
  const secondUserData = join(fixture.appData, "second-electron-profile");
  await mkdir(secondUserData);
  mcp.rejectNextTwo();
  const executions = [[model, userData, "FIRST_ENGINE"], [secondModel, secondUserData, "SECOND_ENGINE"]] as const;
  const refreshers = await Promise.all(executions.map(async ([source, data, text]) => {
    const tool = source.planTool(mcpFixtureTools[0], { text });
    const report = await launch(fixture.appData, [], source.endpoint, data);
    assert.equal(report.profile, "configured");
    assert.equal(report.existingSealedKey, true);
    assert.equal(report.run, "completed");
    const response = source.requests.at(-1)?.messages.at(-1);
    assert.equal(response?.tool_call_id, tool.id);
    assert.equal(response?.content, text);
    source.assertDrained();
    return { pid: report.pid, callId: tool.id, result: text };
  }));
  assert.notEqual(refreshers[0].pid, refreshers[1].pid);
  assert.deepEqual(mcp.counts(), { authorizeCount: 1, exchanges: 1, refreshes: 1, maxRefreshActive: 1, rejected: 2 });
  assert.deepEqual(mcp.calls.slice(-2).map((call) => call.tokenGeneration), [2, 2]);
  mcp.assertHealthy();
  await saveM04Evidence("platform", "M0-4.7-cross-process-refresh", {
    refreshers, counts: mcp.counts(), calls: mcp.calls.slice(-2),
    vault: await auditMcpVault(fixture.appData, mcpProfileDirectory(fixture.appData, fixture.workspace, mcp.endpoint), mcp.secrets, true),
  });
});
