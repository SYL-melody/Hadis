import { z } from "zod";

export const resourceKind = z.enum(["skills", "prompts", "extensions", "themes"]);
export const resourceScope = z.enum(["user", "project"]);
export const packageOrigin = z.enum(["npm", "git", "local"]);
export const resourceDigest = z.string().regex(/^[a-f0-9]{64}$/);
const item = { id: resourceDigest };
const pkg = { packageId: z.uuid() };
const command = z.string().min(1).max(96).regex(/^[a-zA-Z0-9][a-zA-Z0-9:_.-]*$/);

export const packageFilters = z.strictObject({
  autoload: z.boolean(),
  skills: z.array(z.string().min(1).max(240)).max(64).optional(),
  prompts: z.array(z.string().min(1).max(240)).max(64).optional(),
  extensions: z.array(z.string().min(1).max(240)).max(64).optional(),
  themes: z.array(z.string().min(1).max(240)).max(64).optional(),
});

export const resourceAction = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("list") }),
  z.strictObject({ kind: z.literal("preview"), ...item }),
  z.strictObject({ kind: z.literal("edit"), ...item, revision: resourceDigest, text: z.string().max(8192) }),
  z.strictObject({ kind: z.literal("reveal"), ...item }),
  z.strictObject({ kind: z.literal("toggle"), ...item, revision: resourceDigest, enabled: z.boolean() }),
  z.strictObject({ kind: z.literal("applyTheme"), ...item, revision: resourceDigest }),
  z.strictObject({ kind: z.literal("resolvePackage"), origin: packageOrigin, scope: resourceScope,
    source: z.string().trim().max(1024).optional() }),
  z.strictObject({ kind: z.literal("updatePackage"), ...pkg }),
  z.strictObject({ kind: z.literal("updatePackages"), scope: resourceScope }),
  z.strictObject({ kind: z.literal("download"), ticket: z.uuid() }),
  z.strictObject({ kind: z.literal("activate"), ...pkg, revision: resourceDigest }),
  z.strictObject({ kind: z.literal("filter"), ...pkg, filters: packageFilters }),
  z.strictObject({ kind: z.literal("remove"), ...pkg }),
  z.strictObject({ kind: z.literal("reload") }),
  z.strictObject({ kind: z.literal("extension"), ...item, revision: resourceDigest, mode: z.enum(["gui", "tui"]) }),
  z.strictObject({ kind: z.literal("extensionStatus"), runId: z.uuid() }),
  z.strictObject({ kind: z.literal("extensionCommand"), runId: z.uuid(), command }),
  z.strictObject({ kind: z.literal("extensionReply"), runId: z.uuid(), promptId: z.uuid(),
    value: z.union([z.string().max(8192), z.boolean(), z.null()]) }),
  z.strictObject({ kind: z.literal("extensionClose"), runId: z.uuid() }),
]);

export type ResourceAction = z.infer<typeof resourceAction>;
export type ResourceKind = z.infer<typeof resourceKind>;
export type ResourceScope = z.infer<typeof resourceScope>;
export type PackageOrigin = z.infer<typeof packageOrigin>;
export type PackageFilters = z.infer<typeof packageFilters>;

export interface ResourceItem {
  id: string;
  revision: string;
  kind: ResourceKind;
  name: string;
  scope: ResourceScope;
  origin: string;
  priority: number;
  enabled: boolean;
  reviewable: boolean;
  compatibility: "static" | "compatibility";
  diagnostic?: string;
  shadowedBy?: string;
  command?: string;
  packageId?: string;
}

export interface ResourcePreview extends ResourceItem {
  text?: string;
  permissions: string[];
}

export interface ResourcePackage {
  id: string;
  name: string;
  source: string;
  origin: PackageOrigin;
  scope: ResourceScope;
  active?: string;
  staged?: { version: string; revision: string };
  filters: PackageFilters;
  changes: string[];
  diagnostics: string[];
}

export interface PackagePreview {
  ticket: string;
  name: string;
  origin: PackageOrigin;
  source: string;
  scope: ResourceScope;
  version: string;
  integrity: string;
  previous?: string;
  permissions: string[];
  scripts: string[];
  dependencies: string[];
}

export type ExtensionPrompt =
  | { id: string; method: "confirm"; title: string; message: string }
  | { id: string; method: "select"; title: string; options: string[] }
  | { id: string; method: "input" | "editor"; title: string; initial?: string };

export interface ExtensionView {
  runId: string;
  name: string;
  status: "starting" | "ready" | "running" | "closed" | "failed";
  commands: string[];
  prompt?: ExtensionPrompt;
  notice?: string;
  title?: string;
  statuses?: { key: string; text: string }[];
  widgets?: { key: string; lines: string[]; placement?: "aboveEditor" | "belowEditor" }[];
}

export interface ResourcePanel {
  items: ResourceItem[];
  packages: ResourcePackage[];
  preview?: ResourcePreview;
  downloads?: PackagePreview[];
  extension?: ExtensionView;
  message?: string;
}
