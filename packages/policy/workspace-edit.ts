import { createHash, randomUUID } from "node:crypto";
import {
  accessSync,
  closeSync,
  constants,
  fchmodSync,
  fstatSync,
  fsyncSync,
  lstatSync,
  openSync,
  readSync,
  realpathSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import type { EditProposal } from "../contracts/approval.js";
import { isWithin, workspacePath } from "./workspace-read.js";

const previewLimit = 8192;
const noFollow = constants.O_NOFOLLOW ?? 0;
const nonBlocking = constants.O_NONBLOCK ?? 0;
const changed = "Edit rejected: the approved file or directory version has changed.";

type NodeIdentity = ReturnType<typeof identity>;

function identity({ dev, ino }: { dev: bigint; ino: bigint }) {
  if (ino === 0n) throw new Error("Edit denied: the filesystem does not provide usable file identity.");
  return { dev, ino };
}

function sameNode(a: NodeIdentity, b: NodeIdentity): boolean {
  return a.dev === b.dev && a.ino === b.ino;
}

function digest(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function validatedText(bytes: Buffer): string {
  if (bytes.length > previewLimit || bytes.includes(0)) {
    throw new Error("Edit denied: the approval preview requires UTF-8 text of at most 8 KiB.");
  }
  return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
}

type EditSnapshot = ReturnType<typeof snapshot>;

function snapshot(root: string, path: string) {
  const canonical = realpathSync(path);
  if (!isWithin(root, canonical) || canonical !== path || realpathSync(root) !== root) {
    throw new Error("Edit denied: the path must resolve directly inside the authorized workspace.");
  }
  const parent = dirname(path);
  const parentId = identity(statSync(parent, { bigint: true }));
  const rootId = identity(statSync(root, { bigint: true }));
  const fd = openSync(path, constants.O_RDONLY | noFollow | nonBlocking);
  try {
    const opened = fstatSync(fd, { bigint: true });
    if (!opened.isFile() || opened.size > BigInt(previewLimit)) {
      throw new Error("Edit denied: use an existing regular text file of at most 8 KiB.");
    }
    const bytes = Buffer.allocUnsafe(previewLimit + 1);
    let length = 0;
    while (length < bytes.length) {
      const read = readSync(fd, bytes, length, bytes.length - length, length);
      if (read === 0) break;
      length += read;
    }
    const content = bytes.subarray(0, length);
    const current = lstatSync(path, { bigint: true });
    if (
      !current.isFile() ||
      !sameNode(identity(opened), identity(current)) ||
      current.ctimeNs !== opened.ctimeNs ||
      !sameNode(parentId, identity(statSync(parent, { bigint: true }))) ||
      realpathSync(path) !== path
    ) {
      throw new Error(changed);
    }
    return {
      root,
      path,
      parent,
      rootId,
      parentId,
      content,
      text: validatedText(content),
      mode: Number(opened.mode) & 0o777,
      id: identity(opened),
      ctime: opened.ctimeNs,
      sha256: digest(content),
    };
  } finally {
    closeSync(fd);
  }
}

function assertUnchanged(expected: EditSnapshot): void {
  let current: EditSnapshot;
  try {
    current = snapshot(expected.root, expected.path);
    accessSync(expected.path, constants.W_OK);
  } catch {
    throw new Error(changed);
  }
  if (
    !sameNode(current.rootId, expected.rootId) ||
    !sameNode(current.parentId, expected.parentId) ||
    !sameNode(current.id, expected.id) ||
    current.ctime !== expected.ctime ||
    current.sha256 !== expected.sha256
  ) {
    throw new Error(changed);
  }
}

export interface FileEditAccess {
  signal: AbortSignal;
  approve(proposal: EditProposal, signal: AbortSignal): Promise<void>;
  assertCurrent(): void;
}

export function prepareWorkspaceEdit(root: string, input: string) {
  const target = workspacePath(root, input);
  const original = snapshot(root, target);
  accessSync(target, constants.W_OK);
  const path = relative(root, target);
  let used = false;
  return {
    target,
    path,
    original: () => Buffer.from(original.content),
    async commit(content: string, sourceId: string, access: FileEditAccess, signal: AbortSignal) {
      if (used) throw new Error("Edit plan already used.");
      used = true;
      const bytes = Buffer.from(content, "utf8");
      const after = validatedText(bytes);
      const afterSha256 = digest(bytes);
      access.assertCurrent();
      await access.approve(
        { path, before: original.text, after, beforeSha256: original.sha256, afterSha256, sourceId },
        signal,
      );
      signal.throwIfAborted();
      access.assertCurrent();
      assertUnchanged(original);
      const temporary = join(original.parent, `.hadis-edit-${randomUUID()}.tmp`);
      const fd = openSync(temporary, "wx", 0o600);
      let stagedId: NodeIdentity | undefined;
      let installed = false;
      try {
        try {
          stagedId = identity(fstatSync(fd, { bigint: true }));
          writeFileSync(fd, bytes);
          fchmodSync(fd, original.mode);
          fsyncSync(fd);
        } finally {
          closeSync(fd);
        }
        // The native edit tool holds its file mutation queue for this entire operation.
        // Recheck immediately before replacing the directory entry.
        signal.throwIfAborted();
        access.assertCurrent();
        if (!sameNode(stagedId, identity(lstatSync(temporary, { bigint: true })))) throw new Error(changed);
        assertUnchanged(original);
        renameSync(temporary, original.path);
        installed = true;
      } finally {
        if (!installed && stagedId) {
          try {
            if (sameNode(stagedId, identity(lstatSync(temporary, { bigint: true })))) unlinkSync(temporary);
          } catch {
            // The file may have been removed or its directory renamed by another process.
          }
        }
      }
    },
  };
}
