import { createHash } from "node:crypto";
import { lstat, readdir, realpath } from "node:fs/promises";
import { isAbsolute, join, normalize } from "node:path";
import { buildSessionContext, CURRENT_SESSION_VERSION, parseSessionEntries, type SessionContext } from "@earendil-works/pi-coding-agent";
import { z } from "zod";
import type { SavedSession } from "../contracts/session-history.js";
import { isWithin, readAuthorizedFile } from "../policy/workspace-read.js";

const sessionId = z.uuid();

export function sessionModelReference(context: SessionContext) {
  const last = context.messages.findLast((message) => message.role === "assistant");
  return context.model ?? (last?.role === "assistant" ? { provider: last.provider, modelId: last.model } : null);
}

export function workspaceSessionDirectory(dataDir: string, workspace: string): string {
  const key = createHash("sha256").update(workspace).digest("hex");
  return join(dataDir, "sessions", key);
}

export async function readOwnedSession(directory: string, root: string, path: string) {
  if (!isWithin(directory, path)) throw new Error("The saved session is outside Hadis storage.");
  const initial = await lstat(path, { bigint: true });
  if (await realpath(directory) !== directory || await realpath(path) !== path || !initial.isFile()) {
    throw new Error("The saved session must be a regular file in Hadis storage.");
  }
  const bytes = await readAuthorizedFile(directory, path, 16 * 1024 * 1024);
  const current = await lstat(path, { bigint: true });
  if (current.dev !== initial.dev || current.ino !== initial.ino || current.mtimeNs !== initial.mtimeNs ||
      current.ctimeNs !== initial.ctimeNs || current.size !== BigInt(bytes.length) || initial.size !== current.size) {
    throw new Error("The saved session changed while being read.");
  }
  const entries = parseSessionEntries(bytes.toString("utf8"));
  const header = entries[0];
  if (header?.type !== "session" || header.version !== CURRENT_SESSION_VERSION ||
      header.cwd !== root || !sessionId.safeParse(header.id).success) {
    throw new Error("The saved session is not an owned Pi JSONL v3 session.");
  }
  return { entries, header, bytes, stamp: [current.dev, current.ino, current.mtimeNs, current.ctimeNs, current.size].join(":") };
}

export async function listOwnedSessions(directory: string, root: string): Promise<SavedSession[]> {
  const files = await readdir(directory, { withFileTypes: true }).catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return [];
    throw error;
  });
  const sessions: SavedSession[] = [];
  for (const file of files) {
    if (!file.isFile() || !file.name.endsWith(".jsonl")) continue;
    const path = join(directory, file.name);
    try {
      const { entries, header } = await readOwnedSession(directory, root, path);
      const context = buildSessionContext(entries.filter((entry) => entry.type !== "session"));
      const messages = context.messages.filter(({ role }) => role === "user" || role === "assistant");
      if (!messages.length) continue;
      const firstUser = messages.find(({ role }) => role === "user");
      const content = firstUser?.role === "user" ? firstUser.content : undefined;
      const first = typeof content === "string" ? content : content?.flatMap((part) => part.type === "text" ? [part.text] : []).join("");
      const nameEntry = entries.findLast((entry) => entry.type === "session_info");
      const name = nameEntry?.type === "session_info" ? nameEntry.name?.trim() : undefined;
      const model = sessionModelReference(context);
      sessions.push({
        id: header.id, path, label: (name || first?.trim() || header.id).slice(0, 120), named: Boolean(name),
        updatedAt: messages.reduce((latest, message) => Math.max(latest, message.timestamp || 0), Date.parse(header.timestamp) || 0),
        model: model ? `${model.provider}/${model.modelId}` : null,
      });
    } catch {
      // A malformed, replaced or foreign file stays outside the owned-session library.
    }
  }
  return sessions.sort((a, b) => b.updatedAt - a.updatedAt || a.path.localeCompare(b.path));
}

export function resolveSessionLocator(items: SavedSession[], locator: string): SavedSession {
  const matches = isAbsolute(locator)
    ? items.filter(({ path }) => path === normalize(locator))
    : items.filter(({ id }) => id.startsWith(locator.toLowerCase()));
  if (!matches.length) throw new Error("No saved session matches this ID or path in this workspace.");
  if (matches.length > 1) throw new Error("Multiple sessions match. Enter the exact stored path or a longer ID.");
  return matches[0];
}
