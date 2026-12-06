import { z } from "zod";

export const MCP_FIXTURE_NAME = "hadis_fixture";

export function localMcpEndpoint(value: string): URL {
  const url = new URL(value);
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port ||
      url.pathname !== "/mcp" || url.username || url.password || url.search || url.hash) {
    throw new Error("Use an approved local MCP endpoint at http://127.0.0.1:<port>/mcp.");
  }
  return url;
}

/** Passed over the Main-to-Engine process channel only. */
export const trustedMcpSetup = z.strictObject({
  workspaceId: z.uuid(),
  endpoint: z.string().max(512),
  key: z.instanceof(Uint8Array).refine((bytes) => bytes.byteLength === 32),
});

export type TrustedMcpSetup = z.infer<typeof trustedMcpSetup>;
export type McpProfileStatus = "disabled" | "configured" | "secure-storage-unavailable";
