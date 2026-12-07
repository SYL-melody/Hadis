import { z } from "zod";
import type { queueMode } from "./workspace.js";

export const attachment = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("text"), name: z.string().min(1).max(200), text: z.string().max(32768) }),
  z.strictObject({ kind: z.literal("image"), name: z.string().min(1).max(200),
    mimeType: z.enum(["image/png", "image/jpeg", "image/gif", "image/webp"]),
    data: z.string().min(4).max(2_800_000).regex(/^[A-Za-z0-9+/]+={0,2}$/) }),
]);
export type Attachment = z.infer<typeof attachment>;

export interface QueueState {
  steering: string[];
  followUp: string[];
  steeringMode: z.infer<typeof queueMode>;
  followUpMode: z.infer<typeof queueMode>;
}

export interface ToolActivity {
  id: string;
  name: string;
  path?: string;
  outcome: "running" | "completed" | "failed";
  summary?: string;
}

export interface FileChange {
  id: string;
  operation?: "file.edit" | "file.write";
  path: string;
  before: string | null;
  after: string;
  undone: boolean;
}

export const emptyQueue: QueueState = { steering: [], followUp: [], steeringMode: "one-at-a-time", followUpMode: "one-at-a-time" };
