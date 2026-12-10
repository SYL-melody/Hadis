import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { isAbsolute, join } from "node:path";
import { promisify } from "node:util";
import { gunzipSync } from "node:zlib";
import { extract, list } from "tar";
import { z } from "zod";
import type { PackageOrigin } from "../contracts/resources.js";
import { packageBytesLimit, packageFileLimit, privateResourceName, resourceBytes, resourceHash, resourceTree } from "../policy/resource-files.js";

const run = promisify(execFile);
const semver = createRequire(import.meta.url)("semver") as { maxSatisfying(versions: string[], range: string): string | null };
const npmName = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;
const npmSpec = /^((?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*)(?:@([^@\s]{1,128}))?$/;
const gitHash = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
const sri = /^sha512-[A-Za-z0-9+/]{86}==$/;
const ignoredLocal = (file: string) => privateResourceName(file) || file.split("/").includes("node_modules");

const packageMeta = z.object({
  name: z.string().max(214).regex(npmName).optional(),
  version: z.string().max(128).optional(),
  scripts: z.record(z.string(), z.unknown()).optional(),
  dependencies: z.record(z.string(), z.string()).optional(),
  optionalDependencies: z.record(z.string(), z.string()).optional(),
  dist: z.object({ tarball: z.string(), integrity: z.string().regex(sri) }).optional(),
  os: z.array(z.string()).optional(),
  cpu: z.array(z.string()).optional(),
});

export async function readPackageMeta(root: string) {
  const manifest = await resourceBytes(root, join(root, "package.json"));
  return packageMeta.parse(JSON.parse(manifest.toString("utf8")));
}

type NpmPin = { name: string; version: string; url: string; integrity: string; children: NpmPin[] };
export type PackagePlan = {
  origin: PackageOrigin;
  source: string;
  name: string;
  version: string;
  integrity: string;
  scripts: string[];
  dependencies: string[];
  npm?: NpmPin;
  git?: { repository: string; local: boolean };
  local?: string;
};

export function packageRegistry(setting = process.env.HADIS_PACKAGE_REGISTRY) {
  if (!setting) return new URL("https://registry.npmjs.org/");
  const url = new URL(setting);
  if (!["http:", "https:"].includes(url.protocol) || !["127.0.0.1", "[::1]", "localhost"].includes(url.hostname) ||
      url.username || url.password || url.search || url.hash || url.pathname !== "/") throw new Error("The package fixture registry must use loopback.");
  return url;
}

async function downloadedBytes(url: URL, limit: number) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(20_000) });
  if (!response.ok || !response.body) throw new Error(`Package registry request returned HTTP ${response.status}.`);
  const chunks: Uint8Array[] = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.byteLength;
    if (length > limit) throw new Error("The package registry response exceeds the download limit.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, length);
}

function supported(entries: string[] | undefined, value: string) {
  return !entries || !entries.includes(`!${value}`) && (entries.every((entry) => entry.startsWith("!")) || entries.includes(value) || entries.includes("any"));
}

