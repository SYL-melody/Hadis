import { dirname, relative } from "node:path";
import { createWriteToolDefinition, type ToolDefinition } from "@earendil-works/pi-coding-agent";
import { z } from "zod";
import { type FileEditAccess, prepareWorkspaceEdit } from "../policy/workspace-edit.js";
import { workspacePath } from "../policy/workspace-read.js";

const input = z.strictObject({ path: z.string().min(1).max(4096), content: z.string().max(8192) });

export function controlledWrite(root: string, currentAccess: () => FileEditAccess | undefined): ToolDefinition {
  const original = createWriteToolDefinition(root);
  return {
    name: original.name,
    label: original.label,
    description: "Propose creation or replacement of a workspace text file. Use an existing directory. The reviewed content requires approval.",
    promptSnippet: original.promptSnippet,
    promptGuidelines: original.promptGuidelines,
    parameters: original.parameters,
    prepareArguments: original.prepareArguments,
    constrainedSampling: original.constrainedSampling,
    executionMode: "sequential",
    async execute(id, args, signal, update, context) {
      const access = currentAccess();
      if (!access) throw new Error("Write denied: there is no active approval scope.");
      access.assertCurrent();
      const { path, content } = input.parse(args);
      const target = workspacePath(root, path);
      const cancellation = signal ? AbortSignal.any([signal, access.signal]) : access.signal;
      const plan = prepareWorkspaceEdit(root, path, "file.write");
      const write = createWriteToolDefinition(root, { operations: {
        async mkdir(parent) {
          if (parent !== dirname(target)) throw new Error("Write denied: the directory changed.");
        },
        async writeFile(absolute, value) {
          if (absolute !== target || value !== content) throw new Error("Write denied: the reviewed target changed.");
          await plan.commit(value, id, access, cancellation);
        },
      } });
      return write.execute(id, { path: relative(root, target), content }, cancellation, update, context);
    },
  };
}
