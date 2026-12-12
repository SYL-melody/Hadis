import { createHash, randomUUID } from "node:crypto";
import type { ApprovalScope, EditApproval, EditDecision } from "../../../../packages/contracts/approval.js";
import { EDIT_APPROVAL_TTL_MS, sameApprovalScope } from "../../../../packages/contracts/approval.js";
import { type Attachment, emptyQueue, type FileChange } from "../../../../packages/contracts/chat.js";
import type { DesktopRequest, DesktopState, EngineRequest, WorkspaceGrant } from "../../../../packages/contracts/desktop.js";
import type { WorkspaceSession } from "../../../../packages/contracts/session-history.js";
import type { SessionExportArtifact } from "../../../../packages/contracts/session-export.js";
import { initialState } from "../../../../packages/contracts/desktop.js";
import { type LocalModelProfile, startupModelProfile } from "../../../../packages/contracts/local-model.js";
import { localMcpEndpoint, type TrustedMcpSetup } from "../../../../packages/contracts/mcp.js";
import type { PermissionEvent } from "../../../../packages/contracts/permissions.js";
import { parseShellDraft } from "../../../../packages/contracts/terminal.js";
import type { WorkbenchPreferences } from "../../../../packages/contracts/workspace.js";
import { ManagedMcp } from "../../../../packages/pi-adapter/managed-mcp.js";
import type { McpControl, McpLive, McpReview } from "../../../../packages/contracts/mcp-servers.js";
import { ControlledMcpProfile } from "../../../../packages/pi-adapter/controlled-mcp.js";
import { localModelCatalog, probeLocalModel } from "../../../../packages/pi-adapter/local-model.js";
import { PiWorkspace, type PiSession } from "../../../../packages/pi-adapter/session.js";
import { listOwnedSessions, workspaceSessionDirectory } from "../../../../packages/pi-adapter/session-history.js";
import { EditApprovals } from "../../../../packages/policy/edit-approvals.js";
import { mcpProfileDirectory } from "../../../../packages/policy/mcp-profile-key.js";
import type { AppliedFileChange } from "../../../../packages/policy/workspace-edit.js";

type SessionScope = Pick<Extract<DesktopRequest, { action: "send" }>, "workspaceId" | "sessionId" | "generation">;

function runtimeSettingsKey(settings: WorkbenchPreferences) {
  return JSON.stringify([settings.codemode ?? null, settings.configuredTools ?? null, settings.disableAllTools ?? false, settings.compaction ?? null,
    settings.branchSummary ?? null, settings.retry ?? null, settings.cacheWarming ?? "off", settings.transport ?? "auto"]);
}

export class WorkbenchEngine {
  private state: DesktopState;
  private workspace?: PiWorkspace;
  private session?: PiSession;
  private mcp?: ControlledMcpProfile;
  private managed?: ManagedMcp;
  private operation?: Promise<unknown>;
  private treeOperation?: PiSession;
  private running?: { id: string; abort: AbortController; done?: Promise<void>; reloadResources?: boolean };
  private generation = 0;
  private closed = false;
  private needsReload = false;
  private preferences: WorkbenchPreferences = {};
  private readonly fixtureModel?: LocalModelProfile;
  private readonly queueOperations = new Set<Promise<void>>();
  private readonly undo = new Map<string, AppliedFileChange>();
  private readonly approvals: EditApprovals;
  private readonly requests = new Map<string, { digest: string; result: Promise<void> }>();

  constructor(
    private readonly dataDir: string,
    private readonly endpoint: string,
    private readonly publish: (state: DesktopState) => void,
    presentEdit?: (approval: EditApproval) => void,
    private readonly mcpEndpoint?: string,
    auditPermission?: (event: PermissionEvent) => void,
    private readonly reviewMcp?: (request: McpReview, signal: AbortSignal) => Promise<boolean>,
  ) {
    this.fixtureModel = startupModelProfile(endpoint);
    this.state = {
      ...initialState(Boolean(this.fixtureModel), Boolean(mcpEndpoint)),
      modelProfiles: this.fixtureModel ? [this.fixtureModel] : [],
    };
    this.approvals = new EditApprovals(
      presentEdit ??
        (() => {
          throw new Error("There is no approval presenter.");
        }),
      EDIT_APPROVAL_TTL_MS,
      auditPermission,
    );
  }

