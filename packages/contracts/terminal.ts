import { z } from "zod";

export const piTuiMode = z.enum(["regular", "fullscreen"]);
export type PiTuiMode = z.infer<typeof piTuiMode>;

export const terminalCommand = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("input"), text: z.string().min(1).max(65_536) }),
  z.strictObject({ action: z.literal("resize"), cols: z.int().min(20).max(400), rows: z.int().min(5).max(200) }),
  z.strictObject({ action: z.literal("close") }),
]);

export type TerminalCommand = z.infer<typeof terminalCommand>;
export type TerminalEvent =
  | { type: "output"; text: string }
  | { type: "exit"; code: number; signal?: number };

export interface CompatibilityTerminal {
  workspaceId: string;
  connect(listener: (event: TerminalEvent) => void): () => void;
  send(command: TerminalCommand): void;
}
