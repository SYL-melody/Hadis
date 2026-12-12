import { lstat, readdir, realpath, rm } from "node:fs/promises";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { DefaultPackageManager, loadSkills, SettingsManager } from "@earendil-works/pi-coding-agent";
import { minimatch } from "minimatch";
import { z } from "zod";
import type { WorkspaceGrant } from "../contracts/desktop.js";
import { packageFilters, packageOrigin, resourceDigest, resourceScope,
  type ResourceItem, type ResourceKind, type ResourcePackage } from "../contracts/resources.js";
import { privateDirectory, readPrivateFile, writePrivateFile } from "../policy/private-files.js";
import { missingResource, privateResourceName, resourceBytes, resourceFiles, resourceHash, resourceTree } from "../policy/resource-files.js";
import { isWithin } from "../policy/workspace-read.js";
import { inspectPiTheme } from "./appearance.js";

const sdk = import.meta.resolve("@earendil-works/pi-coding-agent");
const { parseFrontmatter } = await import(new URL("utils/frontmatter.js", sdk).href) as {
  parseFrontmatter(text: string): { frontmatter: Record<string, unknown>; body: string };
};
type PromptLoader = typeof import("@earendil-works/pi-coding-agent").DefaultResourceLoader;
type Prompt = ReturnType<InstanceType<PromptLoader>["getPrompts"]>["prompts"][number];
const { loadPromptTemplates } = await import(new URL("core/prompt-templates.js", sdk).href) as {
  loadPromptTemplates(options: { cwd: string; agentDir: string; promptPaths: string[]; includeDefaults: boolean }): { templates: Prompt[] };
};

const savedRevision = z.strictObject({
  snapshot: z.uuid(), digest: resourceDigest, revision: resourceDigest,
  version: z.string().max(128), diagnostics: z.array(z.string()).max(24),
});
const savedPackage = z.strictObject({
  id: z.uuid(), owner: z.string(), scope: resourceScope, origin: packageOrigin, source: z.string().max(2048),
  name: z.string().max(214), pickedDirectory: z.boolean(),
  active: savedRevision.optional(), staged: savedRevision.optional(),
  filters: packageFilters, changes: z.array(z.string()).max(24),
});
const stateSchema = z.strictObject({
  revision: z.int().nonnegative(),
  packages: z.array(savedPackage).max(96),
  approved: z.record(resourceDigest, z.strictObject({
    revision: resourceDigest, snapshot: z.uuid(), file: z.string(), digest: resourceDigest,
  })),
  toggles: z.record(resourceDigest, z.strictObject({ revision: resourceDigest, enabled: z.boolean() })),
});
export type ResourceState = z.infer<typeof stateSchema>;
export type SavedPackage = z.infer<typeof savedPackage>;
export type SavedResourceRevision = z.infer<typeof savedRevision>;
const kinds: ResourceKind[] = ["skills", "prompts", "extensions", "themes"];
const emptyState = (): ResourceState => ({ revision: 0, packages: [], approved: {}, toggles: {} });
const statePath = (data: string) => join(data, "resources.json");
export const resourceOwner = (grant: WorkspaceGrant) => resourceHash(JSON.stringify([grant.root, grant.identity]));
export const resourceStorage = (data: string) => privateDirectory(join(data, "resource-snapshots"));
export const snapshotRoot = (data: string, id: string) => join(resourceStorage(data), z.uuid().parse(id));

export function readResourceState(data: string) {
  const file = readPrivateFile(statePath(data), 2 * 1024 * 1024);
  return file ? stateSchema.parse(JSON.parse(file.toString("utf8"))) : emptyState();
}

export function commitResourceState(data: string, state: ResourceState) {
  if (readResourceState(data).revision !== state.revision) throw new Error("The resource inventory changed. Review the current version.");
  const next = stateSchema.parse({ ...state, revision: state.revision + 1 });
  writePrivateFile(statePath(data), Buffer.from(JSON.stringify(next)), "replace");
  return next.revision;
}

