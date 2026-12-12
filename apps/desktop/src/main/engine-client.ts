import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { utilityProcess } from "electron";
import {
  EDIT_APPROVAL_TTL_MS,
  type EditApproval,
  editApproval,
} from "../../../../packages/contracts/approval.js";
import {
  type DesktopReply,
  type DesktopState,
  type EngineMessage,
  type EngineRequest,
  initialState,
} from "../../../../packages/contracts/desktop.js";
import { type McpReview, mcpReview } from "../../../../packages/contracts/mcp-servers.js";
import type { PermissionEvent } from "../../../../packages/contracts/permissions.js";

type Command<T = EngineRequest> = T extends { v: 1; id: string } ? Omit<T, "v" | "id"> : never;

export class EngineClient {
  private readonly process: ReturnType<typeof utilityProcess.fork>;
  private readonly ready: Promise<boolean>;
  private readonly pending = new Map<string, (reply: DesktopReply) => void>();
  private available = true;
  private readonly mcpReviews = new Map<string, AbortController>();
  private reviews = Promise.resolve();
  private currentReview?: { approval: EditApproval; cancel: AbortController };
  private unavailableReason = "The Hadis Engine stopped. Restart Hadis to restore a saved session.";
  state: DesktopState;

  constructor(
    dataDir: string,
    endpoint: string,
    private readonly publish: (state: DesktopState) => void,
    private readonly presentEdit: (approval: EditApproval, signal: AbortSignal) => Promise<boolean>,
    mcpEndpoint = "",
    auditPermission?: (event: PermissionEvent) => void,
    reviewMcp?: (review:McpReview,signal:AbortSignal) => Promise<boolean>,
  ) {
    this.state = initialState(Boolean(endpoint), Boolean(mcpEndpoint));
    const env: Record<string, string> = {};
    for (const key of ["SystemRoot", "WINDIR", "TEMP", "TMP", "TMPDIR", "LANG", "LC_ALL"]) {
      const value = process.env[key];
      if (value !== undefined) env[key] = value;
    }
    this.process = utilityProcess.fork(join(import.meta.dirname, "../engine/entry.js"), [dataDir, endpoint, mcpEndpoint], {
      serviceName: "Hadis Agent Engine",
      cwd: dataDir,
      env: { ...env, PI_CODING_AGENT_DIR: join(dataDir, "pi-agent") },
      stdio: "pipe",
    });
    const handshake = Promise.withResolvers<boolean>();
    this.ready = handshake.promise;
    const handshakeTimeout = setTimeout(() => {
      this.unavailableReason = "The Hadis Engine did not start. Restart Hadis to restore a saved session.";
      handshake.resolve(false);
      this.process.kill();
    }, 10_000);
    // Drain diagnostics without placing arbitrary child output on the renderer's event channel.
    this.process.stdout?.resume();
    this.process.stderr?.resume();
    this.process.on("message", (message: EngineMessage) => {
      if (message?.kind === "hello") {
        clearTimeout(handshakeTimeout);
        if (message.v === 1) {
          handshake.resolve(true);
        } else {
          this.unavailableReason = "The Hadis Engine protocol is incompatible. Rebuild and restart Hadis.";
          handshake.resolve(false);
          this.process.kill();
        }
        return;
      }
      if (message?.v !== 1) return;
      if (message.kind === "state") {
        if (message.state.revision <= this.state.revision) return;
        this.state = message.state;
        if (this.currentReview && !this.ownsApproval(this.currentReview.approval)) {
          this.currentReview.cancel.abort();
        }
        this.publish(this.state);
      } else if (message.kind === "cancelMcpReview") {
        this.mcpReviews.get(message.id)?.abort();
      } else if (message.kind === "mcpReview") {
        const review = mcpReview.safeParse(message.review);
        if (!review.success) return;
        const item = review.data;
        const controller = new AbortController();
        this.mcpReviews.set(item.id,controller);
        this.reviews = this.reviews.then(async () => {
          const current = () => !controller.signal.aborted && this.state.workspace?.id === item.workspaceId;
          const allow = current() && await reviewMcp?.(item,controller.signal).catch(() => false);
          this.mcpReviews.delete(item.id);
          await this.send({ kind:"mcpDecision",reviewId:item.id,allow:!!allow && current() });
        });
      } else if (message.kind === "editApproval") {
        const parsed = editApproval.safeParse(message.approval);
        if (!parsed.success) return;
        this.reviews = this.reviews.then(() => this.review(parsed.data));
      } else if (message.kind === "permissionAudit") {
        auditPermission?.(message.event);
      } else if (message.kind === "reply") {
        const resolve = this.pending.get(message.id);
        this.pending.delete(message.id);
        resolve?.(message.reply);
      }
    });
    this.process.on("exit", () => {
      clearTimeout(handshakeTimeout);
      handshake.resolve(false);
      this.available = false;
      this.currentReview?.cancel.abort();
      const error = this.unavailableReason;
      for (const resolve of this.pending.values()) resolve({ ok: false, error });
      this.pending.clear();
      this.state = {
        ...this.state,
        revision: this.state.revision + 1,
        status: "idle",
        runId: null,
        error,
        lastRun: this.state.runId ? "failed" : this.state.lastRun,
        streamingText: "",
        modelConfigured: false,
        mcpFixtureOffered: false,
        mcpProfile: "disabled",
      };
      this.publish(this.state);
    });
  }

  private ownsApproval(approval: EditApproval): boolean {
    const { scope } = approval;
    const { workspace, session, runId, status } = this.state;
    return (
      this.available &&
      status === "running" &&
      runId === scope.runId &&
      workspace?.id === scope.workspaceId &&
      session?.id === scope.sessionId &&
      session?.generation === scope.generation &&
      session.fileEdits &&
      Date.now() < approval.expiresAt
    );
  }

  private async review(approval: EditApproval): Promise<void> {
    if (!this.ownsApproval(approval)) return;
    const cancel = new AbortController();
    this.currentReview = { approval, cancel };
    const remaining = Math.min(EDIT_APPROVAL_TTL_MS, Math.max(0, approval.expiresAt - Date.now()));
    const signal = AbortSignal.any([cancel.signal, AbortSignal.timeout(remaining)]);
    const allow = await this.presentEdit(approval, signal).catch(() => false);
    this.currentReview = undefined;
    if (signal.aborted || !this.ownsApproval(approval)) return;
    const { id, challenge, scope, effectDigest } = approval;
    await this.send({ kind: "editDecision", decision: { id, challenge, scope, effectDigest, allow } });
  }

  async send(command: Command): Promise<DesktopReply> {
    if (!(await this.ready) || !this.available) return { ok: false, error: this.unavailableReason };
    const id = randomUUID();
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      try {
        this.process.postMessage({ ...command, v: 1, id });
      } catch {
        this.pending.delete(id);
        resolve({ ok: false, error: "The Hadis Engine could not receive the request." });
      }
    });
  }

  async close(): Promise<void> {
    for (const controller of this.mcpReviews.values()) controller.abort();
    this.currentReview?.cancel.abort();
    // Native refresh can wait 25s for Pi's lock, then up to 8s for the token response and atomic write.
    const forceStop = setTimeout(() => this.process.kill(), this.state.mcpFixtureOffered ? 36_000 : 2500);
    try {
      await this.send({ kind: "close" });
    } finally {
      clearTimeout(forceStop);
      this.process.kill();
    }
  }
}
