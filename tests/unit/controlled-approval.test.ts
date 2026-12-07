import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import type { ApprovalScope, EditApproval, EditProposal } from "../../packages/contracts/approval.js";
import { EDIT_APPROVAL_TTL_MS } from "../../packages/contracts/approval.js";
import type { PermissionEvent } from "../../packages/contracts/permissions.js";
import { EditApprovals } from "../../packages/policy/edit-approvals.js";
import { checkShellIsolation } from "../../packages/runner/controlled-shell.js";

test("an edit decision is scoped, single-use and revoked when the run is cancelled", async () => {
  let ticket: EditApproval | undefined;
  const audit: PermissionEvent[] = [];
  const approvals = new EditApprovals((value) => {
    ticket = value;
  }, EDIT_APPROVAL_TTL_MS, (event) => audit.push(event));
  const scope: ApprovalScope = {
    workspaceId: randomUUID(),
    sessionId: randomUUID(),
    generation: 1,
    runId: randomUUID(),
  };
  const proposal: EditProposal = {
    sourceId: "synthetic-call",
    path: "sample.txt",
    before: "old",
    after: "new",
    beforeSha256: "a".repeat(64),
    afterSha256: "b".repeat(64),
  };
  const control = new AbortController();
  const result = approvals.wait(scope, proposal, control.signal);
  assert.ok(ticket);
  const response = {
    id: ticket.id,
    challenge: ticket.challenge,
    scope: ticket.scope,
    effectDigest: ticket.effectDigest,
    allow: true,
  };
  assert.throws(() => approvals.decide(response, { ...scope, generation: 2 }), /invalid or already consumed/);
  assert.throws(
    () => approvals.decide({ ...response, challenge: randomUUID() }, scope),
    /invalid or already consumed/,
  );
  control.abort();
  await assert.rejects(result, /cancelled/);
  assert.throws(() => approvals.decide(response, scope), /invalid or already consumed/);

  const expiring = new EditApprovals(() => {}, 5, (event) => audit.push(event));
  await assert.rejects(expiring.wait(scope, proposal, new AbortController().signal), /expired/);
  assert.deepEqual(audit.map(({ result }) => result), ["cancelled", "expired"]);
  assert.ok(audit.every((event) => event.workspaceId === scope.workspaceId && event.sessionId === scope.sessionId));
  assert.doesNotMatch(JSON.stringify(audit), /sample\.txt|synthetic-call|effectDigest/);
});

test("three passing isolation checks cannot enable Shell when the process tree check fails", async () => {
  const otherChecks = { workspaceContained: true, environmentRestricted: true, networkRestricted: true };
  assert.deepEqual(await checkShellIsolation(), { status: "disabled", reason: "runner-unavailable" });
  assert.deepEqual(await checkShellIsolation(async () => ({ ...otherChecks, processTreeContained: false })), {
    status: "disabled",
    reason: "self-test-failed",
  });
  assert.deepEqual(
    await checkShellIsolation(async () => {
      throw new Error("synthetic probe failure");
    }),
    { status: "disabled", reason: "self-test-failed" },
  );
  assert.deepEqual(await checkShellIsolation(async () => ({ ...otherChecks, processTreeContained: true })), {
    status: "verified",
  });
});
