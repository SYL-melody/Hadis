import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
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
async function lifecycleRecorder(cwd: string) {
  const sdk = import.meta.resolve("@earendil-works/pi-coding-agent");
  const definitions = await readFile(new URL("core/extensions/types.d.ts", sdk), "utf8");
  const hooks = Array.from(definitions.matchAll(/on\(event: "(\w+)"/g), (match) => match[1]);
  assert.equal(new Set(hooks).size, 41);
  const extension = join(cwd, "lifecycle.ts");
  const output = join(cwd, "events.txt");
  await writeFile(
    extension,
    [
      'import {appendFileSync} from "node:fs";',
      "export default function(pi){",
      "for(const name of " +
        JSON.stringify(hooks) +
        ") pi.on(name,()=>{appendFileSync(" +
        JSON.stringify(output) +
        ',name+"\\n")});',
      "appendFileSync(" + JSON.stringify(output) + ',"REGISTERED\\n");}',
    ].join("\n"),
  );
  return {
    extension,
    async verify() {
      const actual = (await readFile(output, "utf8")).trim().split("\n");
      assert.ok(actual.includes("REGISTERED"));
      for (const hook of [
        "session_start",
        "session_shutdown",
        "session_before_compact",
        "session_compact",
        "session_before_switch",
        "session_before_fork",
        "turn_start",
        "agent_settled",
      ])
        assert.ok(actual.includes(hook), hook);
      return { hooks, actual };
    },
  };
}
test("P-A08 RPC-01 through RPC-09 exercise all 33 native commands with response IDs", { timeout: 60000 }, async () => {
  const { model, plan, cwd, profile, close } = await setup();
  await writeFile(join(profile, "settings.json"), JSON.stringify({ compaction: { keepRecentTokens: 1 } }));
  const recorder = await lifecycleRecorder(cwd);
  const pipe = nativePipe(plan({ command: "rpc", extensions: [recorder.extension] }));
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
    await record("rpc", {
      lifecycle: await recorder.verify(),
      calls,
      events: events(pipe).map((e) => e.type),
      exit: pipe.view().code,
    });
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
    model.planError(400, "The model is overloaded");
    model.planRead("sample.txt", "协议🚀");
    const json = nativePipe(plan({ command: "json", tools: "read", messages: ["read"] }));
    await json.done;
    assert.equal(json.view().code, 0, json.view().stderr);
    assert.deepEqual(json.view().errors, []);
    const sequence = events(json).map((e) => e.type);
    for (const type of [
      "session",
      "message_end",
      "tool_execution_start",
      "tool_execution_end",
      "auto_retry_start",
      "auto_retry_end",
      "agent_settled",
    ])
      assert.ok(sequence.includes(type), type);
    assert.match(json.view().stdout, /协议🚀/);
    for (const command of ["print", "json"] as const) {
      model.planText("resume_" + command);
      const resumed = nativePipe(plan({ command, session: "continue", messages: ["follow up"] }));
      await resumed.done;
      assert.equal(resumed.view().code, 0, resumed.view().stderr);
      assert.match(JSON.stringify(model.requests.at(-1)?.messages), /协议🚀/);
      assert.match(resumed.view().stdout, new RegExp("resume_" + command));
    }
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
      recovered: ["print", "json"],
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

test("F29 F48 F53 EXT-01 to EXT-05 isolated provider, virtual state and lifecycle", { timeout: 45000 }, async () => {
  const { model, plan, cwd, close } = await setup();
  const ext = join(cwd, "p14-runtime.ts");
  const trace = join(cwd, "lifecycle.jsonl");
  await writeFile(
    ext,
    [
      'import {appendFileSync} from "node:fs";',
      "export default async function(pi){",
      "const log=value=>appendFileSync(" + JSON.stringify(trace) + ',JSON.stringify(value)+"\\n");',
      'pi.registerFlag("p14-demo",{type:"boolean",description:"Verify native flag"});',
      'pi.registerShortcut("ctrl+shift+j",{description:"Fixture shortcut",handler:async()=>{}});',
      'pi.events.on("p14:signal",v=>log(v));',
      'pi.registerTool({name:"p14_echo",label:"Echo",description:"Echo fixture",parameters:{type:"object",properties:{value:{type:"string"}},required:["value"]},async execute(id,params){return {content:[{type:"text",text:"ECHO_"+params.value}],details:{id}}}});',
      'const config={api:"openai-completions",baseUrl:' +
        JSON.stringify(model.endpoint) +
        ',apiKey:"test",models:[{id:"physical",name:"P14 Physical",contextWindow:32768,maxTokens:2048,reasoning:false,input:["text"],cost:{input:0,output:0,cacheRead:0,cacheWrite:0}}]};',
      'pi.registerProvider("fixture",config);',
      'pi.registerVirtualModel({provider:"route", id:"auto",name:"Route", route(req,ctx){const step=(req.state?.step??0)+1;log({step});return {model:ctx.modelRegistry.find("fixture","physical"),state:{step},thinkingLevel:"off"};}});',
      'pi.registerVirtualModel({provider:"route",id:"broken",name:"Broken",route(){throw new Error("P14_ROUTE_REJECTED")}});',
      'pi.on("session_start",async(e,ctx)=>{pi.events.emit("p14:signal",{flag:pi.getFlag("p14-demo"),reason:e.reason});});',
      'for(const name of ["input","session_shutdown","session_before_switch","session_before_fork","session_info_changed","agent_start","agent_end","turn_start","turn_end","message_start","tool_call","tool_result","before_provider_request","context","agent_settled"]){pi.on(name,()=>{log(name)})}',
      'pi.registerCommand("p14-register",{description:"Inspect extensions",getArgumentCompletions:()=>[{value:"test",label:"Test"}],handler:async(args,ctx)=>{',
      'pi.appendEntry("p14-audit",{value:args});pi.setSessionName("F29");',
      'pi.appendUsage({kind:"audit",provider:"fixture",model:"physical",usage:{input:8,output:2,totalTokens:10,cacheRead:0,cacheWrite:0,cost:{input:0,output:0,cacheRead:0,cacheWrite:0,total:0}}});',
      'pi.registerMcpServer("p14-ephemeral",{url:"http://127.0.0.1:1/mcp"});pi.unregisterMcpServer("p14-ephemeral");',
      'ctx.ui.notify("P14_RECORDED");}});',
      'pi.registerCommand("p14-cleanup",{handler:async(args,ctx)=>{pi.unregisterVirtualModel("route","auto");pi.unregisterVirtualModel("route","broken");pi.unregisterProvider("fixture");ctx.ui.notify("P14_REMOVED");}});',
      "}",
    ].join("\n"),
  );
  const pipe = nativePipe(plan({ command: "rpc", extensions: [ext], argv: ["--p14-demo"], tools: "p14_echo" }));
  const send = async (input: RpcInput) => {
    const id = pipe.command(input);
    const res = await until(pipe, () => events(pipe).find((e) => e.id === id));
    assert.equal(res.success, true, res.error);
    return res.data;
  };
  try {
    assert.match(JSON.stringify(await send({ type: "get_commands" })), /p14-register/);
    await send({ type: "set_model", provider: "route", modelId: "auto" });
    const call = model.planTool("p14_echo", { value: "LIVE" }, "routed text");
    await send({ type: "prompt", message: "use the fixture" });
    await until(pipe, () => events(pipe).find((e) => e.type === "agent_settled"));
    assert.equal(model.requests[0].model, "physical");
    assert.equal(model.requests[1].messages.at(-1)?.tool_call_id, call.id);
    assert.match(JSON.stringify(model.requests[1]), /ECHO_LIVE/);
    const state = await send({ type: "get_state" });
    assert.equal(state.model.id, "auto");
    await send({ type: "prompt", message: "/p14-register vault" });
    await until(pipe, () => events(pipe).find((e) => e.message === "P14_RECORDED"));
    const snapshot = JSON.stringify(await send({ type: "get_entries" }));
    for (const token of ["p14-audit", "vault", "physical", "audit", "step"]) assert.ok(snapshot.includes(token), token);
    const stats = await send({ type: "get_session_stats" });
    assert.ok(stats.tokens.input >= 8 && stats.tokens.output >= 2);
    await send({ type: "clone" });
    assert.match(JSON.stringify(await send({ type: "get_entries" })), /p14-audit/);
    await send({ type: "set_model", provider: "route", modelId: "broken" });
    await send({ type: "prompt", message: "fail closed" });
    await until(pipe, () => events(pipe).find((e) => JSON.stringify(e).includes("P14_ROUTE_REJECTED")));
    assert.equal(model.requests.length, 2);
    await send({ type: "set_model", provider: "hadis-local", modelId: "hadis-test" });
    await send({ type: "prompt", message: "/p14-cleanup" });
    await until(pipe, () => events(pipe).find((e) => e.message === "P14_REMOVED"));
    assert.doesNotMatch(
      JSON.stringify(await send({ type: "get_available_models" })),
      /P14 Physical|"provider":"route"/,
    );
    await pipe.stop(true);
    const logs = (await readFile(trace, "utf8"))
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    assert.ok(logs.some((v) => v.flag === true));
    for (const name of [
      "context",
      "tool_call",
      "tool_result",
      "before_provider_request",
      "agent_start",
      "agent_settled",
      "turn_end",
      "session_shutdown",
    ])
      assert.ok(logs.includes(name), name);
    assert.ok(logs.some((v) => v.step === 2));
    model.assertDrained();
    await record("virtual-provider", {
      logs,
      selected: state.model.id,
      actual: model.requests[0].model,
      matched: call.id,
      stats,
      failedRouteRequests: 0,
    });
  } finally {
    await pipe.stop();
    await close();
  }
});

test("F30 EXT-07 local llama router, classifier and both OpenRouter image protocols", { timeout: 40000 }, async () => {
  const { model, plan, cwd, close } = await setup();
  const requests: { url: string; body: string }[] = [];
  const usage = { prompt_tokens: 4, completion_tokens: 7, cost: 0.012, is_byok: false };
  const image = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  let autoload = false;
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const url = req.url ?? "";
    requests.push({ url, body });
    res.setHeader("content-type", "application/json");
    if (url === "/models")
      res.end(
        JSON.stringify({
          data: ["loaded", "unloaded", "sleeping"].map((value) => ({ id: "p14-" + value, status: { value } })),
        }),
      );
    else if (url.startsWith("/props")) res.end(JSON.stringify({ models_autoload: autoload }));
    else if (url === "/v1/systemone")
      res.end(
        JSON.stringify({
          answers: {
            sentiment: { type: "choice", choice: "happy", probabilities: { happy: 1, sad: 0 }, confidence: 1 },
          },
          usage: { input_tokens: 5, output_tokens: 1 },
        }),
      );
    else if (url === "/v1/images")
      res.end(JSON.stringify({ data: [{ b64_json: image, media_type: "image/png" }], usage }));
    else if (url === "/v1/chat/completions" && body.includes("p14-unloaded")) {
      res.setHeader("content-type", "text/event-stream");
      res.end(
        'data: {"choices":[{"index":0,"delta":{"role":"assistant","content":"P14_AUTOLOAD"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n',
      );
    } else if (url === "/v1/chat/completions")
      res.end(
        JSON.stringify({
          choices: [
            { finish_reason: "stop", message: { images: [{ image_url: { url: "data:image/png;base64," + image } }] } },
          ],
          usage,
        }),
      );
    else {
      res.statusCode = 404;
      res.end("{}");
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const root = "http://127.0.0.1:" + address.port;
  try {
    const base = import.meta.resolve("@earendil-works/pi-coding-agent");
    const { createLlamaProvider } = await import(new URL("extensions/llama/provider.js", base).href);
    const { provider } = createLlamaProvider();
    const refresh = () =>
      provider.refreshModels({
        allowNetwork: true,
        credential: { type: "api_key", key: "fixture", env: { LLAMA_BASE_URL: root } },
        signal: AbortSignal.timeout(3000),
        publish: async ({ update }: { update: () => void }) => {
          update();
          return true;
        },
      });
    const ids = () => provider.getModels().map((m: { id: string }) => m.id);
    await refresh();
    assert.deepEqual(ids(), ["p14-loaded", "p14-sleeping"]);
    autoload = true;
    await refresh();
    assert.deepEqual(ids(), ["p14-loaded", "p14-unloaded", "p14-sleeping"]);
    assert.equal(
      requests.some((r) => r.url.includes("p14-unloaded")),
      false,
    );
    const answer = await provider
      .streamSimple(
        provider.getModels()[1],
        { messages: [{ role: "user", content: "wake up", timestamp: Date.now() }] },
        { apiKey: "fixture", maxRetries: 0 },
      )
      .result();
    assert.match(JSON.stringify(answer), /P14_AUTOLOAD/);
    const ext = join(cwd, "fixture-models.ts");
    const ai = import.meta.resolve("@earendil-works/pi-ai");
    await writeFile(
      ext,
      [
        "export default function(pi){const baseUrl=" + JSON.stringify(root + "/v1") + ";",
        'const catalog=["typesafe-system-one","openrouter-images","openrouter-chat-images"].map((api,i)=>({api,id:api,name:api,baseUrl,type:i?"image":"classifier",provider:"fixture-api",input:["text","image"],output:["image"],cost:{input:0,output:0,cacheRead:0,cacheWrite:0}}));',
        'pi.registerProvider({id:"fixture-api",name:"Fixture",baseUrl,auth:{apiKey:{name:"Local",check:async()=>({type:"api_key",source:"local"}),resolve:async()=>({auth:{apiKey:"test"},source:"local"})}},getModels:()=>[],getAllModels:()=>catalog,',
        "classify:async(...a)=>(await import(" +
          JSON.stringify(new URL("api/typesafe-system-one.js", ai).href) +
          ")).classify(...a),",
        "generateImages:async(...a)=>(await import(" +
          JSON.stringify(new URL("api/", ai).href) +
          '+a[0].api+".js")).generateImages(...a)});}',
      ].join("\n"),
    );
    const code = [
      'const id=id=>({provider:"fixture-api",id});',
      'const decision=await models.classify(id("typesafe-system-one"),{state:{value:"P14_REVIEW"},questions:{sentiment:{type:"choice",instructions:"choose",criteria:{happy:"yes",sad:"no"}}}});',
      "const results=[decision];",
      'for(const api of ["openrouter-images","openrouter-chat-images"]){const r=await models.generateImages(id(api),{input:[{type:"text",text:"P14_PIXEL"}]});results.push({type:r.output[0]?.type,mime:r.output[0]?.mimeType,usage:r.usage,error:r.errorMessage});}',
      "return results;",
    ].join("\n");
    model.planTool("codemode", { code }, "P14 model calls complete");
    const pipe = nativePipe(
      plan({
        command: "print",
        messages: ["run classifier"],
        tools: "codemode",
        extensions: [ext, "builtin:codemode"],
      }),
    );
    await pipe.done;
    assert.equal(pipe.view().code, 0, pipe.view().stderr);
    const data = String(model.requests[1]?.messages.at(-1)?.content);
    assert.match(data, /happy/);
    assert.equal(data.match(/image\/png/g)?.length, 2, data);
    assert.equal(data.match(/"totalTokens":\s*11/g)?.length, 2, data);
    assert.match(data, /"totalTokens":\s*6/);
    for (const path of ["/v1/images", "/v1/chat/completions"])
      assert.ok(requests.some((r) => r.url === path && r.body.includes("P14_PIXEL")));
    assert.ok(requests.some((r) => r.url === "/v1/systemone" && r.body.includes("P14_REVIEW")));
    model.assertDrained();
    server.close();
    await assert.rejects(refresh(), /Could not reach/);
    await record("model-apis", { requests, outputs: data, localFailure: true });
  } finally {
    server.closeAllConnections();
    server.close();
    await close();
  }
});

test("F26 F58 auth status and expiry use Pi exit codes with synthetic credentials only", async () => {
  const { plan, profile, close } = await setup();
  const secret = "SYNTHETIC_P14_API";
  const evidence: { code: number | null | undefined; status: string }[] = [];
  try {
    async function status(provider: string, expected: number, credential?: object) {
      await writeFile(join(profile, "auth.json"), JSON.stringify(credential ? { [provider]: credential } : {}), {
        mode: 0o600,
      });
      const pipe = nativePipe(
        plan({ command: "auth check", args: ["--provider", provider, "--json", "--no-refresh"] }),
      );
      await pipe.done;
      const v = pipe.view();
      assert.equal(v.code, expected, v.stderr + " " + v.stdout);
      assert.ok(!v.stdout.includes(secret));
      const response = JSON.parse(v.stdout);
      assert.equal(response.status, ["ready", "not_ready", "invalid"][expected]);
      evidence.push({ code: v.code, status: response.status });
    }
    await status("openai", 1);
    await status("openai", 0, { type: "api_key", key: secret });
    await status("p14-nonexistent-provider", 1);
    const invalid = nativePipe(
      plan({
        command: "auth check",
        args: ["--model", "p14-no-such-provider/p14-no-such-model", "--json", "--no-refresh"],
      }),
    );
    await invalid.done;
    assert.equal(invalid.view().code, 2);
    assert.equal(JSON.parse(invalid.view().stdout).status, "invalid");
    const base = import.meta.resolve("@earendil-works/pi-coding-agent");
    const { resolveCredentialForPrint } = await import(new URL("cli/credential-print.js", base).href);
    const { parseAuthCommand } = await import(new URL("cli/auth-command.js", base).href);
    const minExpiry = parseAuthCommand([
      "auth",
      "print-bearer-token",
      "--provider",
      "fixture",
      "--min-expiry",
      "15m",
    ]).minExpiryMs;
    assert.equal(minExpiry, 900000);
    const args = { provider: "fixture", messages: [], fileArgs: [], unknownFlags: new Map() };
    const resolveToken = (remaining: number) =>
      resolveCredentialForPrint(
        args,
        {
          listCredentials: async () => [{ providerId: "fixture", type: "oauth" }],
          getProvider: () => ({ id: "fixture" }),
          getAuth: async (_: string, options: { minOAuthValidityMs: number }) =>
            remaining >= options.minOAuthValidityMs ? { auth: { apiKey: secret } } : undefined,
        },
        "bearer_token",
        minExpiry,
        AbortSignal.timeout(2000),
      );
    assert.equal(await resolveToken(minExpiry), secret);
    await assert.rejects(resolveToken(minExpiry - 1), /No usable/);
    await record("auth", {
      evidence,
      invalid: invalid.view().code,
      minExpiry,
      belowMinimumRejected: true,
      credentialPrinted: false,
    });
  } finally {
    await close();
  }
});

test("F31 F34 F38 F50 native CLI package scope, cross-directory fork and standalone export", {
  timeout: 40000,
}, async () => {
  const { cwd, plan, model, profile, close } = await setup();
  const invoke = async (d: Partial<RunDraft>) => {
    const pipe = nativePipe(plan(d));
    await pipe.done;
    assert.equal(pipe.view().code, 0, pipe.view().stderr + " " + pipe.view().stdout.slice(-220));
    return pipe.view().stdout;
  };
  try {
    const pkg = join(cwd, "local package");
    await mkdir(join(pkg, "prompts"), { recursive: true });
    await writeFile(
      join(pkg, "package.json"),
      JSON.stringify({ name: "p14-local", version: "1.0.0", pi: { prompts: ["./prompts"] } }),
    );
    await writeFile(join(pkg, "prompts", "demo.md"), "P14_DEMO $1");
    await invoke({ command: "install", args: [pkg] });
    assert.match(await invoke({ command: "list", args: [] }), /local package/);
    await invoke({ command: "remove", args: [pkg] });
    assert.doesNotMatch(await invoke({ command: "list", args: [] }), /local package/);
    await invoke({ command: "install", args: [pkg, "--local", "--approve"] });
    const settings = join(cwd, ".pi", "settings.json");
    assert.match(await readFile(settings, "utf8"), /local package/);
    const refused = nativePipe(plan({ command: "uninstall", args: [pkg, "-l"] }));
    await refused.done;
    assert.notEqual(refused.view().code, 0);
    assert.match(await readFile(settings, "utf8"), /local package/);
    await invoke({ command: "uninstall", args: [pkg, "-l", "--approve"] });
    assert.doesNotMatch(await readFile(settings, "utf8"), /local package/);
    const sessions = join(profile, "sessions-p14");
    model.planText("P14_PARENT");
    await invoke({ sessionDir: sessions, session: "session-id", locator: "p14-parent", messages: ["first turn"] });
    const files = await readdir(sessions);
    assert.equal(files.length, 1);
    const parent = join(sessions, files[0]);
    const original = await readFile(parent, "utf8");
    const childCwd = join(cwd, "other");
    await mkdir(childCwd);
    model.planText("P14_CHILD");
    await invoke({
      command: "json",
      sessionDir: sessions,
      session: "fork",
      locator: parent,
      newSessionId: "p14-fork",
      cwd: childCwd,
      messages: ["follow up"],
    });
    const child = (await readdir(sessions)).find((f) => f !== files[0]);
    assert.ok(child);
    const copy = await readFile(join(sessions, child), "utf8");
    assert.equal(JSON.parse(copy.split("\n")[0]).cwd, childCwd);
    assert.equal(JSON.parse(copy.split("\n")[0]).id, "p14-fork");
    assert.equal(JSON.parse(original.split("\n")[0]).id, "p14-parent");
    assert.match(copy, /P14_PARENT/);
    assert.match(copy, /P14_CHILD/);
    assert.equal(await readFile(parent, "utf8"), original);
    const html = join(cwd, "export.html");
    await invoke({ command: "export", args: [parent, html] });
    const body = await readFile(html, "utf8");
    assert.match(body, /<html/i);
    const encoded = body.match(/<script id="session-data"[^>]*>([^<]+)<\/script>/)?.[1];
    assert.ok(encoded);
    const payload = Buffer.from(encoded, "base64").toString("utf8");
    assert.match(payload, /P14_PARENT/);
    assert.doesNotMatch(payload, /P14_CHILD/);
    model.assertDrained();
    await record("cli-files", {
      userPackage: true,
      localPackage: true,
      parentUnchanged: true,
      newSessionId: true,
      exportBytes: Buffer.byteLength(body),
    });
  } finally {
    await close();
  }
});
