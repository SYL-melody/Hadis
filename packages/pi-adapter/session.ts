import { createHash, randomUUID } from "node:crypto";
import { mkdir, realpath, stat } from "node:fs/promises";
import { join } from "node:path";
import type { ImageContent } from "@earendil-works/pi-ai/compat";
import {
  type AgentSession,
  createAgentSession,
  CURRENT_SESSION_VERSION,
  SessionManager,
  SettingsManager,
} from "@earendil-works/pi-coding-agent";
import type { Attachment, QueueState, ToolActivity } from "../contracts/chat.js";
import type { ChatMessage, WorkspaceGrant } from "../contracts/desktop.js";
import type { WorkbenchPreferences } from "../contracts/workspace.js";
import type { FileEditAccess } from "../policy/workspace-edit.js";
import { isWithin, readAuthorizedFile, resolveAuthorizedFile } from "../policy/workspace-read.js";
import { checkShellIsolation, unmediatedTools } from "../runner/controlled-shell.js";
import { controlledEdit } from "./controlled-edit.js";
import { controlledWrite } from "./controlled-write.js";
import { type ControlledMcpProfile, mcpFixtureTools } from "./controlled-mcp.js";
import { createLocalModel } from "./local-model.js";
import { authorizedRead, workspaceResourceLoader } from "./workspace-resources.js";

type PiMessage = AgentSession["messages"][number];

function chatMessage(message: PiMessage, ids: WeakMap<PiMessage, string>): ChatMessage | undefined {
  if (message.role !== "user" && message.role !== "assistant") return undefined;
  const text =
    typeof message.content === "string"
      ? message.content
      : message.content
          .filter((part) => part.type === "text")
          .map((part) => part.text)
          .join("");
  const thinking = typeof message.content === "string" ? "" : message.content
    .filter((part) => part.type === "thinking").map((part) => part.thinking).join("");
  if (!text && !thinking) return undefined;
  const id = ids.get(message) ?? randomUUID();
  ids.set(message, id);
  return { id, role: message.role, text, ...(thinking ? { thinking } : {}) };
}

function toolSummary(content: readonly { type: string; text?: string }[]) {
  return content.filter((part) => part.type === "text").map((part) => part.text).join("\n").slice(0, 2048);
}

export type TurnEvent =
  | { type: "delta"; text: string; thinking?: string }
  | { type: "messageEnd"; message: ChatMessage }
  | { type: "queue" }
  | { type: "tool"; activity: ToolActivity }
  | { type: "retry"; active: boolean; attempt: number }
  | { type: "settled"; aborted: boolean };

export interface PiSession {
  id: string;
  messages(): ChatMessage[];
  toolHistory(): ToolActivity[];
  checkAttachments(attachments: Attachment[]): void;
  queue(): QueueState;
  enqueue(intent: "steering" | "followUp", text: string): Promise<void>;
  clearQueue(): { steering: string[]; followUp: string[] };
  setQueueMode(queue: "steering" | "followUp", mode: QueueState["steeringMode"]): void;
  run(
    text: string,
    signal: AbortSignal,
    notify: (event: TurnEvent) => void,
    access?: FileEditAccess,
    attachments?: Attachment[],
  ): Promise<"completed" | "cancelled">;
  reload(): Promise<void>;
  dispose(): Promise<void>;
}

export function workspaceSessionDirectory(dataDir: string, workspace: string): string {
  const key = createHash("sha256").update(workspace).digest("hex");
  return join(dataDir, "sessions", key);
}

