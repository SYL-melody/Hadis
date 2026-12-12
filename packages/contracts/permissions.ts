import { z } from "zod";

export const workspacePermission = z.enum(["read", "instructions"]);
export const permissionResult = z.enum(["allowed", "denied", "revoked", "expired", "cancelled", "applied", "failed"]);
export const permissionAuditFilter = z.strictObject({ sessionId: z.uuid().optional(), result: permissionResult.optional(), since: z.int().nonnegative().optional() });
export type WorkspacePermission = z.infer<typeof workspacePermission>;
export type PermissionResult = z.infer<typeof permissionResult>;
export type PermissionAuditFilter = z.infer<typeof permissionAuditFilter>;

export interface PermissionRule {
  id: string;
  workspaceId: string;
  root: string;
  kind: WorkspacePermission;
  allow: boolean;
  includeDescendants: boolean;
}

export interface PermissionEvent {
  at: number;
  workspaceId: string;
  sessionId: string | null;
  action: "workspace.read" | "workspace.instructions" | "file.write" | "file.edit" | "settings.write" | "compatibility" | "mcp.connect" | "mcp.call" | "mcp.resource" | "mcp.oauth" | "mcp.config" |
    "resource.activate" | "package.install" | "extension.launch" | "share.account" | "share.radius" | "share.gist" | "report.export";
  result: PermissionResult;
}

export interface PermissionAuditRecord extends PermissionEvent { id: number }

export interface WorkspacePermissionsView {
  active: { read: boolean; instructions: boolean };
  rules: PermissionRule[];
  audit: PermissionAuditRecord[];
}
