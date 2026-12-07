import { z } from "zod";

export const treeEntryId = z.string().min(1).max(128);
export const treeRevision = z.string().regex(/^[a-f0-9]{64}$/);
export const summaryInstructions = z.string().trim().max(8192);

export interface TreeEntry {
  id: string;
  parentId: string | null;
  kind: "user" | "assistant" | "tool" | "custom" | "summary" | "compaction" | "state";
  text: string;
  label?: string;
  active: boolean;
  depth: number;
}

export interface TreePreview {
  entryId: string;
  targetLeafId: string | null;
  messageCount: number;
  context: { id: string; role: string; text: string }[];
  restoresDraft: boolean;
}

export interface SessionTree {
  revision: string;
  leafId: string | null;
  savedLeafId: string | null;
  entries: TreeEntry[];
  copyable: boolean;
  preview?: TreePreview;
}

export interface SessionImportPreview {
  id: string;
  path: string;
  sourceDirectory: string | null;
  version: number;
  entries: number;
  skippedTail: boolean;
  missingNewline: boolean;
  unknownTypes: string[];
}
