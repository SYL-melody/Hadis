import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { RpcClient } from "@earendil-works/pi-coding-agent";
import { rpcGroups, runDraft, type RpcInput, type RunDraft } from "../../packages/contracts/automation.js";
import { launchPlan } from "../../packages/pi-adapter/native-launch.js";
import { nativePipe, type Pipe } from "../../packages/runner/native-pipe.js";
import { startFakeProvider } from "../support/fake-provider.js";
import { createFixture, MARKERS } from "../support/pa11.js";

const host = { execPath: process.execPath, electron: false };
async function setup() {
  const fixture = await createFixture();
  const model = await startFakeProvider();
  const profile = join(fixture.appData, "pi");
  await mkdir(profile);
  const cwd = fixture.workspace;
  function plan(input: Partial<RunDraft>, key?: string) {
    return launchPlan(
      host,
      { workspace: cwd, profile, endpoint: model.endpoint, dataDir: fixture.appData },
      runDraft.parse(input),
      key,
    ).prepare();
  }
  return {
    cwd,
    profile,
    model,
    plan,
    async close() {
      try {
        await model.close();
      } finally {
        await fixture.close();
      }
    },
  };
}
function events(pipe: Pipe) {
  return pipe
    .view()
    .stdout.split("\n")
    .slice(0, -1)
    .map((line) => JSON.parse(line));
}
async function until<T>(pipe: Pipe, read: () => T | undefined) {
  for (let i = 0; i < 500; i++) {
    const value = read();
    if (value !== undefined) return value;
    if (!pipe.running) break;
    await delay(20);
  }
  throw new Error(JSON.stringify([pipe.view().errors, pipe.view().stderr.slice(-500), pipe.view().stdout.slice(-550)]));
}
async function record(name: string, data: object) {
  if (!process.env.HADIS_P14_EVIDENCE_DIR) return;
  const folder = process.env.HADIS_P14_EVIDENCE_DIR;
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, name + ".json"), JSON.stringify(data, null, 2));
}
test("P-A08 RPC-01 through RPC-09 exercise all 33 native commands with response IDs", { timeout: 60000 }, async () => {
  const { model, plan, cwd, profile, close } = await setup();
  await writeFile(join(profile, "settings.json"), JSON.stringify({ compaction: { keepRecentTokens: 1 } }));
  const pipe = nativePipe(plan({ command: "rpc" }));
  const calls: { id: string; case: string; command: string; success: boolean }[] = [];
  const send = async (input: RpcInput, success = true) => {
    const id = pipe.command(input);
    const result = await until(pipe, () => events(pipe).find((e) => e.type === "response" && e.id === id));
    const group = Object.entries(rpcGroups).find(([, names]) => (names as readonly string[]).includes(input.type))?.[0];
    assert.ok(group);
    calls.push({ id, case: group + "." + input.type, command: input.type, success: result.success });
    assert.equal(result.command, input.type);
    assert.equal(result.success, success, input.type + " · " + result.error);
    return result.data;
  };
  try {
    const state = await send({ type: "get_state" });
    assert.equal(state.messageCount, 0);
    assert.equal(state.isStreaming, false);
    assert.equal((await send({ type: "get_messages" })).messages.length, 0);
    await send({ type: "set_model", provider: "invalid", modelId: "missing" }, false);
    const { models } = await send({ type: "get_available_models" });
    assert.ok(models.some((m: { id: string }) => m.id === "hadis-test"));
    await send({ type: "cycle_model" });
    await send({ type: "set_model", provider: "hadis-local", modelId: "hadis-test" });
    await send({ type: "get_available_thinking_levels" });
    await send({ type: "cycle_thinking_level" });
    await send({ type: "set_thinking_level", level: "high" });
    assert.equal((await send({ type: "get_state" })).thinkingLevel, "off");
    await send({ type: "set_steering_mode", mode: "all" });
    await send({ type: "set_follow_up_mode", mode: "one-at-a-time" });
    await send({ type: "set_auto_compaction", enabled: false });
    await send({ type: "set_auto_retry", enabled: false });
    await send({ type: "abort_retry" });
    await send({ type: "get_commands" });
    model.planText("hold", new Promise(() => {}));
    assert.equal((await send({ type: "prompt", message: "hold" })).disposition, "started");
    await until(pipe, () => model.requests[0]);
    assert.equal((await send({ type: "get_state" })).isStreaming, true);
    await send({ type: "steer", message: "interrupt" });
    await send({ type: "follow_up", message: "later" });
    assert.equal((await send({ type: "get_state" })).pendingMessageCount, 2);
    assert.deepEqual(await send({ type: "clear_queue" }), { steering: ["interrupt"], followUp: ["later"] });
    await send({ type: "abort" });
    await until(pipe, () => events(pipe).find((e) => e.type === "agent_settled" && e.aborted));
    assert.equal((await send({ type: "get_state" })).isStreaming, false);
    await send({ type: "new_session" });
    const shell = await send({ type: "bash", command: "printf P14_SHELL; exit 7", excludeFromContext: true });
    assert.equal(shell.exitCode, 7);
    assert.match(shell.output, /P14_SHELL/);
    const sleeping = send({ type: "bash", command: "printf P14_PART; /bin/sleep 12", excludeFromContext: true });
    await until(pipe, () =>
      events(pipe).find((e) => e.type === "bash_execution_update" && JSON.stringify(e).includes("P14_PART")),
    );
    await send({ type: "abort_bash" });
    const stopped = await sleeping;
    assert.equal(stopped.cancelled, true, JSON.stringify(stopped));
    model.planText("P14_complete");
    await send({ type: "prompt", message: "中文\u2028first" });
    await until(pipe, () => events(pipe).find((e) => e.type === "agent_settled" && !e.aborted));
    assert.equal((await send({ type: "get_last_assistant_text" })).text, "P14_complete");
    const { sessionFile } = await send({ type: "get_state" });
    assert.equal(JSON.parse((await readFile(sessionFile, "utf8")).split("\n")[0]).cwd, cwd);
    await send({ type: "set_session_name", name: "automation" });
    assert.equal((await send({ type: "get_state" })).sessionName, "automation");
    const entries = await send({ type: "get_entries" });
    assert.ok(entries.entries.length > 1);
    const delta = await send({ type: "get_entries", since: entries.entries[0].id });
    assert.equal(delta.entries.length, entries.entries.length - 1);
    await send({ type: "get_entries", since: "missing" }, false);
    assert.equal((await send({ type: "get_tree" })).leafId, entries.leafId);
    await send({ type: "get_session_stats" });
    const html = join(cwd, "report.html");
    assert.equal((await send({ type: "export_html", outputPath: html })).path, html);
    assert.match(await readFile(html, "utf8"), /<html/i);
    const user = (await send({ type: "get_fork_messages" })).messages.at(-1);
    await send({ type: "clone" });
    assert.notEqual((await send({ type: "get_state" })).sessionFile, sessionFile);
    await send({ type: "switch_session", sessionPath: sessionFile });
    assert.equal((await send({ type: "get_state" })).sessionFile, sessionFile);
    model.planText("P14 recent reply");
    await send({ type: "prompt", message: "keep this newer turn" });
    await until(pipe, () =>
      events(pipe).filter((e) => e.type === "agent_settled" && !e.aborted).length >= 2 ? true : undefined,
    );
    model.planText("P14 native compaction summary");
    model.planText("P14 native turn prefix summary");
    const compacted = await send({ type: "compact", customInstructions: "P14 native focus" });
    assert.match(compacted.summary, /P14 native compaction summary/);
    assert.match(JSON.stringify(model.requests.slice(-2)), /P14 native focus/);
    await send({ type: "fork", entryId: user.entryId });
    await send({ type: "new_session" });
    await send({ type: "compact" }, false);
    await pipe.stop(true);
    assert.deepEqual(pipe.view().errors, []);
    assert.equal(pipe.view().code, 0);
    assert.deepEqual(new Set(calls.map((v) => v.command)), new Set(Object.values(rpcGroups).flat()));
    assert.equal(new Set(calls.map((v) => v.command)).size, 33);
    model.assertDrained();
    await record("rpc", { calls, events: events(pipe).map((e) => e.type), exit: pipe.view().code });
  } finally {
    await pipe.stop();
    await close();
  }
});

