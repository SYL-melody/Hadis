import { randomUUID } from "node:crypto";
import { lstatSync, realpathSync, unlinkSync, watch } from "node:fs";
import { basename, dirname, join } from "node:path";
import { SessionManager } from "@earendil-works/pi-coding-agent";
import { privateDirectory, readPrivateFile, writePrivateFile } from "../policy/private-files.js";
import type { readOwnedSession } from "./session-history.js";
import { inspectSessionImport } from "./session-import.js";

type Source = Awaited<ReturnType<typeof readOwnedSession>>;
const maxBytes = 16 * 1024 * 1024;
const leasePath = (path: string) => `${path}.hadis-lease`;

function missing(error: unknown) {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export function assertSessionUnleased(path: string) {
  try { lstatSync(leasePath(path)); }
  catch (error) { if (missing(error)) return; throw error; }
  throw new Error("This session is leased to a native terminal. If the terminal stopped unexpectedly, review the private backup and lease before reopening it.");
}

export function writeTerminalSnapshot(path: string, snapshot: Buffer, root: string) {
  const imported = inspectSessionImport(path, snapshot);
  const directory = dirname(path);
  const manager = SessionManager.create(root, directory, { parentSession: path });
  const copy = manager.getSessionFile();
  const lines = [manager.getHeader(), ...imported.entries].map((entry) => JSON.stringify(entry));
  if (!copy || realpathSync(directory) !== directory || !writePrivateFile(copy, Buffer.from(`${lines.join("\n")}\n`), "create")) {
    throw new Error("The terminal could not create a private session copy.");
  }
  return copy;
}

function inspectComplete(path: string, bytes: Buffer) {
  const { view } = inspectSessionImport(path, bytes);
  if (view.version !== 3 || view.skippedTail || view.missingNewline) {
    throw new Error("The original session needs review before it can be shared with Pi.");
  }
}

function stamp(path: string) {
  if (realpathSync(path) !== path) throw new Error("The leased session path changed.");
  const stat = lstatSync(path, { bigint: true });
  if (!stat.isFile() || stat.nlink !== 1n || stat.size > maxBytes) throw new Error("The leased session must remain a private regular file.");
  return { identity: [stat.dev, stat.ino].join(":"), revision: [stat.dev, stat.ino, stat.mtimeNs, stat.ctimeNs, stat.size].join(":") };
}

// Main retains this lock until the original-session writer and its PTY have stopped.
export function acquireTerminalLease(dataDir: string, path: string, source: Source) {
  inspectComplete(path, source.bytes);
  const before = stamp(path);
  if (before.revision !== source.stamp) throw new Error("The session changed after approval. Review it again.");
  const marker = leasePath(path);
  const id = randomUUID();
  const backup = join(privateDirectory(join(dataDir, "terminal-backups")), `${source.header.id}-${id}.jsonl`);
  if (!writePrivateFile(marker, Buffer.from(JSON.stringify({ id, pid: process.pid, identity: before.identity, backup })), "create")) {
    throw new Error("The original session is already leased.");
  }
  const markerRevision = stamp(marker).revision;
  let bytes = source.bytes;
  let revision = before.revision;
  let conflicted = false;
  let released = false;
  function assertLock() {
    if (released || stamp(marker).revision !== markerRevision) throw new Error("The session lease changed.");
  }
  function check(pristine = false) {
    try {
      assertLock();
      const current = stamp(path);
      if (conflicted || current.identity !== before.identity) throw new Error("The leased session was replaced.");
      if (current.revision === revision) return;
      if (pristine) throw new Error("The session changed after approval. Review it again.");
      const next = readPrivateFile(path, maxBytes);
      if (!next?.subarray(0, bytes.length).equals(bytes) || current.revision !== stamp(path).revision) {
        throw new Error("The leased session was changed by another writer.");
      }
      inspectComplete(path, next);
      bytes = next;
      revision = current.revision;
    } catch (cause) {
      conflicted = true;
      throw cause;
    }
  }
  function unlock() {
    if (released) return;
    assertLock();
    unlinkSync(marker);
    released = true;
  }
  try {
    if (!writePrivateFile(backup, source.bytes, "create")) throw new Error("The terminal session backup could not be saved.");
    check(true);
  } catch (cause) {
    unlock();
    throw cause;
  }
  return {
    check,
    watch(onConflict: () => void) {
      const watcher = watch(dirname(path), (_event, name) => {
        if (name !== basename(path) && name !== basename(marker) && name !== null) return;
        try { check(); }
        catch { onConflict(); }
      });
      watcher.on("error", () => { conflicted = true; onConflict(); });
      return () => watcher.close();
    },
    finish() { check(); unlock(); },
    cancel() {
      if (released) return;
      check(true);
      unlock();
    },
  };
}
