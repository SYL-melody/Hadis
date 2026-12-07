import { z } from "zod";

const digest = z.string().regex(/^[a-f0-9]{64}$/);
export const EDIT_APPROVAL_TTL_MS = 60_000;
const scope = z.strictObject({
  workspaceId: z.uuid(),
  sessionId: z.uuid(),
  generation: z.int().positive(),
  runId: z.uuid(),
});

const ticket = {
  id: z.uuid(),
  challenge: z.uuid(),
  scope,
  effectDigest: digest,
};

export const editApproval = z.strictObject({
  ...ticket,
  operation: z.enum(["file.edit", "file.write"]),
  sourceId: z.string().min(1).max(256),
  expiresAt: z.int().positive(),
  path: z.string().min(1).max(4096),
  before: z.string().max(8192),
  after: z.string().max(8192),
  beforeSha256: digest,
  afterSha256: digest,
  creates: z.literal(true).optional(),
});

export const editDecision = z.strictObject({ ...ticket, allow: z.boolean() });
export type ApprovalScope = z.infer<typeof scope>;
export type EditApproval = z.infer<typeof editApproval>;
export type EditDecision = z.infer<typeof editDecision>;
export type EditProposal = Pick<
  EditApproval,
  "path" | "before" | "after" | "beforeSha256" | "afterSha256" | "sourceId" | "creates"
> & { operation?: EditApproval["operation"] };

export function sameApprovalScope(first: ApprovalScope, second: ApprovalScope): boolean {
  return (
    first.workspaceId === second.workspaceId &&
    first.sessionId === second.sessionId &&
    first.generation === second.generation &&
    first.runId === second.runId
  );
}