test("F02 F03 Print and JSON keep native stdin, tool output, exit and cancellation", async () => {
  const { plan, model, close } = await setup();
  try {
    model.planText("first");
    model.planText("second");
    const cfg = plan({ stdin: "stdin-", messages: ["@sample.txt", "--first", "next"] }, "p14-synthetic-once");
    assert.ok(!cfg.args.includes("p14-synthetic-once"));
    const print = nativePipe(cfg);
    await print.done;
    assert.equal(print.view().code, 0, print.view().stderr);
    assert.equal(print.view().stdout.trim(), "second");
    assert.match(JSON.stringify(model.requests[0]), /stdin-/);
    assert.match(JSON.stringify(model.requests[0]), /--first/);
    assert.match(JSON.stringify(model.requests[0]), new RegExp(MARKERS.file));
    assert.match(JSON.stringify(model.requests[1]), /next/);
    model.planRead("sample.txt", "协议🚀");
    const json = nativePipe(plan({ command: "json", tools: "read", messages: ["read"] }));
    await json.done;
    assert.equal(json.view().code, 0, json.view().stderr);
    assert.deepEqual(json.view().errors, []);
    const sequence = events(json).map((e) => e.type);
    for (const type of ["session", "message_end", "tool_execution_start", "tool_execution_end", "agent_settled"])
      assert.ok(sequence.includes(type), type);
    assert.match(json.view().stdout, /协议🚀/);
    for (const command of ["print", "json"] as const) {
      model.planText("should never finish", new Promise(() => {}));
      const next = model.requests.length;
      const pipe = nativePipe(plan({ command, messages: ["cancel"] }));
      await until(pipe, () => model.requests[next]);
      await pipe.stop();
      assert.equal(pipe.view().status, "cancelled");
    }
    model.assertDrained();
    await record("print-json", {
      stdout: print.view().stdout,
      sequence,
      exit: json.view().code,
      cancelled: ["print", "json"],
    });
  } finally {
    await close();
  }
});