export async function clearUnreferencedResources(data: string) {
  const { approved, packages } = readResourceState(data);
  const referenced = new Set(Object.values(approved).map(({ snapshot }) => snapshot));
  for (const { active, staged } of packages) {
    if (active) referenced.add(active.snapshot);
    if (staged) referenced.add(staged.snapshot);
  }
  const root = resourceStorage(data);
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (entry.isDirectory() && z.uuid().safeParse(entry.name).success && !referenced.has(entry.name)) {
      await rm(join(root, entry.name), { recursive: true, force: true });
    }
  }
}

export function packagesInScope(state: ResourceState, grant: WorkspaceGrant) {
  return state.packages.filter((entry) => entry.scope === "user" || grant.readFiles && entry.owner === resourceOwner(grant));
}

export function packageIdentity({ name, origin, source, pickedDirectory }: Pick<SavedPackage, "name" | "origin" | "source" | "pickedDirectory">) {
  if (origin === "npm") return `npm:${name}`;
  if (origin === "git" && !pickedDirectory) {
    const repository = source.replace(/^git:/, "").split("#")[0].replace(/\/$/, "").replace(/\.git$/, "");
    return `git:${repository}`;
  }
  return `${origin}:${source}`;
}

export function packageView(entry: SavedPackage): ResourcePackage {
  const { id, name, origin, source, scope, active, staged, filters, changes } = entry;
  return { id, name, origin, source, scope, active: active?.version,
    staged: staged && { version: staged.version, revision: staged.revision },
    diagnostics: staged?.diagnostics ?? active?.diagnostics ?? [], filters, changes };
}

export interface ResourceCandidate {
  view: ResourceItem;
  root: string;
  path: string;
  content: Buffer;
  runnable?: { directory: string; path: string; digest: string };
  reviewable: boolean;
  wholeDirectory: boolean;
}

export function packagePattern(pattern: string) {
  const path = pattern.replace(/^[!+-]/, "");
  if (!path || path.startsWith("/") || /[\\:\r\n]/.test(path) || path.includes("\0") || path.split("/").includes("..")) {
    throw new Error("Resource filters must stay in the package directory.");
  }
  return pattern;
}

async function packageResources(data: string, root: string, filters: SavedPackage["filters"]) {
  const bytes = await resourceBytes(root, join(root, "package.json"));
  const manifest = z.object({ pi: z.object({
    extensions: z.array(z.string()).optional(), skills: z.array(z.string()).optional(),
    prompts: z.array(z.string()).optional(), themes: z.array(z.string()).optional(), changelogPath: z.string().optional(),
  }).optional() }).parse(JSON.parse(bytes.toString("utf8")));
  for (const kind of kinds) {
    for (const pattern of [...(filters[kind] ?? []), ...(manifest.pi?.[kind] ?? [])]) packagePattern(pattern);
  }
  if (manifest.pi?.changelogPath) packagePattern(manifest.pi.changelogPath);
  // Pi sees this staged directory as a local source. No external source is passed to its package manager.
  const empty = privateDirectory(join(data, "resource-discovery"));
  const resolvePackage = (entry: string | { source: string } & SavedPackage["filters"]) =>
    new DefaultPackageManager({ cwd: empty, agentDir: empty, settingsManager: SettingsManager.inMemory({ packages: [entry] }) })
      .resolve(async () => "error");
  const defaults = await resolvePackage(root);
  if (filters.autoload && Object.keys(filters).length === 1) return defaults;
  const filtered = await resolvePackage({ source: root, ...filters });
  // Pi's autoload=false delta may omit disabled entries. Preserve them in the inventory for review.
  for (const kind of kinds) {
    const paths = new Set(filtered[kind].map(({ path }) => path));
    filtered[kind].push(...defaults[kind].filter(({ path }) => !paths.has(path)).map((entry) => ({ ...entry, enabled: false })));
  }
  return filtered;
}