async function npmPackage(source: string, registry: URL): Promise<PackagePlan> {
  const parsed = npmSpec.exec(source.replace(/^npm:/, ""));
  if (!parsed) throw new Error("Enter an npm package name and optional version, range or tag.");
  const [, root, selector = "latest"] = parsed;
  const metadata = new Map<string, Promise<{ versions: Record<string, unknown>; tags: Record<string, string> }>>();
  const dependencyPins = new Set<string>();
  const scripts = new Set<string>();
  let nodes = 0;
  async function pin(name: string, range: string, parents: string[], optional = false): Promise<NpmPin | undefined> {
    if (!npmName.test(name) || range.length > 128 || parents.length > 12 || ++nodes > 96) throw new Error("Unsupported or oversized npm dependency graph.");
    let pending = metadata.get(name);
    if (!pending) {
      pending = downloadedBytes(new URL(encodeURIComponent(name), registry), 20 * 1024 * 1024).then((bytes) => {
        const data = z.object({ versions: z.record(z.string(), z.unknown()), "dist-tags": z.record(z.string(), z.string()).optional() })
          .parse(JSON.parse(bytes.toString("utf8")));
        return { versions: data.versions, tags: data["dist-tags"] ?? {} };
      });
      metadata.set(name, pending);
    }
    const { versions, tags } = await pending;
    const version = Object.hasOwn(tags, range) ? tags[range] : Object.hasOwn(versions, range) ? range : semver.maxSatisfying(Object.keys(versions), range);
    if (!version || !Object.hasOwn(versions, version)) throw new Error(`No registry version matches ${name}@${range}.`);
    const meta = packageMeta.parse(versions[version]);
    if (!supported(meta.os, process.platform) || !supported(meta.cpu, process.arch)) {
      if (optional) return undefined;
      throw new Error(`${name}@${version} does not support this platform.`);
    }
    if (!meta.dist || meta.name !== name || meta.version !== version) throw new Error("The registry did not provide a matching version with SHA-512 integrity.");
    const url = new URL(meta.dist.tarball, registry);
    if (url.origin !== registry.origin || url.username || url.password || url.search || url.hash) {
      throw new Error("The npm archive must come from the approved registry origin.");
    }
    const identity = `${name}@${version}`;
    if (parents.includes(identity)) return undefined;
    if (parents.length) dependencyPins.add(identity);
    for (const script of Object.keys(meta.scripts ?? {})) scripts.add(`${name}: ${script}`);
    const children: NpmPin[] = [];
    for (const [child, requirement] of Object.entries({ ...meta.dependencies, ...meta.optionalDependencies })) {
      const dependency = await pin(child, requirement, [...parents, identity], Object.hasOwn(meta.optionalDependencies ?? {}, child));
      if (dependency) children.push(dependency);
    }
    return { name, version, url: url.href, integrity: meta.dist.integrity, children };
  }
  const npm = await pin(root, selector, []);
  if (!npm) throw new Error("The npm package cannot be resolved for this platform.");
  return { origin: "npm", source: `npm:${source.replace(/^npm:/, "")}`, name: npm.name, version: npm.version,
    integrity: npm.integrity, scripts: [...scripts], dependencies: [...dependencyPins], npm };
}

export function gitSource(source: string) {
  const [address, ref = "HEAD", ...extra] = source.replace(/^git:/, "").split("#");
  const url = new URL(address);
  if (url.protocol !== "https:" || url.username || url.password || url.search || extra.length ||
      !(gitHash.test(ref) || /^(?:HEAD|refs\/(?:heads|tags)\/[A-Za-z0-9_./-]+)$/.test(ref)) || ref.includes("..")) {
    throw new Error("Use an HTTPS Git repository with an optional commit or full branch or tag ref after #.");
  }
  return { repository: url.href, ref };
}

async function git(args: string[], cwd: string, local: boolean) {
  const executable = process.platform === "win32" ? "C:\\Program Files\\Git\\cmd\\git.exe" : "/usr/bin/git";
  return run(executable, ["-c", "http.followRedirects=false", "-c", "credential.helper=", "-c", "init.templateDir=", ...args], {
    cwd, timeout: 45_000, maxBuffer: packageBytesLimit, encoding: "buffer",
    env: { ...process.platform === "win32" ? { SystemRoot: process.env.SystemRoot, WINDIR: process.env.WINDIR } : { PATH: "/usr/bin:/bin" },
      GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: join(cwd, ".hadis-empty-git-config"), GIT_TERMINAL_PROMPT: "0", GIT_ALLOW_PROTOCOL: local ? "file" : "https" },
  });
}

export async function resolvePackage(origin: PackageOrigin, source: string, staging: string, pickedDirectory = false, registry = packageRegistry()): Promise<PackagePlan> {
  if (origin === "npm") return npmPackage(source, registry);
  if (origin === "local") {
    if (!pickedDirectory || !isAbsolute(source)) throw new Error("Choose a local package directory.");
    const meta = await readPackageMeta(source);
    return { origin, source, name: meta.name ?? "local-package", version: meta.version ?? "local",
      integrity: await resourceTree(source, undefined, ignoredLocal), scripts: Object.keys(meta.scripts ?? {}),
      dependencies: Object.keys(meta.dependencies ?? {}), local: source };
  }
  const { repository, ref } = pickedDirectory ? { repository: source, ref: "HEAD" } : gitSource(source);
  let revision: string | undefined = ref;
  if (!gitHash.test(ref)) {
    const result = await git(["ls-remote", "--exit-code", "--", repository, ref, `${ref}^{}`], staging, pickedDirectory);
    const matches = result.stdout.toString("utf8").trim().split("\n").map((line) => line.trim().split(/\s+/));
    revision = (matches.find(([, name]) => name === `${ref}^{}`) ?? matches.find(([, name]) => name === ref))?.[0];
  }
  if (!revision || !gitHash.test(revision)) throw new Error("The Git ref could not be resolved to a commit.");
  return { origin, source, name: repository.replace(/\/$/, "").split("/").at(-1)?.replace(/\.git$/, "") ?? "git-package",
    version: revision, integrity: revision, scripts: [], dependencies: [], git: { repository, local: pickedDirectory } };
}