test("F04 locked RpcClient and native stdin reject unknown requests and exit cleanly", async () => {
  const { plan, model, close } = await setup();
  const spec = plan({ command: "rpc" });
  const client = new RpcClient({
    cwd: spec.cwd,
    cliPath: spec.cli,
    env: { PI_CODING_AGENT_DIR: String(spec.env.PI_CODING_AGENT_DIR), PI_OFFLINE: "1" },
    args: spec.args.slice(2),
  });
  try {
    await client.start();
    assert.equal((await client.getState()).messageCount, 0);
    model.planText("native SDK");
    const done = client.waitForIdle(10000);
    await client.prompt("ping");
    await done;
    assert.equal(await client.getLastAssistantText(), "native SDK");
    await client.stop();
    const raw = spawn(spec.node, [spec.cli, ...spec.args], { cwd: spec.cwd, env: spec.env });
    let output = "";
    raw.stdout.setEncoding("utf8").on("data", (chunk) => {
      output += chunk;
    });
    const exited = once(raw, "close");
    raw.stdin.end(JSON.stringify({ type: "unknown_p14", id: "unknown" }) + "\n");
    assert.equal((await exited)[0], 0);
    assert.match(output, /Unknown command/);
    model.assertDrained();
  } finally {
    await client.stop();
    await close();
  }
});

