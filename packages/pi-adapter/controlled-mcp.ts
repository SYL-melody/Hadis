import { isDeepStrictEqual } from "node:util";
import { join } from "node:path";
import {
  createMcpExtension, McpOAuthCredentialStore, type McpExtensionOptions, type McpTransportFactory,
} from "@earendil-works/pi-coding-agent";
import {
  createMcpToolName, type JsonRpcMessage, type McpFetch, type McpTransportSendOptions, StreamableHttpTransport,
} from "@earendil-works/pi-mcp";
import { z } from "zod";
import { localMcpEndpoint, MCP_FIXTURE_NAME } from "../contracts/mcp.js";
import { EncryptedMcpStorage } from "./mcp-credential-store.js";
import { McpFixtureAuth, requireMcpOrigin, signInToMcpFixture } from "./mcp-oauth.js";

const echoInput = z.strictObject({ text: z.string().max(512) });
const toolCall = z.discriminatedUnion("name", [
  z.object({ name: z.literal("echo"), arguments: echoInput }),
  z.object({ name: z.literal("wait"), arguments: z.strictObject({}).optional() }),
]);
const exposedTools = { echo: "direct", wait: "direct" } as const;
const allowedMethods = new Set([
  "initialize", "server/discover", "notifications/initialized", "tools/list", "notifications/cancelled", "ping",
]);
export const mcpFixtureTools = Object.keys(exposedTools).map((name) => createMcpToolName(MCP_FIXTURE_NAME, name));

function fixtureFetch(endpoint: URL): McpFetch {
  return async (input, init) => {
    const target = requireMcpOrigin(input, endpoint);
    if (target.href !== endpoint.href || !["POST", "DELETE"].includes(init?.method ?? "")) {
      throw new Error("MCP transport request is outside the approval.");
    }
    const response = await fetch(target, { ...init, redirect: "error" });
    if (response.ok) return response;
    // Native transport errors can surface in the model session. Discard arbitrary error bodies.
    void response.body?.cancel().catch(() => undefined);
    const headers = new Headers();
    const challenge = response.headers.get("www-authenticate");
    if (challenge) headers.set("www-authenticate", challenge);
    return new Response(null, { status: response.status, headers });
  };
}

class FixtureTransport extends StreamableHttpTransport {
  constructor(endpoint: URL, private readonly auth: McpFixtureAuth) {
    super({ url: endpoint, authProvider: auth, fetch: fixtureFetch(endpoint), openGetStream: false });
  }

  override async send(message: JsonRpcMessage, options?: McpTransportSendOptions): Promise<void> {
    if (!("method" in message) || (message.method === "tools/call"
      ? !toolCall.safeParse(message.params).success
      : !allowedMethods.has(message.method))) {
      throw new Error("MCP operation is outside the local fixture approval.");
    }
    await super.send(message, options);
  }

  override async close(): Promise<void> {
    try {
      await super.close();
    } finally {
      await this.auth.settle();
    }
  }
}

type ServerEntry = Parameters<McpTransportFactory>[0];

/** An immutable approval for the local fixture in one workspace, authenticated as the fixed public OAuth client. */
export class ControlledMcpProfile {
  private readonly endpoint: URL;
  private readonly storage: EncryptedMcpStorage;
  private readonly credentials: McpOAuthCredentialStore;
  private readonly approved: ServerEntry;
  private closed = false;

  constructor(private readonly workspace: string, private readonly directory: string, endpoint: string, key: Uint8Array) {
    this.endpoint = localMcpEndpoint(endpoint);
    this.storage = new EncryptedMcpStorage(directory, key);
    this.credentials = new McpOAuthCredentialStore(this.storage, directory);
    this.approved = {
      name: MCP_FIXTURE_NAME,
      source: "Hadis approved local fixture",
      scope: "global",
      config: { type: "http", url: this.endpoint.href, exposure: "hidden", toolExposure: { ...exposedTools } },
    };
  }

  async signIn(): Promise<void> {
    if (this.closed) throw new Error("The MCP profile is closed.");
    await signInToMcpFixture(this.endpoint, this.credentials.forServer(this.approved.name, this.endpoint.href));
  }

  extension() {
    return createMcpExtension(this.extensionOptions());
  }

  extensionOptions(): McpExtensionOptions {
    return {
      loadConfig: (ctx) => ({
        servers: !this.closed && ctx.cwd === this.workspace ? [structuredClone(this.approved)] : [],
        errors: [],
        autoEnableCodemode: false,
      }),
      createTransport: (entry, cwd) => {
        if (this.closed || cwd !== this.workspace || !isDeepStrictEqual(entry, this.approved)) {
          throw new Error("MCP connection is outside the current workspace approval.");
        }
        const store = this.credentials.forServer(entry.name, this.endpoint.href);
        return new FixtureTransport(this.endpoint, new McpFixtureAuth(this.endpoint, store));
      },
      credentials: this.credentials,
      logPath: join(this.directory, "mcp.log"),
      startupWaitMs: 5_000,
      openUrl: () => { throw new Error("Authorize the local MCP fixture through the Hadis approval dialog."); },
      updateConfig: () => { throw new Error("Only Main may change the approved MCP profile."); },
    };
  }

  close(): void {
    this.closed = true;
    this.storage.close();
  }
}
