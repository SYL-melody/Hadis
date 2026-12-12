import { realpath, stat } from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";
import {
  createCodemodeExtension, createToolSearchExtension,
  createReadToolDefinition,
  DefaultResourceLoader,
  type ReadOperations,
  type SettingsManager,
  type ToolDefinition,
} from "@earendil-works/pi-coding-agent";
import { z } from "zod";
import type { WorkspaceGrant } from "../contracts/desktop.js";
import { instructionFilenames, type WorkspaceContext, type WorkspaceContextSource } from "../contracts/workspace-files.js";
import { isWithin, readAuthorizedFile, resolveAuthorizedFile, workspacePath } from "../policy/workspace-read.js";
import type { ManagedMcp } from "./managed-mcp.js";
import type { ControlledMcpProfile } from "./controlled-mcp.js";
import { effectiveResources } from "./resource-catalog.js";

export const HADIS_IDENTITY =
  "You are the assistant in the Hadis desktop app. When asked your assistant or app name, identify yourself as Hadis. Pi is the underlying agent engine.";

type ContextFile = { path: string; content: string };

async function optionalInstruction(root: string, path: string): Promise<ContextFile | undefined> {
  const absolute = workspacePath(root, path);
  try {
    if (!(await stat(absolute)).isFile()) return;
    const bytes = await readAuthorizedFile(root, absolute, 256 * 1024);
    return { path: absolute, content: bytes.toString("utf8").trim() };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  }
}

async function shadowedAncestor(root: string, project: ContextFile | undefined, ancestors: { root: string; identity: string }[]) {
  if (!project || !ancestors.length) return;
  const metadata = await optionalInstruction(root, ".git");
  const gitdir = metadata?.content.match(/^gitdir: (.+)$/)?.[1];
  if (!gitdir) return;
  const path = resolve(root, gitdir);
  if (basename(dirname(path)) !== "worktrees") return;
  const original = ancestors.find((ancestor) => join(ancestor.root, ".git", "worktrees") === dirname(path));
  if (!original) return;
  await verifyInstructionRoot(original.root, original.identity);
  const common = await optionalInstruction(original.root, relative(original.root, join(path, "commondir")));
  const backlink = await optionalInstruction(original.root, relative(original.root, join(path, "gitdir")));
  if (common && backlink && resolve(path, common.content) === join(original.root, ".git") &&
      resolve(path, backlink.content) === join(root, ".git")) return join(original.root, basename(project.path));
}

async function firstInstruction(root: string) {
  for (const path of instructionFilenames) {
    const file = await optionalInstruction(root, path);
    if (file) return file;
  }
}

async function verifyInstructionRoot(root: string, identity?: string) {
  const current = await stat(root, { bigint: true });
  if (await realpath(root) !== root || !current.isDirectory() || (identity && identity !== `${current.dev}:${current.ino}`)) {
    throw new Error("An approved instruction directory changed. Review its permission before reloading.");
  }
}