async function runTurn(
  session: AgentSession,
  ids: WeakMap<PiMessage, string>,
  text: string,
  signal: AbortSignal,
  notify: (event: TurnEvent) => void,
  images: ImageContent[],
): Promise<"completed" | "cancelled"> {
  if (signal.aborted) return "cancelled";
  let started = false;
  let settled: boolean | undefined;
  let failed = false;
  const abort = () => {
    if (started) void session.abort();
  };
  const unsubscribe = session.subscribe((event) => {
    if (event.type === "message_update") {
      const draft = chatMessage(event.message, ids);
      if (draft && !signal.aborted) notify({ type: "delta", text: draft.text, thinking: draft.thinking });
    } else if (event.type === "queue_update") {
      notify({ type: "queue" });
    } else if (event.type === "auto_retry_start" || event.type === "auto_retry_end") {
      notify({ type: "retry", active: event.type === "auto_retry_start", attempt: event.attempt });
    } else if (event.type === "tool_execution_start") {
      const path = event.args?.path;
      notify({ type: "tool", activity: { id: event.toolCallId, name: event.toolName, outcome: "running",
        ...(typeof path === "string" ? { path: path.slice(0, 512) } : {}) } });
    } else if (event.type === "tool_execution_end") {
      notify({ type: "tool", activity: { id: event.toolCallId, name: event.toolName,
        outcome: event.isError ? "failed" : "completed", summary: toolSummary(event.result.content) } });
    } else if (event.type === "message_end") {
      const message = chatMessage(event.message, ids);
      if (message && (!signal.aborted || message.role === "user")) notify({ type: "messageEnd", message });
      if (event.message.role === "assistant") failed = event.message.stopReason === "error";
    } else if (event.type === "agent_settled") {
      settled = event.aborted;
      notify({ type: "settled", aborted: event.aborted });
    }
  });
  signal.addEventListener("abort", abort, { once: true });
  try {
    await session.prompt(text, {
      images,
      expandPromptTemplates: false,
      preflightResult(disposition) {
        started = disposition === "started";
        if (signal.aborted) queueMicrotask(abort);
      },
    });
    await session.waitForIdle();
    if (settled === undefined) throw new Error("Pi ended the turn without reporting agent_settled.");
    if (settled || signal.aborted) return "cancelled";
    if (failed) throw new Error("The local model request failed.");
    return "completed";
  } finally {
    unsubscribe();
    signal.removeEventListener("abort", abort);
  }
}

export class PiWorkspace {
  private constructor(
    readonly grant: WorkspaceGrant,
    private readonly agentDir: string,
    private readonly sessionDir: string,
    private readonly endpoint: string,
  ) {}

  static async bind(grant: WorkspaceGrant, dataDir: string, endpoint: string): Promise<PiWorkspace> {
    const root = await realpath(grant.root);
    if (!(await stat(root)).isDirectory() || root !== grant.root)
      throw new Error("Invalid workspace directory.");
    await mkdir(dataDir, { recursive: true, mode: 0o700 });
    const canonicalData = await realpath(dataDir);
    const sessionDir = workspaceSessionDirectory(canonicalData, root);
    const agentDir = join(canonicalData, "pi-agent");
    for (const directory of [sessionDir, agentDir]) {
      await mkdir(directory, { recursive: true, mode: 0o700 });
      if ((await realpath(directory)) !== directory)
        throw new Error("The app data directory must remain under app control.");
    }
    return new PiWorkspace(grant, agentDir, sessionDir, endpoint);
  }

  async savedSessions() {
    const items = await SessionManager.list(this.grant.root, this.sessionDir);
    return items
      .filter((item) => item.cwd === this.grant.root && isWithin(this.sessionDir, item.path))
      .map((item) => ({ id: item.id, label: (item.name || item.firstMessage || item.id).slice(0, 120) }));
  }

  private async sessionManager(sessionId?: string): Promise<SessionManager> {
    if (!sessionId) return SessionManager.create(this.grant.root, this.sessionDir);
    const file = SessionManager.findById(this.grant.root, sessionId, this.sessionDir);
    if (!file || (await resolveAuthorizedFile(this.sessionDir, file)) !== file) {
      throw new Error("Session not found in this workspace.");
    }
    // Check the header before opening. The Pi session loader can migrate older formats in place.
    const fileStat = await stat(file);
    if (!fileStat.isFile()) throw new Error("The saved session must be a regular file.");
    const bytes = await readAuthorizedFile(this.sessionDir, file, 16 * 1024 * 1024);
    const newline = bytes.indexOf(10);
    if (newline < 0) throw new Error("The saved session has no JSONL header.");
    const header = JSON.parse(bytes.subarray(0, newline).toString("utf8"));
    if (
      header.type !== "session" ||
      header.id !== sessionId ||
      header.cwd !== this.grant.root ||
      header.version !== CURRENT_SESSION_VERSION
    ) {
      throw new Error("The saved session is not an owned Pi JSONL v3 session.");
    }
    return SessionManager.open(file, this.sessionDir, this.grant.root);
  }

