import { createHash } from "node:crypto";
import { lstat, mkdir, readdir, realpath, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { readAuthorizedFile } from "./workspace-read.js";

export const resourceFileLimit = 512 * 1024;
export const packageBytesLimit = 48 * 1024 * 1024;
export const packageFileLimit = 4096;
export const resourceHash = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex");
export const privateResourceName = (path: string) => path.split("/").some((part) =>
  part === ".git" || part === ".npmrc" || part === ".netrc" || part === ".env" || part.startsWith(".env."));

export function missingResource(error: unknown) {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export async function resourceBytes(root: string, path: string, limit = resourceFileLimit) {
  const before = await lstat(path, { bigint: true });
  if (!before.isFile() || await realpath(path) !== path || before.size > BigInt(limit)) {
    throw new Error("Use a size-limited regular resource file in its original directory.");
  }
  const bytes = await readAuthorizedFile(root, path, Math.min(limit, Number(before.size)));
  const after = await lstat(path, { bigint: true });
  if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size ||
      before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs || BigInt(bytes.length) !== before.size) {
    throw new Error("The resource changed while it was being read.");
  }
  return bytes;
}

export async function resourceFiles(root: string, omit: (path: string) => boolean = () => false, strict = true) {
  const files: string[] = [];
  let visited = 0;
  async function visit(path: string, depth: number) {
    if (depth > 24 || ++visited > packageFileLimit) throw new Error("The resource directory exceeds the scan limit.");
    const entry = await lstat(path);
    if (await realpath(path) !== path || entry.isSymbolicLink()) {
      if (strict) throw new Error("Resource packages require regular files and directories without links.");
      return;
    }
    if (entry.isFile()) files.push(path);
    else if (entry.isDirectory()) {
      for (const name of (await readdir(path)).sort()) {
        const child = join(path, name);
        if (!omit(relative(root, child).split(sep).join("/"))) await visit(child, depth + 1);
      }
    } else if (strict) throw new Error("A resource package contains an unsupported file type.");
  }
  await visit(root, 0);
  return files;
}

export async function resourceTree(root: string, destination?: string, omit?: (path: string) => boolean) {
  const hash = createHash("sha256");
  let size = 0;
  for (const path of await resourceFiles(root, omit)) {
    const name = relative(root, path);
    const bytes = await resourceBytes(root, path, packageBytesLimit - size);
    size += bytes.length;
    hash.update(JSON.stringify([name.split(sep).join("/"), bytes.length, resourceHash(bytes)]));
    if (destination) {
      const target = join(destination, name);
      await mkdir(dirname(target), { recursive: true, mode: 0o700 });
      await writeFile(target, bytes, { flag: "wx", mode: 0o600 });
    }
  }
  return hash.digest("hex");
}
