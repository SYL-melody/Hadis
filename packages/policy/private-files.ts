import { randomUUID } from "node:crypto";
import {
  closeSync, constants, fsyncSync, fstatSync, linkSync, mkdirSync, openSync, readSync,
  realpathSync, renameSync, unlinkSync, writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

export function privateDirectory(path: string): string {
  try {
    if (realpathSync(path) !== path) throw new Error("The credential directory must remain under app control.");
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    privateDirectory(dirname(path));
    mkdirSync(path, { recursive: true, mode: 0o700 });
    if (realpathSync(path) !== path) throw new Error("The credential directory must remain under app control.");
  }
  return path;
}

export function readPrivateFile(path: string, limit: number): Buffer | undefined {
  let fd: number;
  try {
    fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  }
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > limit || realpathSync(path) !== path) {
      throw new Error("Invalid credential file.");
    }
    const bytes = Buffer.allocUnsafe(stat.size + 1);
    let offset = 0;
    while (offset < bytes.length) {
      const count = readSync(fd, bytes, offset, bytes.length - offset, null);
      if (count === 0) break;
      offset += count;
    }
    if (offset !== stat.size) throw new Error("Credential file size changed while reading.");
    return bytes.subarray(0, offset);
  } finally {
    closeSync(fd);
  }
}

/** Write only encrypted payloads or sealed keys. Publish the completed file atomically. */
export function writePrivateFile(path: string, bytes: Buffer, mode: "create" | "replace"): boolean {
  const directory = dirname(path);
  const temporary = join(directory, [".hadis-vault", randomUUID()].join("-"));
  const fd = openSync(temporary, "wx", 0o600);
  try {
    try {
      writeFileSync(fd, bytes);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    if (mode === "replace") {
      renameSync(temporary, path);
      return true;
    }
    try {
      linkSync(temporary, path);
      return true;
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "EEXIST") return false;
      throw error;
    }
  } finally {
    try {
      unlinkSync(temporary);
    } catch {
      // A successful rename already removed the staging file. Failed cleanup leaves only sealed bytes.
    }
  }
}
