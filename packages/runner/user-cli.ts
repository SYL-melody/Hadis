import { execFile } from "node:child_process";
import { randomUUID, createHash } from "node:crypto";
import { existsSync, lstatSync, realpathSync, readdirSync } from "node:fs";
import { copyFile, cp, mkdir, mkdtemp, readFile, rename, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative } from "node:path";
import { promisify } from "node:util";
import { readPrivateFile } from "../policy/private-files.js";
import { isWithin } from "../policy/workspace-read.js";
import { piCliRuntime, type PiCliHost } from "../pi-adapter/cli-runtime.js";

const run = promisify(execFile);
const pi = "@earendil-works/pi-coding-agent";
const signature = "#!/bin/sh\n# Hadis managed Pi user CLI v1\n";

function awaitingRepair(root: string) {
  const files = readdirSync(root);
  return files.length > 0 && files.every((name) => /^runtime-[a-zA-Z0-9]{6}$/.test(name));
}
export function cliTarget(parent: string, operation: "install" | "update" | "reinstall", protectedRoots: string[]) {
  if (process.platform !== "darwin" || realpathSync(parent) !== parent)
    throw new Error("Choose a local macOS CLI directory.");
  const info = lstatSync(parent, { bigint: true });
  const root = join(parent, "hadis-pi");
  if (!info.isDirectory() || protectedRoots.some((p) => p === root || isWithin(p, root) || isWithin(root, p)))
    throw new Error("Choose a folder outside the app and managed data.");
  const file = join(root, "pi");
  let current = "";
  if (existsSync(root)) {
    if (realpathSync(root) !== root || !lstatSync(root).isDirectory())
      throw new Error("Installation directory already exists. Choose Update or a new directory.");
    current = readPrivateFile(file, 8192)?.toString() ?? "";
    if (!current && operation === "install" && awaitingRepair(root))
      return { root, file, current, stamp: String(lstatSync(root).ino) };
    if (operation === "install" || !current.startsWith(signature))
      throw new Error("Refusing to replace an unmanaged CLI.");
  } else if (operation !== "install") throw new Error("Select the parent of an existing Hadis CLI.");
  const stamp = [
    info.dev,
    info.ino,
    existsSync(root) ? lstatSync(root).ino : 0,
    createHash("sha256").update(current).digest("hex"),
  ].join("/");
  return { root, file, stamp, current };
}

// Reproduce the installed, pinned dependency tree including nested versions, without running package scripts.
async function copyPackages(modules: string, destination: string) {
  const visited = new Set<string>();
  async function include(dir: string) {
    if (visited.has(dir)) return;
    visited.add(dir);
    if (!isWithin(modules, dir) || realpathSync(dir) !== dir) throw new Error("Unexpected package path.");
    const manifest = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
    await cp(dir, join(destination, relative(modules, dir)), {
      recursive: true,
      filter: (file) => basename(file) !== "node_modules",
    });
    for (const name of Object.keys({
      ...manifest.dependencies,
      ...manifest.optionalDependencies,
      ...manifest.peerDependencies,
    })) {
      let base = dir;
      while (isWithin(modules, base) && !existsSync(join(base, "node_modules", name, "package.json")))
        base = dirname(base);
      const dep = base === modules ? join(modules, name) : join(base, "node_modules", name);
      if (existsSync(join(dep, "package.json"))) await include(dep);
      else if (manifest.dependencies?.[name] && !manifest.optionalDependencies?.[name])
        throw new Error("Incomplete bundled Pi dependencies.");
    }
  }
  await include(join(modules, pi));
}

export async function installCli(
  host: PiCliHost,
  target: ReturnType<typeof cliTarget>,
  latest: boolean,
  force: boolean,
  signal: AbortSignal,
  check: () => void,
) {
  const runtime = piCliRuntime(host);
  const node = host.resourcesDirectory ? runtime.node : process.env.npm_node_execpath;
  const npm = host.resourcesDirectory
    ? join(host.resourcesDirectory, "node/lib/node_modules/npm/bin/npm-cli.js")
    : process.env.npm_execpath;
  if (!node || !npm || !existsSync(node) || !existsSync(npm))
    throw new Error("Start the development app through the locked npm toolchain.");
  const root = target.root;
  check();
  if (!target.current && !existsSync(root)) await mkdir(root, { mode: 0o700 });
  const rootInode = lstatSync(root).ino;
  const release = await mkdtemp(join(root, "runtime-"));
  const bin = join(release, "bin");
  const modules = join(release, "node_modules");
  const cli = join(modules, pi, "dist/bundle/cli.js");
  await mkdir(bin);
  const installedNode = join(bin, "node");
  await copyFile(node, installedNode);
  const env = {
    HOME: release,
    PATH: bin + ":/usr/bin:/bin",
    PI_OFFLINE: "1",
    npm_config_userconfig: "/dev/null",
    npm_config_cache: join(release, ".cache"),
  };
  const opts = { cwd: release, signal, env, timeout: 120000, maxBuffer: 1024 * 1024 };
  const npmArgs = ["--ignore-scripts", "--no-fund", "--no-audit", "--prefix", release, ...(force ? ["--force"] : [])];
  try {
    if (latest) {
      await run(
        installedNode,
        [npm, "install", ...npmArgs, "--registry=https://registry.npmjs.org/", pi + "@latest"],
        opts,
      );
    } else {
      await copyPackages(join(dirname(runtime.cli), "../../../.."), modules);
      await writeFile(
        join(release, "package.json"),
        JSON.stringify({ private: true, dependencies: { [pi]: "1.8.0" } }),
        { flag: "wx" },
      );
      await run(installedNode, [npm, "rebuild", ...npmArgs, "--offline", pi], opts);
    }
    const version = (await run(installedNode, [cli, "--version"], opts)).stdout.trim();
    if (!/^\d+\.\d+\.\d+$/.test(version) || (!latest && version !== "1.8.0")) throw new Error("Invalid Pi version.");
    const next = join(root, ".launcher-" + randomUUID());
    const launcher =
      signature +
      'base="$(cd -P -- "$(dirname -- "$0")" && pwd)/' +
      basename(release) +
      '"\n' +
      'export PATH="$base/bin:$PATH"\nexport npm_config_prefix="$base"\nexec "$base/bin/node" "$base/node_modules/' +
      pi +
      '/dist/bundle/cli.js" "$@"\n';
    await writeFile(next, launcher, { mode: 0o700, flag: "wx" });
    signal.throwIfAborted();
    check();
    if (
      realpathSync(root) !== root ||
      lstatSync(root).ino !== rootInode ||
      (readPrivateFile(target.file, 8192)?.toString() ?? "") !== target.current
    )
      throw new Error("CLI destination changed.");
    await rename(next, target.file);
    return { version, path: target.file };
  } catch {
    throw new Error("User CLI installation interrupted. No new launcher was activated.");
  }
}
