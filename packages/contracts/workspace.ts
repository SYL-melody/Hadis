import { z } from "zod";

export const thinkingLevels = ["off", "minimal", "low", "medium", "high", "xhigh", "max"] as const;
export const queueMode = z.enum(["one-at-a-time", "all"]);
export const modelName = z.string().trim().min(1).max(160).regex(/^[^\p{Cc}]+$/u);

export const preferenceFields = {
  defaultProvider: modelName,
  defaultModel: modelName,
  defaultThinkingLevel: z.enum(thinkingLevels),
  enabledModels: z.array(modelName).max(128),
  steeringMode: queueMode,
  followUpMode: queueMode,
  images: z.strictObject({ autoResize: z.boolean().optional(), blockImages: z.boolean().optional() }),
};

const importablePreferences = z.strictObject(preferenceFields);
const nonnegative = z.int().nonnegative();
export const workbenchPreferences = importablePreferences.extend({
  modelThinkingLevels: z.record(z.string().min(1).max(256), z.enum(thinkingLevels)).optional(),
  compaction: z.strictObject({ enabled: z.boolean(), reserveTokens: nonnegative, keepRecentTokens: nonnegative,
    modelOverrides: z.record(z.string().min(1).max(256), z.strictObject({ reserveTokens: nonnegative, keepRecentTokens: nonnegative }).partial()) }).partial(),
  branchSummary: z.strictObject({ reserveTokens: nonnegative, skipPrompt: z.boolean() }).partial(),
  retry: z.strictObject({ enabled: z.boolean(), maxRetries: nonnegative, baseDelayMs: nonnegative, maxAgentDelayMs: nonnegative,
    provider: z.strictObject({ timeoutMs: nonnegative, maxRetries: nonnegative, maxRetryDelayMs: nonnegative }).partial() }).partial(),
  cacheWarming: z.enum(["off", "streaming", "idle"]),
  transport: z.enum(["auto", "sse", "websocket", "websocket-cached"]),
  codemode: z.strictObject({ mode: z.enum(["on", "only"]), inlineBudget: z.number().nonnegative() }).partial(),
  configuredTools: z.array(modelName).nullable(),
  disableAllTools: z.boolean(),
}).partial();
export type WorkbenchPreferences = z.infer<typeof workbenchPreferences>;
export const importField = importablePreferences.keyof();
export type ImportField = z.infer<typeof importField>;

export interface RecentWorkspace {
  id: string;
  root: string;
}

export interface WorkspaceLibrary {
  recents: RecentWorkspace[];
  resources: string[];
  preferences: WorkbenchPreferences;
}

export interface PiImportPreview {
  id: string;
  files: { name: string; status: "previewed" | "manual" | "invalid" }[];
  fields: { key: ImportField; existing: string | null; incoming: string }[];
  excluded: number;
}
