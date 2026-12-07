import { z } from "zod";
import { modelName, type thinkingLevels } from "./workspace.js";

export const localProviderId = "hadis-local";
export const localModelId = "hadis-test";
export const localModelKey = "hadis-synthetic-key";

export function localModelEndpoint(value: string): URL {
  const url = new URL(value);
  if (
    url.protocol !== "http:" ||
    url.hostname !== "127.0.0.1" ||
    !url.port ||
    url.pathname !== "/v1" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("Use a loopback model endpoint at http://127.0.0.1:<port>/v1.");
  }
  return url;
}

const endpoint = z.string().trim().max(200).refine((value) => {
  try { return Boolean(localModelEndpoint(value)); }
  catch { return false; }
}, "Use a numeric loopback model endpoint.");

export const localModelDraft = z.strictObject({
  endpoint,
  name: modelName,
  modelId: modelName,
  images: z.boolean(),
  reasoning: z.boolean(),
});
export const localModelProvider = z.string().regex(/^hadis-local(?:-[0-9a-f]{32})?$/);
export const localModelProfile = localModelDraft.extend({
  provider: localModelProvider,
  verifiedAt: z.int().nonnegative().nullable(),
});
export const localModelProfiles = z.array(localModelProfile).max(24).refine(
  (profiles) => new Set(profiles.map(({ provider }) => provider)).size === profiles.length,
  "Model profiles must have unique providers.",
);
export const modelChoice = z.strictObject({ provider: localModelProvider, modelId: modelName });
export type LocalModelProfile = z.infer<typeof localModelProfile>;
export type ModelChoice = z.infer<typeof modelChoice>;

export interface SessionModel extends ModelChoice {
  thinking: (typeof thinkingLevels)[number];
  availableThinking: (typeof thinkingLevels)[number][];
}

export function startupModelProfile(value: string): LocalModelProfile | undefined {
  if (!value) return;
  return { provider: localProviderId, endpoint: localModelEndpoint(value).href, modelId: localModelId,
    name: "Local test model", images: false, reasoning: false, verifiedAt: null };
}
