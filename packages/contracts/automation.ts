import { z } from "zod";
import type { ExtensionPrompt } from "./resources.js";
import { queueMode, thinkingLevels } from "./workspace.js";

export const rpcGroups = {
  "RPC-01": ["prompt", "steer", "follow_up", "abort", "clear_queue", "new_session"],
  "RPC-02": ["get_state", "get_messages"],
  "RPC-03": ["set_model", "cycle_model", "get_available_models"],
  "RPC-04": [
    "set_thinking_level",
    "cycle_thinking_level",
    "get_available_thinking_levels",
    "set_steering_mode",
    "set_follow_up_mode",
  ],
  "RPC-05": ["compact", "set_auto_compaction", "set_auto_retry", "abort_retry"],
  "RPC-06": ["bash", "abort_bash"],
  "RPC-07": ["switch_session", "fork", "clone", "get_fork_messages"],
  "RPC-08": [
    "get_session_stats",
    "export_html",
    "get_entries",
    "get_tree",
    "get_last_assistant_text",
    "set_session_name",
  ],
  "RPC-09": ["get_commands"],
} as const;

const text = z
  .string()
  .max(65536)
  .refine((v) => !v.includes("\0"));
const arg = z
  .string()
  .max(4096)
  .regex(/^[^\p{Cc}]*$/u);
const value = arg.nonempty();
const options = z.array(value).max(80);
const image = z.strictObject({
  type: z.literal("image"),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "image/gif"]),
  data: z.base64().max(2_800_000),
});
const message = { message: text, images: z.array(image).max(3).optional() };
export const rpcCommand = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("prompt"),
    ...message,
    streamingBehavior: z.enum(["steer", "followUp"]).optional(),
  }),
  z.strictObject({ type: z.enum(["steer", "follow_up"]), ...message }),
  z.strictObject({
    type: z.enum([
      "abort",
      "clear_queue",
      "get_state",
      "get_messages",
      "cycle_model",
      "get_available_models",
      "cycle_thinking_level",
      "get_available_thinking_levels",
      "abort_retry",
      "abort_bash",
      "clone",
      "get_fork_messages",
      "get_session_stats",
      "get_tree",
      "get_last_assistant_text",
      "get_commands",
    ]),
  }),
  z.strictObject({ type: z.literal("new_session"), parentSession: value.optional() }),
  z.strictObject({ type: z.literal("set_model"), provider: value, modelId: value }),
  z.strictObject({ type: z.literal("set_thinking_level"), level: z.enum(thinkingLevels) }),
  z.strictObject({ type: z.enum(["set_steering_mode", "set_follow_up_mode"]), mode: queueMode }),
  z.strictObject({ type: z.literal("compact"), customInstructions: text.optional() }),
  z.strictObject({ type: z.enum(["set_auto_compaction", "set_auto_retry"]), enabled: z.boolean() }),
  z.strictObject({ type: z.literal("bash"), command: text.min(1), excludeFromContext: z.boolean().optional() }),
  z.strictObject({ type: z.literal("switch_session"), sessionPath: value }),
  z.strictObject({ type: z.literal("fork"), entryId: value }),
  z.strictObject({ type: z.literal("export_html"), outputPath: value.optional() }),
  z.strictObject({ type: z.literal("get_entries"), since: value.optional() }),
  z.strictObject({ type: z.literal("set_session_name"), name: arg.max(256) }),
]);
export type RpcInput = z.infer<typeof rpcCommand>;
export type RpcKind = RpcInput["type"];

export const terminalCommands = [
  "/settings",
  "/model",
  "/tree",
  "/thinking",
  "/scoped-models",
  "/export",
  "/import",
  "/share",
  "/bug",
  "/copy",
  "/name",
  "/session",
  "/changelog",
  "/hotkeys",
  "/fork",
  "/clone",
  "/trust",
  "/login",
  "/logout",
  "/new",
  "/compact",
  "/resume",
  "/reload",
  "/quit",
  "/mcp",
  "/llama",
] as const;
export const processOptions = {
  PI_CLEAR_ON_SHRINK: ["0", "1"],
  PI_TRUE_COLOR: ["0", "1", "auto"],
  PI_CLIPBOARD_OSC52: ["0", "1", "auto"],
  PI_HYPERLINKS: ["0", "1", "auto"],
  PI_PROGRAM_STATUS: ["0", "1", "auto"],
  PI_IMAGE_PROTOCOL: ["kitty", "iterm2", "auto", "none"],
  PI_CACHE_RETENTION: ["long", "short"],
  PI_SKIP_VERSION_CHECK: ["0", "1"],
};
const overrides = z
  .record(z.string(), z.string().max(32))
  .refine((settings) =>
    Object.entries(settings).every(([k, v]) =>
      Object.hasOwn(processOptions, k)
        ? processOptions[k as keyof typeof processOptions].includes(v)
        : ["PI_CODEMODE_MAX_WORKERS", "PI_TUI_ESC_TIMEOUT"].includes(k) && /^[1-9]\d{0,3}$/.test(v),
    ),
  );
