import { z } from "zod";

export const filePath = z.string().min(1).max(4096);
export const directoryPath = z.string().max(4096);
export const fileDigest = z.string().regex(/^[a-f0-9]{64}$/);
export const editPreviewBytes = 8192;
export const instructionRootKind = z.enum(["user", "ancestor"]);
export const directoryIdentity = z.string().regex(/^-?\d+:-?\d+$/);
export const instructionRoots = z.array(z.strictObject({ kind: instructionRootKind, root: filePath, identity: directoryIdentity })).max(4);
export const instructionFilenames = ["AGENTS.override.md", "AGENTS.md", "AGENTS.MD", "CLAUDE.md", "CLAUDE.MD"] as const;

export interface WorkspaceFileEntry {
  path: string;
  name: string;
  kind: "directory" | "file" | "link";
  size?: number;
  matches?: { line: number; text: string }[];
}

export interface WorkspaceFileList {
  directory: string;
  entries: WorkspaceFileEntry[];
  truncated: boolean;
}

export interface WorkspaceFile {
  path: string;
  size: number;
  modifiedAt: number;
  text: string | null;
  digest: string | null;
  editable: boolean;
}

export interface WorkspaceContextSource {
  id: string;
  kind: "identity" | "user" | "ancestor" | "project" | "system" | "append" | "templates" | "skills";
  scope?: "user" | "ancestor" | "project";
  status: "loaded" | "registered" | "disclosedDescription" | "unread";
  path?: string;
  workspacePath?: string;
  text?: string;
}

export interface WorkspaceContext {
  disclosure: boolean;
  sources: WorkspaceContextSource[];
}