  snapshot(): DesktopState {
    return this.state;
  }

  private update(change: Partial<DesktopState>): void {
    this.state = { ...this.state, ...change, activeTools: this.session?.activeToolNames() ?? [], revision: this.state.revision + 1 };
    this.publish(this.state);
  }

  private requireIdle(): void {
    if (this.closed) throw new Error("The engine is closed.");
    if (this.operation || this.running) throw new Error("Wait for the current operation to finish.");
  }

  private async exclusive(action: () => Promise<void>): Promise<DesktopState> {
    this.requireIdle();
    const operation = action();
    this.operation = operation;
    try {
      await operation;
      return this.state;
    } finally {
      this.operation = undefined;
    }
  }

  bindWorkspace(grant: WorkspaceGrant, settings?: WorkbenchPreferences): Promise<DesktopState> {
    return this.exclusive(async () => {
      const next = await PiWorkspace.bind(grant, this.dataDir, this.endpoint);
      const savedSessions = await next.savedSessions();
      await this.detachWorkspace();
      if (settings) this.preferences = settings;
      this.workspace = next;
      this.update({ workspace: grant, savedSessions, session: null, lastRun: null, error: null, mcpProfile: "disabled", resourceReload: undefined,
        queue: emptyQueue, returnedDraft: null, tools: [], changes: [], retryCount: 0, activeModel: null, modelNotice: null });
    });
  }

  private async detachWorkspace() {
    await this.session?.dispose();
    await this.managed?.close();
    this.managed = undefined;
    this.mcp?.close();
    this.mcp = undefined;
    this.session = undefined;
    this.requests.clear();
    this.undo.clear();
  }

  unbindWorkspace(workspaceId: string): Promise<DesktopState> {
    return this.exclusive(async () => {
      this.requireWorkspace(workspaceId);
      await this.detachWorkspace();
      this.workspace = undefined;
      this.update({ workspace: null, savedSessions: [], session: null, lastRun: null, error: null, mcpProfile: "disabled", resourceReload: undefined,
        queue: emptyQueue, returnedDraft: null, tools: [], changes: [], retryCount: 0, activeModel: null, modelNotice: null });
    });
  }

  setPreferences(settings: WorkbenchPreferences): Promise<DesktopState> {
    return this.exclusive(async () => {
      const current = this.state.session;
      if (this.workspace && this.session && current && runtimeSettingsKey(this.preferences) !== runtimeSettingsKey(settings)) {
        const previous = this.preferences;
        this.preferences = settings;
        try {
          await this.replaceSession(this.workspace, { prepared: this.session.sessionManagerForReload(),
            temporary: current.temporary, fileEdits: current.fileEdits });
        } catch (cause) {
          this.preferences = previous;
          throw cause;
        }
        return;
      }
      await this.session?.syncModels(this.state.modelProfiles, settings);
      this.preferences = settings;
      if (this.session) this.showModel(this.session);
    });
  }

  setModels(profiles: LocalModelProfile[]): Promise<DesktopState> {
    return this.exclusive(async () => {
      if (profiles.some(({ verifiedAt, provider }) => verifiedAt === null || provider === this.fixtureModel?.provider))
        throw new Error("Only verified local profiles can be saved.");
      const next = this.fixtureModel ? [...profiles, this.fixtureModel] : profiles;
      await this.session?.syncModels(next, this.preferences);
      this.update({ modelProfiles: next, modelConfigured: Boolean(next.length) });
      if (this.session) this.showModel(this.session);
    });
  }

  probeModel(profile: LocalModelProfile): Promise<DesktopState> {
    return this.exclusive(async () => { await probeLocalModel(profile); });
  }

