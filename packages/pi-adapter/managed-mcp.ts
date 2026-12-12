import { randomUUID } from "node:crypto";
import { readdirSync, unlinkSync } from "node:fs";
import { EventEmitter } from "node:events";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import {
  createMcpExtension,
  McpOAuthCredentialStore,
  type McpExtensionOptions,
  type McpServerEntry,
} from "@earendil-works/pi-coding-agent";
import {
  type JsonRpcMessage,
  LATEST_PROTOCOL_VERSION,
  McpAuthRequiredError,
  McpClient,
  type McpTransport,
  type McpTransportSendOptions,
  STATELESS_PROTOCOL_VERSION,
  StdioTransport,
  StreamableHttpTransport,
  type Tool,
} from "@earendil-works/pi-mcp";
import type { ApprovedServer, McpControl, McpLive, McpReview } from "../contracts/mcp-servers.js";
import { digest, executableRevision, revisionOf, secretFields, toolMode, validateServer } from "./mcp-config.js";
import { privateDirectory, writePrivateFile } from "../policy/private-files.js";
import { EncryptedMcpStorage } from "./mcp-credential-store.js";
import { ManagedOAuth, pinnedFetch } from "./mcp-network.js";

export type ReviewMcp = (request: Omit<McpReview, "id" | "workspaceId">, signal: AbortSignal) => Promise<boolean>;
export const vaultFor = (dataDir: string, root: string) => join(dataDir, "mcp-vaults", "managed-" + digest(root));

// A crash can leave an effect with no reply. Never persist arguments or replay the operation.
export function unresolvedMcpCalls(dataDir: string, root: string) {
  const dir = privateDirectory(vaultFor(dataDir, root));
  const paths = readdirSync(dir)
    .filter((name) => /^pending-[0-9a-f-]{36}$/.test(name))
    .map((name) => join(dir, name));
  return {
    count: paths.length,
    acknowledge() {
      for (const path of paths) unlinkSync(path);
    },
  };
}