async function unpack(bytes: Buffer, destination: string, staging: string, strip: number, budget: { bytes: number; files: number }) {
  const archive = join(staging, "package.tar");
  const lengthLimit = packageBytesLimit + packageFileLimit * 1024;
  // Bound decompression before tar parses entries or metadata.
  const contents = bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes, { maxOutputLength: lengthLimit }) : bytes;
  if (contents.length > lengthLimit) throw new Error("The package archive exceeds the unpacked size limit.");
  await writeFile(archive, contents, { mode: 0o600 });
  const paths = new Set<string>();
  let invalid = false;
  await list({ file: archive, strict: true, onReadEntry(entry) {
    const path = entry.path.replace(/\/$/, "");
    const parts = path.split("/");
    const target = parts.slice(strip).join("/");
    const key = target.normalize("NFC").toLowerCase();
    budget.bytes += entry.size;
    budget.files += 1;
    if (parts.some((part) => !part || part === "." || part === ".." || /[\\:]/.test(part)) ||
        (strip && parts[0] !== "package") || (target && (paths.has(key) || privateResourceName(key))) ||
        !["File", "OldFile", "Directory"].includes(entry.type) || budget.bytes > packageBytesLimit || budget.files > packageFileLimit) invalid = true;
    paths.add(key);
  } });
  if (invalid) throw new Error("The package archive exceeds limits or contains unsafe paths or files.");
  await mkdir(destination, { recursive: true, mode: 0o700 });
  await extract({ file: archive, cwd: destination, strip, strict: true, noChmod: true, preserveOwner: false });
}

export async function stagePackage(plan: PackagePlan, destination: string, staging: string) {
  const temporary = await mkdtemp(join(staging, "pkg-"));
  const budget = { bytes: 0, files: 0 };
  async function extractNpm(pin: NpmPin, directory: string) {
    const bytes = await downloadedBytes(new URL(pin.url), packageBytesLimit);
    if (`sha512-${createHash("sha512").update(bytes).digest("base64")}` !== pin.integrity) throw new Error("The npm archive integrity changed.");
    await unpack(bytes, directory, temporary, 1, budget);
    const meta = await readPackageMeta(directory);
    if (meta.name !== pin.name || meta.version !== pin.version) throw new Error("The downloaded manifest differs from the reviewed version.");
    for (const child of pin.children) await extractNpm(child, join(directory, "node_modules", child.name));
  }
  try {
    if (plan.npm) await extractNpm(plan.npm, destination);
    else if (plan.git) {
      const repo = join(temporary, "repo");
      await mkdir(repo);
      await git(["init", "--bare", "."], repo, plan.git.local);
      await git(["fetch", "--no-tags", "--depth=1", "--", plan.git.repository, plan.integrity], repo, plan.git.local);
      const actual = await git(["rev-parse", "FETCH_HEAD^{commit}"], repo, plan.git.local);
      if (actual.stdout.toString().trim() !== plan.integrity) throw new Error("The downloaded Git commit changed.");
      const archive = await git(["archive", "--format=tar", plan.integrity], repo, plan.git.local);
      await unpack(archive.stdout, destination, temporary, 0, budget);
    } else if (plan.local) {
      await mkdir(destination, { mode: 0o700 });
      const revision = await resourceTree(plan.local, destination, ignoredLocal);
      if (revision !== plan.integrity) throw new Error("The local source changed. Review the current content before staging it.");
    }
    const meta = await readPackageMeta(destination);
    if (plan.local && ((meta.name ?? "local-package") !== plan.name || (meta.version ?? "local") !== plan.version)) {
      throw new Error("The local manifest differs from the reviewed version.");
    }
    const diagnostics = plan.npm || !Object.keys(meta.dependencies ?? {}).length ? [] : [
      "This source declares npm dependencies. Use an npm release with reviewed dependencies or include the required files in the package.",
    ];
    if (Object.keys(meta.scripts ?? {}).length) diagnostics.push("Lifecycle scripts are retained in the manifest and require a separate native installation outside this flow.");
    const digest = await resourceTree(destination);
    return { name: meta.name ?? plan.name, diagnostics, revision: resourceHash(JSON.stringify([plan.source, plan.integrity, digest])), digest };
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}