  validateModelScope(patterns: string[]): Promise<DesktopState> {
    return this.exclusive(async () => {
      const catalog = await localModelCatalog(this.state.modelProfiles);
      const scope = await catalog.scope(patterns);
      if (!scope.hasMatches) throw new Error(scope.diagnostics[0] ?? "The model scope did not match a local model.");
      this.update({ modelDiagnostics: scope.diagnostics });
    });
  }

  private showModel(session: PiSession) {
    this.update({ activeModel: session.activeModel(), ...session.modelDetails() });
  }

  async listWorkspaceSessions(workspaces: Extract<EngineRequest, { kind: "listWorkspaceSessions" }>["workspaces"]): Promise<WorkspaceSession[]> {
    const sessions: WorkspaceSession[] = [];
    for (const { id, root, available } of workspaces) {
      const items = await listOwnedSessions(workspaceSessionDirectory(this.dataDir, root), root);
      sessions.push(...items.map((item) => ({ ...item, workspaceId: id, workspaceRoot: root, available })));
    }
    return sessions.sort((a, b) => b.updatedAt - a.updatedAt || a.path.localeCompare(b.path));
  }

  async controlMcp(workspaceId: string, operation: McpControl): Promise<McpLive[]> {
    const workspace = this.requireWorkspace(workspaceId);
    if (this.mcp) throw new Error("Close the fixture workspace before managing MCP.");
    this.managed ??= new ManagedMcp(this.dataDir,workspace.grant.root,async (request,signal) => {
      const session = this.session;
      const run = this.running;
      const combined = AbortSignal.any([signal,AbortSignal.timeout(120_000),...(run ? [run.abort.signal] : [])]);
      const allow = await this.reviewMcp?.({ ...request,id:randomUUID(),workspaceId },combined);
      return !!allow && !this.closed && !combined.aborted && workspace === this.workspace && session === this.session && run === this.running;
    });
    const manager = this.managed;
    if (operation.kind === "cancel" || operation.kind === "list") return manager.control(operation);
    let result: McpLive[] = [];
    await this.exclusive(async () => {
      const connected = manager.connected;
      result = await manager.control(operation);
      const current = this.state.session;
      if ((connected || manager.connected) && current && this.session && !["test","refresh","read"].includes(operation.kind)) {
        await this.replaceSession(workspace,{ prepared:this.session.sessionManagerForReload(),
          temporary:current.temporary,fileEdits:current.fileEdits });
      }
    });
    return result;
  }

  private requireMcpSetup(workspaceId: string): PiWorkspace {
    const workspace = this.requireWorkspace(workspaceId);
    if (!this.mcpEndpoint || this.session || this.mcp || this.managed?.connected) {
      throw new Error("Connect the offered MCP fixture before opening a session.");
    }
    return workspace;
  }

  async configureMcp(setup: TrustedMcpSetup): Promise<DesktopState> {
    try {
      return await this.exclusive(async () => {
        const { grant } = this.requireMcpSetup(setup.workspaceId);
        const endpoint = localMcpEndpoint(setup.endpoint).href;
        if (endpoint !== this.mcpEndpoint) throw new Error("MCP fixture endpoint changed.");
        const profile = new ControlledMcpProfile(grant.root, mcpProfileDirectory(this.dataDir, grant.root, endpoint),
          endpoint, setup.key);
        setup.key.fill(0);
        try {
          await profile.signIn();
        } catch (error) {
          profile.close();
          throw error;
        }
        this.mcp = profile;
        this.update({ mcpProfile: "configured" });
      });
    } finally {
      setup.key.fill(0);
    }
  }

  reportMcpStorageUnavailable(workspaceId: string): Promise<DesktopState> {
    return this.exclusive(async () => {
      this.requireMcpSetup(workspaceId);
      this.update({ mcpProfile: "secure-storage-unavailable" });
    });
  }

  private requireWorkspace(id: string): PiWorkspace {
    if (!this.workspace || this.workspace.grant.id !== id) throw new Error("Workspace ownership changed.");
    return this.workspace;
  }

