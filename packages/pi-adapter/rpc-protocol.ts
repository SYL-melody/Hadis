import { z } from "zod";
import type { RpcCommand, RpcExtensionUIResponse } from "@earendil-works/pi-coding-agent";
import type { RpcInput } from "../contracts/automation.js";
import type { ExtensionPrompt } from "../contracts/resources.js";
const uuid = z.uuid();
const headline = z.string().max(512);
export const ui = z.discriminatedUnion("method", [
  z.object({ method: z.literal("confirm"), id: uuid, title: headline, message: z.string().max(8192) }),
  z.object({ method: z.literal("select"), id: uuid, title: headline, options: z.array(headline).min(1).max(48) }),
  z.object({ method: z.literal("input"), id: uuid, title: headline, placeholder: headline.optional() }),
  z.object({ method: z.literal("editor"), id: uuid, title: headline, prefill: z.string().max(8192).optional() }),
  z.object({ method: z.literal("notify"), id: uuid, message: z.string().max(8192) }),
  z.object({ method: z.literal("setStatus"), id: uuid, statusKey: headline, statusText: headline.optional() }),
  z.object({ method: z.literal("setTitle"), id: uuid, title: headline }),
  z.object({
    method: z.literal("setWidget"),
    id: uuid,
    widgetKey: headline,
    widgetLines: z.array(headline).max(16).optional(),
    widgetPlacement: z.enum(["aboveEditor", "belowEditor"]).optional(),
  }),
  z.object({ method: z.literal("set_editor_text"), id: uuid, text: z.string().max(8192) }),
]);

// Compilation must fail when the pinned SDK changes its command set.
type Covers<T extends never> = T;
export type CommandDrift = Covers<Exclude<RpcCommand["type"], RpcInput["type"]>>;
export function request(input: RpcInput, id: string): RpcCommand {
  return { ...input, id };
}
export function answer(
  prompt: ExtensionPrompt | undefined,
  id: string,
  value: string | boolean | null,
): RpcExtensionUIResponse {
  if (!prompt || prompt.id !== id) throw new Error("Stale extension dialog.");
  if (value === null) return { type: "extension_ui_response", id, cancelled: true };
  if (prompt.method === "confirm" && typeof value === "boolean")
    return { type: "extension_ui_response", id, confirmed: value };
  if (
    prompt.method !== "confirm" &&
    typeof value === "string" &&
    (prompt.method !== "select" || prompt.options.includes(value))
  )
    return { type: "extension_ui_response", id, value };
  throw new Error("The response does not match this dialog.");
}

const eventTypes = new Set([
  "session",
  "agent_start",
  "agent_end",
  "agent_settled",
  "turn_start",
  "turn_end",
  "message_start",
  "message_update",
  "message_end",
  "tool_execution_start",
  "tool_execution_update",
  "tool_execution_end",
  "queue_update",
  "compaction_start",
  "compaction_end",
  "entry_appended",
  "session_info_changed",
  "thinking_level_changed",
  "auto_retry_start",
  "auto_retry_end",
  "summarization_retry_scheduled",
  "summarization_retry_attempt_start",
  "summarization_retry_finished",
  "bash_execution_update",
  "extension_error",
]);
const response = z.object({
  type: z.literal("response"),
  id: z.uuid(),
  command: z.string(),
  success: z.boolean(),
  data: z.unknown().optional(),
  error: z.string().optional(),
});
const commands = z.object({
  commands: z.array(
    z.object({
      name: z
        .string()
        .min(1)
        .max(256)
        .regex(/^[^\s\p{Cc}]+$/u),
      source: z.enum(["prompt", "extension", "skill"]),
      description: z.string().optional(),
      sourceInfo: z.object({ path: z.string().optional() }).optional(),
    }),
  ),
});
const session = z.object({ sessionFile: z.string().max(4096).optional() });
export function parseFrame(line: string, pending: Map<string, string>, rpc: boolean) {
  const obj = JSON.parse(line);
  if (rpc && obj?.type === "response") {
    const reply = response.parse(obj);
    if (pending.get(reply.id) !== reply.command) throw new Error("Unmatched response");
    pending.delete(reply.id);
    if (reply.command === "get_commands" && reply.success) {
      return {
        commands: commands
          .parse(reply.data)
          .commands.slice(0, 512)
          .map(({ name, description, source, sourceInfo }) => ({
            name,
            source,
            description: description?.slice(0, 512),
            path: sourceInfo?.path?.slice(0, 1024),
          })),
      };
    }
    if (reply.command === "get_state" && reply.success) return { session: session.parse(reply.data) };
    return { replaced: reply.success && ["new_session", "switch_session", "clone", "fork"].includes(reply.command) };
  }
  if (rpc && obj?.type === "extension_ui_request")
    return { dialog: ui.parse(obj), timeout: z.int().nonnegative().max(2147483647).optional().parse(obj.timeout) };
  if (
    !eventTypes.has(obj?.type) ||
    (obj.type === "agent_settled" && typeof obj.aborted !== "boolean") ||
    (obj.type === "session" && (rpc || obj.version !== 3)) ||
    (obj.type === "message_end" && !obj.message?.role)
  )
    throw new Error("Invalid event");
  return {};
}

// Strict LF framing, preserving Unicode line separators and byte positions on malformed input.
export class Frames {
  private bytes: Buffer = Buffer.alloc(0);
  private line = 0;
  private start = 0;
  constructor(
    private accept: (line: string) => void,
    private fault: (reason: string) => void,
  ) {}
  push(chunk: Buffer, end = false) {
    const buf = this.bytes.length ? Buffer.concat([this.bytes, chunk]) : chunk;
    let from = 0;
    for (let to = buf.indexOf(10); to >= 0; to = buf.indexOf(10, from)) {
      this.consume(buf.subarray(from, to));
      from = to + 1;
    }
    this.bytes = buf.subarray(from);
    if (this.bytes.length > 8 * 1024 * 1024) throw new Error("Oversized Pi frame");
    if (end && this.bytes.length) this.consume(this.bytes);
  }
  private consume(buf: Buffer) {
    this.line++;
    try {
      this.accept(new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/\r$/, ""));
    } catch {
      this.fault("stdout · line " + this.line + " · byte " + this.start + " · invalid Pi JSONL");
    }
    this.start += buf.length + 1;
  }
}
