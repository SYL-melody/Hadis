import { z } from "zod";

export const sessionExportKind = z.enum(["branch", "tree", "html", "redacted-html"]);
export type SessionExportKind = z.infer<typeof sessionExportKind>;
export const sessionExportLimit = 32 * 1024 * 1024;

export interface SessionExportContents {
  format: SessionExportKind;
  entries: number;
  branchTips: number;
  leaf: string | null;
  system: boolean;
  tools: boolean;
  attachments: boolean;
  workspacePath: boolean;
  metadata: boolean;
}

export interface SessionExportPreview extends SessionExportContents {
  id: string;
  bytes: number;
  sha256: string;
}

// Only carried on the trusted Main–Engine connection.
export interface SessionExportArtifact {
  snapshot: Uint8Array;
  contents: SessionExportContents;
  revision: string;
  sourcePath?: string;
}