  private requireSession(request: SessionScope): PiSession {
    this.requireWorkspace(request.workspaceId);
    if (
      !this.session ||
      this.session.id !== request.sessionId ||
      this.state.session?.generation !== request.generation
    ) {
      throw new Error("The requested session is no longer active.");
    }
    return this.session;
  }

  private async replaceSession(workspace: PiWorkspace, options: Parameters<PiWorkspace["open"]>[0] = {}): Promise<void> {
    const sameFolder = workspace === this.workspace;
    const next = await workspace.open({ ...options, mcp: sameFolder ? this.mcp ?? (this.managed?.connected ? this.managed : undefined) : undefined, preferences: this.preferences,
      profiles: this.state.modelProfiles });
    let savedSessions: DesktopState["savedSessions"];
    try {
      savedSessions = await workspace.savedSessions();
      if (sameFolder) await this.session?.dispose();
      else await this.detachWorkspace();
    } catch (error) {
      await next.dispose();
      throw error;
    }
    const sameSession = sameFolder && this.session?.id === next.id;
    this.workspace = workspace;
    this.session = next;
    if (!sameSession) this.undo.clear();
    this.needsReload = false;
    this.generation += 1;
    this.update({
      workspace: workspace.grant,
      savedSessions,
      mcpProfile: sameFolder ? this.state.mcpProfile : "disabled",
      session: { id: next.id, generation: this.generation, messages: next.messages(),
        fileEdits: options.fileEdits ?? false, temporary: options.temporary ?? false },
      streamingText: "",
      streamingThinking: "",
      queue: next.queue(),
      returnedDraft: null,
      tools: next.toolHistory(),
      changes: sameSession ? this.state.changes : [],
      retryCount: 0,
      activity: null,
      lastRun: null,
      error: null,
      activeModel: next.activeModel(),
      ...next.modelDetails(),
    });
  }

  async inspectSessionTree(request: Extract<DesktopRequest, { action: "inspectSessionTree" }>) {
    this.requireIdle();
    const session = this.requireSession(request);
    const tree = await session.tree.inspect(request.entryId);
    this.requireIdle();
    this.requireSession(request);
    return tree;
  }

  inspectWorkspaceContext(request: Extract<DesktopRequest, { action: "inspectWorkspaceContext" }>) {
    this.requireIdle();
    return this.requireSession(request).context();
  }

  async stageSessionExport(request: Extract<EngineRequest, { kind: "stageSessionExport" }>): Promise<SessionExportArtifact> {
    let artifact: SessionExportArtifact | undefined;
    await this.exclusive(async () => {
      const session = this.requireSession(request);
      artifact = await session.tree.stageExport(request.format, this.dataDir, request.share);
    });
    if (!artifact) throw new Error("The export snapshot is unavailable.");
    return artifact;
  }

  checkSessionExport(request: Extract<EngineRequest, { kind: "checkSessionExport" }>) {
    return this.exclusive(async () => this.requireSession(request).tree.checkExport(request.revision));
  }

  suspendTerminalSession(request: SessionScope) {
    return this.exclusive(async () => {
      const session = this.requireSession(request);
      await session.dispose();
      this.session = undefined;
      this.requests.clear();
      this.undo.clear();
      this.update({ session: null, activeModel: null, tools: [], changes: [], queue: emptyQueue, returnedDraft: null });
    });
  }

  refreshSavedSessions(workspaceId: string) {
    return this.exclusive(async () => this.update({ savedSessions: await this.requireWorkspace(workspaceId).savedSessions() }));
  }

  async reloadManagedResources(workspaceId: string): Promise<DesktopState> {
    this.requireWorkspace(workspaceId);
    if (this.running) {
      this.running.reloadResources = true;
      this.update({ resourceReload: "pending" });
      return this.state;
    }
    return this.exclusive(async () => {
      await this.applyManagedResources(this.session);
    });
  }