export const commands = [
  "print",
  "json",
  "rpc",
  "tui",
  "help",
  "version",
  "list-models",
  "export",
  "install",
  "remove",
  "uninstall",
  "list",
  "config",
  "update --models",
  "update --extensions",
  "update --extension",
  "update source",
  "auth login",
  "auth logout",
  "auth check",
  "auth print-api-key",
  "auth print-bearer-token",
  "mcp add",
  "mcp remove",
  "mcp list",
  "mcp login",
  "mcp logout",
] as const;
export const discoveries = ["extensions", "skills", "prompt-templates", "themes", "context-files", "mcp"] as const;
export const runDraft = z
  .strictObject({
    terminalCommand: z.enum(["", ...terminalCommands]).default(""),
    overrides: overrides.default({}),
    command: z.enum(commands).default("print"),
    cwd: arg.default("."),
    agentDir: arg.default(""),
    sessionDir: arg.default(""),
    session: z.enum(["new", "no-session", "continue", "resume", "session", "session-id", "fork"]).default("new"),
    locator: arg.default(""),
    newSessionId: arg.default(""),
    name: arg.default(""),
    model: arg.default(""),
    provider: arg.default(""),
    models: arg.default(""),
    thinking: z.enum(["", ...thinkingLevels]).default(""),
    tools: arg.default(""),
    excludeTools: arg.default(""),
    disable: z.enum(["", "no-tools", "no-builtin-tools"]).default(""),
    blocked: z
      .array(z.enum(discoveries))
      .max(6)
      .default([...discoveries]),
    trust: z.enum(["approve", "no-approve", "inherit"]).default("no-approve"),
    offline: z.boolean().default(true),
    verbose: z.boolean().default(false),
    tui: z.enum(["regular", "fullscreen"]).default("regular"),
    extensions: options.default([]),
    skills: options.default([]),
    prompts: options.default([]),
    themes: options.default([]),
    theme: arg.default(""),
    system: text.default(""),
    append: options.default([]),
    argv: options.default([]),
    messages: z.array(text).max(32).default([]),
    stdin: text.default(""),
    stdinFile: arg.default(""),
    env: z
      .array(z.string().regex(/^[A-Z_][A-Z0-9_]{0,95}$/))
      .max(48)
      .default([]),
    args: options.default([]),
  })
  .refine((d) => JSON.stringify(d).length <= 262144);
export type RunDraft = z.infer<typeof runDraft>;
export type RunCommand = RunDraft["command"];
export const userCliOperation = z.enum(["install", "update", "reinstall"]);
export const automationAction = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("status") }),
  z.strictObject({
    kind: z.literal("start"),
    draft: runDraft,
    key: z
      .string()
      .max(4096)
      .regex(/^[^\p{Cc}]*$/u)
      .optional(),
  }),
  z.strictObject({ kind: z.literal("save"), draft: runDraft, revision: arg }),
  z.strictObject({ kind: z.literal("load") }),
  z.strictObject({ kind: z.literal("copy"), draft: runDraft }),
  z.strictObject({ kind: z.literal("select"), directory: z.boolean() }),
  z.strictObject({ kind: z.literal("userCli"), operation: userCliOperation, latest: z.boolean(), all: z.boolean() }),
  z.strictObject({ kind: z.literal("acknowledge"), id: z.uuid() }),
  z.strictObject({ kind: z.enum(["stop", "finish"]), id: z.uuid() }),
  z.strictObject({ kind: z.literal("rpc"), id: z.uuid(), command: rpcCommand }),
  z.strictObject({
    kind: z.literal("reply"),
    id: z.uuid(),
    promptId: z.uuid(),
    value: z.union([text, z.boolean(), z.null()]),
  }),
]);
export type AutomationAction = z.infer<typeof automationAction>;

export interface NativeRun {
  id: string;
  command: RunCommand;
  status: "running" | "stopping" | "cancelled" | "completed" | "failed";
  code?: number | null;
  signal?: string | null;
  stdout: string;
  stderr: string;
  sent: string[];
  errors: string[];
  truncated: boolean;
  prompt?: ExtensionPrompt;
  sessionFile?: string;
  notifications: string[];
  commands?: { name: string; description?: string; source: "prompt" | "extension" | "skill"; path?: string }[];
  sequence: number;
}
export interface AutomationView {
  profile: string;
  node: string;
  cwd: string;
  owner: string;
  model?: string;
  run?: NativeRun;
  marker?: string;
  saved?: RunDraft;
  original?: RunDraft;
  revision?: string;
  selection?: string;
  notice?: string;
  terminal?: boolean;
}
