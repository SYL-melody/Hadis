import { createHash } from "node:crypto";
import { buildSessionContext, type AgentSession, type SessionEntry, SessionManager } from "@earendil-works/pi-coding-agent";
import type { SessionTree, TreeEntry, TreePreview } from "../contracts/session-tree.js";
import type { SessionExportKind } from "../contracts/session-export.js";
import { exportPiSession } from "./session-export.js";
import { readOwnedSession } from "./session-history.js";

function textContent(content: string | readonly { type: string; text?: string }[] | undefined) {
  return typeof content === "string" ? content : content?.flatMap((item) => item.type === "text" ? [item.text ?? ""] : []).join("") ?? "";
}

function describe(entry: SessionEntry): Pick<TreeEntry, "kind" | "text"> {
  if (entry.type === "message") {
    const message = entry.message;
    if (message.role === "toolResult") return { kind: "tool", text: message.toolName };
    if (message.role === "user" || message.role === "assistant") {
      const parts = message.content;
      const description = textContent(parts) || (typeof parts === "string" ? "" : parts.flatMap(
        (part) => part.type === "toolCall" ? [part.name] : part.type === "image" ? ["[image]"] : [],
      ).join(", "));
      return { kind: message.role, text: description };
    }
  }
  if (entry.type === "custom_message") return { kind: "custom", text: textContent(entry.content) };
  if (entry.type === "branch_summary") return { kind: "summary", text: entry.summary };
  if (entry.type === "compaction") return { kind: "compaction", text: entry.summary };
  return { kind: "state", text: entry.type };
}

export function sessionTreeControls(session: AgentSession, manager: SessionManager, directory: string, root: string) {
  function entry(id: string) {
    const value = manager.getEntry(id);
    if (!value) throw new Error("The selected node is outside this session.");
    return value;
  }

  function revision() {
    return createHash("sha256").update(JSON.stringify([manager.getLeafId(), manager.getEntries().map(({ id }) => id)])).digest("hex");
  }

  function assertRevision(expected: string) {
    if (revision() !== expected) throw new Error("The session tree changed. Refresh its preview before applying changes.");
  }

  function preview(target: SessionEntry): TreePreview {
    const restoresDraft = target.type === "custom_message" || (target.type === "message" && target.message.role === "user");
    const targetLeafId = restoresDraft ? target.parentId : target.id;
    const projected = targetLeafId ? buildSessionContext(manager.getEntries(), targetLeafId).messages : [];
    return { entryId: target.id, targetLeafId, restoresDraft, messageCount: projected.length,
      context: projected.slice(-8).map((message, index) => ({
        id: `${target.id}/${index}`, role: message.role,
        text: ("content" in message ? textContent(message.content) : "summary" in message ? message.summary : "").slice(0, 700),
      })) };
  }

  async function savedSession() {
    const path = manager.getSessionFile();
    if (!path) return;
    try {
      return { path, ...await readOwnedSession(directory, root, path) };
    } catch (cause) {
      if (cause instanceof Error && "code" in cause && cause.code === "ENOENT") return;
      throw cause;
    }
  }

  function exportRevision(tree: string, persisted?: Buffer) {
    return createHash("sha256").update(tree).update(persisted ?? "").digest("hex");
  }

  return {
    lastAssistantText: () => session.getLastAssistantText(),
    async stageExport(format: SessionExportKind, dataDir: string, share?: "radius" | "branch-html") {
      if (manager.getEntries().length === 0) throw new Error("Start a conversation before exporting it.");
      const before = revision();
      const saved = await savedSession();
      if (saved && saved.header.id !== manager.getSessionId()) throw new Error("The saved session identity changed.");
      assertRevision(before);
      const artifact = await exportPiSession({ format, share, dataDir, session, manager, persisted: saved?.bytes });
      assertRevision(before);
      return { ...artifact, revision: exportRevision(before, saved?.bytes), sourcePath: saved?.path };
    },
    async checkExport(expected: string) {
      const before = revision();
      const saved = await savedSession();
      assertRevision(before);
      if (exportRevision(before, saved?.bytes) !== expected) {
        throw new Error("The session changed. Preview the export again.");
      }
    },
    async inspect(entryId?: string): Promise<SessionTree> {
      const before = revision();
      const saved = await savedSession();
      assertRevision(before);
      const active = new Set(manager.getBranch().map(({ id }) => id));
      const depth = new Map<string, number>();
      const entries = manager.getEntries().map((item): TreeEntry => {
        const level = item.parentId ? (depth.get(item.parentId) ?? -1) + 1 : 0;
        depth.set(item.id, level);
        const { kind, text } = describe(item);
        return { id: item.id, parentId: item.parentId, kind, text: text.slice(0, 1500),
          label: manager.getLabel(item.id), depth: level, active: active.has(item.id) };
      });
      const last = saved?.entries.findLast((item) => item.type !== "session");
      return { revision: before, leafId: manager.getLeafId(), savedLeafId: last?.id ?? null,
        entries, copyable: Boolean(saved), ...(entryId ? { preview: preview(entry(entryId)) } : {}) };
    },
    async navigate(expected: string, entryId: string, instructions?: string) {
      assertRevision(expected);
      return session.navigateTree(entry(entryId).id, { summarize: instructions !== undefined, customInstructions: instructions || undefined });
    },
    label(expected: string, entryId: string, value: string) {
      assertRevision(expected);
      manager.appendLabelChange(entry(entryId).id, value || undefined);
    },
    async copy(expected: string, target?: string) {
      assertRevision(expected);
      const selected = target ? entry(target) : undefined;
      if (selected && !(selected.type === "message" && selected.message.role === "user"))
        throw new Error("Select a user message to fork before it.");
      const leaf = selected ? selected.parentId : manager.getLeafId();
      const saved = await savedSession();
      if (!saved) throw new Error("Save a normal session before copying it.");
      assertRevision(expected);
      if (!leaf) return SessionManager.create(root, directory, { parentSession: saved.path });
      const fork = SessionManager.open(saved.path, directory, root);
      fork.createBranchedSession(leaf);
      return fork;
    },
    async forkTo(expected: string, targetRoot: string, targetDirectory: string) {
      assertRevision(expected);
      const saved = await savedSession();
      if (!saved) throw new Error("Save a normal session before copying its tree.");
      assertRevision(expected);
      return SessionManager.forkFrom(saved.path, targetRoot, targetDirectory);
    },
    async compact(expected: string, instructions: string) {
      assertRevision(expected);
      await session.compact(instructions || undefined);
    },
    cancel() {
      session.abortCompaction();
      session.abortBranchSummary();
    },
  };
}
