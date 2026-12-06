import { relative } from "node:path";
import { createEditToolDefinition, type ToolDefinition } from "@earendil-works/pi-coding-agent";
import { z } from "zod";
import { type FileEditAccess, prepareWorkspaceEdit } from "../policy/workspace-edit.js";
import { workspacePath } from "../policy/workspace-read.js";

const inputs = z.strictObject({
  path: z.string().min(1).max(4096),
  edits: z.array(z.strictObject({ oldText: z.string().min(1), newText: z.string() })).min(1),
});

export function controlledEdit(
  root: string,
  currentAccess: () => FileEditAccess | undefined,
): ToolDefinition {
  const original = createEditToolDefinition(root);
  return {
    name: original.name,
    label: original.label,
    description:
      "Propose precise replacements in an existing relative workspace text file. Changes require user approval.",
    promptSnippet: original.promptSnippet,
    promptGuidelines: original.promptGuidelines,
    parameters: {
      ...original.parameters,
      properties: {
        ...original.parameters.properties,
        path: {
          ...original.parameters.properties.path,
          description: "Relative path inside the authorized workspace.",
        },
      },
    },
    constrainedSampling: original.constrainedSampling,
    prepareArguments: original.prepareArguments,
    executionMode: "sequential",
    async execute(id, args, signal, update, context) {
      const access = currentAccess();
      if (!access) throw new Error("Edit denied: there is no active approval scope.");
      access.assertCurrent();
      const input = inputs.parse(args);
      const target = workspacePath(root, input.path);
      const cancellation = signal ? AbortSignal.any([signal, access.signal]) : access.signal;
      let plan: ReturnType<typeof prepareWorkspaceEdit> | undefined;

      const checkTarget = (absolute: string) => {
        access.assertCurrent();
        cancellation.throwIfAborted();
        if (absolute !== target) throw new Error("Edit denied: the tool target changed.");
      };

      const edit = createEditToolDefinition(root, {
        operations: {
          async access(absolute) {
            checkTarget(absolute);
          },
          async readFile(absolute) {
            checkTarget(absolute);
            plan = prepareWorkspaceEdit(root, input.path);
            return plan.original();
          },
          async writeFile(absolute, content) {
            checkTarget(absolute);
            if (!plan || plan.target !== absolute)
              throw new Error("Edit denied: the reviewed file is missing.");
            await plan.commit(content, id, access, cancellation);
          },
        },
      });
      return edit.execute(id, { ...input, path: relative(root, target) }, cancellation, update, context);
    },
  };
}
