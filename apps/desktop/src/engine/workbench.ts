import { createHash, randomUUID } from "node:crypto";
import type { ApprovalScope, EditApproval, EditDecision } from "../../../../packages/contracts/approval.js";
import { sameApprovalScope } from "../../../../packages/contracts/approval.js";
import type { DesktopRequest, DesktopState, WorkspaceGrant } from "../../../../packages/contracts/desktop.js";
import { initialState } from "../../../../packages/contracts/desktop.js";
import { localMcpEndpoint, type TrustedMcpSetup } from "../../../../packages/contracts/mcp.js";
import type { WorkbenchPreferences } from "../../../../packages/contracts/workspace.js";
import { ControlledMcpProfile } from "../../../../packages/pi-adapter/controlled-mcp.js";
import { PiWorkspace, type PiSession } from "../../../../packages/pi-adapter/session.js";
import { EditApprovals } from "../../../../packages/policy/edit-approvals.js";
import { mcpProfileDirectory } from "../../../../packages/policy/mcp-profile-key.js";

type ScopedRequest = Extract<DesktopRequest, { sessionId: string; generation: number }>;

export class WorkbenchEngine {
  private state: DesktopState;
  private workspace?: PiWorkspace;
  private session?: PiSession;
  private mcp?: ControlledMcpProfile;
  private operation?: Promise<unknown>;
  private running?: { id: string; abort: AbortController; done?: Promise<void> };
  private generation = 0;
  private closed = false;
  private needsReload = false;
  private preferences: WorkbenchPreferences = {};
  private readonly approvals: EditApprovals;
  private readonly requests = new Map<string, { digest: string; result: Promise<void> }>();

  constructor(
    private readonly dataDir: string,
    private readonly endpoint: string,
    private readonly publish: (state: DesktopState) => void,
    presentEdit?: (approval: EditApproval) => void,
    private readonly mcpEndpoint?: string,
  ) {
    this.state = initialState(Boolean(endpoint), Boolean(mcpEndpoint));
    this.approvals = new EditApprovals(
      presentEdit ??
        (() => {
          throw new Error("There is no approval presenter.");
        }),
    );
  }

  snapshot(): DesktopState {
    return this.state;
  }

  private update(change: Partial<DesktopState>): void {
    this.state = { ...this.state, ...change, revision: this.state.revision + 1 };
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

  bindWorkspace(grant: WorkspaceGrant): Promise<DesktopState> {
    return this.exclusive(async () => {
      const next = await PiWorkspace.bind(grant, this.dataDir, this.endpoint);
      const savedSessions = await next.savedSessions();
      await this.detachWorkspace();
      this.workspace = next;
      this.update({ workspace: grant, savedSessions, session: null, lastRun: null, error: null, mcpProfile: "disabled" });
    });
  }

  private async detachWorkspace() {
    await this.session?.dispose();
    this.mcp?.close();
    this.mcp = undefined;
    this.session = undefined;
    this.requests.clear();
  }

  unbindWorkspace(workspaceId: string): Promise<DesktopState> {
    return this.exclusive(async () => {
      this.requireWorkspace(workspaceId);
      await this.detachWorkspace();
      this.workspace = undefined;
      this.update({ workspace: null, savedSessions: [], session: null, lastRun: null, error: null, mcpProfile: "disabled" });
    });
  }

  setPreferences(settings: WorkbenchPreferences): Promise<DesktopState> {
    return this.exclusive(async () => { this.preferences = settings; });
  }

  private requireMcpSetup(workspaceId: string): PiWorkspace {
    const workspace = this.requireWorkspace(workspaceId);
    if (!this.mcpEndpoint || this.session || this.mcp) {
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

  private requireSession(request: ScopedRequest): PiSession {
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

  private async replaceSession(workspace: PiWorkspace, id?: string, fileEdits = false): Promise<void> {
    const next = await workspace.open(id, fileEdits, this.mcp, this.preferences);
    try {
      await this.session?.dispose();
    } catch (error) {
      await next.dispose();
      throw error;
    }
    this.session = next;
    this.needsReload = false;
    this.generation += 1;
    this.update({
      session: { id: next.id, generation: this.generation, messages: next.messages(), fileEdits },
      streamingText: "",
      lastRun: null,
      error: null,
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

  private send(request: Extract<DesktopRequest, { action: "send" }>): DesktopState {
    this.requireIdle();
    const session = this.requireSession(request);
    if (this.needsReload) throw new Error("Reload the workspace resources before sending another message.");
    const run = {
      id: randomUUID(),
      abort: new AbortController(),
      done: undefined as Promise<void> | undefined,
    };
    this.running = run;
    this.update({ status: "running", runId: run.id, lastRun: null, error: null, streamingText: "" });
    run.done = this.finishTurn(session, request.text, run, {
      workspaceId: request.workspaceId,
      sessionId: request.sessionId,
      generation: request.generation,
      runId: run.id,
    });
    return this.state;
  }

  private async finishTurn(
    session: PiSession,
    text: string,
    run: NonNullable<WorkbenchEngine["running"]>,
    scope: ApprovalScope,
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
            this.update({ streamingText: event.text });
          } else if (event.type === "messageEnd") {
            this.update({
              session: { ...view, messages: [...view.messages, event.message] },
              streamingText: "",
            });
          }
        },
        {
          signal: run.abort.signal,
          approve: (proposal, signal) => this.approvals.wait(scope, proposal, signal),
          assertCurrent: () => {
            if (!sameApprovalScope(scope, this.approvalScope()))
              throw new Error("Edit approval scope changed.");
          },
        },
      );
      if (this.workspace) savedSessions = await this.workspace.savedSessions();
    } catch (cause) {
      lastRun = run.abort.signal.aborted ? "cancelled" : "failed";
      if (lastRun === "failed") error = cause instanceof Error ? cause.message : "The turn failed.";
    } finally {
      const view = this.state.session;
      this.running = undefined;
      this.update({
        session: view && { ...view, messages: session.messages() },
        status: "idle",
        runId: null,
        streamingText: "",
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
      case "openRecentWorkspace":
      case "relocateWorkspace":
      case "removeWorkspace":
      case "previewPiImport":
      case "commitPiImport":
      case "compatibilityProbe":
      case "openCompatibilityTerminal":
      case "configureMcp":
        throw new Error("This operation requires the main process.");
      case "newSession":
        return this.exclusive(() =>
          this.replaceSession(this.requireWorkspace(request.workspaceId), undefined, request.fileEdits),
        );
      case "restoreSession":
        return this.exclusive(() =>
          this.replaceSession(this.requireWorkspace(request.workspaceId), request.sessionId),
        );
      case "reloadResources":
        return this.exclusive(async () => {
          const session = this.requireSession(request);
          this.needsReload = true;
          await session.reload();
          this.needsReload = false;
        });
      case "send":
        return this.send(request);
      case "stop": {
        this.requireSession(request);
        if (this.running?.id !== request.runId) throw new Error("The requested run is no longer active.");
        this.running.abort.abort();
        this.update({ status: "stopping", streamingText: "" });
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
    this.running?.abort.abort();
    await this.running?.done;
    await this.operation?.catch(() => undefined);
    try {
      await this.session?.dispose();
    } finally {
      this.session = undefined;
      this.mcp?.close();
      this.mcp = undefined;
    }
  }
}
