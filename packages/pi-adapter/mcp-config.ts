import { createHash } from "node:crypto";
import { accessSync, constants, realpathSync, statSync } from "node:fs";
import { delimiter, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { isMcpServerOverride, mcpNamespace, validateMcpServerConfig } from "@earendil-works/pi-mcp";
import { z } from "zod";
import {
  type Exposure,
  type McpPanel,
  type McpScope,
  type ServerFields,
  serverFields,
  serverName,
} from "../contracts/mcp-servers.js";
import { privateDirectory, readPrivateFile, writePrivateFile } from "../policy/private-files.js";

export const digest = (value: unknown) =>
  createHash("sha256")
    .update(JSON.stringify(value) ?? "undefined")
    .digest("hex");
const limit = 512 * 1024;
const fileSchema = z.looseObject({
  $schema: z.string().optional(),
  autoEnableCodemode: z.boolean().optional(),
  mcpServers: z.record(serverName, z.record(z.string(), z.unknown())).default({}),
});
export type McpFile = z.infer<typeof fileSchema>;
const alias = (value: unknown) => (value === "codemode-deferred" ? "codemode" : value);
const own = (value: object, key: string) => Object.hasOwn(value, key);
const masked = "••••••••";
export const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function endpoint(value: string) {
  if (!URL.canParse(value)) throw new Error("Invalid MCP URL.");
  const url = new URL(value);
  if (url.username || url.password || url.hash || url.search || !["http:", "https:"].includes(url.protocol))
    throw new Error("MCP requires HTTP(S) without embedded credentials, query or fragment.");
  return url;
}

export function toolMode(fields: ServerFields, name: string): Exposure {
  const map = fields.toolExposure ?? {};
  if (own(map, name)) return map[name];
  for (const [pattern, mode] of Object.entries(map)) {
    if (!pattern.includes("*")) continue;
    const parts = pattern.split("*");
    const end = parts.pop() ?? "";
    if (!name.endsWith(end)) continue;
    let cursor = 0;
    if (!name.startsWith(parts[0])) continue;
    for (const part of parts) {
      const index = name.indexOf(part, cursor);
      if (index < 0) {
        cursor = Infinity;
        break;
      }
      cursor = index + part.length;
    }
    if (cursor <= name.length - end.length) return mode;
  }
  return fields.exposure ?? "codemode";
}

function fields(raw: Record<string, unknown>) {
  const input = { ...raw };
  if (own(input, "exposure")) input.exposure = alias(input.exposure);
  if (input.toolExposure && typeof input.toolExposure === "object" && !Array.isArray(input.toolExposure)) {
    input.toolExposure = Object.fromEntries(Object.entries(input.toolExposure).map(([key, value]) => [key, alias(value)]));
  }
  const parsed = serverFields.strip().safeParse(input);
  if (!parsed.success) throw new Error("Invalid MCP fields or exposure.");
  return parsed.data;
}

export function validateServer(name: string, config: ServerFields, scope: McpScope) {
  const result = validateMcpServerConfig(name, config, {
    checkMetadataDocumentCallback: (value) =>
      !value || (new URL(value).hostname !== "[::1]" && new URL(value).pathname === "/callback")
        ? undefined
        : "CIMD requires /callback on localhost or 127.0.0.1.",
  });
  if (result.kind === "invalid") throw new Error("Invalid MCP transport, protocol or OAuth callback.");
  if (result.kind === "stdio") {
    if (
      config.args?.some((arg) =>
        /(?:^--?(?:password|token|secret|api[-_]?key|authorization)(?:=|$)|^Bearer\s|:\/\/[^/@\s]+:[^/@\s]+@)/i.test(arg),
      )
    )
      throw new Error("Keep credentials in protected environment fields, not in process arguments.");
    if (
      !config.command?.trim() ||
      config.url !== undefined ||
      config.auth ||
      config.oauth ||
      config.headers ||
      Object.keys(config.env ?? {}).some(
        (key) => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || /^(?:DYLD_|LD_|NODE_OPTIONS|ELECTRON_)/i.test(key),
      )
    )
      throw new Error("Invalid stdio command, environment or authentication.");
  } else {
    const url = endpoint(result.config.url);
    const headers = Object.keys(config.headers ?? {}).map((name) => name.toLowerCase());
    if (
      headers.some(
        (name) =>
          !/^[a-z0-9_-]+$/.test(name) ||
          /^(?:host|cookie|proxy-|connection|content-length|transfer-encoding|mcp-)/.test(name),
      ) ||
      new Set(headers).size !== headers.length ||
      config.command !== undefined ||
      config.args ||
      config.cwd ||
      config.env
    )
      throw new Error("Invalid HTTP fields or headers.");
    if (Number(!!config.auth) + Number(!!config.oauth) + Number(headers.includes("authorization")) > 1)
      throw new Error("Choose only one of OAuth, Authorization or auth.provider.");
    if (config.auth && scope !== "global") throw new Error("A project cannot select provider credentials.");
    if ((config.auth || config.oauth || headers.length) && url.protocol !== "https:" && !localHosts.has(url.hostname))
      throw new Error("Credentials require HTTPS or loopback HTTP.");
    if (config.oauth?.authServerMetadataUrl) {
      const meta = endpoint(config.oauth.authServerMetadataUrl);
      if (meta.protocol !== "https:" && !localHosts.has(meta.hostname)) throw new Error("Unsafe OAuth metadata origin.");
    }
  }
  return config;
}

export function parseMcpFile(bytes?: Buffer): McpFile {
  try {
    if (bytes && bytes.length > limit) throw new Error();
    const file = fileSchema.parse(bytes ? JSON.parse(bytes.toString("utf8").replace(/^\uFEFF/, "")) : {});
    if (Object.keys(file.mcpServers).length > 100) throw new Error();
    return file;
  } catch {
    throw new Error("Invalid mcp.json. Check the file, server names and size.");
  }
}

export function mergeServers(global: McpFile, project: McpFile) {
  const servers = new Map<string, { scope: McpScope; config: ServerFields; override: boolean }>();
  const namespaces = new Map<string, string>();
  for (const [scope, document] of [
    ["global", global],
    ["project", project],
  ] as const) {
    for (const [name, raw] of Object.entries(document.mcpServers)) {
      const namespace = mcpNamespace(name);
      if (namespaces.has(namespace) && namespaces.get(namespace) !== name)
        throw new Error("Server names collide after Pi normalization.");
      namespaces.set(namespace, name);
      if (scope === "project" && isMcpServerOverride(raw)) {
        const base = servers.get(name);
        if (!base || Object.keys(raw).some((k) => !["enabled", "exposure", "toolExposure"].includes(k)))
          throw new Error("Project overrides require a user server and may only change enabled, exposure and toolExposure.");
        const config = validateServer(name, { ...base.config, ...fields(raw) }, "global");
        servers.set(name, { scope: "global", config, override: true });
      } else {
        servers.set(name, { scope, config: validateServer(name, fields(raw), scope), override: false });
      }
    }
  }
  return servers;
}

export function secretFields(config: ServerFields) {
  const list: { map: Record<string, string | undefined>; key: string; label: string }[] = [];
  for (const group of ["headers", "env"] as const) {
    const map = config[group];
    if (map) for (const key of Object.keys(map)) list.push({ map, key, label: group + "." + key });
  }
  if (config.oauth?.clientSecret !== undefined)
    list.push({ map: config.oauth as Record<string, string>, key: "clientSecret", label: "oauth.clientSecret" });
  return list;
}

function visible(config: ServerFields) {
  const copy = structuredClone(config);
  for (const { map, key } of secretFields(copy)) map[key] = masked;
  return copy;
}

export function replacing(raw: Record<string, unknown> | undefined, input: ServerFields) {
  const copy = structuredClone(input);
  const prior = raw ? fields(raw) : {};
  for (const { map, key, label } of secretFields(copy)) {
    if (map[key] !== masked) continue;
    const old = secretFields(prior).find((field) => field.label === label);
    if (
      !old ||
      prior.url !== input.url ||
      prior.command !== input.command ||
      digest(prior.args) !== digest(input.args) ||
      prior.cwd !== input.cwd ||
      prior.oauth?.authServerMetadataUrl !== input.oauth?.authServerMetadataUrl ||
      prior.oauth?.clientId !== input.oauth?.clientId
    )
      throw new Error("Re-enter credentials for the new destination.");
    map[key] = old.map[key];
  }
  const unknown = Object.fromEntries(Object.entries(raw ?? {}).filter(([key]) => !own(serverFields.shape, key)));
  return { ...unknown, ...copy };
}

export function locations(dataDir: string, root: string) {
  return { global: join(dataDir, "pi-agent", "mcp.json"), project: join(root, ".pi", "mcp.json") };
}

export function revisionOf(dataDir: string, root: string, trusted: boolean) {
  const paths = locations(dataDir, root);
  const read = (path: string) => readPrivateFile(path, limit)?.toString("base64") ?? null;
  const stat = statSync(root, { bigint: true });
  if (realpathSync(root) !== root || !stat.isDirectory()) throw new Error("MCP workspace changed.");
  return digest([root, String(stat.dev), String(stat.ino), read(paths.global), trusted, trusted && read(paths.project)]);
}

export function snapshot(dataDir: string, root: string, trusted: boolean) {
  const paths = locations(dataDir, root);
  const revision = revisionOf(dataDir, root, trusted);
  const global = parseMcpFile(readPrivateFile(paths.global, limit));
  const project = parseMcpFile(trusted ? readPrivateFile(paths.project, limit) : undefined);
  const servers = mergeServers(global, project);
  const entries: McpPanel["entries"] = [];
  for (const [scope, file] of [
    ["global", global],
    ["project", project],
  ] as const) {
    for (const [name, raw] of Object.entries(file.mcpServers)) {
      const active = servers.get(name);
      if (!active) throw new Error("Unknown MCP entry.");
      entries.push({
        name,
        scope,
        config: visible(fields(raw)),
        effective: visible(active.config),
        override: active.override,
        shadowed: scope === "global" && own(project.mcpServers, name),
      });
    }
  }
  const check = () => {
    if (revisionOf(dataDir, root, trusted) !== revision)
      throw new Error("MCP configuration changed. Refresh before continuing.");
  };
  check();
  const autoEnableCodemode = project.autoEnableCodemode ?? global.autoEnableCodemode ?? true;
  return {
    paths,
    revision,
    files: { global, project },
    servers,
    entries,
    autoEnableCodemode,
    check,
    commit(scope: McpScope, next: McpFile) {
      if (scope === "project" && !trusted) throw new Error("Trust project MCP configuration first.");
      mergeServers(scope === "global" ? next : global, scope === "project" ? next : project);
      const bytes = Buffer.from(JSON.stringify(next, null, 2) + "\n");
      parseMcpFile(bytes);
      privateDirectory(dirname(paths[scope]));
      const exists = readPrivateFile(paths[scope], limit);
      check();
      if (!writePrivateFile(paths[scope], bytes, exists ? "replace" : "create"))
        throw new Error("MCP configuration changed.");
    },
  };
}

export function executableRevision(config: ServerFields) {
  const stamp = (file: string) => {
    const stat = statSync(file, { bigint: true });
    return [realpathSync(file), String(stat.dev), String(stat.ino), String(stat.mtimeNs), String(stat.size)];
  };
  const cwd = config.cwd ?? "";
  return digest([
    stamp(config.command ?? ""),
    realpathSync(cwd),
    ...(config.args ?? []).map((arg) => {
      try {
        const path = resolve(cwd, arg);
        return statSync(path).isFile() ? stamp(path) : arg;
      } catch {
        return arg;
      }
    }),
  ]);
}

export function resolveStdio(root: string, config: ServerFields) {
  const cwd = realpathSync(resolve(root, config.cwd ?? "."));
  const rel = relative(root, cwd);
  if (rel.split(/[\\/]/)[0] === ".." || isAbsolute(rel) || !statSync(cwd).isDirectory())
    throw new Error("MCP cwd must stay in the workspace.");
  const command = config.command ?? "";
  const candidates = /[\\/]/.test(command)
    ? [resolve(cwd, command)]
    : (process.env.PATH ?? "")
        .split(delimiter)
        .filter(isAbsolute)
        .map((dir) => join(dir, command));
  for (const path of candidates) {
    try {
      const file = realpathSync(path);
      accessSync(file, constants.X_OK);
      if (statSync(file).isFile()) return { ...config, command: file, cwd };
    } catch {
      /* Continue with the next absolute search path. */
    }
  }
  throw new Error("Select an executable file and enter each argument separately.");
}
