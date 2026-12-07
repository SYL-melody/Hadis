import { createHash } from "node:crypto";
import { lstat, readdir, realpath } from "node:fs/promises";
import { basename, join, relative, sep } from "node:path";
import ignore, { type Ignore } from "ignore";
import { Minimatch } from "minimatch";
import { editPreviewBytes, type WorkspaceFile, type WorkspaceFileEntry, type WorkspaceFileList } from "../contracts/workspace-files.js";
import { readAuthorizedFile, READ_DENIED, workspacePath } from "./workspace-read.js";

const maxText = 256 * 1024;
const maxResults = 250;

function displayPath(root: string, path: string) {
  return relative(root, path).split(sep).join("/");
}

export async function resolveWorkspaceEntry(root: string, path: string) {
  const candidate = path ? workspacePath(root, path) : root;
  if (await realpath(candidate) !== candidate || await realpath(root) !== root) throw new Error(READ_DENIED);
  const info = await lstat(candidate);
  if (!info.isDirectory() && !info.isFile()) throw new Error(READ_DENIED);
  return { candidate, info };
}

function decodedText(bytes: Buffer) {
  if (bytes.includes(0)) return null;
  try { return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); }
  catch { return null; }
}

async function ignoreRule(root: string, folder: string) {
  const path = join(folder, ".gitignore");
  try {
    const { candidate, info } = await resolveWorkspaceEntry(root, displayPath(root, path));
    if (!info.isFile()) return;
    return { folder, matcher: ignore().add((await readAuthorizedFile(root, candidate, 64 * 1024)).toString("utf8")) };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return;
    // A missing or unreadable ignore file cannot widen filesystem authorization.
    if (error instanceof Error && error.message === READ_DENIED) return;
    throw error;
  }
}

type IgnoreRule = { folder: string; matcher: Ignore };

export async function openWorkspaceFile(root: string, path: string): Promise<WorkspaceFile> {
  const { candidate, info } = await resolveWorkspaceEntry(root, path);
  if (!info.isFile()) throw new Error("Choose a regular file.");
  const bytes = info.size > maxText ? undefined : await readAuthorizedFile(root, candidate, maxText);
  const text = bytes ? decodedText(bytes) : null;
  return { path: displayPath(root, candidate), size: bytes?.length ?? info.size, modifiedAt: info.mtimeMs,
    text, digest: bytes ? createHash("sha256").update(bytes).digest("hex") : null,
    editable: Boolean(bytes && bytes.length <= editPreviewBytes && text !== null) };
}

export async function listWorkspaceFiles(root: string, directory: string, search?: { mode: "name" | "content"; value: string }): Promise<WorkspaceFileList> {
  const parent = await resolveWorkspaceEntry(root, directory);
  if (!parent.info.isDirectory()) throw new Error("Choose a workspace directory.");
  const entries: WorkspaceFileEntry[] = [];
  const inherited: IgnoreRule[] = [];
  if (search && parent.candidate !== root) {
    const initial = await ignoreRule(root, root);
    if (initial) inherited.push(initial);
    const folders = displayPath(root, parent.candidate).split("/").slice(0, -1);
    let folder = root;
    for (const name of folders) {
      folder = join(folder, name);
      const rule = await ignoreRule(root, folder);
      if (rule) inherited.push(rule);
    }
  }
  const pending = [{ folder: parent.candidate, rules: inherited }];
  const value = search?.value ?? "";
  const needle = value.toLowerCase();
  const pattern = (process.platform === "win32" ? value.replaceAll("\\", "/") : value).replace(/^(?:\.\/)+/, "");
  const glob = search?.mode === "name" && /[*?[{]/.test(pattern)
    ? new Minimatch(pattern.replace(/\/\*\*$/, "/**/*"), { dot: true, noext: true, nocase: value === needle, nonegate: true }) : undefined;
  let scanned = 0;
  let truncated = false;
  while (pending.length && !truncated) {
    const next = pending.shift();
    if (!next || await realpath(next.folder) !== next.folder) continue;
    const { folder } = next;
    const local = search ? await ignoreRule(root, folder) : undefined;
    const rules = local ? [...next.rules, local] : next.rules;
    const children = await readdir(folder, { withFileTypes: true });
    if (await realpath(folder) !== folder) throw new Error(READ_DENIED);
    children.sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name));
    for (const child of children) {
      if (++scanned > 1200 || entries.length === maxResults) { truncated = true; break; }
      const absolute = join(folder, child.name);
      const path = displayPath(root, absolute);
      const kind = child.isSymbolicLink() ? "link" : child.isDirectory() ? "directory" : child.isFile() ? "file" : null;
      if (!kind) continue;
      if (!search) { entries.push({ path, name: child.name, kind }); continue; }
      let ignored = false;
      for (const { folder: base, matcher } of rules) {
        const key = displayPath(base, absolute);
        const status = matcher.test(kind === "directory" ? `${key}/` : key);
        if (status.ignored || status.unignored) ignored = status.ignored;
      }
      if (ignored) continue;
      if (kind === "directory" && ![".git", "node_modules"].includes(child.name)) pending.push({ folder: absolute, rules });
      if (kind !== "file") continue;
      if (search.mode === "name") {
        const anchor = pattern.includes("/") ? displayPath(parent.candidate, absolute) : basename(path);
        if (glob ? glob.match(anchor) : path.toLowerCase().includes(needle)) {
          entries.push({ path, name: child.name, kind });
        }
      } else {
        const file = await openWorkspaceFile(root, path).catch(() => undefined);
        if (!file?.text) continue;
        const matches: NonNullable<WorkspaceFileEntry["matches"]> = [];
        for (const [index, line] of file.text.split(/\r?\n/).entries()) {
          if (line.toLowerCase().includes(needle)) matches.push({ line: index + 1, text: line.slice(0, 240) });
          if (matches.length === 10) break;
        }
        if (matches.length) entries.push({ path, name: child.name, kind, size: file.size, matches });
      }
    }
  }
  return { directory, entries, truncated };
}
