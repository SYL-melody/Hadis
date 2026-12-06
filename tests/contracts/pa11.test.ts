import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { WorkbenchEngine } from "../../apps/desktop/src/engine/workbench.js";
import type { DesktopAction, DesktopRequest, DesktopState } from "../../packages/contracts/desktop.js";
import { workspaceSessionDirectory } from "../../packages/pi-adapter/session.js";
import { startFakeProvider } from "../support/fake-provider.js";
import { assertPersisted, assertRoundAndSave, createFixture, MARKERS } from "../support/pa11.js";

async function harness(t: TestContext, discloseInstructions = true) {
  const fixture = await createFixture();
  const provider = await startFakeProvider();
  const grant = { id: randomUUID(), root: fixture.workspace, discloseInstructions, readFiles: true };
  const states: DesktopState[] = [];
  let engine = new WorkbenchEngine(fixture.appData, provider.endpoint, (state) => states.push(state));
  t.after(async () => {
    try {
      await engine.close();
    } finally {
      await provider.close();
      await fixture.close();
    }
  });
  await engine.bindWorkspace(grant);

  async function waitFor(predicate: (state: DesktopState) => boolean): Promise<DesktopState> {
    for (let attempt = 0; attempt < 600; attempt++) {
      const state = engine.snapshot();
      if (predicate(state)) return state;
      await delay(20);
    }
    throw new Error(`Timed out waiting for Engine state: ${JSON.stringify(engine.snapshot())}`);
  }

  function command(action: DesktopAction) {
    return engine.command({ ...action, v: 1, requestId: randomUUID() });
  }

  function scope() {
    const session = engine.snapshot().session;
    assert.ok(session);
    return { workspaceId: grant.id, sessionId: session.id, generation: session.generation };
  }

  return {
    provider,
    fixture,
    grant,
    states,
    waitFor,
    command,
    scope,
    raw: (request: DesktopRequest) => engine.command(request),
    newSession: () => command({ action: "newSession", workspaceId: grant.id }),
    restore: (sessionId: string) => command({ action: "restoreSession", workspaceId: grant.id, sessionId }),
    async restart() {
      await engine.close();
      engine = new WorkbenchEngine(fixture.appData, provider.endpoint, (state) => states.push(state));
      await engine.bindWorkspace(grant);
    },
    async start(text: string) {
      const state = await command({ ...scope(), action: "send", text });
      assert.equal(state.status, "running");
      return state;
    },
    async finish(): Promise<DesktopState> {
      const final = await waitFor((state) => state.status === "idle" && state.lastRun !== null);
      assert.equal(final.lastRun, "completed", final.error ?? undefined);
      return final;
    },
  };
}

test("P-A11.1 new session streams, settles and persists a real Pi read round trip", {
  timeout: 30_000,
}, async (t) => {
  const h = await harness(t);
  const starting = await h.newSession();
  assert.ok(starting.session);
  const gate = Promise.withResolvers<void>();
  const round = h.provider.planRead("sample.txt", undefined, gate.promise);
  await h.start("Read the synthetic sample.");
  const streamed = await h.waitFor((state) => Boolean(state.streamingText));
  assert.equal(streamed.status, "running");
  gate.resolve();
  const final = await h.finish();
  assert.equal(final.streamingText, "");
  assert.equal(final.session?.messages.at(-1)?.text, round.response);
  const persisted = await assertPersisted(h.fixture.appData, starting.session.id);
  await assertRoundAndSave(
    h.fixture,
    h.provider,
    round,
    "P-A11.1",
    "contracts",
    {},
    {
      stream: { partial: streamed.streamingText, final: round.response, result: final.lastRun },
      persisted,
    },
  );
});

test("P-A11.2 restore an application-written JSONL v3 session", { timeout: 30_000 }, async (t) => {
  const h = await harness(t);
  await h.newSession();
  const seed = "Previously saved turn";
  h.provider.planText("Saved fixture response");
  await h.start(seed);
  await h.finish();
  const id = h.scope().sessionId;
  const persisted = await assertPersisted(h.fixture.appData, id);
  await h.restart();
  const restored = await h.restore(id);
  assert.equal(restored.session?.messages[0]?.text, seed);
  const round = h.provider.planRead("sample.txt");
  await h.start("Read the file in the restored session.");
  await h.finish();
  await assertRoundAndSave(
    h.fixture,
    h.provider,
    round,
    "P-A11.2",
    "contracts",
    { priorUserText: seed },
    { persisted },
  );
});

test("P-A11.3 reload replaces both project markers in the live session", { timeout: 30_000 }, async (t) => {
  const h = await harness(t);
  await h.newSession();
  const old = h.provider.planRead("sample.txt");
  await h.start("Read before the two instruction files change.");
  await h.finish();
  await assertRoundAndSave(h.fixture, h.provider, old, "P-A11.3-before", "contracts");
  const scope = h.scope();
  await h.fixture.alterInstructions();
  await h.command({ ...scope, action: "reloadResources" });
  assert.deepEqual(h.scope(), scope);
  const round = h.provider.planRead("sample.txt");
  await h.start("Read after the two instruction files change.");
  await h.finish();
  await assertRoundAndSave(h.fixture, h.provider, round, "P-A11.3", "contracts", { reloaded: true });
});

