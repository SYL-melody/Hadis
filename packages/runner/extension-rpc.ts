import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { StringDecoder } from "node:string_decoder";
import { z } from "zod";
import type { ExtensionPrompt, ExtensionView } from "../contracts/resources.js";
import { type PiCliHost, piCliRuntime, prepareCompatibilityProfile } from "../pi-adapter/cli-runtime.js";

const headline = z.string().max(512);
const uuid = z.uuid();
const response = z.object({ type: z.literal("response"), id: uuid, command: z.string(), success: z.boolean(),
  data: z.object({ commands: z.array(z.object({ name: z.string().max(96), source: z.string() })).max(256).optional() }).optional() });
const ui = z.discriminatedUnion("method", [
  z.object({ method: z.literal("confirm"), id: uuid, title: headline, message: z.string().max(8192) }),
  z.object({ method: z.literal("select"), id: uuid, title: headline, options: z.array(headline).min(1).max(48) }),
  z.object({ method: z.literal("input"), id: uuid, title: headline, placeholder: headline.optional() }),
  z.object({ method: z.literal("editor"), id: uuid, title: headline, prefill: z.string().max(8192).optional() }),
  z.object({ method: z.literal("notify"), id: uuid, message: z.string().max(8192) }),
  z.object({ method: z.literal("setStatus"), id: uuid, statusKey: headline, statusText: headline.optional() }),
  z.object({ method: z.literal("setTitle"), id: uuid, title: headline }),
  z.object({ method: z.literal("setWidget"), id: uuid, widgetKey: headline, widgetLines: z.array(headline).max(16).optional(),
    widgetPlacement: z.enum(["aboveEditor", "belowEditor"]).optional() }),
  z.object({ method: z.literal("set_editor_text"), id: uuid, text: z.string().max(8192) }),
]);

