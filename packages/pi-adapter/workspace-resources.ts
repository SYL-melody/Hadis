import { relative } from "node:path";
import {
  createCodemodeExtension,
  createReadToolDefinition,
  DefaultResourceLoader,
  type ReadOperations,
  type SettingsManager,
  type ToolDefinition,
} from "@earendil-works/pi-coding-agent";
import { z } from "zod";
import type { WorkspaceGrant } from "../contracts/desktop.js";
import { readAuthorizedFile, resolveAuthorizedFile, workspacePath } from "../policy/workspace-read.js";
import type { ControlledMcpProfile } from "./controlled-mcp.js";

export const HADIS_IDENTITY =
  "You are the assistant in the Hadis desktop app. When asked your assistant or app name, identify yourself as Hadis. Pi is the underlying agent engine.";

type ContextFile = { path: string; content: string };

async function optionalInstruction(root: string, path: string): Promise<ContextFile | undefined> {
  const absolute = workspacePath(root, path);
  try {
    const bytes = await readAuthorizedFile(root, absolute, 256 * 1024);
    return { path: absolute, content: bytes.toString("utf8").trim() };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  }
}

async function loadAuthorizedInstructions(grant: WorkspaceGrant) {
  if (!grant.discloseInstructions) return { agentsFiles: [], system: undefined, append: undefined };
  const [agents, system, append] = await Promise.all([
    optionalInstruction(grant.root, "AGENTS.md"),
    optionalInstruction(grant.root, ".pi/SYSTEM.md"),
    optionalInstruction(grant.root, ".pi/APPEND_SYSTEM.md"),
  ]);
  return { agentsFiles: agents ? [agents] : [], system: system?.content, append: append?.content };
}

export async function workspaceResourceLoader(
  grant: WorkspaceGrant,
  agentDir: string,
  settingsManager: SettingsManager,
  enableCodemode: boolean,
  mcp?: ControlledMcpProfile,
) {
  let instructions = await loadAuthorizedInstructions(grant);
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
      ...(enableCodemode
        ? [{ name: "codemode", builtin: true, factory: createCodemodeExtension({ mode: "on", models: false }) }]
        : []),
      ...(mcp ? [{ name: "mcp", builtin: true, factory: mcp.extension() }] : []),
    ],
    additionalExtensionPaths: [
      "builtin:hadis-workbench-context",
      ...(enableCodemode ? ["builtin:codemode"] : []),
      ...(mcp ? ["builtin:mcp"] : []),
    ],
    // Disable filesystem discovery for project prompt inputs. The approved files are read above.
    systemPrompt: "",
    appendSystemPrompt: [],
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
    async reloadWith(reload: () => Promise<void>) {
      const next = await loadAuthorizedInstructions(grant);
      const previous = instructions;
      instructions = next;
      try {
        await reload();
      } catch (error) {
        instructions = previous;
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

export function authorizedRead(grant: WorkspaceGrant): ToolDefinition {
  function requireReadGrant() {
    if (!grant.readFiles) throw new Error("Read denied: workspace reads have not been authorized.");
  }
  const operations: ReadOperations = {
    async access(path) {
      requireReadGrant();
      await resolveAuthorizedFile(grant.root, path);
    },
    async readFile(path) {
      requireReadGrant();
      return readAuthorizedFile(grant.root, path, 1024 * 1024);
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
          description: "Relative path within the authorized workspace.",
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
      const path = relative(grant.root, workspacePath(grant.root, input.path));
      return read.execute(id, { ...input, path }, signal, update, context);
    },
  };
}