test("P-A11.4 restore a v3 copy without an existing Hadis identity", { timeout: 30_000 }, async (t) => {
  const h = await harness(t);
  const id = randomUUID();
  const seed = "Legacy user turn with no app identity";
  const now = new Date(0).toISOString();
  const lines = `${[
    { type: "session", version: 3, id, cwd: h.fixture.workspace, timestamp: now },
    {
      type: "message",
      id: "11111111",
      parentId: null,
      timestamp: now,
      message: { role: "user", content: seed, timestamp: 1 },
    },
    {
      type: "message",
      id: "22222222",
      parentId: "11111111",
      timestamp: now,
      message: {
        role: "assistant",
        content: [{ type: "text", text: "Legacy response" }],
        api: "openai-completions",
        provider: "legacy",
        model: "legacy-model",
        usage: {
          input: 0,
          output: 0,
          cacheRead: 0,
          cacheWrite: 0,
          totalTokens: 0,
          cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
        },
        stopReason: "stop",
        timestamp: 2,
      },
    },
  ]
    .map((entry) => JSON.stringify(entry))
    .join("\n")}\n`;
  const source = join(h.fixture.directory, "legacy-source.jsonl");
  await writeFile(source, lines);
  const sessions = workspaceSessionDirectory(h.fixture.appData, h.fixture.workspace);
  await mkdir(sessions, { recursive: true });
  await copyFile(source, join(sessions, `${["legacy", id].join("_")}.jsonl`));
  await h.restore(id);
  const round = h.provider.planRead("sample.txt");
  await h.start("Read in the restored legacy copy.");
  await h.finish();
  await assertRoundAndSave(
    h.fixture,
    h.provider,
    round,
    "P-A11.4",
    "contracts",
    { priorUserText: seed },
    { sourceSession: { version: 3, hadAppIdentity: false } },
  );
});

test("P-A11.5 custom SYSTEM.md occupies Pi's preamble", { timeout: 30_000 }, async (t) => {
  const h = await harness(t);
  await writeFile(join(h.fixture.workspace, ".pi", "SYSTEM.md"), MARKERS.custom);
  await h.newSession();
  const round = h.provider.planRead("sample.txt");
  await h.start("Read with a custom preamble.");
  await h.finish();
  await assertRoundAndSave(h.fixture, h.provider, round, "P-A11.5", "contracts", { custom: true });
});

test("P-A11.6 denied disclosure keeps the identity and omits both workspace markers", {
  timeout: 30_000,
}, async (t) => {
  const h = await harness(t, false);
  await h.newSession();
  const round = h.provider.planRead("sample.txt");
  await h.start("Read without sending the project instructions.");
  await h.finish();
  await assertRoundAndSave(h.fixture, h.provider, round, "P-A11.6", "contracts", { disclose: false });
});

test("P-A11.7 Pi read rejects an out-of-scope real file and returns the same call ID", {
  timeout: 30_000,
}, async (t) => {
  const h = await harness(t);
  await h.newSession();
  const round = h.provider.planRead("../outside.txt");
  await h.start("Check the read boundary.");
  await h.finish();
  await assertRoundAndSave(h.fixture, h.provider, round, "P-A11.7", "contracts", { denyRead: true });
});

test("Abort settles before a subsequent run and late text cannot enter the chat", {
  timeout: 30_000,
}, async (t) => {
  const h = await harness(t);
  await h.newSession();
  const gate = Promise.withResolvers<void>();
  h.provider.planText("Early text. LATE_UNWANTED_TEXT", gate.promise);
  const accepted = await h.start("A deliberately paused response");
  await h.waitFor((state) => Boolean(state.streamingText));
  assert.ok(accepted.runId);
  const busy = await h.command({ ...h.scope(), action: "stop", runId: accepted.runId });
  assert.equal(busy.status, "stopping");
  const stopped = await h.waitFor((state) => state.status === "idle" && state.lastRun === "cancelled");
  assert.equal(stopped.streamingText, "");
  gate.resolve();
  h.provider.planText("Fresh round completed");
  await h.start("A new message after cancellation");
  const final = await h.finish();
  assert.equal(final.session?.messages.at(-1)?.text, "Fresh round completed");
  assert.ok(h.states.every((state) => !JSON.stringify(state).includes("LATE_UNWANTED_TEXT")));
  h.provider.assertDrained();
});

test("Commands are scoped to the active workspace, session generation and request ID", async (t) => {
  const h = await harness(t);
  await h.newSession();
  const stale = h.scope();
  await h.newSession();
  await assert.rejects(h.command({ ...stale, action: "send", text: "Stale turn" }), /no longer active/);
  await assert.rejects(h.command({ action: "newSession", workspaceId: randomUUID() }), /ownership changed/);
  const request = {
    ...h.scope(),
    v: 1,
    requestId: randomUUID(),
    action: "send",
    text: "Idempotent turn",
  } as const;
  h.provider.planText("Executed once");
  await h.raw(request);
  await h.finish();
  await h.raw(request);
  await assert.rejects(h.raw({ ...request, text: "Changed payload" }), /Request ID already used/);
  assert.equal(h.provider.requests.length, 1);
  h.provider.assertDrained();
});
