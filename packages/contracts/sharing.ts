import { z } from "zod";
import type { SessionExportContents } from "./session-export.js";

export const shareDestination = z.enum(["auto", "radius", "gist"]);
export type ShareDestination = z.infer<typeof shareDestination>;

export const sharingAction = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("status") }),
  z.strictObject({ kind: z.literal("acknowledge") }),
  z.strictObject({ kind: z.literal("preview"), destination: shareDestination,
    range: z.enum(["branch", "all", "redacted"]) }),
  z.strictObject({ kind: z.literal("report"), description: z.string().max(4096),
    transcript: z.boolean(), versions: z.boolean(), diagnostics: z.boolean() }),
  z.strictObject({ kind: z.literal("cancel"), id: z.uuid() }),
  z.strictObject({ kind: z.literal("publish"), id: z.uuid(), sha256: z.string().regex(/^[a-f0-9]{64}$/) }),
  z.strictObject({ kind: z.literal("saveReport"), id: z.uuid() }),
]);
export type SharingAction = z.infer<typeof sharingAction>;
export interface SharePreview {
  id: string;
  expires: number;
  destination: "radius" | "gist" | "report";
  endpoint: string;
  viewer?: string;
  account: string;
  range: "branch" | "all" | "redacted" | "diagnostics";
  contents?: SessionExportContents;
  sensitive: boolean;
  text: string;
  bytes: number;
  sha256: string;
}
export interface SharingResult {
  preferred?: ShareDestination;
  uncertain?: number;
  preview?: SharePreview;
  outcome?: "cancelled" | "unsent" | "unknown" | "rejected" | "uploaded" | "saved";
  url?: string;
  viewer?: string;
}
