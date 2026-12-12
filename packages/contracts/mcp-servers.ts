import { z } from "zod";

export const serverName = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{1,80}$/)
  .refine((name) => !(name in Object.prototype));
export const exposure = z.enum(["codemode", "deferred", "direct", "hidden"]);
export type Exposure = z.infer<typeof exposure>;
const scope = z.enum(["global", "project"]);
export type McpScope = z.infer<typeof scope>;
const field = z
  .string()
  .max(8192)
  .refine((value) => !value.includes("\0"));
const dictionary = z.record(z.string().min(1).max(128), field);
const common = {
  enabled: z.boolean().optional(),
  exposure: exposure.optional(),
  toolExposure: z.record(z.string().min(1).max(256), exposure).optional(),
};
export const serverFields = z.strictObject({
  ...common,
  type: z.enum(["stdio", "http", "streamable-http"]).optional(),
  description: field.optional(),
  protocol: z.enum(["auto", "2026-07-28"]).optional(),
  timeout: z.number().positive().max(86400).optional(),
  command: field.optional(),
  args: z.array(field).max(256).optional(),
  cwd: field.optional(),
  env: dictionary.optional(),
  url: field.optional(),
  headers: dictionary.optional(),
  auth: z.strictObject({ provider: serverName }).optional(),
  oauth: z
    .strictObject({
      clientId: field.optional(),
      clientSecret: field.optional(),
      callbackPort: z.int().min(1).max(65535).optional(),
      callbackUrl: field.optional(),
      scope: field.optional(),
      clientName: field.optional(),
      clientRegistration: z.enum(["auto", "dcr", "cimd"]).optional(),
      authServerMetadataUrl: field.optional(),
    })
    .optional(),
});
export type ServerFields = z.infer<typeof serverFields>;
const revision = z.string().regex(/^[a-f0-9]{64}$/);
const named = { name: serverName, revision };
const target = { ...named, scope };
export const mcpAction = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("list") }),
  z.strictObject({ kind: z.literal("trust"), allow: z.boolean() }),
  z.strictObject({ kind: z.literal("cancel") }),
  z.strictObject({ kind: z.literal("acknowledge"), revision }),
  z.strictObject({ kind: z.literal("import"), scope, revision }),
  z.strictObject({
    kind: z.literal("save"),
    ...target,
    edit: z.boolean(),
    config: serverFields,
    autoEnableCodemode: z.boolean().optional(),
  }),
  z.strictObject({ kind: z.literal("toggle"), ...target, enabled: z.boolean() }),
  z.strictObject({ kind: z.literal("remove"), ...target }),
  z.strictObject({ kind: z.enum(["test", "connect", "disconnect", "reconnect", "login", "logout", "refresh"]), ...named }),
  z.strictObject({ kind: z.literal("read"), ...named, uri: field.nonempty() }),
]);
export type McpAction = z.infer<typeof mcpAction>;
const status = z.enum(["pending", "connecting", "online", "login", "failed", "closed"]);
export interface McpLive {
  name: string;
  status: z.infer<typeof status>;
  protocol?: string;
  signedIn?: boolean;
  tools: { name: string; description: string; exposure: Exposure }[];
  resources: { name: string; uri: string; template: boolean }[];
  log: string[];
  content?: string;
}
export interface McpPanel {
  revision: string;
  trusted: boolean;
  autoEnableCodemode: boolean;
  entries: {
    name: string;
    scope: McpScope;
    config: ServerFields;
    effective: ServerFields;
    shadowed: boolean;
    override: boolean;
  }[];
  live: McpLive[];
  busy: boolean;
  uncertain: number;
}
export const approvedServer = z.strictObject({
  name: serverName,
  scope,
  config: serverFields,
  revision,
  autoEnableCodemode: z.boolean(),
  project: z.boolean(),
  identity: revision,
  executable: revision.optional(),
  providerToken: field.optional(),
  addresses: z.record(z.string(), z.string()).optional(),
});
export type ApprovedServer = z.infer<typeof approvedServer>;
// No renderer command accepts a key, an approved server, or an approval decision.
export const mcpControl = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.enum(["list", "clear", "cancel"]) }),
  z.strictObject({
    kind: z.enum(["connect", "test", "login", "logout"]),
    server: approvedServer,
    key: z.instanceof(Uint8Array).refine((bytes) => bytes.byteLength === 32),
  }),
  z.strictObject({ kind: z.enum(["disconnect", "refresh"]), name: serverName }),
  z.strictObject({ kind: z.literal("read"), name: serverName, uri: field.nonempty() }),
]);
export type McpControl = z.infer<typeof mcpControl>;
export const mcpReview = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  name: serverName,
  revision,
  identity: revision,
  method: z.enum(["tools/call", "resources/read", "oauth/open"]),
  detail: z.string().max(16384),
});
export type McpReview = z.infer<typeof mcpReview>;
