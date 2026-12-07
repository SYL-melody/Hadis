import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import { promisify } from "node:util";
import { prepareCompatibilityProfile } from "../../packages/pi-adapter/cli-runtime.js";
import type { FakeProvider } from "../support/fake-provider.js";

const run = promisify(execFile);

interface Runtime {
  node: string;
  cli: string;
  appDirectory: string;
  env: NodeJS.ProcessEnv;
}

export function installedRuntime(resources: string, env: NodeJS.ProcessEnv): Runtime {
  const appDirectory = join(resources, "app");
  return {
    node: join(resources, "node", ...(process.platform === "win32" ? ["node.exe"] : ["bin", "node"])),
    cli: join(appDirectory, "node_modules", "@earendil-works", "pi-coding-agent", "dist", "bundle", "cli.js"),
    appDirectory,
    env,
  };
}

interface RecordFromPi {
  type: string;
  id?: string;
  command?: string;
  success?: boolean;
  data?: { disposition?: string };
  aborted?: boolean;
  version?: number;
  message?: { role?: string; content?: { type: string; text?: string }[] };
}

function assertResponse(records: RecordFromPi[], expected: string) {
  assert.ok(records.some((record) => record.type === "agent_settled" && record.aborted === false));
  const message = records.findLast((record) => record.type === "message_end" && record.message?.role === "assistant")?.message;
  assert.equal(message?.content?.filter((part) => part.type === "text").map((part) => part.text).join(""), expected);
}

async function rpc(node: string, args: string[], env: NodeJS.ProcessEnv, cwd: string, prompt: string) {
  const child = spawn(node, [...args, "--mode", "rpc"], { env, cwd, stdio: "pipe" });
  const signal = AbortSignal.timeout(25_000);
  const closed = once(child, "close", { signal });
  const interaction = Promise.withResolvers<void>();
  const records: RecordFromPi[] = [];
  let pending = "";
  let stderr = "";
  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk: string) => { stderr += chunk; });
  child.stdout.on("data", (chunk: string) => {
    pending += chunk;
    const lines = pending.split("\n");
    pending = lines.pop() ?? "";
    try {
      for (const line of lines) if (line.trim()) records.push(JSON.parse(line));
      if (records.some((record) => record.type === "agent_settled") &&
          records.some((record) => record.type === "response" && record.id === "m05-rpc")) interaction.resolve();
    } catch (error) {
      interaction.reject(error);
    }
  });
  child.stdin.on("error", interaction.reject);
  child.stdin.write(`${JSON.stringify({ type: "prompt", id: "m05-rpc", message: prompt })}\n`);
  try {
    await Promise.race([interaction.promise, closed.then(([code]) => {
      throw new Error(`Pi RPC exited before settling (${code}). ${stderr}`);
    })]);
    const matching = records.find((record) => record.id === "m05-rpc");
    assert.equal(matching?.type, "response");
    assert.equal(matching.command, "prompt");
    assert.equal(matching.success, true);
    assert.equal(matching.data?.disposition, "started");
    child.stdin.end();
    const [code, exitSignal] = await closed;
    assert.equal(code, 0, stderr);
    assert.equal(exitSignal, null);
    return { records, accepted: matching, stderr, code };
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
  }
}

