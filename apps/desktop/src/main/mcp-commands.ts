import { randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { realpathSync } from "node:fs";
import { join } from "node:path";
import { type BrowserWindow, dialog, shell } from "electron";
import type { DesktopReply, WorkspaceGrant } from "../../../../packages/contracts/desktop.js";
import { localModelKey } from "../../../../packages/contracts/local-model.js";
import type {
  ApprovedServer,
  McpAction,
  McpControl,
  McpLive,
  McpReview,
  McpScope,
  ServerFields,
} from "../../../../packages/contracts/mcp-servers.js";
import type { PermissionEvent, PermissionResult } from "../../../../packages/contracts/permissions.js";
import { unresolvedMcpCalls, vaultFor } from "../../../../packages/pi-adapter/managed-mcp.js";
import {
  digest,
  executableRevision,
  mergeServers,
  parseMcpFile,
  replacing,
  resolveStdio,
  secretFields,
  snapshot,
} from "../../../../packages/pi-adapter/mcp-config.js";
import { approvedAddresses } from "../../../../packages/pi-adapter/mcp-network.js";
import { openMcpProfileKey, type PlatformKeySealer } from "../../../../packages/policy/mcp-profile-key.js";
import { privateDirectory, readPrivateFile, writePrivateFile } from "../../../../packages/policy/private-files.js";
import type { EngineClient } from "./engine-client.js";

const stored = /^\$\{HADIS_MCP_([a-f0-9]{32})\}$/;
const reference = /\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g;
const marker = (id: string) => "$" + "{HADIS_MCP_" + id + "}";
const variables = (value: string) => Array.from(value.matchAll(reference), (hit) => hit[1]);
const destination = (c: ServerFields) => [
  c.url,
  c.command,
  c.args,
  c.cwd,
  c.oauth?.authServerMetadataUrl,
  c.oauth?.clientId,
];
const binding = (name: string, scope: McpScope, root: string, config: ServerFields, label: string) =>
  digest([name, scope, scope === "project" ? root : null, destination(config), label]);

async function secureFields(
  dataDir: string,
  root: string,
  sealer: PlatformKeySealer,
  scope: McpScope,
  name: string,
  config: ServerFields,
  resolve: boolean,
  original = config,
) {
  for (const { map, key, label } of secretFields(config)) {
    const value = map[key] ?? "";
    if (value.startsWith("!"))
      throw new Error(
        "Command evaluation needs separate Shell approval and a verified isolation executor. Shell is disabled.",
      );
    const id = stored.exec(value)?.[1];
    const tag = binding(name, scope, root, original, label);
    if (id && !resolve) continue;
    if (!id && variables(value).length && !value.replace(reference, "").replace(/^Bearer\s+$/i, "")) {
      if (!resolve) continue;
      map[key] = value.replace(reference, (_reference, variable: string) => {
        const secret = process.env[variable];
        if (!secret || variable.startsWith("HADIS_MCP_"))
          throw new Error("An approved environment variable is unavailable.");
        return secret;
      });
      continue;
    }
    if (!id && resolve) throw new Error("Re-save the server to protect its literal secrets before connecting.");
    if (!(await sealer.available())) throw new Error("System secure storage unavailable.");
    const dir = privateDirectory(join(dataDir, "mcp-secrets"));
    if (id) {
      const sealed = readPrivateFile(join(dir, id), 65536);
      if (!sealed) throw new Error("The selected credential is missing.");
      const plain = JSON.parse((await sealer.unseal(sealed)).result);
      if (plain.tag !== tag || typeof plain.value !== "string") throw new Error("Credential destination changed.");
      map[key] = plain.value;
    } else {
      const next = randomUUID().replaceAll("-", "");
      const sealed = await sealer.seal(JSON.stringify({ tag, value }));
      if (!writePrivateFile(join(dir, next), sealed, "create")) throw new Error("Unable to store credential.");
      map[key] = marker(next);
    }
  }
}

function describe(config: ServerFields) {
  const secrets = secretFields(config).map(({ map, key, label }) => {
    const value = map[key] ?? "";
    return label + " ← " + (stored.test(value) ? "🔒" : variables(value).join(", ") || "••••");
  });
  return [
    config.url ?? JSON.stringify([config.command, ...(config.args ?? [])]),
    config.cwd,
    config.auth ? "auth.provider → " + config.auth.provider : config.oauth ? "OAuth " + (config.oauth.scope ?? "") : "",
    config.oauth?.authServerMetadataUrl,
    ...secrets,
    config.exposure ?? "codemode",
    JSON.stringify(config.toolExposure ?? {}),
  ]
    .filter(Boolean)
    .join("\n");
}

interface Options {
  engine: EngineClient;
  window: BrowserWindow;
  dataDir: string;
  sealer: PlatformKeySealer;
  zh: () => boolean;
  currentFolder: (id: string) => Promise<WorkspaceGrant>;
  ask: (message: string, detail: string, signal?: AbortSignal) => Promise<boolean>;
  audit: (workspaceId: string, action: PermissionEvent["action"], result: PermissionResult, sessionId?: string) => void;
}

export function mcpCommands({ engine, window, dataDir, sealer, zh, currentFolder, ask, audit }: Options) {
  const approved = new Map<string, Pick<ApprovedServer, "identity" | "revision" | "addresses">>();
  let bound: string | undefined;
  let trusted = false;
  let pending: AbortController | undefined;
  let last: string | undefined;
  const text = (cn: string, en: string) => (zh() ? cn : en);

  function reset() {
    approved.clear();
    trusted = false;
    bound = undefined;
    last = undefined;
  }

  async function control(workspaceId: string, operation: McpControl) {
    const result = await engine.send({ kind: "mcpControl", workspaceId, operation });
    if (!result.ok || !result.mcpLive) throw new Error("MCP operation refused, cancelled or no longer current.");
    return result.mcpLive;
  }

  async function review(item: McpReview, signal: AbortSignal) {
    const { workspaceId, name, identity, revision, method, detail } = item;
    const check = async () => {
      const workspace = await currentFolder(workspaceId);
      const server = approved.get(name);
      if (
        signal.aborted ||
        workspaceId !== bound ||
        server?.identity !== identity ||
        server.revision !== revision ||
        snapshot(dataDir, workspace.root, trusted).revision !== revision
      )
        throw new Error("Stale MCP request.");
      return server;
    };
    const server = await check();
    const url = method === "oauth/open" ? new URL(detail) : undefined;
    if (
      url &&
      (!server.addresses?.[url.origin] ||
        !["https:", "http:"].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.hash ||
        !url.searchParams.get("state") ||
        url.searchParams.get("code_challenge_method") !== "S256")
    )
      return false;
    const action = url ? "mcp.oauth" : method === "tools/call" ? "mcp.call" : "mcp.resource";
    const target = Object.keys(server.addresses ?? {}).join(", ") || "stdio";
    let allow = false;
    try {
      allow = await ask(
        url
          ? text("在浏览器中登录 MCP？", "Open MCP sign-in in the browser?")
          : text("仅批准这一次 MCP 调用？", "Allow this MCP request once?"),
        [
          name,
          target,
          method,
          url ? url.origin + url.pathname : detail,
          url?.searchParams.get("scope"),
          url?.searchParams.get("redirect_uri"),
        ]
          .filter(Boolean)
          .join("\n"),
        signal,
      );
      await check();
    } catch {
      audit(workspaceId, action, signal.aborted ? "cancelled" : "revoked", engine.state.session?.id);
      return false;
    }
    audit(workspaceId, action, allow ? "allowed" : "denied", engine.state.session?.id);
    if (allow && url) await shell.openExternal(url.href);
    return allow;
  }

  async function handle(workspaceId: string, op: McpAction): Promise<DesktopReply> {
    const workspace = await currentFolder(workspaceId);
    const root = workspace.root;
    if (bound !== workspaceId) {
      reset();
      bound = workspaceId;
    }
    const send = (input: McpControl) => control(workspaceId, input);
    const clear = async () => {
      approved.clear();
      await send({ kind: "clear" });
    };
    if (op.kind === "cancel") {
      pending?.abort();
      await send({ kind: "cancel" });
      return { ok: true, state: engine.state };
    }
    const panel = async (live?: McpLive[]): Promise<DesktopReply> => {
      const view = snapshot(dataDir, root, trusted);
      const statuses = live ?? (await send({ kind: "list" }));
      return {
        ok: true,
        state: engine.state,
        mcpPanel: {
          revision: view.revision,
          trusted,
          autoEnableCodemode: view.autoEnableCodemode,
          entries: view.entries,
          live: statuses,
          busy: !!pending,
          uncertain: engine.state.status === "idle" ? unresolvedMcpCalls(dataDir, root).count : 0,
        },
      };
    };
    if (op.kind === "list" && (pending || engine.state.status !== "idle")) return panel();
    if (pending || engine.state.status !== "idle") throw new Error("Wait for the current request to finish.");
    if (op.kind === "trust" && !op.allow) {
      trusted = false;
      await clear();
      return panel();
    }
    const current = snapshot(dataDir, root, trusted);
    if (last && last !== current.revision) await clear();
    last = current.revision;
    if (op.kind === "list") return panel();
    if ("revision" in op && current.revision !== op.revision) throw new Error("MCP configuration changed. Refresh first.");
    const request = new AbortController();
    const expires = setTimeout(() => {
      request.abort();
      void send({ kind: "cancel" }).catch(() => undefined);
    }, 180_000);
    pending = request;
    const check = async () => {
      await currentFolder(workspaceId);
      request.signal.throwIfAborted();
      if (bound !== workspaceId || engine.state.status !== "idle") throw new Error("Workspace changed.");
      current.check();
    };
    async function confirm(action: PermissionEvent["action"], title: string, detail: string) {
      if (detail.length > 16384) throw new Error("MCP preview is too long. Review a smaller change.");
      const ok = await ask(title, detail, request.signal);
      await check();
      audit(workspaceId, action, ok ? "allowed" : "denied");
      if (!ok) throw new Error(text("未获批准", "Approval denied."));
    }
    let live: McpLive[] | undefined;
    try {
      if (op.kind === "acknowledge") {
        const unresolved = unresolvedMcpCalls(dataDir, root);
        await confirm(
          "mcp.config",
          text("确认已复核未收到结果的 MCP 操作？", "Acknowledge MCP requests with no confirmed result?"),
          String(unresolved.count),
        );
        unresolved.acknowledge();
      } else if (op.kind === "trust") {
        await confirm(
          "mcp.config",
          text("本次工作区允许读取项目 MCP 配置？", "Read this project's MCP configuration for this workspace?"),
          current.paths.project,
        );
        snapshot(dataDir, root, true);
        await clear();
        trusted = true;
      } else if (op.kind === "save" || op.kind === "import" || op.kind === "toggle" || op.kind === "remove") {
        const scope = op.scope;
        if (scope === "project" && !trusted) throw new Error("Project MCP trust required.");
        const next = structuredClone(current.files[scope]);
        const entries = next.mcpServers;
        let names: string[];
        if (op.kind === "import") {
          const selection = await dialog.showOpenDialog(window, {
            properties: ["openFile"],
            filters: [{ name: "MCP JSON", extensions: ["json"] }],
          });
          if (selection.canceled || selection.filePaths.length !== 1) throw new Error("MCP import cancelled.");
          const bytes = readPrivateFile(realpathSync(selection.filePaths[0]), 512 * 1024);
          const file = parseMcpFile(bytes);
          names = Object.keys(file.mcpServers);
          if (!names.length || names.some((name) => Object.hasOwn(entries, name)))
            throw new Error("Empty import or duplicate MCP server.");
          for (const name of names) entries[name] = file.mcpServers[name];
          if (file.autoEnableCodemode !== undefined) next.autoEnableCodemode = file.autoEnableCodemode;
        } else {
          names = [op.name];
          const existing = entries[op.name];
          if (!!existing !== (op.kind !== "save" || op.edit))
            throw new Error("The MCP server is missing or already exists.");
          if (op.kind === "remove") delete entries[op.name];
          else if (op.kind === "toggle") existing.enabled = op.enabled;
          else {
            entries[op.name] = replacing(existing, op.config);
            if (op.autoEnableCodemode !== undefined) next.autoEnableCodemode = op.autoEnableCodemode;
          }
        }
        const merged = mergeServers(
          scope === "global" ? next : current.files.global,
          scope === "project" ? next : current.files.project,
        );
        const effects = names.map((name) => {
          const active = merged.get(name);
          const shadow = scope === "project" && current.files.global.mcpServers[name];
          const description = active ? describe(active.config) : "";
          return [name, shadow ? text("影响同名用户服务", "Affects the same user server") : "", description]
            .filter(Boolean)
            .join("\n");
        });
        await confirm(
          "mcp.config",
          text("保存 MCP 配置变更？", "Save MCP configuration changes?"),
          [
            current.paths[scope],
            op.kind,
            ...effects,
            text(
              "断开当前连接，保留已加密凭据。重新连接需要批准。",
              "Disconnect current servers. Encrypted credentials remain. Reconnection needs approval.",
            ),
          ].join("\n"),
        );
        for (const name of names)
          if (entries[name]) {
            await secureFields(dataDir, root, sealer, scope, name, entries[name] as ServerFields, false);
          }
        await check();
        current.commit(scope, next);
        await clear();
        audit(workspaceId, "mcp.config", "applied");
      } else if (op.kind === "disconnect" || op.kind === "refresh" || op.kind === "read") {
        if (op.kind === "disconnect") approved.delete(op.name);
        live = await send(
          op.kind === "read" ? { kind: "read", name: op.name, uri: op.uri } : { kind: op.kind, name: op.name },
        );
      } else {
        const match = current.servers.get(op.name);
        if (!match || match.config.enabled === false) throw new Error("Enable this MCP server first.");
        const { scope } = match;
        const config = match.config.command ? resolveStdio(root, match.config) : structuredClone(match.config);
        const executable = config.command ? executableRevision(config) : undefined;
        const identity = digest([root, scope, op.name, destination(match.config), match.config.oauth, match.config.auth]);
        const hosts = [config.url, config.oauth?.authServerMetadataUrl].flatMap((value) =>
          value ? [new URL(value).hostname] : [],
        );
        const domains = hosts.filter((host) => !isIP(host.replace(/^\[|\]$/g, "")) && host !== "localhost");
        if (domains.length && op.kind !== "logout")
          await confirm(
            "mcp.connect",
            text("允许为 MCP 解析以下域名？", "Allow DNS lookup for these MCP hosts?"),
            domains.join("\n"),
          );
        const addresses = op.kind === "logout" ? {} : await approvedAddresses(config);
        const preview = [
          root,
          scope,
          op.name,
          describe(config),
          ...Object.entries(addresses).map(([origin, ip]) => origin + " → " + ip),
          config.command
            ? text("以本机账户启动进程，参数逐项传递。", "Runs as your OS user with literal argv.")
            : text("直连指定 IP，不使用代理，不跟随重定向。", "Direct to the listed IP. No proxy or redirects."),
        ].join("\n");
        await confirm("mcp.connect", text("批准此 MCP 操作？", "Approve this MCP operation?"), op.kind + "\n" + preview);
        let providerToken: string | undefined;
        if (config.auth) {
          const provider = config.auth.provider;
          const profile = engine.state.modelProfiles.find((entry) => entry.provider === provider);
          if (!profile) throw new Error("The provider is unavailable in this profile.");
          await confirm(
            "mcp.oauth",
            text("将提供方凭据发送到此地址？", "Send this provider credential to this destination?"),
            [provider, profile.endpoint, "→", config.url].join("\n"),
          );
          providerToken = localModelKey;
        }
        if (config.oauth?.authServerMetadataUrl)
          await confirm(
            "mcp.oauth",
            text("授权此 OAuth 元数据来源？", "Approve this OAuth metadata source?"),
            config.oauth.authServerMetadataUrl,
          );
        await secureFields(dataDir, root, sealer, scope, op.name, config, true, match.config);
        const key = await openMcpProfileKey(vaultFor(dataDir, root), sealer).catch(async () => {
          await clear();
          audit(workspaceId, "mcp.connect", "failed");
          throw new Error(text("系统安全存储不可用，MCP 已关闭。", "Secure storage unavailable. MCP has been disabled."));
        });
        const server: ApprovedServer = {
          name: op.name,
          scope,
          revision: current.revision,
          identity,
          config,
          executable,
          addresses,
          providerToken,
          project: trusted,
          autoEnableCodemode: current.autoEnableCodemode,
        };
        try {
          await check();
          if (executable && executableRevision(config) !== executable)
            throw new Error("The executable changed after approval.");
          approved.set(op.name, { identity, revision: current.revision, addresses });
          live = await send({ kind: op.kind === "reconnect" ? "connect" : op.kind, server, key });
          const state = live.find((item) => item.name === op.name);
          audit(
            workspaceId,
            "mcp.connect",
            request.signal.aborted ? "cancelled" : state?.status === "failed" ? "failed" : "applied",
          );
        } finally {
          key.fill(0);
        }
      }
    } finally {
      clearTimeout(expires);
      pending = undefined;
    }
    last = snapshot(dataDir, root, trusted).revision;
    return panel(live);
  }
  return { handle, review, reset };
}
