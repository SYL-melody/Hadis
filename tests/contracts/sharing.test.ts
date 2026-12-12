import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import test from "node:test";
import { type AgentSession, createReadToolDefinition, SessionManager } from "@earendil-works/pi-coding-agent";
import { radiusUpload, reportGateway, viewerBase } from "../../packages/pi-adapter/share-payload.js";
import { exportPiSession } from "../../packages/pi-adapter/session-export.js";
import { publish, resolveTarget } from "../../packages/runner/share-delivery.js";
import { createFixture } from "../support/pa11.js";
import { shareReceiver } from "../support/share-receiver.js";

test("F38 F39 the locked Pi branch and pi.share metadata reach the Radius receiver intact", async () => {
  const fixture = await createFixture();
  const receiver = await shareReceiver();
  const env = process.env;
  try {
    process.env = { ...env, ...receiver.environment, HADIS_DATA_DIR: fixture.appData };
    const manager = SessionManager.inMemory(fixture.workspace);
    const leaf = manager.appendMessage({ role: "user", content: [
      { type: "text", text: "share" }, { type: "image", data: "aW1hZ2U=", mimeType: "image/png" },
    ], timestamp: 1 });
    manager.appendMessage({ role: "user", content: "private sibling", timestamp: 2 });
    manager.branch(leaf);
    const session = { state: { systemPrompt: "P13_SYNTHETIC", tools: [createReadToolDefinition(fixture.workspace)] },
      sessionManager: manager } as unknown as AgentSession;
    const staged = await exportPiSession({ format: "branch", share: "radius", dataDir: fixture.appData, session, manager });
    assert.equal(staged.contents.attachments, true);
    assert.equal(staged.contents.system, true);
    assert.equal(staged.contents.tools, true);
    assert.equal(staged.contents.branchTips, 1);
    assert.doesNotMatch(staged.snapshot.toString(), /private sibling/);
    const signal = AbortSignal.timeout(5000);
    const target = await resolveTarget("auto", fixture.workspace, signal, async () => false);
    assert.equal(target.endpoint, radiusUpload(receiver.origin));
    const receipt = await publish(target, "auto", fixture.workspace, staged.snapshot, signal, async () => {}, () => {});
    assert.equal(receipt.url, receiver.origin + "/artifact/13");
    assert.deepEqual(receiver.received[0].file, staged.snapshot);
    const json = staged.snapshot.toString().trim().split("\n").map(line => JSON.parse(line));
    assert.equal(json.at(-1).customType, "pi.share");
    assert.equal(json.at(-1).data.tools[0].name, "read");
    assert.equal(json.at(-1).data.systemPrompt, "P13_SYNTHETIC");
    assert.equal(json.at(-1).parentId, leaf);
    assert.equal(receiver.received[0].auth, true);
  } finally { process.env = env; await receiver.close(); await fixture.close(); }
});

test("P-A09 transport refuses revoked grants and replacement destinations at dispatch", async () => {
  const receiver = await shareReceiver();
  const env = process.env;
  try {
    process.env = { ...env, ...receiver.environment, HADIS_DATA_DIR: dirname(receiver.account) };
    const signal = AbortSignal.timeout(5000);
    const target = await resolveTarget("radius", ".", signal, async () => false);
    assert.equal(reportGateway(), receiver.origin);
    assert.equal(new URL(radiusUpload()).origin, "https://radius.pi.dev");
    assert.equal(viewerBase(), "https://viewer.invalid/pi");
    process.env.PI_SHARE_VIEWER_URL = "javascript:void(0)";
    assert.throws(viewerBase);
    process.env.PI_RADIUS_GATEWAY = "http://example.invalid";
    assert.throws(reportGateway);
    const bytes = Buffer.from("P13");
    let dispatched = false;
    const send = () => { dispatched = true; };
    await assert.rejects(publish(target, "radius", ".", bytes, AbortSignal.abort(), async () => {}, send));
    await assert.rejects(publish({ ...target, endpoint: receiver.origin + "/other" }, "radius", ".", bytes, signal, async () => {}, send));
    await assert.rejects(publish(target, "radius", ".", bytes, signal, async () => { process.env.HADIS_TEST_RADIUS = "0"; }, send));
    assert.equal(dispatched, false);
    assert.equal(receiver.received.length, 0);
    process.env.HADIS_TEST_SHARE_URL = "https://external.invalid";
    await assert.rejects(resolveTarget("radius", ".", signal, async () => true));
  } finally { process.env = env; await receiver.close(); }
});


test("F40 locked Pi ZIP helper preserves only approved report files", async () => {
  const fixture = await createFixture();
  try {
    const { reportZip } = await import("../../packages/pi-adapter/share-payload.js");
    const bytes = await reportZip(fixture.appData, [{ name: "report.json", data: "{}" }]);
    assert.equal(bytes.readUInt32LE(0), 0x04034b50);
    assert.equal(bytes.readUInt16LE(bytes.length - 12), 1);
    assert.ok(bytes.includes("report.json"));
    assert.ok(!bytes.includes("session.jsonl"));
    await assert.rejects(readFile(join(fixture.appData, "report.zip")), { code: "ENOENT" });
  } finally { await fixture.close(); }
});
