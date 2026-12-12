import { randomUUID } from "node:crypto";
import { mkdir, realpath, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { ImageContent } from "@earendil-works/pi-ai/compat";
import {
  type AgentSession,
  createAgentSession,
  SessionManager,
  SettingsManager,
} from "@earendil-works/pi-coding-agent";
import type { Attachment, QueueState, ToolActivity } from "../contracts/chat.js";
import type { ChatMessage, WorkspaceGrant } from "../contracts/desktop.js";
import { type LocalModelProfile, type ModelChoice, type SessionModel, startupModelProfile } from "../contracts/local-model.js";
import type { WorkbenchPreferences } from "../contracts/workspace.js";
import type { WorkspaceContext } from "../contracts/workspace-files.js";
import type { FileEditAccess } from "../policy/workspace-edit.js";
import { checkShellIsolation, unmediatedTools } from "../runner/controlled-shell.js";
import { controlledEdit } from "./controlled-edit.js";
import { controlledWrite } from "./controlled-write.js";
import type { ManagedMcp } from "./managed-mcp.js";
import { type ControlledMcpProfile, mcpFixtureTools } from "./controlled-mcp.js";
import { localModelCatalog } from "./local-model.js";
import { listOwnedSessions, readOwnedSession, resolveSessionLocator, sessionModelReference, workspaceSessionDirectory } from "./session-history.js";
import { assertSessionUnleased } from "./terminal-session.js";
import { importSessionCopy } from "./session-import.js";
import { sessionTreeControls } from "./session-tree.js";
import { authorizedRead, workspaceResourceLoader } from "./workspace-resources.js";

export { workspaceSessionDirectory } from "./session-history.js";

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

async function requireGrantDirectory(grant: WorkspaceGrant) {
  const root = await realpath(grant.root);
  const info = await stat(root, { bigint: true });
  if (root !== grant.root || !info.isDirectory() || (grant.identity && grant.identity !== `${info.dev}:${info.ino}`)) {
    throw new Error("The authorized workspace directory changed.");
  }
  return root;
}

export interface PiSession {
  id: string;
  tree: ReturnType<typeof sessionTreeControls>;
  activeToolNames(): string[];
  sessionManagerForReload(): SessionManager;
  messages(): ChatMessage[];
  toolHistory(): ToolActivity[];
  checkAttachments(attachments: Attachment[]): void;
  nameSession(name: string): void;
  activeModel(): SessionModel | null;
  modelDetails(): { modelNotice: string | null; modelDiagnostics: string[] };
  syncModels(profiles: LocalModelProfile[], preferences: WorkbenchPreferences): Promise<void>;
  chooseModel(choice: ModelChoice): Promise<void>;
  cycleModel(): Promise<void>;
  setThinking(level: SessionModel["thinking"]): void;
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
  context(): WorkspaceContext;
  reload(grant?: WorkspaceGrant): Promise<void>;
  dispose(): Promise<void>;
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
      // Pi uses this switch for extension command dispatch as well as static expansion.
      expandPromptTemplates: text.startsWith("/") && !session.extensionRunner.getCommand(text.slice(1).split(" ", 1)[0]),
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
    public grant: WorkspaceGrant,
    private readonly agentDir: string,
    private readonly sessionDir: string,
    private readonly endpoint: string,
  ) {}

  static async bind(grant: WorkspaceGrant, dataDir: string, endpoint: string): Promise<PiWorkspace> {
    const root = await requireGrantDirectory(grant);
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

  savedSessions() {
    return listOwnedSessions(this.sessionDir, this.grant.root);
  }

  importSession(path: string, expected: string) {
    return importSessionCopy(path, expected, this.grant.root, this.sessionDir);
  }

  receiveFork(session: PiSession, expected: string) {
    return session.tree.forkTo(expected, this.grant.root, this.sessionDir);
  }

  private async sessionManager(locator?: string): Promise<SessionManager> {
    if (!locator) return SessionManager.create(this.grant.root, this.sessionDir);
    const item = resolveSessionLocator(await this.savedSessions(), locator);
    // Revalidate before opening since Pi can migrate an older file in place.
    const { header } = await readOwnedSession(this.sessionDir, this.grant.root, item.path);
    if (header.id !== item.id) throw new Error("The selected session changed before it could be opened.");
    assertSessionUnleased(item.path);
    return SessionManager.open(item.path, this.sessionDir, this.grant.root);
  }

  async open({ sessionId, fileEdits = false, mcp, preferences = {}, temporary = false, profiles, prepared }: {
    sessionId?: string; fileEdits?: boolean; mcp?: ControlledMcpProfile | ManagedMcp; preferences?: WorkbenchPreferences; temporary?: boolean;
    profiles?: LocalModelProfile[]; prepared?: SessionManager;
  } = {}): Promise<PiSession> {
    await requireGrantDirectory(this.grant);
    const fixture = startupModelProfile(this.endpoint);
    const models = profiles ?? (fixture ? [fixture] : []);
    if (!models.length) throw new Error("Connect a local model in Model settings before opening a session.");
    if (fileEdits && !this.grant.readFiles)
      throw new Error("Authorize workspace reads before proposing file edits.");
    const isolation = await checkShellIsolation();
    if (isolation.status !== "disabled") throw new Error("This build has no controlled Shell executor.");
    const sessionManager = prepared ?? (temporary ? SessionManager.inMemory(this.grant.root) : await this.sessionManager(sessionId));
    const disabled = preferences.disableAllTools === true;
    const read = this.grant.readFiles && !disabled;
    const edit = fileEdits && !disabled;
    const mcpProfile = disabled ? undefined : mcp;
    const managed = mcpProfile && "connected" in mcpProfile;
    const allowedTools = [...(read ? ["read"] : []), ...(edit ? ["edit", "write", "codemode"] : []), ...(managed ? mcpProfile.toolNames() : mcpProfile ? mcpFixtureTools : [])];
    const selectedTools = (preferences.configuredTools ?? allowedTools).filter((tool) => allowedTools.includes(tool));
    const settingsManager = SettingsManager.inMemory(
      {
        codemode: preferences.codemode,
        cacheWarming: preferences.cacheWarming ?? "off",
        compaction: { enabled: false, ...preferences.compaction },
        branchSummary: preferences.branchSummary,
        retry: { enabled: true, ...preferences.retry },
        transport: preferences.transport,
        steeringMode: preferences.steeringMode,
        followUpMode: preferences.followUpMode,
        images: preferences.images,
        defaultProvider: preferences.defaultProvider,
        defaultModel: preferences.defaultModel,
        defaultThinkingLevel: preferences.defaultThinkingLevel ?? "medium",
        modelThinkingLevels: preferences.modelThinkingLevels,
      },
      { projectTrusted: false },
    );
    const resources = await workspaceResourceLoader(this.grant, this.agentDir, settingsManager, edit, mcpProfile, dirname(this.agentDir));
    const catalog = await localModelCatalog(models);
    let scope = await catalog.scope(preferences.enabledModels ?? []);
    function preferred(prefs: WorkbenchPreferences) {
      const configured = prefs.defaultProvider && prefs.defaultModel &&
        catalog.find({ provider: prefs.defaultProvider, modelId: prefs.defaultModel });
      return configured || scope.models[0]?.model;
    }
    const restoring = Boolean(sessionId || prepared?.getLeafId());
    const storedModel = restoring ? sessionModelReference(sessionManager.buildSessionContext()) : null;
    const restorable = storedModel && catalog.find(storedModel);
    let modelNotice = storedModel && !restorable ? `Could not restore model ${storedModel.provider}/${storedModel.modelId}. Using the selected local fallback.` : null;
    const initial = preferred(preferences);
    const scopedLevel = scope.models.find(({ model }) => model.provider === initial?.provider && model.id === initial.id)?.thinkingLevel;
    const initialThinking = !restoring && initial
      ? preferences.modelThinkingLevels?.[`${initial.provider}/${initial.id}`] ?? scopedLevel
      : undefined;
    let currentPreferences = preferences;
    let turnAccess: FileEditAccess | undefined;
    const { session } = await createAgentSession({
      cwd: this.grant.root,
      agentDir: this.agentDir,
      resourceLoader: resources.loader,
      modelRuntime: catalog.runtime,
      model: restorable ? undefined : initial,
      thinkingLevel: initialThinking,
      scopedModels: scope.models,
      tools: selectedTools,
      customTools: [
        ...(read ? [authorizedRead(this.grant, resources.readRootForSkill)] : []),
        ...(edit ? [controlledEdit(this.grant.root, () => turnAccess), controlledWrite(this.grant.root, () => turnAccess)] : []),
      ],
      excludeTools: [
        ...unmediatedTools.filter((name) => name !== "write" || !edit),
        ...(!edit ? ["edit"] : []),
        ...(!edit && !managed ? ["codemode"] : []),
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
      if (preferences.configuredTools) session.setActiveToolsByName(selectedTools);
    } catch (error) {
      await dispose();
      throw error;
    }
    const ids = new WeakMap<PiMessage, string>();
    function checkAttachments(attachments: Attachment[]) {
      if (attachments.some((attachment) => attachment.kind === "image") &&
          (currentPreferences.images?.blockImages || !session.model?.input.includes("image"))) {
        throw new Error("The selected model or settings do not allow image attachments.");
      }
    }
    return {
      id: sessionManager.getSessionId(),
      tree: sessionTreeControls(session, sessionManager, this.sessionDir, this.grant.root),
      activeToolNames: () => session.getActiveToolNames(),
      sessionManagerForReload: () => sessionManager,
      messages: () => session.messages.flatMap((message) => chatMessage(message, ids) ?? []),
      toolHistory: () => session.messages.flatMap((message): ToolActivity[] => message.role === "toolResult"
        ? [{ id: message.toolCallId, name: message.toolName, outcome: message.isError ? "failed" : "completed", summary: toolSummary(message.content) }]
        : []),
      checkAttachments,
      nameSession: (name) => session.setSessionName(name),
      activeModel() {
        const model = session.model;
        if (!model || !catalog.find({ provider: model.provider, modelId: model.id })) return null;
        return { provider: model.provider, modelId: model.id, thinking: session.thinkingLevel,
          availableThinking: session.getAvailableThinkingLevels() };
      },
      modelDetails: () => ({ modelNotice, modelDiagnostics: scope.diagnostics }),
      async syncModels(profiles, next) {
        currentPreferences = next;
        const changed = catalog.sync(profiles);
        scope = await catalog.scope(next.enabledModels ?? []);
        session.setScopedModels(scope.models);
        settingsManager.setDefaultThinkingLevel(next.defaultThinkingLevel ?? "medium");
        settingsManager.setBlockImages(next.images?.blockImages ?? false);
        settingsManager.setImageAutoResize(next.images?.autoResize ?? true);
        for (const profile of profiles) {
          const level = next.modelThinkingLevels?.[`${profile.provider}/${profile.modelId}`];
          if (level) settingsManager.setModelThinkingLevel(profile.provider, profile.modelId, level);
          else settingsManager.removeModelThinkingLevel(profile.provider, profile.modelId);
        }
        const active = session.model;
        const updated = active && catalog.find({ provider: active.provider, modelId: active.id });
        if (!updated) {
          const fallback = preferred(next);
          if (fallback) await session.setModel(fallback);
          modelNotice = active ? `Model ${active.provider}/${active.id} is unavailable.` : null;
        } else if (changed.has(updated.provider)) {
          await session.setModel(updated);
        }
      },
      async chooseModel(choice) {
        const model = catalog.find(choice);
        if (!model) throw new Error("This model is no longer configured.");
        await session.setModel(model);
        modelNotice = null;
      },
      async cycleModel() {
        if (scope.models.length) await session.cycleModel();
        modelNotice = null;
      },
      setThinking: (level) => session.setThinkingLevel(level),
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
        turnAccess = edit ? access : undefined;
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
      context: resources.context,
      reload: (grant) => resources.reloadWith(() => session.reload(), grant),
      dispose,
    };
  }
}