async function loadAuthorizedInstructions(grant: WorkspaceGrant) {
  const context: WorkspaceContext = { disclosure: grant.discloseInstructions, sources: [
    { id: "hadis", kind: "identity", status: "loaded", text: HADIS_IDENTITY },
  ] };
  const agentsFiles: ContextFile[] = [];
  let system: ContextFile | undefined;
  let append: ContextFile | undefined;
  const addSource = (kind: WorkspaceContextSource["kind"], scope: WorkspaceContextSource["scope"], file?: ContextFile) => {
    context.sources.push(file ? { id: `${kind}:${file.path}`, kind, scope, status: "loaded", path: file.path, text: file.content,
      ...(isWithin(grant.root, file.path) ? { workspacePath: relative(grant.root, file.path) } : {}) }
      : { id: `${kind}:unread`, kind, status: "unread" });
  };
  if (grant.discloseInstructions) {
    await verifyInstructionRoot(grant.root, grant.identity);
    const roots = grant.instructionRoots ?? [];
    const ancestors = roots.filter(({ kind }) => kind === "ancestor");
    if (ancestors.some(({ root }) => !isWithin(root, grant.root))) throw new Error("An instruction directory is outside the approved ancestry.");
    const user = roots.find(({ kind }) => kind === "user");
    const ordered = [...(user ? [user] : []), ...ancestors.sort((a, b) => a.root.length - b.root.length)];
    const project = await firstInstruction(grant.root);
    const shadowed = await shadowedAncestor(grant.root, project, ancestors);
    const seen = new Set<string>();
    for (const selected of [...ordered, { kind: "project" as const, root: grant.root, identity: grant.identity }]) {
      await verifyInstructionRoot(selected.root, selected.identity);
      const file = selected.kind === "project" ? project : await firstInstruction(selected.root);
      if (file) {
        if (file.path === shadowed) continue;
        const real = await realpath(file.path);
        if (seen.has(real)) continue;
        seen.add(real);
        agentsFiles.push(file);
      }
      addSource(selected.kind, selected.kind, file);
    }
    const systemProject = await optionalInstruction(grant.root, ".pi/SYSTEM.md");
    const appendProject = await optionalInstruction(grant.root, ".pi/APPEND_SYSTEM.md");
    system = systemProject ?? (user ? await optionalInstruction(user.root, "SYSTEM.md") : undefined);
    append = appendProject ?? (user ? await optionalInstruction(user.root, "APPEND_SYSTEM.md") : undefined);
    addSource("system", systemProject ? "project" : "user", system);
    addSource("append", appendProject ? "project" : "user", append);
  }
  for (const kind of ["user", "ancestor", "project", "system", "append", "templates", "skills"] as const) {
    if (!context.sources.some((source) => source.kind === kind)) addSource(kind, undefined);
  }
  return { agentsFiles, system: system?.content, append: append?.content, context };
}

export async function workspaceResourceLoader(
  grant: WorkspaceGrant,
  agentDir: string,
  settingsManager: SettingsManager,
  enableCodemode: boolean,
  mcp?: ControlledMcpProfile | ManagedMcp,
  dataDir?: string,
) {
  const managed = mcp && "connected" in mcp;
  let activeGrant = grant;
  let instructions = await loadAuthorizedInstructions(activeGrant);
  const loadResources = (next: WorkspaceGrant) => dataDir ? effectiveResources(dataDir, next) :
    Promise.resolve({ skills: [], prompts: [], paths: new Map<string, string>() });
  let selected = await loadResources(activeGrant);
  const loader = new DefaultResourceLoader({
    cwd: grant.root,
    agentDir,
    settingsManager,
    noExtensions: true,
    noSkills: true,
    noPromptTemplates: true,
    noThemes: true,
    noContextFiles: true,
    extensionFactories: [
      { name: "hadis-workbench-context", builtin: true, factory(api) {
        // Pi replaces named prompt sections at run start. Bare text from imported system entries
        // is historical transcript data and must not carry into the controlled workbench prompt.
        api.on("context_with_system", ({ messages }) => ({ messages: messages.map((message) =>
          message.role === "system" ? { ...message, content: "" } : message) }));
      } },
      ...(enableCodemode || managed
        ? [{ name: "codemode", builtin: true, factory: createCodemodeExtension({ mode: "on", models: false }) }]
        : []),
      ...(managed ? [{ name: "tool-search", builtin: true, factory: createToolSearchExtension() }] : []),
      ...(mcp ? [{ name: "mcp", builtin: true, factory: mcp.extension() }] : []),
    ],
    additionalExtensionPaths: [
      "builtin:hadis-workbench-context",
      ...(enableCodemode || managed ? ["builtin:codemode"] : []),
      ...(managed ? ["builtin:tool-search"] : []),
      ...(mcp ? ["builtin:mcp"] : []),
    ],
    // Disable filesystem discovery for project prompt inputs. The approved files are read above.
    systemPrompt: "",
    appendSystemPrompt: [],
    skillsOverride: () => ({ skills: selected.skills, diagnostics: [] }),
    promptsOverride: () => ({ prompts: selected.prompts, diagnostics: [] }),
    agentsFilesOverride: () => ({ agentsFiles: instructions.agentsFiles }),
    systemPromptOverride: (base) => instructions.system || base,
    appendSystemPromptOverride: (base) => [
      ...base,
      ...(instructions.append ? [instructions.append] : []),
      HADIS_IDENTITY,
    ],
  });
  await loader.reload();
  return {
    loader,
    context: () => ({ ...instructions.context, sources: [
      ...instructions.context.sources.filter(({ kind }) => (kind !== "skills" || !selected.skills.length) && (kind !== "templates" || !selected.prompts.length)),
      ...selected.skills.map(({ name, description, disableModelInvocation }) => ({
        id: `skill:${name}`, kind: "skills" as const, status: "loaded" as const, text: `${name}: ${description}${disableModelInvocation ? " (manual only)" : ""}`,
      })),
      ...selected.prompts.map(({ name, description }) => ({
        id: `template:${name}`, kind: "templates" as const, status: "loaded" as const, text: `${name}: ${description}`,
      })),
    ] }),
    readRootForSkill(path: string) { return selected.paths.get(path); },
    async reloadWith(reload: () => Promise<void>, nextGrant = activeGrant) {
      const [next, nextResources] = await Promise.all([loadAuthorizedInstructions(nextGrant), loadResources(nextGrant)]);
      const previous = instructions;
      const previousResources = selected;
      instructions = next;
      selected = nextResources;
      try {
        await reload();
        activeGrant = nextGrant;
      } catch (error) {
        instructions = previous;
        selected = previousResources;
        throw error;
      }
    },
  };
}