function details(kind: ResourceKind, path: string, text: string) {
  let name = basename(path, extname(path));
  let diagnostic: string | undefined;
  if (kind === "skills") {
    const { frontmatter } = parseFrontmatter(text);
    name = typeof frontmatter.name === "string" && frontmatter.name ? frontmatter.name : basename(dirname(path));
    if (typeof frontmatter.description !== "string" || !frontmatter.description.trim()) diagnostic = "A skill needs a description.";
  }
  if (kind === "extensions" && name === "index") name = basename(dirname(path));
  if (kind === "themes") {
    const theme = inspectPiTheme(text, true);
    if (typeof theme.raw?.name === "string") name = theme.raw.name;
    diagnostic = theme.errors[0];
  }
  if (kind === "prompts") parseFrontmatter(text);
  const command = /^[\w.-]{1,96}$/.test(name)
    ? kind === "skills" ? `/skill:${name}` : kind === "prompts" ? `/${name}` : undefined : undefined;
  return { name: name.slice(0, 140), diagnostic, command };
}

async function candidate(data: string, state: ResourceState, origin: {
  root: string; path: string; kind: ResourceKind; scope: "project" | "user"; priority: number; owner: string;
  allowedBySettings?: boolean;
  bundle?: { pkg: SavedPackage; version: SavedResourceRevision; status: "staged" | "active" | "shadowed"; selected: boolean };
}): Promise<ResourceCandidate> {
  const { root, path, kind, scope, priority, owner, bundle } = origin;
  const label = bundle ? `${bundle.pkg.source} · ${bundle.version.version} · ${relative(root, path)}` : path;
  const id = resourceHash(JSON.stringify([owner, kind, path, bundle?.pkg.id]));
  let content: Buffer = Buffer.alloc(0);
  let revision = resourceHash("");
  let metadata: ReturnType<typeof details>;
  let runnable: ResourceCandidate["runnable"];
  const wholeDirectory = !bundle && (kind === "extensions" && basename(path, extname(path)) === "index" ||
    kind === "skills" && basename(path) === "SKILL.md");
  try {
    content = await resourceBytes(root, path);
    metadata = details(kind, path, content.toString("utf8"));
    // Directory entries may import adjacent modules. Their approval binds the complete tree.
    const tree = wholeDirectory ? await resourceTree(dirname(path), undefined, privateResourceName) : undefined;
    revision = bundle?.version.revision ?? (tree ? resourceHash(JSON.stringify([path, tree])) : resourceHash(content));
    const approved = state.approved[id];
    if (bundle) {
      runnable = { directory: root, path, digest: bundle.version.digest };
    } else if (approved?.revision === revision) {
      const directory = snapshotRoot(data, approved.snapshot);
      const frozen = join(directory, approved.file);
      if (isWithin(directory, frozen)) runnable = { directory, path: frozen, digest: approved.digest };
    }
  } catch (error) {
    metadata = { name: basename(path), diagnostic: error instanceof Error ? error.message.slice(0, 300) : "The resource could not be read.", command: undefined };
  }
  const selected = bundle ? bundle.selected : origin.allowedBySettings !== false;
  const reviewable = !metadata.diagnostic && selected && (!bundle || bundle.status === "active");
  const permitted = reviewable && Boolean(runnable);
  const preference = state.toggles[id];
  const enabled = permitted && !(preference?.revision === revision && !preference.enabled);
  const diagnostic = metadata.diagnostic ?? (bundle?.status === "staged" ? "Staged. Approve activation to use this resource."
    : bundle?.status === "shadowed" ? "The project package takes precedence."
    : !selected ? "Excluded by the current resource settings." : !runnable ? "Review this resource revision before enabling it." : undefined);
  return { root, path, content, runnable, wholeDirectory, reviewable,
    view: { id, revision, kind, name: metadata.name, scope, origin: label, priority, enabled,
      compatibility: kind === "extensions" ? "compatibility" : "static", reviewable, diagnostic, command: metadata.command, packageId: bundle?.pkg.id } };
}