  private async applyManagedResources(session?: PiSession) {
    try {
      await session?.reload();
      this.needsReload = false;
      this.update({ resourceReload: "applied", error: null });
    } catch (error) {
      this.needsReload = true;
      this.update({ resourceReload: "failed", error: error instanceof Error ? error.message : "Resource reload failed." });
    }
  }

  lastAssistantText(request: SessionScope) {
    this.requireIdle();
    return this.requireSession(request).tree.lastAssistantText();
  }

  setInstructionAccess(request: Extract<EngineRequest, { kind: "instructionAccess" }>) {
    return this.exclusive(async () => {
      const workspace = this.requireWorkspace(request.workspaceId);
      const session = this.requireSession(request);
      const grant = { ...workspace.grant, discloseInstructions: request.discloseInstructions, instructionRoots: request.instructionRoots };
      this.needsReload = true;
      await session.reload(grant);
      this.needsReload = false;
      workspace.grant = grant;
      this.update({ workspace: grant });
    });
  }

  setWorkspaceAccess(request: Extract<EngineRequest, { kind: "workspaceAccess" }>) {
    return this.exclusive(async () => {
      const workspace = this.requireWorkspace(request.workspaceId);
      const previous = workspace.grant;
      const settings = this.preferences;
      workspace.grant = { ...previous, readFiles: request.readFiles, discloseInstructions: request.discloseInstructions };
      this.preferences = request.settings;
      try {
        if (this.session && this.state.session) {
          await this.replaceSession(workspace, { prepared: this.session.sessionManagerForReload(), temporary: this.state.session.temporary,
            fileEdits: this.state.session.fileEdits && request.readFiles });
        } else this.update({ workspace: workspace.grant });
      } catch (cause) {
        workspace.grant = previous;
        this.preferences = settings;
        throw cause;
      }
    });
  }

  importSession(request: Extract<EngineRequest, { kind: "importSession" }>) {
    return this.exclusive(async () => {
      const workspace = this.requireWorkspace(request.workspaceId);
      if (!this.state.modelConfigured) throw new Error("Connect a model before importing a session.");
      const prepared = await workspace.importSession(request.path, request.sourceSha256);
      await this.replaceSession(workspace, { prepared });
    });
  }

  forkSessionAcrossFolders(request: Extract<EngineRequest, { kind: "forkSessionAcrossFolders" }>) {
    return this.exclusive(async () => {
      const session = this.requireSession(request);
      if (request.target.root === this.workspace?.grant.root) throw new Error("Choose a different workspace to copy the session tree.");
      const target = await PiWorkspace.bind(request.target, this.dataDir, this.endpoint);
      const prepared = await target.receiveFork(session, request.treeRevision);
      const previous = this.preferences;
      if (request.settings) this.preferences = request.settings;
      try { await this.replaceSession(target, { prepared }); }
      catch (cause) { this.preferences = previous; throw cause; }
    });
  }

  private updateSessionTree(request: Extract<DesktopRequest, {
    action: "navigateSessionTree" | "labelSessionEntry" | "compactSession" | "forkSessionBranch" | "cloneSessionBranch";
  }>) {
    return this.exclusive(async () => {
      const workspace = this.requireWorkspace(request.workspaceId);
      const session = this.requireSession(request);
      const current = this.state.session;
      if (!current) throw new Error("The requested session is no longer active.");
      const { treeRevision } = request;
      if (request.action === "forkSessionBranch" || request.action === "cloneSessionBranch") {
        const prepared = await session.tree.copy(treeRevision, request.action === "forkSessionBranch" ? request.entryId : undefined);
        await this.replaceSession(workspace, { prepared });
        return;
      }
      this.treeOperation = session;
      let editorText: string | undefined;
      try {
        if (request.action === "labelSessionEntry") session.tree.label(treeRevision, request.entryId, request.label);
        else if (request.action === "compactSession") await session.tree.compact(treeRevision, request.instructions);
        else if (request.action === "navigateSessionTree") {
          const result = await session.tree.navigate(treeRevision, request.entryId, request.summary?.instructions);
          if (result.cancelled) return;
          editorText = result.editorText;
        }
        this.update({
          session: { ...current, messages: session.messages() },
          tools: session.toolHistory(), savedSessions: await workspace.savedSessions(), lastRun: null, error: null,
          returnedDraft: editorText ? { id: request.requestId, text: editorText } : null,
          activeModel: session.activeModel(), ...session.modelDetails(),
        });
      } finally {
        this.treeOperation = undefined;
      }
    });
  }

