import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { automationAction, rpcCommand, rpcGroups, runDraft } from "../../packages/contracts/automation.js";
import { example, nativeArguments } from "../../packages/contracts/native-arguments.js";
import { launchPlan } from "../../packages/pi-adapter/native-launch.js";
import { answer, Frames, parseFrame } from "../../packages/pi-adapter/rpc-protocol.js";
import { createFixture } from "../support/pa11.js";

test("P14 argv and narrow RPC validation forbid command substitution and exposed credentials", () => {
  for (const input of [
    { provider: "x" },
    { command: "auth print-bearer-token", args: ["--provider", "a", "--min-expiry", "1d"] },
    { command: "auth check", args: ["--provider", "a", "--provider", "other"] },
    { command: "install", args: ["local", "-a", "-na"] },
    { argv: ["--mode=rpc"] },
    { argv: ["--api-key=exposed"] },
    { argv: ["--agent-dir"] },
    { env: ["NODE_OPTIONS"] },
    { command: "rpc", messages: ["@file"] },
    { command: "rpc", stdin: "{}" },
    { tools: "+read,*" },
    { tools: "+mcp__*" },
    { command: "update source", args: ["self"] },
    { command: "update --models", args: ["--all"] },
    { command: "update --extensions", args: ["--force"] },
    { command: "auth check", args: ["--provider", "abc", "--min-expiry", "30m"] },
    { command: "auth print-api-key", args: ["--provider", "abc", "--json"] },
    { command: "auth login", args: ["abc", "--api-key", "secret"] },
    { session: "session-id", locator: "invalid." },
    { command: "mcp add", args: ["demo", "--url", "http://localhost", "--oauth-client-secret", "secret"] },
    { command: "mcp add", args: ["test", "--url", "https://p.invalid", "--header", "Authorization=secret"] },
  ])
    assert.throws(() => nativeArguments(runDraft.parse(input)), JSON.stringify(input));
  assert.ok(
    nativeArguments(
      runDraft.parse({
        command: "auth print-bearer-token",
        args: ["--provider", "abc", "--model", "xyz", "--min-expiry", "15ms"],
      }),
    ).secret,
  );
  const draft = runDraft.parse({
    command: "print",
    session: "session-id",
    locator: "ok-1",
    tools: "+codemode,-read",
    messages: ["$(a)", "a'b"],
  });
  assert.match(example(draft, "dir", "cwd"), /'\$\(a\)'/);
  assert.equal(
    nativeArguments(runDraft.parse({ command: "auth check", args: ["--provider", "abc", "--credentials"] })).terminal,
    true,
  );
  assert.equal(
    nativeArguments(
      runDraft.parse({ command: "auth print-bearer-token", args: ["--model", "x", "--min-expiry", "30m"] }),
    ).secret,
    true,
  );
  assert.equal(new Set(Object.values(rpcGroups).flat()).size, 33);
  for (const cmd of [
    { type: "arbitrary" },
    { type: "bash", command: "" },
    { type: "abort", id: "bypass" },
    { type: "prompt", message: "ok", images: [{ data: "not base64" }] },
  ])
    assert.equal(rpcCommand.safeParse(cmd).success, false);
  assert.equal(automationAction.safeParse({ kind: "start", draft: {}, executable: "other" }).success, false);
  assert.throws(() => answer(undefined, "stale", null));
  assert.throws(() => answer({ id: "select", method: "select", options: ["x"], title: "title" }, "select", "y"));
});
test("F03 strict UTF-8 framing locates pollution without treating stderr or diagnostics as events", () => {
  const errors: string[] = [],
    lines: string[] = [];
  const frames = new Frames(
    (line) => {
      parseFrame(line, new Map(), false);
      lines.push(line);
    },
    (s) => errors.push(s),
  );
  const types = [
    "session",
    "agent_start",
    "queue_update",
    "auto_retry_start",
    "auto_retry_end",
    "compaction_start",
    "compaction_end",
    "summarization_retry_scheduled",
    "summarization_retry_attempt_start",
    "summarization_retry_finished",
    "tool_execution_end",
    "agent_settled",
  ];
  const data =
    types.map((type) => JSON.stringify({ type, version: 3, aborted: false, text: "中文\u2028🚀" })).join("\r\n") + "\n";
  for (const byte of Buffer.from(data + 'pollution\n{"type":"unknown"}\n')) frames.push(Buffer.of(byte));
  frames.push(Buffer.of(255, 10), true);
  assert.equal(lines.length, types.length);
  assert.equal(errors.length, 3);
  assert.match(errors[0], new RegExp("line 13 · byte " + Buffer.byteLength(data) + " "));
  assert.ok(lines.every((v) => v.includes("中文\u2028🚀")));
});
test("P-A09 changed stdin, selected extension or app session fails the native grant", async () => {
  const f = await createFixture();
  try {
    const profile = join(f.appData, "profile");
    await mkdir(profile);
    const plan = (draft: object) =>
      launchPlan(
        { execPath: process.execPath, electron: false },
        { workspace: f.workspace, profile, endpoint: "", dataDir: f.appData },
        runDraft.parse(draft),
      );
    for (const draft of [{ stdinFile: "sample.txt" }, { extensions: ["sample.txt"] }]) {
      const frozen = plan(draft);
      await writeFile(join(f.workspace, "sample.txt"), String(Math.random()));
      assert.throws(() => frozen.prepare(), /changed/);
    }
    const source = join(f.workspace, "extension");
    await mkdir(source);
    await writeFile(join(source, "index.ts"), "original");
    const review = plan({ extensions: [source] });
    await writeFile(join(source, "index.ts"), "mutated");
    assert.throws(() => review.prepare(), /changed/);
    assert.throws(() => plan({ session: "session", locator: join(f.appData, "sessions", "private.jsonl") }), /managed/);
  } finally {
    await f.close();
  }
});