async function checkedDirectory(path: string) {
  try { return (await lstat(path)).isDirectory() && await realpath(path) === path; }
  catch (error) { if (missingResource(error)) return false; throw error; }
}

function inferredKind(file: string, kind: ResourceKind) {
  const pieces = file.split(sep);
  if (kind === "skills") return basename(file) === "SKILL.md" || pieces.length === 1 && extname(file) === ".md";
  if (kind === "extensions") return /\.[cm]?[jt]s$/.test(file) && (pieces.length === 1 || pieces.length === 2 && /^index\./.test(pieces[1]));
  return pieces.length === 1 && extname(file) === (kind === "themes" ? ".json" : ".md");
}

const omitDiscovery = (name: string) => name.split("/").some((part) => part.startsWith(".") || part === "node_modules");
const settingPaths = z.array(z.string().min(1).max(1024)).max(128).optional().catch(undefined);
const discoverySettings = z.object({ skills: settingPaths, prompts: settingPaths, extensions: settingPaths, themes: settingPaths });

async function resourceSettings(root: string) {
  try {
    const raw = await resourceBytes(root, join(root, "settings.json"));
    const result = discoverySettings.safeParse(JSON.parse(raw.toString("utf8")));
    return result.success ? result.data : {};
  } catch {
    return {}; // The protected Pi settings editor reports malformed or unreadable settings.
  }
}