  private approvalScope(): ApprovalScope {
    const { workspace, session, runId, status } = this.state;
    if (
      !workspace ||
      !session?.fileEdits ||
      !runId ||
      status !== "running" ||
      this.closed ||
      this.running?.abort.signal.aborted
    ) {
      throw new Error("Edit approval is invalid or already consumed.");
    }
    return { workspaceId: workspace.id, sessionId: session.id, generation: session.generation, runId };
  }

  decideEdit(decision: EditDecision): DesktopState {
    this.approvals.decide(decision, this.approvalScope());
    return this.state;
  }

  private recordChange(change: AppliedFileChange) {
    const { operation, path, before, after } = change;
    const view: FileChange = { id: randomUUID(), operation, path, before, after, undone: false };
    const changes = [...this.state.changes.slice(-31), view];
    for (const previous of this.undo.keys()) {
      if (!changes.some(({ id }) => id === previous)) this.undo.delete(previous);
    }
    this.undo.set(view.id, change);
    this.update({ changes });
  }

  private returnQueue(session: PiSession, id: string) {
    const pending = session.clearQueue();
    const text = [...pending.steering, ...pending.followUp].join("\n\n");
    this.update({ queue: session.queue(), ...(text ? { returnedDraft: { id, text } } : {}) });
  }

  private send(request: Extract<DesktopRequest, { action: "send" }>): DesktopState {
    this.requireIdle();
    const session = this.requireSession(request);
    if (parseShellDraft(request.text)) throw new Error("Review Shell commands in a dedicated Pi terminal.");
    if (this.needsReload) throw new Error("Reload the workspace resources before sending another message.");
    if (!session.activeModel()) throw new Error("Connect and select a local model before sending a message.");
    session.checkAttachments(request.attachments ?? []);
    const run = {
      id: randomUUID(),
      abort: new AbortController(),
      done: undefined as Promise<void> | undefined,
    };
    this.running = run;
    this.update({ status: "running", runId: run.id, lastRun: null, error: null, streamingText: "", streamingThinking: "", retryCount: 0, activity: null });
    run.done = this.finishTurn(session, request.text, run, {
      workspaceId: request.workspaceId,
      sessionId: request.sessionId,
      generation: request.generation,
      runId: run.id,
    }, request.attachments);
    return this.state;
  }

