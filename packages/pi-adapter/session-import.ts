import { createHash, randomUUID } from "node:crypto";
import { realpath } from "node:fs/promises";
import { dirname, isAbsolute } from "node:path";
import { CURRENT_SESSION_VERSION, type FileEntry, migrateSessionEntries, SessionManager } from "@earendil-works/pi-coding-agent";
import { z } from "zod";
import type { SessionImportPreview } from "../contracts/session-tree.js";
import { writePrivateFile } from "../policy/private-files.js";
import { readAuthorizedFile } from "../policy/workspace-read.js";

const header = z.looseObject({ type: z.literal("session"), version: z.int().min(1).max(CURRENT_SESSION_VERSION).default(1),
  timestamp: z.string(), id: z.string().min(1), cwd: z.string().optional() });
const base = z.looseObject({ type: z.string().min(1), timestamp: z.string() });
const node = base.extend({ id: z.string().min(1).max(128), parentId: z.string().nullable() });
const content = z.union([z.string(), z.array(z.looseObject({ type: z.string() }))]);
const known = {
  message: node.extend({ message: z.looseObject({ role: z.string(), content: content.optional(), timestamp: z.number() }).superRefine((message, ctx) => {
    if (["user", "assistant", "toolResult", "system", "custom"].includes(message.role) && message.content === undefined) {
      ctx.addIssue({ code: "custom", path: ["content"], message: "A Pi message is missing its content." });
    }
  }) }),
  thinking_level_change: node.extend({ thinkingLevel: z.string() }),
  model_change: node.extend({ provider: z.string(), modelId: z.string() }),
  usage: node,
  compaction: node.extend({ summary: z.string(), firstKeptEntryId: z.string(), tokensBefore: z.number() }),
  branch_summary: node.extend({ summary: z.string(), fromId: z.string() }),
  custom: node.extend({ customType: z.string() }),
  custom_message: node.extend({ customType: z.string(), content, display: z.boolean() }),
  context_edit: node.extend({ targetId: z.string(), replacement: z.looseObject({ content }).nullable() }),
  label: node.extend({ targetId: z.string(), label: z.string().optional() }),
  session_info: node.extend({ name: z.string().optional() }),
};

export async function readSessionImport(path: string) {
  if (!isAbsolute(path) || await realpath(path) !== path) throw new Error("Choose the original JSONL file again.");
  const bytes = await readAuthorizedFile(dirname(path), path, 16 * 1024 * 1024);
  return inspectSessionImport(path, bytes);
}

export function inspectSessionImport(path: string, bytes: Buffer) {
  const rows = new TextDecoder("utf-8", { fatal: true }).decode(bytes).split("\n").filter((line) => line.trim());
  const source = header.parse(JSON.parse(rows[0] ?? "null"));
  const entries: unknown[] = [source];
  let skippedTail = false;
  for (const [index, line] of rows.slice(1).entries()) {
    let value: unknown;
    try { value = JSON.parse(line); }
    catch (cause) {
      if (index !== rows.length - 2) throw new Error(`Invalid JSONL at entry ${index + 1}.`, { cause });
      skippedTail = true;
      break;
    }
    const entry = base.parse(value);
    if (entry.type === "session") throw new Error("A JSONL session must have one header.");
    entries.push(entry);
  }
  const version = source.version;
  // Pi owns the format migration. The parsed entries are detached from the original file.
  migrateSessionEntries(entries as FileEntry[]);
  const unknownTypes = new Set<string>();
  const seen = new Set<string>();
  for (const value of entries.slice(1)) {
    const entry = node.parse(value);
    if (seen.has(entry.id) || (entry.parentId !== null && !seen.has(entry.parentId))) {
      throw new Error("The JSONL session has duplicate nodes or an invalid parent.");
    }
    if (Object.hasOwn(known, entry.type)) known[entry.type as keyof typeof known].parse(entry);
    else unknownTypes.add(entry.type);
    seen.add(entry.id);
  }
  if (!seen.size) throw new Error("Choose a JSONL session with saved entries.");
  const view: SessionImportPreview = { id: randomUUID(), path, sourceDirectory: source.cwd ?? null, version,
    entries: seen.size, skippedTail, missingNewline: bytes.at(-1) !== 10, unknownTypes: [...unknownTypes] };
  return { view, entries: entries.slice(1), sourceSha256: createHash("sha256").update(bytes).digest("hex") };
}

export async function importSessionCopy(path: string, expected: string, root: string, directory: string) {
  const source = await readSessionImport(path);
  if (source.sourceSha256 !== expected) throw new Error("The selected JSONL changed. Review a new preview before importing.");
  if (await realpath(directory) !== directory) throw new Error("The session directory changed.");
  const manager = SessionManager.create(root, directory, { parentSession: path });
  const target = manager.getSessionFile();
  const rows = [manager.getHeader(), ...source.entries].map((entry) => JSON.stringify(entry));
  if (!target || !writePrivateFile(target, Buffer.from(`${rows.join("\n")}\n`), "create")) {
    throw new Error("Could not create an owned session copy.");
  }
  return SessionManager.open(target, directory, root);
}
