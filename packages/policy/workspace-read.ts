import { constants } from "node:fs";
import { open, realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep, win32 } from "node:path";

export const READ_DENIED = "Read denied: path is outside the authorized workspace.";

export function isWithin(root: string, path: string): boolean {
  const child = relative(root, path);
  return child !== "" && child !== ".." && !child.startsWith(`..${sep}`) && !isAbsolute(child);
}

export function workspacePath(root: string, relativePath: string): string {
  const segments = relativePath.split(/[/\\]/);
  if (
    !relativePath ||
    relativePath.startsWith("~") ||
    isAbsolute(relativePath) ||
    win32.parse(relativePath).root ||
    relativePath.includes(":") ||
    relativePath.includes("\0") ||
    segments.includes("..")
  ) {
    throw new Error(READ_DENIED);
  }
  const candidate = resolve(root, ...segments);
  if (!isWithin(root, candidate)) throw new Error(READ_DENIED);
  return candidate;
}

export async function resolveAuthorizedFile(root: string, path: string): Promise<string> {
  if (!isWithin(root, path)) throw new Error(READ_DENIED);
  const canonical = await realpath(path);
  if (!isWithin(root, canonical)) throw new Error(READ_DENIED);
  return canonical;
}

export async function readAuthorizedFile(root: string, path: string, limit: number): Promise<Buffer> {
  const canonical = await resolveAuthorizedFile(root, path);
  const file = await open(
    canonical,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0),
  );
  try {
    const opened = await file.stat();
    if (!opened.isFile()) throw new Error("Read denied: a regular file is required.");
    const current = await resolveAuthorizedFile(root, path);
    const currentFile = await stat(current);
    if (current !== canonical || currentFile.dev !== opened.dev || currentFile.ino !== opened.ino) {
      throw new Error(READ_DENIED);
    }
    if (opened.size > limit) throw new Error("Read denied: the file exceeds the size limit.");
    const buffer = Buffer.allocUnsafe(limit + 1);
    let size = 0;
    while (size < buffer.length) {
      const { bytesRead } = await file.read(buffer, size, buffer.length - size, size);
      if (bytesRead === 0) break;
      size += bytesRead;
    }
    if (size > limit) throw new Error("Read denied: the file exceeds the size limit.");
    return buffer.subarray(0, size);
  } finally {
    await file.close();
  }
}