  private async finishTurn(
    session: PiSession,
    text: string,
    run: NonNullable<WorkbenchEngine["running"]>,
    scope: ApprovalScope,
    attachments: Attachment[] | undefined,
  ) {
    let lastRun: DesktopState["lastRun"] = "failed";
    let error: string | null = null;
    let savedSessions = this.state.savedSessions;
    try {
      lastRun = await session.run(
        text,
        run.abort.signal,
        (event) => {
          const view = this.state.session;
          if (this.running !== run || !view) return;
          if (event.type === "delta" && !run.abort.signal.aborted) {
            this.update({ streamingText: event.text, streamingThinking: event.thinking ?? "" });
          } else if (event.type === "messageEnd") {
            this.update({
              session: { ...view, messages: [...view.messages, event.message] },
              streamingText: "",
              streamingThinking: "",
            });
          } else if (event.type === "queue") {
            this.update({ queue: session.queue() });
          } else if (event.type === "retry" && !run.abort.signal.aborted) {
            this.update({ retryCount: event.attempt, activity: event.active ? "retrying" : null, streamingText: "", streamingThinking: "" });
          } else if (event.type === "tool") {
            const existing = this.state.tools.find(({ id }) => id === event.activity.id);
            const next = { ...existing, ...event.activity };
            const tools = existing ? this.state.tools.map((item) => item.id === next.id ? next : item) : [...this.state.tools, next];
            this.update({ tools });
          }
        },
        {
          signal: run.abort.signal,
          approve: async (proposal, signal) => {
            this.update({ activity: "approval" });
            try { await this.approvals.wait(scope, proposal, signal); }
            finally { if (this.running === run) this.update({ activity: null }); }
          },
          applied: (change) => this.recordChange(change),
          assertCurrent: () => {
            if (!sameApprovalScope(scope, this.approvalScope()))
              throw new Error("Edit approval scope changed.");
          },
        },
        attachments,
      );
      if (this.workspace) savedSessions = await this.workspace.savedSessions();
    } catch (cause) {
      lastRun = run.abort.signal.aborted ? "cancelled" : "failed";
      if (lastRun === "failed") error = cause instanceof Error ? cause.message : "The turn failed.";
    } finally {
      await Promise.allSettled(this.queueOperations);
      if (run.abort.signal.aborted || lastRun === "failed") this.returnQueue(session, run.id);
      while (run.reloadResources && !this.closed) {
        run.reloadResources = false;
        await this.applyManagedResources(session);
      }
      if (this.state.resourceReload === "failed") error ??= this.state.error;
      const view = this.state.session;
      this.running = undefined;
      this.update({
        session: view && { ...view, messages: session.messages() },
        status: "idle",
        runId: null,
        streamingText: "",
        streamingThinking: "",
        activity: null,
        queue: session.queue(),
        lastRun,
        error,
        savedSessions,
      });
    }
  }

