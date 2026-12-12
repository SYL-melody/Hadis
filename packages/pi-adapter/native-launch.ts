import { createHash } from "node:crypto";
import { existsSync, lstatSync, readdirSync, realpathSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import type { RunDraft } from "../contracts/automation.js";
import { localModelEndpoint, localModelId, localModelKey, localProviderId } from "../contracts/local-model.js";
import { nativeArguments } from "../contracts/native-arguments.js";
import { readPrivateFile, privateDirectory, writePrivateFile } from "../policy/private-files.js";
import { isWithin } from "../policy/workspace-read.js";
import type { NativePlan } from "../runner/native-pipe.js";
import { piCliRuntime, type PiCliHost } from "./cli-runtime.js";

// Directory mtimes alone cannot detect an in-place edit to a selected extension or skill.
function resourceFiles(roots: string[]) {
  const seen = new Set<string>();
  function visit(path: string, depth: number) {
    if (seen.has(path)) return;
    if (seen.size >= 5000 || depth > 24) throw new Error("Resource scope too large. Choose individual files.");
    seen.add(path);
    if (!existsSync(path)) return;
    const stat = lstatSync(path);
    if (stat.isSymbolicLink()) throw new Error("Choose resource files without symbolic links.");
    if (stat.isDirectory())
      for (const name of readdirSync(path).sort()) {
        if (name !== ".git") visit(join(path, name), depth + 1);
      }
  }
  for (const path of roots) visit(path, 0);
  return [...seen];
}
export function targetRevision(paths: string[]) {
  const hash = createHash("sha256");
  for (const path of paths) {
    hash.update(JSON.stringify(path));
    if (!existsSync(path)) {
      hash.update("missing");
      continue;
    }
    const stat = statSync(path, { bigint: true });
    hash.update(
      JSON.stringify([realpathSync(path), stat.dev, stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs], (_, v) =>
        typeof v === "bigint" ? String(v) : v,
      ),
    );
  }
  return hash.digest("hex");
}
export function validateDestination(dataDir: string, profile: string, path: string) {
  let current = path;
  while (!existsSync(current) && current !== dirname(current)) current = dirname(current);
  const real = realpathSync(current);
  if (
    real !== current ||
    ((real === dataDir || isWithin(dataDir, real)) && !(real === profile || isWithin(profile, real)))
  )
    throw new Error("Avoid aliases and managed Hadis data. Use the terminal handoff for workbench sessions.");
}
export const fallbackModel = localProviderId + "/" + localModelId;
export function launchPlan(
  host: PiCliHost,
  options: { workspace: string; profile: string; endpoint: string; dataDir: string },
  draft: RunDraft,
  key?: string,
) {
  const { workspace, profile, endpoint, dataDir } = options;
  const runtime = piCliRuntime(host);
  const cwd = resolve(workspace, draft.cwd);
  const env = runtime.env;
  if (!draft.offline) delete env.PI_OFFLINE;
  const secrets: string[] = [localModelKey];
  for (const name of draft.env) {
    const value = process.env[name];
    if (!value || value.length > 4096) throw new Error("Missing or oversized environment reference: " + name);
    env[name] = value;
    if (/KEY|TOKEN|AUTH|PASS|SECRET|CREDENTIAL|PROXY/i.test(name)) secrets.push(value);
  }
  Object.assign(env, draft.overrides);
  const agent = resolve(cwd, draft.agentDir || env.PI_CODING_AGENT_DIR || profile);
  env.PI_CODING_AGENT_DIR = agent;
  const local = agent === profile && !!endpoint;
  const { args, terminal, secret } = nativeArguments(draft, local ? fallbackModel : undefined);
  if (key && (!["print", "json", "rpc"].includes(draft.command) || (!draft.model && !draft.models && !local)))
    throw new Error("Choose a model for the one-time credential.");
  if (key) secrets.push(key);
  if (args.some((a) => secrets.some((s) => s.length >= 6 && a.includes(s))))
    throw new Error("Credentials cannot appear in arguments.");
  if (!statSync(cwd).isDirectory() || realpathSync(cwd) !== cwd)
    throw new Error("Choose a canonical working directory.");
  const sessionDir = resolve(cwd, draft.sessionDir || env.PI_CODING_AGENT_SESSION_DIR || join(agent, "sessions"));
  const explicit = [
    ...draft.messages.filter((a) => a.startsWith("@")).map((a) => a.slice(1)),
    draft.stdinFile,
    ...draft.extensions,
    ...draft.skills,
    ...draft.prompts,
    ...draft.themes,
    ...draft.append,
    draft.system,
    ...(["session", "fork"].includes(draft.session) ? [draft.locator] : []),
    ...(draft.command === "export" ? draft.args : []),
  ];
  const targets = [
    cwd,
    agent,
    sessionDir,
    ...(env.PI_PACKAGE_DIR ? [resolve(cwd, env.PI_PACKAGE_DIR)] : []),
    ...explicit
      .filter(
        (v) => v && v.length < 4096 && !v.startsWith("builtin:") && !v.startsWith("npm:") && !v.startsWith("git:"),
      )
      .map((v) => resolve(cwd, v)),
  ];
  for (const path of targets) validateDestination(dataDir, profile, path);
  for (const dir of [join(cwd, ".pi"), agent])
    for (const name of [
      "settings.json",
      "models.json",
      "mcp.json",
      "auth.json",
      "extensions",
      "skills",
      "prompts",
      "themes",
      "SYSTEM.md",
      "APPEND_SYSTEM.md",
    ])
      targets.push(join(dir, name));
  if (!draft.blocked.includes("context-files")) {
    for (let p = cwd; ; p = dirname(p)) {
      for (const file of ["AGENTS.override.md", "AGENTS.md", "AGENTS.MD", "CLAUDE.md", "CLAUDE.MD"])
        targets.push(join(p, file));
      if (p === dirname(p)) break;
    }
  }
  const sources = [...draft.extensions, ...draft.skills, ...draft.prompts, ...draft.themes]
    .filter((v) => !/^(?:builtin|npm|git|https?):/.test(v))
    .map((v) => resolve(cwd, v));
  if (["print", "rpc", "json", "tui", "help", "list-models"].includes(draft.command)) {
    for (const base of [agent, ...(draft.trust === "no-approve" ? [] : [join(cwd, ".pi")])]) {
      for (const key of ["extensions", "skills", "prompts", "themes"] as const) {
        if (!draft.blocked.includes(key === "prompts" ? "prompt-templates" : key)) sources.push(join(base, key));
      }
    }
  }
  const stamp = () => targetRevision([...targets, ...resourceFiles(sources)]);
  const revision = stamp();
  const check = () => {
    if (stamp() !== revision) throw new Error("A reviewed target changed. Review the launch again.");
  };
  function prepare(): NativePlan {
    check();
    let stdin = draft.stdin;
    if (draft.stdinFile) {
      const path = resolve(cwd, draft.stdinFile);
      const bytes = readPrivateFile(path, 4 * 1024 * 1024);
      if (!bytes || !lstatSync(path).isFile()) throw new Error("Choose a regular UTF-8 input file.");
      stdin = new TextDecoder("utf8", { fatal: true }).decode(bytes);
    }
    if (local) {
      privateDirectory(agent);
      const file = join(agent, "models.json");
      const model = {
        providers: {
          [localProviderId]: {
            api: "openai-completions",
            baseUrl: localModelEndpoint(endpoint).href,
            apiKey: localModelKey,
            models: [{ id: localModelId, reasoning: false, compat: { supportsMidConvoSystemMessages: false } }],
          },
        },
      };
      const raw = readPrivateFile(file, 1024 * 1024);
      if (!raw) writePrivateFile(file, Buffer.from(JSON.stringify(model)), "create");
      else if (JSON.parse(raw.toString()).providers?.[localProviderId]?.baseUrl !== endpoint)
        throw new Error("This compatibility profile uses another endpoint. Choose a different agent directory.");
    }
    return { ...runtime, cwd, args, env, command: draft.command, stdin, secrets, key };
  }
  return {
    cwd,
    agent,
    packageDir: env.PI_PACKAGE_DIR,
    terminal,
    secret,
    args,
    sessionDir,
    prepare,
    check,
    stamp,
    revision,
  };
}