function settingsAllow(path: string, base: string, entries: string[]) {
  const names = (file: string) => [file, relative(base, file)].map((name) => name.split(sep).join("/"));
  const [absolute, local] = names(path);
  const exact = basename(path) === "SKILL.md" ? [absolute, local, ...names(dirname(path))] : [absolute, local];
  const pattern = (entry: string) => entry.slice(1).replace(/^\.\//, "").replace(/\/$/, "");
  const forced = (prefix: string) => entries.some((entry) => entry.startsWith(prefix) && exact.includes(pattern(entry)));
  return !forced("-") && (forced("+") || !entries.some((entry) => entry.startsWith("!") &&
    [absolute, local].some((name) => minimatch(name, pattern(entry), { nonegate: true, nocomment: true, matchBase: true }))));
}

async function configuredFiles(boundary: string, base: string, kind: ResourceKind, entries: string[]) {
  const files = new Set<string>();
  for (const entry of entries) {
    if (/^[!+-]|[*?\r\n]/.test(entry) || entry.includes("\0")) continue;
    const path = resolve(base, entry);
    if (path === boundary || !isWithin(boundary, path) || privateResourceName(relative(boundary, path).split(sep).join("/"))) continue;
    try {
      const info = await lstat(path);
      if (await realpath(path) !== path) continue;
      if (info.isDirectory()) {
        for (const file of await resourceFiles(path, omitDiscovery, false)) if (inferredKind(relative(path, file), kind)) files.add(file);
      } else if (info.isFile() && inferredKind(basename(path), kind)) files.add(path);
    } catch (error) {
      if (!missingResource(error)) throw error;
    }
  }
  return files;
}

export async function discoverResources(data: string, grant: WorkspaceGrant, state = readResourceState(data)) {
  const items: ResourceCandidate[] = [];
  const packages = packagesInScope(state, grant).toSorted((left, right) => Number(right.scope === "project") - Number(left.scope === "project"));
  const activePackageNames = new Map<string, SavedPackage>();
  const issues = new Map<string, string>();
  for (const pkg of packages) {
    const identity = packageIdentity(pkg);
    const previous = activePackageNames.get(identity);
    if (pkg.active && !previous) activePackageNames.set(identity, pkg);
    for (const version of [pkg.active, pkg.staged]) {
      if (!version) continue;
      const root = snapshotRoot(data, version.snapshot);
      const status = version !== pkg.active ? "staged" : previous?.scope === "project" && pkg.scope === "user" && previous.filters.autoload
        ? "shadowed" : "active";
      try {
        if (await resourceTree(root) !== version.digest) throw new Error("The staged package content has changed.");
        const results = await packageResources(data, root, pkg.filters);
        for (const kind of kinds) {
          for (const entry of results[kind]) {
            if (!isWithin(root, entry.path)) continue;
            items.push(await candidate(data, state, { root, path: entry.path, kind, scope: pkg.scope, priority: 40, owner: pkg.owner,
              bundle: { pkg, version, status, selected: entry.enabled } }));
          }
        }
      } catch (error) {
        issues.set(pkg.id, error instanceof Error ? error.message.slice(0, 300) : "Invalid staged package.");
      }
    }
  }
  const profile = join(data, "pi-agent");
  const bases = [{ scope: "user" as const, root: profile, config: profile, priority: 20, owner: "user" }];
  const project = { scope: "project" as const, root: grant.root, config: join(grant.root, ".pi"), priority: 0, owner: resourceOwner(grant) };
  for (const base of grant.readFiles ? [project, ...bases] : bases) {
    const settings = await resourceSettings(base.config);
    for (const kind of kinds) {
      const entries = settings[kind] ?? [];
      const explicit = await configuredFiles(base.root, base.config, kind, entries);
      for (const path of explicit) {
        items.push(await candidate(data, state, { ...base, path, kind, allowedBySettings: settingsAllow(path, base.config, entries) }));
      }
      const directories = [base.config];
      if (base.scope === "project" && kind === "skills") directories.push(join(grant.root, ".agents"));
      for (const directory of directories) {
        const root = join(directory, kind);
        if (!await checkedDirectory(root)) continue;
        for (const path of await resourceFiles(root, omitDiscovery, false)) {
          if (!explicit.has(path) && inferredKind(relative(root, path), kind)) {
            items.push(await candidate(data, state, { ...base, root, path, kind, priority: base.priority + 10,
              allowedBySettings: settingsAllow(path, directory, entries) }));
          }
        }
      }
    }
  }
  items.sort((left, right) => left.view.priority - right.view.priority);
  const winners = new Map<string, string>();
  for (const item of items) {
    const key = `${item.view.kind}/${item.view.name}`;
    const winner = winners.get(key);
    if (winner) item.view.shadowedBy = winner;
    else if (item.view.enabled) winners.set(key, item.view.id);
  }
  return { items, packages: packages.map((pkg) => {
    const view = packageView(pkg);
    const issue = issues.get(pkg.id);
    if (issue) view.diagnostics = [...view.diagnostics, issue];
    return view;
  }) };
}

export async function effectiveResources(data: string, grant: WorkspaceGrant) {
  const { items } = await discoverResources(data, grant);
  const skills: ReturnType<typeof loadSkills>["skills"] = [];
  const prompts: Prompt[] = [];
  const paths = new Map<string, string>();
  for (const { view, runnable } of items) {
    if (!view.enabled || view.shadowedBy || !runnable || (view.kind !== "skills" && view.kind !== "prompts")) continue;
    if (await resourceTree(runnable.directory) !== runnable.digest) throw new Error("An approved resource snapshot changed.");
    const config = { cwd: grant.root, agentDir: join(data, "pi-agent"), includeDefaults: false };
    if (view.kind === "skills") {
      const found = loadSkills({ ...config, skillPaths: [runnable.path] }).skills;
      skills.push(...found);
      for (const skill of found) {
        for (const file of await resourceFiles(skill.baseDir, privateResourceName)) paths.set(file, runnable.directory);
      }
    } else prompts.push(...loadPromptTemplates({ ...config, promptPaths: [runnable.path] }).templates);
  }
  return { skills, prompts, paths };
}
