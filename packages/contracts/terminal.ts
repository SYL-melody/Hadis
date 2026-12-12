import { z } from "zod";

export const piTuiMode = z.enum(["regular", "fullscreen"]);
export type PiTuiMode = z.infer<typeof piTuiMode>;
export const terminalShell = z.enum(["zsh", "bash"]);
export type TerminalShell = z.infer<typeof terminalShell>;

export const shellDraft = z.string().trim().min(2).max(4096).refine((text) => {
  const command = parseShellDraft(text)?.command;
  return Boolean(command && [...command].every((character) => {
    const code = character.charCodeAt(0);
    return code >= 32 && (code < 127 || code > 159);
  }));
});

export function parseShellDraft(input: string) {
  const text = input.trim();
  if (!text.startsWith("!")) return undefined;
  const excludeFromContext = text.startsWith("!!");
  return { command: text.slice(excludeFromContext ? 2 : 1).trim(), excludeFromContext };
}

export const terminalTextLimit = 65_536;
const terminalText = z.string().min(1).max(terminalTextLimit);
export const terminalCommand = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("input"), text: terminalText.refine((text) =>
    !/[\r\n]/.test(text) || ["\r", "\n", "\x1b\r", "\x1b\n"].includes(text)) }),
  z.strictObject({ action: z.literal("resize"), cols: z.int().min(20).max(400), rows: z.int().min(5).max(200) }),
  z.strictObject({ action: z.literal("copy"), text: z.string().min(1).max(1024 * 1024) }),
  z.strictObject({ action: z.literal("paste"), bracketed: z.boolean() }),
  z.strictObject({ action: z.literal("insertShellDraft") }),
  z.strictObject({ action: z.literal("interrupt") }),
  z.strictObject({ action: z.literal("close") }),
]);

export type TerminalCommand = z.infer<typeof terminalCommand>;
export type TerminalEvent =
  | { type: "output"; text: string; truncated?: boolean }
  | { type: "notice"; text: string }
  | { type: "exit"; code: number; signal?: number }
  | { type: "closed" };

export interface TerminalTab {
  id: string;
  workspaceId: string;
  directory: string;
  command: string;
  nativeDraft?: (typeof import("./automation.js").terminalCommands)[number];
  shellDraft?: { excludeFromContext: boolean };
}

export interface CompatibilityTerminal extends TerminalTab {
  connect(listener: (event: TerminalEvent) => void): () => void;
  send(command: TerminalCommand): void;
}
