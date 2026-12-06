import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { constants, existsSync } from "node:fs";
import { access } from "node:fs/promises";
import { join } from "node:path";
import { app } from "electron";
import { EngineClient } from "../../apps/desktop/src/main/engine-client.js";
import { configureMcpFixture } from "../../apps/desktop/src/main/mcp-fixture.js";
import { systemMcpKeySealer } from "../../apps/desktop/src/main/mcp-platform-storage.js";
import type { DesktopAction } from "../../packages/contracts/desktop.js";
import { mcpProfileDirectory, SEALED_KEY_FILE } from "../../packages/policy/mcp-profile-key.js";
import { waitForMcp } from "../support/m04-evidence.js";

const { HADIS_PROBE_DATA: dataDir, HADIS_PROBE_USER_DATA: userData, HADIS_PROBE_WORKSPACE: root,
  HADIS_PROBE_MODEL: model, HADIS_PROBE_MCP: endpoint } = process.env;
if (!dataDir || !userData || !root || !model || !endpoint) throw new Error("Missing local MCP platform probe inputs.");
app.setName("Hadis MCP Platform Probe");
app.setPath("userData", userData);

async function run() {
  await app.whenReady();
  const sealer = systemMcpKeySealer();
  const supported = await sealer.available();
  const workspace = { id: randomUUID(), root: root as string, readFiles: false, discloseInstructions: false };
  const profile = mcpProfileDirectory(dataDir as string, workspace.root, endpoint as string);
  const existingSealedKey = existsSync(join(profile, SEALED_KEY_FILE));
  const engine = new EngineClient(dataDir as string, model as string, () => {}, async () => false, endpoint);
  try {
    const bound = await engine.send({ kind: "bindWorkspace", grant: workspace });
    assert.ok(bound.ok, bound.ok ? undefined : bound.error);
    const configured = await configureMcpFixture(engine, dataDir as string, workspace, endpoint as string, sealer,
      () => assert.equal(engine.state.workspace?.id, workspace.id));
    if (!configured.ok) throw new Error(configured.error);
    if (configured.state.mcpProfile === "configured") {
      await access(join(profile, SEALED_KEY_FILE), constants.R_OK);
      async function command(action: DesktopAction) {
        const reply = await engine.send({ kind: "command", command: { ...action, v: 1, requestId: randomUUID() } });
        if (!reply.ok) throw new Error(reply.error);
        return reply.state;
      }
      const opened = await command({ action: "newSession", workspaceId: workspace.id });
      assert.ok(opened.session);
      await command({ action: "send", workspaceId: workspace.id, sessionId: opened.session.id, generation: opened.session.generation,
        text: "Verify the local MCP tool using system-secured credentials." });
      assert.equal(await waitForMcp("the platform probe turn", () => engine.state.lastRun ?? undefined), "completed", engine.state.error ?? undefined);
    }
    return {
      pid: process.pid, supported, existingSealedKey, profile: configured.state.mcpProfile, electron: process.versions.electron,
      runtimeNode: process.versions.node, backend: process.platform === "darwin" ? "Keychain" : "DPAPI",
      usesMockKeychain: app.commandLine.hasSwitch("use-mock-keychain"), run: engine.state.lastRun,
    };
  } finally {
    await engine.close();
  }
}

void run().then((report) => {
  process.stdout.write(`${JSON.stringify(report)}\n`, () => app.exit(0));
}, (error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : "MCP platform probe failed"}\n`, () => app.exit(1));
});