  async open({ sessionId, fileEdits = false, mcp, preferences = {}, temporary = false }: {
    sessionId?: string; fileEdits?: boolean; mcp?: ControlledMcpProfile; preferences?: WorkbenchPreferences; temporary?: boolean;
  } = {}): Promise<PiSession> {
    if (!this.endpoint)
      throw new Error("Set HADIS_MODEL_URL to a local test model endpoint and restart Hadis.");
    if (fileEdits && !this.grant.readFiles)
      throw new Error("Authorize workspace reads before proposing file edits.");
    const isolation = await checkShellIsolation();
    if (isolation.status !== "disabled") throw new Error("This build has no controlled Shell executor.");
    const sessionManager = temporary ? SessionManager.inMemory(this.grant.root) : await this.sessionManager(sessionId);
    const settingsManager = SettingsManager.inMemory(
      {
        cacheWarming: "off",
        compaction: { enabled: false },
        retry: { enabled: true },
        steeringMode: preferences.steeringMode,
        followUpMode: preferences.followUpMode,
        images: preferences.images,
      },
      { projectTrusted: false },
    );
    const resources = await workspaceResourceLoader(this.grant, this.agentDir, settingsManager, fileEdits, mcp);
    const { runtime, model } = await createLocalModel(this.endpoint);
    const read = this.grant.readFiles;
    let turnAccess: FileEditAccess | undefined;
    const { session } = await createAgentSession({
      cwd: this.grant.root,
      agentDir: this.agentDir,
      resourceLoader: resources.loader,
      modelRuntime: runtime,
      model,
      thinkingLevel: preferences.defaultThinkingLevel ?? "off",
      tools: [...(read ? ["read"] : []), ...(fileEdits ? ["edit", "write", "codemode"] : []), ...(mcp ? mcpFixtureTools : [])],
      customTools: [
        ...(read ? [authorizedRead(this.grant)] : []),
        ...(fileEdits ? [controlledEdit(this.grant.root, () => turnAccess), controlledWrite(this.grant.root, () => turnAccess)] : []),
      ],
      excludeTools: [
        ...unmediatedTools.filter((name) => name !== "write" || !fileEdits),
        ...(!fileEdits ? ["edit", "codemode"] : []),
        ...(!read ? ["read"] : []),
      ],
      noTools: "all",
      sessionManager,
      settingsManager,
    });
    async function dispose() {
      try {
        await session.abort();
        await session.extensionRunner.emit({ type: "session_shutdown", reason: "quit" });
      } finally {
        session.dispose();
      }
    }
    try {
      await session.bindExtensions({});
    } catch (error) {
      await dispose();
      throw error;
    }
    const ids = new WeakMap<PiMessage, string>();
    function checkAttachments(attachments: Attachment[]) {
      if (attachments.some((attachment) => attachment.kind === "image") &&
          (preferences.images?.blockImages || !session.model?.input.includes("image"))) {
        throw new Error("The selected model or settings do not allow image attachments.");
      }
    }
    return {
      id: sessionManager.getSessionId(),
      messages: () => session.messages.flatMap((message) => chatMessage(message, ids) ?? []),
      toolHistory: () => session.messages.flatMap((message): ToolActivity[] => message.role === "toolResult"
        ? [{ id: message.toolCallId, name: message.toolName, outcome: message.isError ? "failed" : "completed", summary: toolSummary(message.content) }]
        : []),
      checkAttachments,
      queue: () => ({ steering: [...session.getSteeringMessages()], followUp: [...session.getFollowUpMessages()],
        steeringMode: settingsManager.getSteeringMode(), followUpMode: settingsManager.getFollowUpMode() }),
      async enqueue(intent, text) {
        await session[intent === "steering" ? "steer" : "followUp"](text);
      },
      clearQueue: () => session.clearQueue(),
      setQueueMode(queue, mode) {
        if (queue === "steering") session.setSteeringMode(mode);
        else session.setFollowUpMode(mode);
      },
      async run(text, signal, notify, access, attachments = []) {
        checkAttachments(attachments);
        turnAccess = fileEdits ? access : undefined;
        try {
          const images: ImageContent[] = [];
          const appended = [text];
          for (const attachment of attachments) {
            if (attachment.kind === "text") {
              appended.push(`Attachment ${JSON.stringify(attachment.name)}:\n${attachment.text}`);
            } else {
              images.push({ type: "image", data: attachment.data, mimeType: attachment.mimeType });
            }
          }
          return await runTurn(session, ids, appended.join("\n\n"), signal, notify, images);
        } finally {
          turnAccess = undefined;
        }
      },
      reload: () => resources.reloadWith(() => session.reload()),
      dispose,
    };
  }
}