  private async perform(request: DesktopRequest): Promise<DesktopState> {
    switch (request.action) {
      case "snapshot":
        return this.state;
      case "pickWorkspace":
      case "previewPiAppearance":
      case "saveAppearance":
      case "importPiTheme":
      case "exportPiTheme":
      case "openRecentWorkspace":
      case "relocateWorkspace":
      case "removeWorkspace":
      case "previewPiImport":
      case "commitPiImport":
      case "previewSessionImport":
      case "commitSessionImport":
      case "automation":
      case "sharing":
      case "previewSessionExport":
      case "saveSessionExport":
      case "discardSessionExport":
      case "copyLastReply":
      case "forkSessionToFolder":
      case "setInstructionDisclosure":
      case "allowInstructionRoot":
      case "listFiles":
      case "openFile":
      case "revealFile":
      case "saveFile":
      case "undoWorkspaceFile":
      case "inspectPiSettings":
      case "writePiSettings":
      case "reloadPiSettings":
      case "revealPiSettings":
      case "inspectPermissions":
      case "changePermission":
      case "clearPermissionRules":
      case "exportPermissionAudit":
      case "listWorkspaceSessions":
      case "connectModel":
      case "removeModel":
      case "saveModelDefault":
      case "saveModelThinking":
      case "saveModelScope":
      case "compatibilityProbe":
      case "openCompatibilityTerminal":
      case "openTerminalSnapshot":
      case "resources":
      case "openShellTerminal":
      case "reviewShellDraft":
      case "mcpServers":
      case "configureMcp":
        throw new Error("This operation requires the main process.");
      case "inspectSessionTree":
      case "inspectWorkspaceContext":
        throw new Error("Use the session tree preview request.");
      case "newSession":
        return this.exclusive(() =>
          this.replaceSession(this.requireWorkspace(request.workspaceId), { fileEdits: request.fileEdits, temporary: request.temporary }),
        );
      case "restoreSession":
        return this.exclusive(() =>
          this.replaceSession(this.requireWorkspace(request.workspaceId), { sessionId: request.sessionId }),
        );
      case "restoreSessionAt":
        return this.exclusive(() =>
          this.replaceSession(this.requireWorkspace(request.workspaceId), { sessionId: request.locator }),
        );
      case "navigateSessionTree":
      case "labelSessionEntry":
      case "forkSessionBranch":
      case "cloneSessionBranch":
      case "compactSession":
        return this.updateSessionTree(request);
      case "cancelSessionTreeOperation":
        if (this.requireSession(request) === this.treeOperation) this.treeOperation?.tree.cancel();
        return this.state;
      case "nameSession":
        return this.exclusive(async () => {
          const workspace = this.requireWorkspace(request.workspaceId);
          const session = this.requireSession(request);
          if (this.state.session?.temporary || !this.state.savedSessions.some(({ id }) => id === session.id)) {
            throw new Error("Send a message in a normal session before naming it.");
          }
          session.nameSession(request.name);
          this.update({ savedSessions: await workspace.savedSessions() });
        });
      case "chooseModel":
      case "cycleModel":
      case "setThinking":
        return this.exclusive(async () => {
          const session = this.requireSession(request);
          if (request.action === "chooseModel") await session.chooseModel(request.model);
          if (request.action === "cycleModel") await session.cycleModel();
          if (request.action === "setThinking") session.setThinking(request.thinking);
          this.showModel(session);
        });
      case "reloadResources":
        return this.exclusive(async () => {
          const session = this.requireSession(request);
          this.needsReload = true;
          await session.reload();
          this.needsReload = false;
          this.update({});
        });
      case "send":
        return this.send(request);
      case "enqueue": {
        const session = this.requireSession(request);
        if (parseShellDraft(request.text)) throw new Error("Review Shell commands after the current turn ends.");
        const run = this.running;
        if (run?.id !== request.runId || run.abort.signal.aborted) throw new Error("The requested run is no longer active.");
        const operation = session.enqueue(request.intent, request.text);
        this.queueOperations.add(operation);
        try { await operation; } finally { this.queueOperations.delete(operation); }
        return this.state;
      }
      case "clearQueue": {
        const session = this.requireSession(request);
        if (this.running?.id !== request.runId || this.running.abort.signal.aborted) throw new Error("The requested run is no longer active.");
        await Promise.allSettled(this.queueOperations);
        if (this.running?.id !== request.runId || this.running.abort.signal.aborted) throw new Error("The requested run is no longer active.");
        this.returnQueue(session, request.requestId);
        return this.state;
      }
      case "setQueueMode": {
        const session = this.requireSession(request);
        session.setQueueMode(request.queue, request.mode);
        this.update({ queue: session.queue() });
        return this.state;
      }
      case "undoFileChange":
        return this.exclusive(async () => {
          this.requireSession(request);
          const change = this.undo.get(request.changeId);
          if (!change) throw new Error("This file change can no longer be undone.");
          change.undo();
          this.undo.delete(request.changeId);
          this.update({ changes: this.state.changes.map((item) => item.id === request.changeId ? { ...item, undone: true } : item) });
        });
      case "stop": {
        this.requireSession(request);
        if (this.running?.id !== request.runId) throw new Error("The requested run is no longer active.");
        this.running.abort.abort();
        this.update({ status: "stopping", streamingText: "", streamingThinking: "", activity: null });
        return this.state;
      }
    }
  }

  command(request: DesktopRequest): Promise<DesktopState> {
    if (request.action === "snapshot") return Promise.resolve(this.state);
    const digest = createHash("sha256").update(JSON.stringify(request)).digest("hex");
    const cached = this.requests.get(request.requestId);
    if (cached) {
      if (cached.digest !== digest) return Promise.reject(new Error("Request ID already used."));
      return cached.result.then(() => this.state);
    }
    const result = this.perform(request).then(() => undefined);
    this.requests.set(request.requestId, { digest, result });
    return result.then(() => this.state);
  }

  async close(): Promise<void> {
    this.closed = true;
    this.managed?.cancel();
    this.treeOperation?.tree.cancel();
    this.running?.abort.abort();
    await this.running?.done;
    await this.operation?.catch(() => undefined);
    try {
      await this.session?.dispose();
    } finally {
      this.session = undefined;
      await this.managed?.close();
      this.mcp?.close();
      this.mcp = undefined;
    }
  }
}