export async function openExtensionRpc(options: PiCliHost & {
  dataDir: string; workspace: string; extensionPath: string; name: string; endpoint: string; assertCurrent: () => Promise<void>;
}) {
  const profile = await prepareCompatibilityProfile(options.dataDir, options.endpoint);
  const runtime = piCliRuntime(options);
  try { await options.assertCurrent(); }
  catch (error) { await profile.close(); throw error; }
  const child = spawn(runtime.node, [runtime.cli, ...profile.tuiArgs, "--no-approve", "--mode", "rpc",
    "--no-tools", "--extension", options.extensionPath], {
    cwd: options.workspace, env: { ...runtime.env, PI_CODING_AGENT_DIR: profile.path },
    detached: process.platform !== "win32", windowsHide: true, stdio: ["pipe", "pipe", "pipe"],
  });
  const view: ExtensionView = { runId: randomUUID(), name: options.name, status: "starting", commands: [] };
  const listId = randomUUID();
  let invocation: string | undefined;
  let editorText: string | undefined;
  let ended = false;
  let cleanup: Promise<void> | undefined;
  const exited = Promise.withResolvers<void>();
  const decoder = new StringDecoder("utf8");
  let buffer = "";
  const send = (record: object) => {
    if (ended || !child.stdin.writable) throw new Error("The extension process is closed.");
    child.stdin.write(`${JSON.stringify(record)}\n`);
  };
  function stop(force: boolean) {
    if (ended || !child.pid) return;
    try {
      if (process.platform === "win32") child.kill(force ? "SIGKILL" : "SIGTERM");
      else process.kill(-child.pid, force ? "SIGKILL" : "SIGTERM");
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ESRCH")) throw error;
    }
  }
  function close() {
    if (cleanup) return cleanup;
    stop(false);
    const deadline = setTimeout(() => stop(true), 2000);
    cleanup = exited.promise.finally(() => clearTimeout(deadline));
    return cleanup;
  }
  function fail(message: string) {
    view.status = "failed";
    view.notice = message;
    view.prompt = undefined;
    void close().catch(console.error);
  }
  const startup = setTimeout(() => fail("The Pi extension did not start in time."), 60_000);
  let commandDeadline: ReturnType<typeof setTimeout> | undefined;
  child.stderr.resume();
  child.stdin.on("error", () => { if (!ended) fail("The Pi extension connection closed."); });
  child.on("error", () => fail("The Pi extension process could not start."));
  child.once("close", (code) => {
    // Terminate ordinary descendants in the compatibility process group.
    stop(true);
    ended = true;
    clearTimeout(startup);
    clearTimeout(commandDeadline);
    view.prompt = undefined;
    if (view.status !== "failed") view.status = cleanup || code === 0 ? "closed" : "failed";
    void profile.close().catch(console.error).finally(exited.resolve);
  });
  function processLine(line: string) {
    let value: unknown;
    try { value = JSON.parse(line); }
    catch { return; }
    if (value && typeof value === "object" && "type" in value && value.type === "extension_ui_request") {
      const checked = ui.safeParse(value);
      if (!checked.success) return;
      const event = checked.data;
      if (event.method === "notify") { view.notice = event.message; return; }
      if (event.method === "setTitle") { view.title = event.title; return; }
      if (event.method === "setStatus") {
        const statuses = (view.statuses ?? []).filter(({ key }) => key !== event.statusKey);
        if (event.statusText !== undefined) statuses.push({ key: event.statusKey, text: event.statusText });
        view.statuses = statuses.slice(-16);
        return;
      }
      if (event.method === "setWidget") {
        const widgets = (view.widgets ?? []).filter(({ key }) => key !== event.widgetKey);
        if (event.widgetLines) widgets.push({ key: event.widgetKey, lines: event.widgetLines, placement: event.widgetPlacement });
        view.widgets = widgets.slice(-16);
        return;
      }
      if (event.method === "set_editor_text") { editorText = event.text; return; }
      if (view.prompt) { send({ type: "extension_ui_response", id: event.id, cancelled: true }); return; }
      const prompt: ExtensionPrompt = event.method === "input" ? { id: event.id, method: "input", title: event.title, initial: event.placeholder }
        : event.method === "editor" ? { id: event.id, method: "editor", title: event.title, initial: event.prefill ?? editorText } : event;
      view.prompt = prompt;
      return;
    }
    const parsed = response.safeParse(value);
    if (!parsed.success) return;
    const reply = parsed.data;
    if (reply.id === listId && reply.command === "get_commands" && view.status === "starting") {
      clearTimeout(startup);
      if (!reply.success) { fail("Pi did not list the extension commands."); return; }
      view.commands = [...new Set(reply.data?.commands?.filter(({ name, source }) =>
        source === "extension" && /^[a-zA-Z0-9][a-zA-Z0-9:_.-]*$/.test(name)).map(({ name }) => name))];
      view.status = "ready";
    } else if (reply.id === invocation && reply.command === "prompt") {
      clearTimeout(commandDeadline);
      invocation = undefined;
      if (!reply.success) { fail("Pi rejected the extension command."); return; }
      view.status = "ready";
    }
  }
  child.stdout.on("data", (bytes: Buffer) => {
    if (view.status === "failed" || ended) return;
    buffer += decoder.write(bytes);
    if (buffer.length > 1024 * 1024) { fail("The extension produced an oversized RPC message."); return; }
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    try { for (const line of lines) processLine(line); }
    catch { fail("The Pi extension connection stopped."); }
  });
  child.once("spawn", () => send({ type: "get_commands", id: listId }));
  return {
    view: () => structuredClone(view),
    close,
    command(command: string) {
      if (view.status !== "ready" || view.prompt || !view.commands.includes(command)) throw new Error("Choose a registered command in the active extension.");
      invocation = randomUUID();
      view.status = "running";
      view.notice = undefined;
      commandDeadline = setTimeout(() => fail("The extension command timed out."), 90_000);
      send({ type: "prompt", id: invocation, message: `/${command}` });
    },
    reply(promptId: string, value: string | boolean | null) {
      const prompt = view.prompt;
      if (!prompt || prompt.id !== promptId ||
          (value !== null && (prompt.method === "confirm" ? typeof value !== "boolean"
            : typeof value !== "string" || prompt.method === "select" && !prompt.options.includes(value)))) {
        throw new Error("The extension dialog is stale or the response does not match it.");
      }
      view.prompt = undefined;
      if (prompt.method === "editor" && typeof value === "string") editorText = value;
      send({ type: "extension_ui_response", id: promptId,
        ...(value === null ? { cancelled: true } : typeof value === "boolean" ? { confirmed: value } : { value }) });
    },
  };
}
