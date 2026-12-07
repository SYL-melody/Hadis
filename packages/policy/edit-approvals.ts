import { createHash, randomUUID } from "node:crypto";
import type { ApprovalScope, EditApproval, EditDecision, EditProposal } from "../contracts/approval.js";
import { EDIT_APPROVAL_TTL_MS, sameApprovalScope } from "../contracts/approval.js";

type Pending = {
  approval: EditApproval;
  settle(error?: Error): void;
};

export class EditApprovals {
  private readonly pending = new Map<string, Pending>();

  constructor(
    private readonly present: (approval: EditApproval) => void,
    private readonly ttlMs = EDIT_APPROVAL_TTL_MS,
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
      const abort = () => settle(new Error("Edit approval cancelled."));
      const timeout = setTimeout(() => settle(new Error("Edit approval expired.")), this.ttlMs);
      const settle = (error?: Error) => {
        if (!this.pending.delete(approval.id)) return;
        clearTimeout(timeout);
        signal.removeEventListener("abort", abort);
        if (error) reject(error);
        else resolve();
      };
      this.pending.set(approval.id, { approval, settle });
      signal.addEventListener("abort", abort, { once: true });
      try {
        // The presenter receives a copy. Only the broker retains the ticket used at consumption.
        this.present(structuredClone(approval));
      } catch {
        settle(new Error("Edit approval could not be displayed."));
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
      pending.settle(new Error("Edit approval expired."));
      throw new Error("Edit approval expired.");
    }
    // Delete the ticket synchronously before the tool resumes at its I/O boundary.
    pending.settle(decision.allow ? undefined : new Error("Edit denied by the user."));
  }
}