test("F51 pi mcp, --no-mcp and same-name replacement have one active implementation", async () => {
  const { plan, model, profile, cwd, close } = await setup();
  const invoke = async (draft: Partial<RunDraft>) => {
    const pipe = nativePipe(plan(draft));
    await pipe.done;
    const v = pipe.view();
    assert.equal(v.code, 0, v.stderr + v.stdout.slice(-200));
    return v.stdout;
  };
  try {
    await invoke({
      command: "mcp add",
      args: ["p14", "--exposure", "direct", "--", process.execPath, resolve("dist/tests/support/p10-stdio.js")],
    });
    assert.match(await readFile(join(profile, "mcp.json"), "utf8"), /p14/);
    const listed = await invoke({ command: "mcp list", args: ["--json"] });
    assert.match(listed, /echo/);
    const ext = join(cwd, "replace.ts");
    await writeFile(
      ext,
      'export default function(pi){ pi.registerCommand("mcp",{description:"P14_REPLACEMENT",handler:async(_,ctx)=>ctx.ui.notify("replacement")}); }',
    );
    const observations = [];
    for (const replacement of [false, true])
      for (const disabled of [false, true]) {
        const extensions = replacement ? [ext] : [];
        const blocked: RunDraft["blocked"] = ["context-files", "skills", "themes", "prompt-templates"];
        if (disabled) blocked.push("mcp");
        model.planText("ok");
        const out = await invoke({ command: "print", blocked, messages: ["check tools"], extensions });
        assert.match(out, /ok/);
        const tools = model.requests.at(-1)?.tools?.map((t) => t.function.name) ?? [];
        assert.equal(tools.includes("mcp__p14__echo"), !replacement && !disabled, JSON.stringify(tools));
        const pipe = nativePipe(plan({ command: "rpc", blocked, extensions }));
        try {
          const id = pipe.command({ type: "get_commands" });
          const reply = await until(pipe, () => events(pipe).find((e) => e.id === id));
          const mcp = reply.data.commands.filter((c: { name: string }) => c.name === "mcp");
          assert.equal(mcp.length, Number(replacement || !disabled));
          if (replacement) assert.equal(mcp[0].description, "P14_REPLACEMENT");
          observations.push({
            replacement,
            disabled,
            tools,
            mcp: mcp.map((c: { description: string }) => c.description),
          });
        } finally {
          await pipe.stop(true);
        }
      }
    await invoke({ command: "mcp remove", args: ["p14"] });
    assert.doesNotMatch(await invoke({ command: "mcp list", args: ["--json"] }), /p14/);
    model.assertDrained();
    await record("native-mcp", { observations });
  } finally {
    await close();
  }
});

test("F03 F04 real pipe backpressure, plugin pollution and exit with outstanding commands", async () => {
  const { plan, cwd, model, close } = await setup();
  try {
    const ext = join(cwd, "p14.js");
    await writeFile(
      ext,
      [
        'import {writeSync} from "node:fs";',
        'export default function(pi){pi.on("session_start",()=>{writeSync(1,"P14_BAD_FRAME\\n");console.error("stderr only");});',
        'pi.registerCommand("stop-now",{handler:async()=>{process.exit(9);}});}',
      ].join("\n"),
    );
    const pipe = nativePipe(plan({ command: "rpc", extensions: [ext] }));
    try {
      await until(pipe, () => eventsFromCleanLines(pipe).find((e) => e.command === "get_state"));
      assert.match(pipe.view().stderr, /stderr only/);
      assert.doesNotMatch(pipe.view().stdout, /stderr only/);
      assert.match(pipe.view().errors.join(" "), /line \d+ · byte \d+/);
      const id = pipe.command({ type: "set_session_name", name: "x".repeat(256) });
      await until(pipe, () => eventsFromCleanLines(pipe).find((e) => e.id === id));
      pipe.command({ type: "prompt", message: "/stop-now" });
      await pipe.done;
      assert.equal(pipe.view().code, 9);
      assert.equal(pipe.view().status, "failed");
      assert.throws(() => pipe.command({ type: "get_messages" }), /disconnected/);
    } finally {
      await pipe.stop();
    }
    const large = nativePipe(plan({ command: "rpc" }));
    try {
      model.planText("after drain");
      const body = "x".repeat(65536);
      const id = large.command({ type: "prompt", message: body });
      await until(large, () => events(large).find((e) => e.id === id && e.success));
      await until(large, () => events(large).find((e) => e.type === "agent_settled"));
      const after = large.command({ type: "get_last_assistant_text" });
      const text = await until(large, () => events(large).find((e) => e.id === after));
      assert.equal(text.data.text, "after drain");
      assert.ok(JSON.stringify(model.requests[0]).includes(body));
    } finally {
      await large.stop(true);
    }
  } finally {
    await close();
  }
});
function eventsFromCleanLines(pipe: Pipe) {
  return pipe
    .view()
    .stdout.split("\n")
    .filter((line) => line.startsWith("{") && line.endsWith("}"))
    .map((line) => JSON.parse(line));
}