export async function verifyInstalledCli(runtime: Runtime, provider: FakeProvider, work: string, fixture: string) {
  const profile = await prepareCompatibilityProfile(fixture, provider.endpoint);
  const env = { ...runtime.env, PI_OFFLINE: "1", PI_CODING_AGENT_DIR: profile.path };
  const args = [runtime.cli, ...profile.modelArgs, "--no-session", "--no-extensions", "--no-skills", "--no-context-files"];
  async function oneShot(extra: string[]) {
    const execution = run(runtime.node, [...args, ...extra], { cwd: work, env, timeout: 25_000 });
    execution.child.stdin?.end();
    return execution;
  }
  try {
    const initial = provider.requests.length;
    provider.planText("M05_PRINT_REPLY");
    const print = await oneShot(["--print", "M05_PRINT_PROMPT"]);
    assert.equal(print.stdout.trim(), "M05_PRINT_REPLY");
    provider.planText("M05_JSON_REPLY");
    const json = await oneShot(["--mode", "json", "M05_JSON_PROMPT"]);
    const records = json.stdout.trim().split("\n").map((line) => JSON.parse(line) as RecordFromPi);
    assert.equal(records[0]?.type, "session");
    assert.equal(records[0]?.version, 3);
    assertResponse(records, "M05_JSON_REPLY");
    provider.planText("M05_RPC_REPLY");
    const rpcReply = await rpc(runtime.node, args, env, work, "M05_RPC_PROMPT");
    assertResponse(rpcReply.records, "M05_RPC_REPLY");
    assert.equal(provider.requests.length - initial, 3);
    const requests = provider.requests.slice(initial).map((request) => {
      const message = request.messages.findLast((item) => item.role === "user");
      const content = message?.content;
      return { model: request.model, prompt: typeof content === "string" ? content :
        (content as { type: string; text: string }[]).filter((part) => part.type === "text").map((part) => part.text).join("") };
    });
    assert.deepEqual(requests.map(({ prompt }) => prompt), ["M05_PRINT_PROMPT", "M05_JSON_PROMPT", "M05_RPC_PROMPT"]);
    provider.assertDrained();
    return {
      requests,
      print: { stdout: print.stdout.trim(), stderr: print.stderr.trim(), exitCode: 0 },
      json: { headerVersion: records[0].version, eventTypes: records.map(({ type }) => type), reply: "M05_JSON_REPLY",
        stderr: json.stderr.trim(), exitCode: 0 },
      rpc: { response: rpcReply.accepted, eventTypes: rpcReply.records.map(({ type }) => type), reply: "M05_RPC_REPLY",
        stderr: rpcReply.stderr.trim(), exitCode: rpcReply.code },
    };
  } finally {
    await profile.close();
  }
}

export async function verifyInstalledAssets(runtime: Runtime) {
  const options = { cwd: runtime.appDirectory, env: runtime.env, timeout: 25_000 };
  const { stdout } = await run(runtime.node, ["--input-type=module", "-e", `
    import assert from "node:assert/strict";
    import { once } from "node:events";
    import { readFile } from "node:fs/promises";
    import { Worker } from "node:worker_threads";
    import { QuickJS } from "quickjs-wasi";
    const dist = new URL("./", import.meta.resolve("@earendil-works/pi-coding-agent"));
    const theme = JSON.parse(await readFile(new URL("modes/interactive/theme/dark.json", dist), "utf8"));
    assert.equal(theme.name, "dark");
    const wasm = await readFile(new URL(import.meta.resolve("quickjs-wasi/quickjs.wasm")));
    using vm = await QuickJS.create({ wasm });
    using value = vm.evalCode("6 * 7");
    assert.equal(value.toNumber(), 42);
    const png = new Uint8Array(await readFile(new URL("modes/interactive/assets/clankolas.png", dist)));
    const worker = new Worker(new URL("bundle/chunks/image-resize-worker.js", dist), { execArgv: [] });
    try {
      worker.postMessage({ inputBytes: png, mimeType: "image/png", options: { maxWidth: 16, maxHeight: 16 } });
      const [reply] = await once(worker, "message", { signal: AbortSignal.timeout(10000) });
      assert.equal(reply.type, "pi:image-resize-response");
      const result = reply.result;
      assert.ok(result?.wasResized, reply.error);
      assert.ok(result.width <= 16 && result.height <= 16);
      console.log(JSON.stringify({ theme: theme.name, asset: "clankolas.png", quickjsResult: value.toNumber(),
        worker: "image-resize-worker.js", workerImage: { width: result.width, height: result.height } }));
    } finally { await worker.terminate(); }
  `], options);
  return JSON.parse(stdout);
}