const readInput = z.strictObject({
  path: z.string().min(1).max(4096),
  offset: z.int().positive().optional(),
  limit: z.int().positive().optional(),
});

export function authorizedRead(grant: WorkspaceGrant, skillRoot?: (path: string) => string | undefined): ToolDefinition {
  function requireReadGrant() {
    if (!grant.readFiles) throw new Error("Read denied: workspace reads have not been authorized.");
  }
  async function checkedRoot(path:string) {
    requireReadGrant();
    const root = skillRoot?.(path) ?? grant.root;
    const resolved = await resolveAuthorizedFile(root,path);
    // Existing project mcp.json files can contain plain third-party secrets.
    if (resolved.toLowerCase() === join(grant.root,".pi","mcp.json").toLowerCase())
      throw new Error("Read denied: use the redacted MCP settings panel.");
    return root;
  }
  const operations: ReadOperations = {
    async access(path) {
      await checkedRoot(path);
    },
    async readFile(path) {
      return readAuthorizedFile(await checkedRoot(path), path, 1024 * 1024);
    },
  };
  const read = createReadToolDefinition(grant.root, { operations });
  return {
    name: read.name,
    label: read.label,
    parameters: {
      ...read.parameters,
      properties: {
        ...read.parameters.properties,
        path: {
          ...read.parameters.properties.path,
          description: "Relative path within the authorized workspace, or an exact approved skill path.",
        },
      },
    },
    outputSchema: read.outputSchema,
    constrainedSampling: read.constrainedSampling,
    promptSnippet: read.promptSnippet,
    promptGuidelines: read.promptGuidelines,
    description:
      "Read text from an authorized relative workspace path. Use offset and limit to select lines.",
    execute(id, args, signal, update, context) {
      requireReadGrant();
      const input = readInput.parse(args);
      const path = skillRoot?.(input.path) ? input.path : relative(grant.root, workspacePath(grant.root, input.path));
      return read.execute(id, { ...input, path }, signal, update, context);
    },
  };
}