function filtered<T>(input: T, secrets: string[]): T {
  return JSON.parse(
    JSON.stringify(input, (key, value) => {
      if (/^(?:authorization|client_secret|refresh_token|access_token|password|api[_-]?key)$/i.test(key))
        return "[redacted]";
      if (typeof value !== "string") return value;
      let text = value.replace(/\bBearer\s+[^\s"']+/gi, "Bearer [redacted]");
      for (const token of secrets) if (token.length >= 4) text = text.replaceAll(token, "[redacted]");
      return text;
    }),
  );
}

function idle(name: string): McpLive {
  return { name, status: "closed", tools: [], resources: [], log: [] };
}

class Connection {
  readonly controller = new AbortController();
  readonly events = new EventEmitter();
  readonly client: McpClient;
  readonly live: McpLive;
  readonly entry: McpServerEntry;
  readonly oauth?: ManagedOAuth;
  private tools: Tool[] = [];
  private epoch = 0;
  private started = false;
  private closing?: Promise<void>;
  private readonly effects = new Map<string, string>();

  constructor(
    readonly server: ApprovedServer,
    private readonly credentials: McpOAuthCredentialStore,
    private readonly review: ReviewMcp,
    private readonly directory: string,
    private readonly current: () => boolean,
  ) {
    const { config, scope, name, identity } = server;
    if (!!config.auth !== !!server.providerToken) throw new Error("Provider identity is required.");
    validateServer(name, config, scope);
    this.live = idle(name);
    this.live.status = "connecting";
    this.client = new McpClient({
      name: "Hadis",
      version: "1",
      protocol: config.protocol,
      requestTimeoutMs: (config.timeout ?? 60) * 1000,
      connectTimeoutMs: (config.timeout ?? 60) * 1000,
    });
    // Only the exposure/description and opaque connection identity reach the SDK session.
    // The one live Pi client owns the real handshake, subscription, tokens and child process.
    this.entry = {
      name,
      scope,
      source: "Hadis " + identity,
      config: {
        command: "hadis-managed",
        type: "stdio",
        description: config.description,
        timeout: config.timeout,
        exposure: config.exposure,
        toolExposure: config.toolExposure,
      },
    };
    if (config.url && !config.auth && !Object.keys(config.headers ?? {}).some((h) => h.toLowerCase() === "authorization")) {
      const store = credentials.forServer(identity, config.url);
      this.oauth = new ManagedOAuth(server, store, this.controller.signal, () => this.check());
      this.live.signedIn = !!credentials.tokens(identity, config.url)?.access_token;
    }
  }

  private clean<T>(value: T) {
    const { config, identity } = this.server;
    const tokens = this.oauth && config.url ? this.credentials.tokens(identity, config.url) : undefined;
    const secrets = secretFields(config).flatMap(({ map, key }) => [
      map[key] ?? "",
      map[key]?.replace(/^Bearer /i, "") ?? "",
    ]);
    return filtered(value, [
      ...secrets,
      this.server.providerToken ?? "",
      tokens?.access_token ?? "",
      tokens?.refresh_token ?? "",
    ]);
  }

  log(event: string) {
    this.live.log = [...this.live.log.slice(-39), new Date().toISOString() + " " + event];
  }

  check(signal?: AbortSignal) {
    signal?.throwIfAborted();
    this.controller.signal.throwIfAborted();
    if (!this.current()) throw new Error("MCP approval expired.");
  }

  private async allow(method: McpReview["method"], detail: string, signal: AbortSignal) {
    this.check(signal);
    const { name, revision, identity } = this.server;
    const accepted = detail.length <= 16384 && (await this.review({ name, revision, identity, method, detail }, signal));
    this.check(signal);
    this.log(method + (accepted ? " allowed" : " denied"));
    if (!accepted) throw new Error("MCP request declined.");
  }

  async login() {
    if (!this.oauth) throw new Error("OAuth is not available for this server.");
    this.live.status = "login";
    await this.oauth.login((url, signal) => this.allow("oauth/open", url, signal));
    this.live.signedIn = true;
    this.log("OAuth signed in");
  }

  // Pi may retry a JSON-RPC call (stateless input/header negotiation), or repeat a
  // POST after a 401. Check at the final write, including every such attempt.
  private async authorizeWire(message: JsonRpcMessage, signal: AbortSignal) {
    this.check(signal);
    if (!("method" in message)) return; // Native replies to inbound protocol requests.
    const { method } = message;
    const params = (message.params ?? {}) as Record<string, unknown>;
    const before = this.epoch;
    const effect = digest(message);
    if (method === "tools/call") {
      const tool = this.tools.find((item) => item.name === params.name);
      if (!tool || toolMode(this.server.config, tool.name) === "hidden") throw new Error("MCP tool not available.");
      await this.allow(method, JSON.stringify(this.clean({ ...params, annotations: tool.annotations })), signal);
    } else if (method === "resources/read") {
      await this.allow(method, JSON.stringify(this.clean(params)), signal);
    } else if (
      ![
        "initialize",
        "server/discover",
        "notifications/initialized",
        "notifications/cancelled",
        "ping",
        "resources/list",
        "resources/templates/list",
        "tools/list",
        "subscriptions/listen",
      ].includes(method)
    ) {
      throw new Error("MCP request outside discovery permission.");
    }
    if (before !== this.epoch || effect !== digest(message)) throw new Error("MCP request changed.");
    this.check(signal);
    if (
      "id" in message &&
      (method === "tools/call" || method === "resources/read") &&
      !this.effects.has(String(message.id))
    ) {
      const path = join(privateDirectory(this.directory), "pending-" + randomUUID());
      if (!writePrivateFile(path, Buffer.from(JSON.stringify({ method, at: Date.now() })), "create"))
        throw new Error("Cannot record MCP approval.");
      this.effects.set(String(message.id), path);
    }
  }

  private wire(): McpTransport {
    const { config } = this.server;
    const pending = new Map<string | number, AbortSignal>();
    const fetch = pinnedFetch(this.server, () => this.check());
    const transport: McpTransport = config.command
      ? new StdioTransport({
          command: config.command,
          args: config.args,
          cwd: config.cwd,
          env: config.env ?? {},
          inheritEnv: false,
          stderr: "pipe",
        })
      : new StreamableHttpTransport({
          url: config.url ?? "",
          headers: this.server.providerToken
            ? { ...config.headers, Authorization: "Bearer " + this.server.providerToken }
            : config.headers,
          authProvider: this.oauth,
          fetch: async (url, init) => {
            if (init?.method === "POST" && typeof init.body === "string") {
              const message: JsonRpcMessage = JSON.parse(init.body);
              const signal = ("id" in message && pending.get(message.id)) || this.controller.signal;
              await this.authorizeWire(message, signal);
              this.check(signal);
            }
            return fetch(url, init);
          },
        });
    transport.onMessage((message) => {
      if ("method" in message || !("id" in message)) return;
      const id = String(message.id);
      const path = this.effects.get(id);
      if (!path) return;
      this.effects.delete(id);
      try {
        unlinkSync(path);
      } catch {
        this.log("unconfirmed MCP receipt");
      }
    });
    const send = transport.send.bind(transport);
    transport.send = async (message, options) => {
      const signal = options?.signal ? AbortSignal.any([options.signal, this.controller.signal]) : this.controller.signal;
      if (config.command) await this.authorizeWire(message, signal);
      this.check(signal);
      if ("id" in message && "method" in message) {
        pending.set(message.id, signal);
        try {
          await send(message, options);
        } finally {
          pending.delete(message.id);
        }
      } else await send(message, options);
    };
    return transport;
  }

  async connect() {
    const transport = this.wire();
    this.client.onClose(() => {
      if (!this.controller.signal.aborted && this.started) {
        this.live.status = "closed";
        this.live.tools = [];
        this.live.resources = [];
        this.log("transport closed");
        this.events.emit("closed");
      }
    });
    this.check();
    const info = await this.client.connect(transport);
    this.check();
    this.started = true;
    this.live.protocol = info.protocolVersion;
    this.live.status = "online";
    this.log("connected " + info.protocolVersion);
    this.client.onNotification("notifications/tools/list_changed", () => {
      void this.discover().catch(() => this.log("tool refresh failed"));
    });
    this.client.onNotification("notifications/resources/list_changed", () => {
      void this.discover().catch(() => this.log("resource refresh failed"));
    });
    await this.discover();
    if (info.protocolVersion === STATELESS_PROTOCOL_VERSION && info.capabilities.tools?.listChanged) {
      void this.client
        .listen({ toolsListChanged: true }, { signal: this.controller.signal })
        .then((subscription) => subscription.closed)
        .catch(() => this.log("subscription ended"));
    }
  }

  async discover() {
    this.check();
    const epoch = ++this.epoch;
    const options = { signal: this.controller.signal };
    const capabilities = this.client.serverCapabilities;
    const tools = capabilities?.tools ? await this.client.listTools(options) : [];
    const resources = capabilities?.resources ? await this.client.listResources(options) : [];
    const templates = capabilities?.resources
      ? await this.client.listResourceTemplates(options).catch((error) => {
          if (error.code !== -32601) throw error;
          return [];
        })
      : [];
    this.check();
    if (epoch !== this.epoch) return;
    this.tools = this.clean(tools);
    this.live.tools = this.tools.map(({ name, description }) => ({
      name,
      description: description?.slice(0, 512) ?? "",
      exposure: toolMode(this.server.config, name),
    }));
    this.live.resources = this.clean([
      ...resources.map(({ name, uri }) => ({ name, uri, template: false })),
      ...templates.map(({ name, uriTemplate }) => ({ name, uri: uriTemplate, template: true })),
    ]);
    this.log(`tools/list ${tools.length} · resources ${resources.length} · templates ${templates.length}`);
    this.events.emit("updated");
  }

  async request(method: string, params: Record<string, unknown>, signal: AbortSignal, gui = false) {
    this.check(signal);
    if (this.live.status !== "online") throw new Error("MCP server is offline.");
    if (method === "initialize")
      return {
        protocolVersion: LATEST_PROTOCOL_VERSION,
        serverInfo: this.client.serverInfo,
        instructions: this.client.instructions ? this.clean(this.client.instructions) : undefined,
        capabilities: {
          tools: { listChanged: true },
          ...(this.client.serverCapabilities?.resources ? { resources: {} } : {}),
        },
      };
    if (method === "tools/list") return { tools: this.tools };
    const options = { signal };
    if (method === "tools/call") {
      const { name, arguments: args = {} } = params;
      const tool = this.tools.find((item) => item.name === name);
      if (
        !tool ||
        toolMode(this.server.config, tool.name) === "hidden" ||
        !args ||
        typeof args !== "object" ||
        Array.isArray(args)
      )
        throw new Error("MCP tool not available.");
      const result = await this.client.callTool(tool.name, args as Record<string, unknown>, options);
      this.check(signal);
      this.log(result.isError ? "tools/call failed" : "tools/call completed");
      return this.clean(result);
    }
    if (!this.client.serverCapabilities?.resources || (!gui && this.server.config.exposure === "hidden"))
      throw new Error("MCP resources not available.");
    const cursor = typeof params.cursor === "string" ? params.cursor : undefined;
    if (method === "resources/list") return this.clean(await this.client.listResourcesPage(cursor, options));
    if (method === "resources/templates/list")
      return this.clean(await this.client.listResourceTemplatesPage(cursor, options));
    if (method !== "resources/read" || typeof params.uri !== "string" || !params.uri)
      throw new Error("Unsupported MCP operation.");
    const result = await this.client.readResource(params.uri, options);
    this.check(signal);
    this.log("resources/read completed");
    return this.clean(result);
  }

  // The SDK gets a session-local transport. Reload/dispose never starts a second stdio child.
  transport(): McpTransport {
    const events = new EventEmitter();
    const stop = new AbortController();
    const on = (event: string, listener: Parameters<EventEmitter["on"]>[1]) => {
      events.on(event, listener);
      return () => {
        events.off(event, listener);
      };
    };
    const notify = () => events.emit("message", { jsonrpc: "2.0", method: "notifications/tools/list_changed" });
    const close = () => {
      if (stop.signal.aborted) return;
      stop.abort();
      this.events.off("updated", notify);
      this.events.off("closed", close);
      events.emit("close");
    };
    return {
      start: async () => {
        this.check();
        this.events.on("updated", notify);
        this.events.on("closed", close);
      },
      close: async () => close(),
      onMessage: (listener) => on("message", listener),
      onError: (listener) => on("error", listener),
      onClose: (listener) => on("close", listener),
      send: async (message: JsonRpcMessage, options?: McpTransportSendOptions) => {
        if (!("method" in message) || !("id" in message)) return;
        const signal = AbortSignal.any([this.controller.signal, stop.signal, ...(options?.signal ? [options.signal] : [])]);
        try {
          const result = await this.request(message.method, (message.params ?? {}) as Record<string, unknown>, signal);
          this.check(signal);
          events.emit("message", { jsonrpc: "2.0", id: message.id, result });
        } catch {
          if (!signal.aborted)
            events.emit("message", {
              jsonrpc: "2.0",
              id: message.id,
              error: { code: -32000, message: "MCP operation denied, changed or failed." },
            });
        }
      },
    };
  }

  close(): Promise<void> {
    this.closing ??= this.shutdown();
    return this.closing;
  }

  private async shutdown() {
    this.controller.abort();
    this.events.emit("closed");
    await this.client.close().catch(() => undefined);
    await this.oauth?.settle();
    this.live.tools = [];
    this.live.resources = [];
    this.live.status = "closed";
    this.log("disconnected");
  }
}

export class ManagedMcp {
  private readonly active = new Map<string, Connection>();
  private readonly records = new Map<string, McpLive>();
  private storage?: EncryptedMcpStorage;
  private keyHash?: string;
  private credentials?: McpOAuthCredentialStore;
  private pending?: AbortController;
  private disposed = false;

  constructor(
    private readonly dataDir: string,
    private readonly root: string,
    private readonly review: ReviewMcp,
  ) {}

  get connected() {
    return this.active.size > 0;
  }

  toolNames() {
    const names = new Set(["mcp__*", "list_mcp_resources", "list_mcp_resource_templates", "read_mcp_resource"]);
    for (const { server } of this.active.values()) {
      const modes = [server.config.exposure ?? "codemode", ...Object.values(server.config.toolExposure ?? {})];
      if (modes.includes("codemode") && server.autoEnableCodemode) names.add("codemode");
      if (modes.includes("deferred")) names.add("tool_search");
    }
    return [...names];
  }

  extensionOptions(): McpExtensionOptions {
    const reject = () => {
      throw new Error("Manage MCP through the Hadis approval panel.");
    };
    return {
      loadConfig: (ctx) => {
        const connections = ctx.cwd === this.root ? [...this.active.values()].filter((c) => c.live.status === "online") : [];
        return {
          servers: connections.map((c) => structuredClone(c.entry)),
          errors: [],
          autoEnableCodemode: connections[0]?.server.autoEnableCodemode ?? false,
        };
      },
      createTransport: (entry, cwd) => {
        const connection = this.active.get(entry.name);
        if (cwd !== this.root || !connection || !isDeepStrictEqual(connection.entry, entry)) return reject();
        connection.check();
        return connection.transport();
      },
      credentials: this.credentials ?? new McpOAuthCredentialStore({ withLock: reject, withLockAsync: reject }),
      logPath: join(vaultFor(this.dataDir, this.root), "mcp.log"),
      updateConfig: reject,
      openUrl: reject,
    };
  }

  extension() {
    return createMcpExtension(this.extensionOptions());
  }

  cancel() {
    this.pending?.abort();
  }

  private async disconnect(name: string) {
    const old = this.active.get(name);
    this.active.delete(name);
    await old?.close();
  }

  async control(input: McpControl): Promise<McpLive[]> {
    if (this.disposed) throw new Error("MCP profile closed.");
    const list = () => structuredClone([...this.records.values()]);
    if (input.kind === "list") return list();
    if (input.kind === "cancel") {
      this.cancel();
      return list();
    }
    if (input.kind === "clear") {
      await Promise.all([...this.active.keys()].map((name) => this.disconnect(name)));
      this.records.clear();
      return [];
    }
    if (this.pending) throw new Error("Another MCP operation is pending.");
    const pending = new AbortController();
    this.pending = pending;
    try {
      if ("server" in input) {
        const { server, key } = input;
        const { name, identity, config } = server;
        const directory = vaultFor(this.dataDir, this.root);
        try {
          const keyHash = digest(Buffer.from(key));
          if (this.keyHash && this.keyHash !== keyHash) {
            await Promise.all([...this.active.keys()].map((name) => this.disconnect(name)));
            throw new Error("The sealed MCP key changed. Reopen the workspace.");
          }
          this.storage ??= new EncryptedMcpStorage(directory, key);
          this.keyHash = keyHash;
          this.credentials ??= new McpOAuthCredentialStore(this.storage, directory);
        } finally {
          key.fill(0);
        }
        const current = () =>
          !this.disposed &&
          config.enabled !== false &&
          server.revision === revisionOf(this.dataDir, this.root, server.project) &&
          (!config.command || server.executable === executableRevision(config));
        if (!current()) throw new Error("MCP approval changed.");
        if (input.kind !== "test") await this.disconnect(name);
        pending.signal.throwIfAborted();
        if (input.kind === "logout") {
          if (
            !config.url ||
            config.auth ||
            Object.keys(config.headers ?? {}).some((key) => key.toLowerCase() === "authorization")
          )
            throw new Error("OAuth is unavailable.");
          const url = config.url;
          const store = this.credentials.forServer(identity, url);
          await store.withRefreshLock(async () => {
            pending.signal.throwIfAborted();
            if (!current()) throw new Error("MCP configuration changed.");
            this.credentials?.remove(identity, url);
          });
          this.records.set(name, { ...idle(name), signedIn: false, log: ["OAuth signed out"] });
          return list();
        }
        const connection = new Connection(server, this.credentials, this.review, directory, current);
        const abort = () => {
          void connection.close();
        };
        pending.signal.addEventListener("abort", abort, { once: true });
        if (!this.active.has(name)) this.records.set(name, connection.live);
        try {
          if (input.kind === "login") await connection.login();
          await connection.connect();
          connection.check(pending.signal);
          if (input.kind === "test") {
            const tested = structuredClone(connection.live);
            await connection.close();
            const online = this.active.get(name);
            if (online) online.log("test passed " + tested.protocol);
            else this.records.set(name, { ...tested, status: "closed", log: [...tested.log, "test passed · disconnected"] });
          } else this.active.set(name, connection);
        } catch (error) {
          await connection.close();
          const login =
            error instanceof McpAuthRequiredError ||
            (error instanceof Error && /sign in|unauthorized|401/i.test(error.message));
          connection.live.status = pending.signal.aborted ? "closed" : login ? "login" : "failed";
          connection.log(
            pending.signal.aborted
              ? "cancelled"
              : login
                ? "sign in required"
                : "connection, timeout or authorization failure",
          );
          this.active.get(name)?.log("test failed");
        } finally {
          pending.signal.removeEventListener("abort", abort);
        }
      } else if ("name" in input) {
        if (input.kind === "disconnect") {
          await this.disconnect(input.name);
          return list();
        }
        const connection = this.active.get(input.name);
        if (!connection) throw new Error("Server is offline.");
        if (input.kind === "read") {
          const signal = AbortSignal.any([pending.signal, connection.controller.signal]);
          const result = await connection.request("resources/read", { uri: input.uri }, signal, true);
          connection.check(signal);
          return list().map((item) =>
            item.name === input.name ? { ...item, content: JSON.stringify(result, null, 2).slice(0, 65536) } : item,
          );
        }
        const abort = () => {
          void connection.close();
        };
        pending.signal.addEventListener("abort", abort, { once: true });
        try {
          await connection.discover();
        } finally {
          pending.signal.removeEventListener("abort", abort);
        }
      }
      return list();
    } finally {
      this.pending = undefined;
    }
  }

  async close() {
    this.disposed = true;
    this.cancel();
    await Promise.all([...this.active.keys()].map((name) => this.disconnect(name)));
    this.storage?.close();
  }
}
