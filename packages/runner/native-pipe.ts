import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import type { Writable } from "node:stream";
import type { NativeRun, RpcInput, RunCommand } from "../contracts/automation.js";
import { answer, Frames, parseFrame, request } from "../pi-adapter/rpc-protocol.js";

export interface NativePlan {
  node: string;
  cli: string;
  cwd: string;
  args: string[];
  env: NodeJS.ProcessEnv;
  command: RunCommand;
  stdin: string;
  secrets: string[];
  key?: string;
}
const limit = 1024 * 1024;
export function nativePipe(plan: NativePlan, id: string = randomUUID()) {
  const rpc = plan.command === "rpc";
  const structured = rpc || plan.command === "json";
  const item: NativeRun = {
    id,
    command: plan.command,
    status: "running",
    stdout: "",
    stderr: "",
    errors: [],
    sent: [],
    truncated: false,
    notifications: [],
    sequence: 0,
  };
  const pending = new Map<string, string>();
  const child = spawn(
    plan.node,
    ["--import", new URL("native-bootstrap.js", import.meta.url).href, plan.cli, ...plan.args],
    {
      cwd: plan.cwd,
      env: { ...plan.env, ...(plan.key ? { HADIS_NATIVE_SECRET_FD: "3" } : {}) },
      windowsHide: true,
      detached: process.platform !== "win32",
      stdio: ["pipe", "pipe", "pipe", plan.key ? "pipe" : "ignore"],
    },
  );
  const { stdin, stdout, stderr } = child;
  if (!stdin || !stdout || !stderr) throw new Error("Pi pipes unavailable.");
  const inputPipe = stdin;
  const streams = { stdout, stderr };
  const closed = Promise.withResolvers<void>();
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let dialogTimeout: ReturnType<typeof setTimeout> | undefined;
  let ended = false;
  let blocked = false;
  let editorText = "";
  let sentBytes = 0;
  let stopping = false;
  const masks = [...new Set(plan.secrets.flatMap((secret) => [secret, JSON.stringify(secret).slice(1, -1)]))]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  const redact = (s: string) => {
    let value = s;
    for (const secret of masks) if (secret) value = value.replaceAll(secret, "[redacted]");
    return value
      .replace(/(Bearer\s+)[^\s"\\]+/gi, "$1[redacted]")
      .replace(
        /("(?:apiKey|password|access_token|refresh_token|client_secret|authorization)"\s*:\s*")[^"]*/gi,
        "$1[redacted]",
      );
  };
  function issue(message: string) {
    item.errors = [...item.errors.slice(-19), message];
    item.sequence++;
  }
  function signal(force: boolean) {
    if (!child.pid || ended) return;
    const sig = force ? "SIGKILL" : "SIGTERM";
    try {
      if (process.platform === "win32") child.kill(sig);
      else process.kill(-child.pid, sig);
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ESRCH")) issue("Cannot signal Pi group.");
    }
  }
  function stop(graceful = false) {
    if (!ended && !stopping) {
      stopping = true;
      item.status = "stopping";
      item.prompt = undefined;
      clearTimeout(dialogTimeout);
      item.sequence++;
      if (graceful && rpc) inputPipe.end();
      else {
        item.status = "cancelled";
        signal(false);
      }
      deadline = setTimeout(() => signal(true), 2500);
    }
    return closed.promise;
  }

  function write(payload: object, log = payload) {
    if (ended || stopping || !rpc || !inputPipe.writable)
      throw new Error("RPC disconnected. Reopen the saved session.");
    if (blocked) throw new Error("Wait for the Pi input pipe to drain.");
    const wire = JSON.stringify(payload) + "\n";
    if (Buffer.byteLength(wire) > 8 * 1024 * 1024) throw new Error("RPC input too large.");
    blocked = !inputPipe.write(wire);
    const record = redact(JSON.stringify(log));
    item.sent.push(record);
    sentBytes += record.length;
    while (sentBytes > limit || item.sent.length > 256) {
      sentBytes -= item.sent.shift()?.length ?? 0;
      item.truncated = true;
    }
    item.sequence++;
  }
  inputPipe.on("drain", () => {
    blocked = false;
  });
  inputPipe.on("error", () => {
    if (!ended && !stopping) {
      issue("Pi closed stdin.");
      void stop();
    }
  });
  child.once("error", () => issue("Pi did not start."));
  function command(input: RpcInput) {
    if (pending.size >= 64) throw new Error("Wait for a pending Pi response.");
    const id = randomUUID();
    const record = request(input, id);
    write(
      record,
      "images" in record && record.images ? { ...record, images: record.images.map((i) => i.mimeType) } : record,
    );
    pending.set(id, input.type);
    return id;
  }
  const frames = new Frames((line) => {
    const event = parseFrame(line, pending, rpc);
    if (event.commands)
      item.commands = event.commands.map((entry) => ({
        name: redact(entry.name),
        source: entry.source,
        description: entry.description && redact(entry.description),
        path: entry.path && redact(entry.path),
      }));
    if (event.replaced) item.commands = undefined;
    if (event.session) item.sessionFile = event.session.sessionFile;
    if (event.replaced && !stopping) command({ type: "get_state" });
    if (!event.dialog || stopping) return;
    const d = event.dialog;
    if ("title" in d && d.method !== "setTitle") {
      if (item.prompt) {
        write(answer(d, d.id, null));
        return;
      }
      item.prompt =
        d.method === "editor"
          ? { ...d, initial: d.prefill ?? editorText }
          : d.method === "input"
            ? { ...d, initial: d.placeholder }
            : d;
      if (event.timeout)
        dialogTimeout = setTimeout(() => {
          if (item.prompt?.id === d.id) {
            item.prompt = undefined;
            item.sequence++;
          }
        }, event.timeout);
      return;
    }
    if (d.method === "set_editor_text") editorText = d.text;
    item.notifications = [...item.notifications.slice(-15), redact(JSON.stringify(d))];
  }, issue);
  if (structured)
    stdout.on("data", (chunk: Buffer) => {
      if (ended || item.status === "cancelled") return;
      try {
        frames.push(chunk);
      } catch {
        issue("Exceeded Pi protocol frame limit.");
        void stop();
      }
    });
  function collect(stream: "stdout" | "stderr", value: string) {
    if (ended || item.status === "cancelled") return;
    const joined = item[stream] + value;
    const cut = joined.length - limit;
    if (cut > 0) {
      const lf = joined.indexOf("\n", cut);
      item[stream] = joined.slice(stream === "stdout" && structured && lf >= 0 ? lf + 1 : cut);
      item.truncated = true;
    } else item[stream] = joined;
    item.sequence++;
  }
  for (const stream of ["stdout", "stderr"] as const) {
    const decoder = new TextDecoder();
    streams[stream].on("data", (bytes: Buffer) => collect(stream, decoder.decode(bytes, { stream: true })));
    streams[stream].on("end", () => {
      collect(stream, decoder.decode());
      if (structured && stream === "stdout" && item.status !== "cancelled") {
        try {
          frames.push(Buffer.alloc(0), true);
        } catch {
          issue("Incomplete Pi protocol frame.");
        }
      }
    });
  }
  if (rpc) command({ type: "get_state" });
  child.once("spawn", () => {
    if (stopping) return;
    if (plan.key) {
      const pipe = child.stdio[3] as Writable;
      pipe.on("error", () => {
        issue("One-time credential delivery failed.");
        void stop();
      });
      pipe.end(plan.key);
    }
    if (!rpc) inputPipe.end(plan.stdin);
  });
  child.once("exit", () => signal(true));
  child.once("close", (code, sig) => {
    ended = true;
    clearTimeout(deadline);
    clearTimeout(dialogTimeout);
    item.prompt = undefined;
    item.code = code;
    item.signal = sig;
    if (item.status !== "cancelled") {
      if (rpc && pending.size) issue("RPC disconnected with " + pending.size + " unanswered requests.");
      item.status = code === 0 && !sig && !item.errors.length ? "completed" : "failed";
    }
    item.sequence++;
    closed.resolve();
  });
  function safeText(s: string) {
    // A credential may be split across two reads. Hold a matching trailing prefix until resolved.
    if (!ended)
      for (const key of masks) {
        for (let length = Math.min(s.length, key.length - 1); length > 0; length--) {
          if (s.endsWith(key.slice(0, length))) {
            s = s.slice(0, -length);
            break;
          }
        }
      }
    return redact(s);
  }
  return {
    id,
    done: closed.promise,
    stop,
    command,
    get running() {
      return !ended;
    },
    view(): NativeRun {
      const prompt =
        item.prompt &&
        JSON.parse(
          JSON.stringify(item.prompt, (k, v) =>
            typeof v === "string" && k !== "id" && k !== "method" ? redact(v) : v,
          ),
        );
      return structuredClone({ ...item, prompt, stdout: safeText(item.stdout), stderr: safeText(item.stderr) });
    },
    reply(promptId: string, value: string | boolean | null) {
      const reply = answer(item.prompt, promptId, value);
      write(reply, { type: reply.type, id: promptId, cancelled: value === null });
      clearTimeout(dialogTimeout);
      item.prompt = undefined;
    },
  };
}
export type Pipe = ReturnType<typeof nativePipe>;
