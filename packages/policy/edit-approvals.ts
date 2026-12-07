import { createHash, randomUUID } from "node:crypto";
import type { ApprovalScope, EditApproval, EditDecision, EditProposal } from "../contracts/approval.js";
import { EDIT_APPROVAL_TTL_MS, sameApprovalScope } from "../contracts/approval.js";
import type { PermissionEvent } from "../contracts/permissions.js";

type Pending = {
  approval: EditApproval;
  settle(result: PermissionEvent["result"], error?: Error): void;
};

export class EditApprovals {
  private readonly pending = new Map<string, Pending>();

  constructor(
    private readonly present: (approval: EditApproval) => void,
    private readonly ttlMs = EDIT_APPROVAL_TTL_MS,
    private readonly audit?: (event: PermissionEvent) => void,
  ) {}

  async wait(scope: ApprovalScope, proposal: EditProposal, signal: AbortSignal): Promise<void> {
    signal.throwIfAborted();
    const operation = proposal.operation ?? "file.edit";
    const approval: EditApproval = {
      id: randomUUID(),
      challenge: randomUUID(),
      ...proposal,
      operation,
      scope,
      expiresAt: Date.now() + this.ttlMs,
      effectDigest: createHash("sha256")
        .update(
          JSON.stringify([
            operation,
            scope.workspaceId,
            scope.sessionId,
            scope.generation,
            scope.runId,
            proposal.sourceId,
            proposal.path,
            proposal.beforeSha256,
            proposal.afterSha256,
            proposal.creates === true,
          ]),
        )
        .digest("hex"),
    };
    await new Promise<void>((resolve, reject) => {
      const abort = () => settle("cancelled", new Error("Edit approval cancelled."));
      const timeout = setTimeout(() => settle("expired", new Error("Edit approval expired.")), this.ttlMs);
      const settle = (result: PermissionEvent["result"], error?: Error) => {
        if (!this.pending.delete(approval.id)) return;
        clearTimeout(timeout);
        signal.removeEventListener("abort", abort);
        if (error) reject(error);
        else resolve();
        try { this.audit?.({ at: Date.now(), workspaceId: scope.workspaceId, sessionId: scope.sessionId, action: operation, result }); }
        catch { console.error("The approval audit event could not be sent."); }
      };
      this.pending.set(approval.id, { approval, settle });
      signal.addEventListener("abort", abort, { once: true });
      try {
        // The presenter receives a copy. Only the broker retains the ticket used at consumption.
        this.present(structuredClone(approval));
      } catch {
        settle("failed", new Error("Edit approval could not be displayed."));
      }
    });
    signal.throwIfAborted();
  }

  decide(decision: EditDecision, current: ApprovalScope): void {
    const pending = this.pending.get(decision.id);
    const approval = pending?.approval;
    if (
      !approval ||
      decision.challenge !== approval.challenge ||
      decision.effectDigest !== approval.effectDigest ||
      !sameApprovalScope(decision.scope, approval.scope) ||
      !sameApprovalScope(current, approval.scope)
    ) {
      throw new Error("Edit approval is invalid or already consumed.");
    }
    if (Date.now() >= approval.expiresAt) {
      pending.settle("expired", new Error("Edit approval expired."));
      throw new Error("Edit approval expired.");
    }
    // Delete the ticket synchronously before the tool resumes at its I/O boundary.
    if (decision.allow) pending.settle("allowed");
    else pending.settle("denied", new Error("Edit denied by the user."));
  }
}
