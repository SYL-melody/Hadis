import type { DesktopReply, WorkspaceGrant } from "../../../../packages/contracts/desktop.js";
import { localMcpEndpoint } from "../../../../packages/contracts/mcp.js";
import {
  mcpProfileDirectory, openMcpProfileKey, type PlatformKeySealer,
} from "../../../../packages/policy/mcp-profile-key.js";
import type { EngineClient } from "./engine-client.js";

/** Called after the native consent dialog. The key goes directly to the trusted utility process. */
export async function configureMcpFixture(
  engine: Pick<EngineClient, "send">,
  dataDir: string,
  workspace: WorkspaceGrant,
  endpoint: string,
  sealer: PlatformKeySealer,
  assertCurrent: () => void,
): Promise<DesktopReply> {
  assertCurrent();
  const approved = localMcpEndpoint(endpoint).href;
  let key: Awaited<ReturnType<typeof openMcpProfileKey>>;
  try {
    key = await openMcpProfileKey(mcpProfileDirectory(dataDir, workspace.root, approved), sealer);
  } catch {
    assertCurrent();
    return engine.send({ kind: "mcpStorageUnavailable", workspaceId: workspace.id });
  }
  try {
    assertCurrent();
    return await engine.send({ kind: "configureMcp", setup: { workspaceId: workspace.id, endpoint: approved, key } });
  } finally {
    key.fill(0);
  }
}
