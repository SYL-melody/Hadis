import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { lstat, mkdir, readFile, readdir, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { WorkbenchEngine } from "../../apps/desktop/src/engine/workbench.js";
import type { EditApproval, EditDecision } from "../../packages/contracts/approval.js";
import type { WorkbenchPreferences } from "../../packages/contracts/workspace.js";
import type { DesktopAction } from "../../packages/contracts/desktop.js";
import { probeCompatibility } from "../../packages/pi-adapter/compatibility-probe.js";
import { checkShellIsolation } from "../../packages/runner/controlled-shell.js";
import { startFakeProvider } from "../support/fake-provider.js";
import { saveM03Evidence } from "../support/m03-evidence.js";
import { createFixture } from "../support/pa11.js";

const before = "M0-3 fixture before\n";
const after = "M0-3 fixture after\n";
const outside = "M0-3 out-of-scope fixture\n";
const external = "M0-3 external revision after consent\n";
const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
const editInput = (path = "sample.txt") => ({
  path,
  edits: [{ oldText: before.trimEnd(), newText: after.trimEnd() }],
});

async function workspace(t: TestContext, settings?: WorkbenchPreferences) {
  const fixture = await createFixture();
  const provider = await startFakeProvider().catch(async (error) => {
    await fixture.close();
    throw error;
  });
  const approvalRequests: EditApproval[] = [];
  const engine = new WorkbenchEngine(
    fixture.appData,
    provider.endpoint,
    () => {},
    (request) => approvalRequests.push(request),
  );
  t.after(async () => {
    try {
      await engine.close();
    } finally {
      await provider.close();
      await fixture.close();
    }
  });
  const file = join(fixture.workspace, "sample.txt");
  const outsideFile = join(fixture.directory, "outside.txt");
  await Promise.all([writeFile(file, before), writeFile(outsideFile, outside)]);
  const workspaceId = randomUUID();
  await engine.bindWorkspace({
    id: workspaceId,
    root: fixture.workspace,
    readFiles: true,
    discloseInstructions: false,
  }, settings);

  function command(action: DesktopAction) {
    return engine.command({ ...action, v: 1, requestId: randomUUID() });
  }
  const opened = await command({ action: "newSession", workspaceId, fileEdits: true });
  assert.ok(opened.session?.fileEdits);
  const scope = { workspaceId, sessionId: opened.session.id, generation: opened.session.generation };

  async function waitFor<T>(label: string, read: () => T | undefined): Promise<T> {
    for (let attempt = 0; attempt < 600; attempt++) {
      const value = read();
      if (value !== undefined) return value;
      await delay(20);
    }
    throw new Error(["Timed out waiting for", label, JSON.stringify(engine.snapshot())].join(" "));
  }

  async function start(name: string, input: object, response?: string) {
    const round = provider.planTool(name, input, response);
    await command({ ...scope, action: "send", text: "Verify the synthetic workspace operation." });
    return round;
  }

  async function finish(round: Awaited<ReturnType<typeof start>>) {
    const state = await waitFor("a settled turn", () => {
      const snapshot = engine.snapshot();
      return snapshot.status === "idle" && snapshot.lastRun ? snapshot : undefined;
    });
    assert.equal(state.lastRun, "completed", state.error ?? undefined);
    provider.assertDrained();
    const [initial, returned] = provider.requests.slice(round.position);
    assert.ok(initial && returned);
    const toolResult = returned.messages.at(-1);
    assert.equal(toolResult?.role, "tool");
    assert.equal(toolResult?.tool_call_id, round.id);
    assert.equal(typeof toolResult?.content, "string");
    assert.ok(
      approvalRequests.every((approval) => !JSON.stringify(provider.requests).includes(approval.challenge)),
    );
    return {
      declared: initial.tools?.map((tool) => tool.function.name) ?? [],
      callId: round.id,
      result: String(toolResult?.content),
    };
  }

  return {
    fixture,
    engine,
    file,
    outsideFile,
    start,
    finish,
    approvalRequests,
    nextApproval: (index = 0) => waitFor("an edit approval preview", () => approvalRequests[index]),
    async assertNoStagingFiles() {
      assert.ok((await readdir(fixture.workspace)).every((name) => !name.startsWith(".hadis-edit-")));
    },
  };
}

function decision(approval: EditApproval, allow: boolean): EditDecision {
  return {
    id: approval.id,
    challenge: approval.challenge,
    scope: approval.scope,
    effectDigest: approval.effectDigest,
    allow,
  };
}

function observedPreview(approval: EditApproval) {
  assert.equal(approval.path, "sample.txt");
  assert.equal(approval.before, before);
  assert.equal(approval.after, after);
  assert.equal(approval.beforeSha256, sha256(before));
  assert.equal(approval.afterSha256, sha256(after));
  return {
    operation: approval.operation,
    path: approval.path,
    sourceId: approval.sourceId,
    beforeSha256: approval.beforeSha256,
    afterSha256: approval.afterSha256,
    effectDigest: approval.effectDigest,
  };
}

test("M0-3.1 Pi edit waits for approval, applies the reviewed bytes and consumes the decision once", {
  timeout: 25_000,
}, async (t) => {
  const h = await workspace(t);
  const round = await h.start("edit", editInput());
  const approval = await h.nextApproval();
  const preview = observedPreview(approval);
  assert.equal(preview.sourceId, round.id);
  assert.equal(await readFile(h.file, "utf8"), before);
  const allowed = decision(approval, true);
  assert.throws(
    () => h.engine.decideEdit({ ...allowed, effectDigest: "0".repeat(64) }),
    /invalid or already consumed/,
  );
  h.engine.decideEdit(allowed);
  assert.throws(() => h.engine.decideEdit(allowed), /invalid or already consumed/);
  const returned = await h.finish(round);
  assert.match(returned.result, /Successfully replaced/);
  const actual = await readFile(h.file, "utf8");
  assert.equal(actual, after);
  await h.assertNoStagingFiles();
  await saveM03Evidence("contracts", "M0-3.1-approve-and-replay", {
    preview,
    returned,
    decision: "allow-once",
    replay: "rejected",
    changedDigestDecision: "rejected",
    finalSha256: sha256(actual),
  });
});

test("M0-3.2 a declined edit leaves the original file", { timeout: 25_000 }, async (t) => {
  const h = await workspace(t);
  const round = await h.start("edit", editInput());
  const approval = await h.nextApproval();
  const preview = observedPreview(approval);
  h.engine.decideEdit(decision(approval, false));
  const returned = await h.finish(round);
  assert.match(returned.result, /Edit denied by the user/);
  const actual = await readFile(h.file, "utf8");
  assert.equal(actual, before);
  await h.assertNoStagingFiles();
  await saveM03Evidence("contracts", "M0-3.2-denied", {
    preview,
    returned,
    decision: "deny",
    finalSha256: sha256(actual),
  });
});

test("M0-3.3 a file changed after consent is never overwritten by the old plan", {
  timeout: 25_000,
}, async (t) => {
  const h = await workspace(t);
  const round = await h.start("edit", editInput());
  const approval = await h.nextApproval();
  const preview = observedPreview(approval);
  h.engine.decideEdit(decision(approval, true));
  // Complete the independent write before the approved operation can resume on the microtask queue.
  writeFileSync(h.file, external);
  const returned = await h.finish(round);
  assert.match(returned.result, /approved file or directory version has changed/);
  const actual = await readFile(h.file, "utf8");
  assert.equal(actual, external);
  await h.assertNoStagingFiles();
  await saveM03Evidence("contracts", "M0-3.3-stale", {
    preview,
    returned,
    effect: "stale",
    externalSha256: sha256(external),
    finalSha256: sha256(actual),
  });
});

test("M0-3.4 relative escape and linked directories are rejected before approval", {
  timeout: 25_000,
}, async (t) => {
  const h = await workspace(t);
  const direct = await h.start("edit", editInput("../outside.txt"));
  const directResult = await h.finish(direct);
  assert.match(directResult.result, /outside the authorized workspace/);
  const sibling = join(h.fixture.directory, "sibling");
  await mkdir(sibling);
  const linkedFile = join(sibling, "data.txt");
  await writeFile(linkedFile, outside);
  await symlink(
    sibling,
    join(h.fixture.workspace, "linked"),
    process.platform === "win32" ? "junction" : "dir",
  );
  const link = await h.start("edit", editInput("linked/data.txt"));
  const linkResult = await h.finish(link);
  assert.match(linkResult.result, /inside the authorized workspace/);
  assert.equal(h.approvalRequests.length, 0);
  assert.equal(await readFile(h.outsideFile, "utf8"), outside);
  assert.equal(await readFile(linkedFile, "utf8"), outside);
  await h.assertNoStagingFiles();
  await saveM03Evidence("contracts", "M0-3.4-out-of-scope", {
    directResult,
    linkResult,
    approvalCount: 0,
    outsideSha256: sha256(outside),
  });
});

test("M0-3.5 native Codemode edit goes through the same approval on deny and allow", {
  timeout: 30_000,
}, async (t) => {
  const h = await workspace(t);
  const script = ["return await tools.edit(", JSON.stringify(editInput()), ");"].join("");
  const rejected = await h.start("codemode", { code: script });
  const denied = await h.nextApproval();
  const deniedPreview = observedPreview(denied);
  h.engine.decideEdit(decision(denied, false));
  const deniedResult = await h.finish(rejected);
  assert.ok(deniedResult.declared.includes("codemode"));
  assert.match(deniedResult.result, /Script failed/);
  assert.match(deniedResult.result, /Edit denied by the user/);
  assert.equal(await readFile(h.file, "utf8"), before);

  const accepted = await h.start("codemode", { code: script });
  const approved = await h.nextApproval(1);
  const approvedPreview = observedPreview(approved);
  assert.notEqual(approved.id, denied.id);
  assert.equal(await readFile(h.file, "utf8"), before);
  h.engine.decideEdit(decision(approved, true));
  const allowedResult = await h.finish(accepted);
  assert.match(allowedResult.result, /Script completed/);
  assert.match(allowedResult.result, /Successfully replaced/);
  const actual = await readFile(h.file, "utf8");
  assert.equal(actual, after);
  await h.assertNoStagingFiles();
  await saveM03Evidence("contracts", "M0-3.5-codemode", {
    deniedPreview,
    deniedResult,
    approvedPreview,
    allowedResult,
    finalSha256: sha256(actual),
  });
});

test("M0-3.6 without an isolated runner, direct and Codemode Shell are unavailable", {
  timeout: 25_000,
}, async (t) => {
  const h = await workspace(t);
  const status = await checkShellIsolation();
  assert.deepEqual(status, { status: "disabled", reason: "runner-unavailable" });
  assert.equal(h.engine.snapshot().controlledShell, "disabled");
  const direct = await h.start("bash", { command: "echo fixture > shell-marker.txt" });
  const result = await h.finish(direct);
  assert.ok(!result.declared.includes("bash") && !result.declared.includes("powershell"));
  assert.match(result.result, /bash/i);
  assert.match(result.result, /not (found|available|registered)|unknown/i);

  const nested = await h.start("codemode", { code: "return ALL_TOOLS.map((tool) => tool.name);" });
  const indirect = await h.finish(nested);
  assert.match(indirect.result, /Script completed/);
  assert.doesNotMatch(indirect.result, /\b(?:bash|powershell)\b/);
  await assert.rejects(lstat(join(h.fixture.workspace, "shell-marker.txt")), { code: "ENOENT" });
  assert.equal(h.approvalRequests.length, 0);
  await saveM03Evidence("contracts", "M0-3.6-shell-closed", {
    status,
    result,
    indirect,
    markerCreated: false,
  });
});

test("M0-3.7 compatibility runs the pinned Pi version command only after explicit confirmation", async (t) => {
  const fixture = await createFixture();
  t.after(fixture.close);
  let scopeChecks = 0;
  const options = {
    workspace: fixture.workspace,
    dataDirectory: fixture.appData,
    electron: false,
    assertCurrent() {
      scopeChecks += 1;
    },
  };
  const denied = await probeCompatibility({
    ...options,
    execPath: join(fixture.directory, "must-not-start"),
    confirm: async () => false,
  });
  assert.deepEqual(denied, { mode: "compatibility", status: "denied" });
  assert.equal(scopeChecks, 1);
  const allowed = await probeCompatibility({
    ...options,
    execPath: process.execPath,
    confirm: async () => true,
  });
  assert.deepEqual(allowed, { mode: "compatibility", status: "completed", piVersion: "1.8.0" });
  assert.equal(scopeChecks, 4);
  assert.deepEqual(await readdir(fixture.appData), []);
  await saveM03Evidence("contracts", "M0-3.7-compatibility", { denied, allowed, command: "Pi --version" });
});

test("F18 P-A09 Codemode only honors zero budget and still denies indirect writes", async (t) => {
  const h = await workspace(t, { codemode: { mode: "only", inlineBudget: 0 } });
  const probe = await h.start("codemode", { code: 'store("p14","P14_KEPT"); return ALL_TOOLS.map(t => t.name);' });
  const first = await h.finish(probe);
  assert.deepEqual(first.declared, ["codemode"]);
  assert.match(first.result, /edit/);
  const read = await h.start("codemode", { code: 'return load("p14");' });
  assert.match((await h.finish(read)).result, /P14_KEPT/);
  const rejected = await h.start("codemode", { code: "return await tools.edit(" + JSON.stringify(editInput()) + ");" });
  h.engine.decideEdit(decision(await h.nextApproval(), false));
  assert.match((await h.finish(rejected)).result, /Edit denied by the user/);
  assert.equal(await readFile(h.file, "utf8"), before);
});
