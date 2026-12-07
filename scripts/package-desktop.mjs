import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { chmod, copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import { Arch, build, Platform } from "electron-builder";

const run = promisify(execFile);
const root = resolve(import.meta.dirname, "..");
const { arch, platform } = process;
const lock = JSON.parse(await readFile(join(root, "pi-upstream.lock.json"), "utf8"));
const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const { electron, standaloneNode, minimumOs } = lock.toolchain;
const archive = standaloneNode.archives[`${platform}-${arch}`];
const mac = platform === "darwin";
const windows = platform === "win32" && arch === "x64";
if (process.argv[2] !== platform || !archive || (!mac && !windows)) {
  throw new Error("Build the test package with a matching macOS or Windows x64 toolchain.");
}
if (process.versions.node !== standaloneNode.version || manifest.devDependencies.electron !== electron.version) {
  throw new Error("Use the locked Hadis toolchain.");
}

async function sha256(path) {
  const hash = createHash("sha256");
  for await (const bytes of createReadStream(path)) hash.update(bytes);
  return hash.digest("hex");
}

const stage = process.env.HADIS_PACKAGE_STAGE ?? (mac ? "m0-5" : "m1");
if (stage !== "m1" && !(mac && ["m0-5", "m2"].includes(stage))) throw new Error("The requested package stage is unavailable.");
const staging = await mkdtemp(join(tmpdir(), "hadis-runtime-"));
const output = join(root, "release", stage, stage === "m0-5" ? arch : `${platform}-${arch}`);
try {
  let nodeArchive = process.env.HADIS_NODE_ARCHIVE;
  if (!nodeArchive) {
    nodeArchive = join(staging, archive.file);
    const url = `https://nodejs.org/dist/v${standaloneNode.version}/${archive.file}`;
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(90_000) });
    if (!response.ok || !response.body) throw new Error(`Node archive download failed (${response.status}).`);
    await pipeline(response.body, createWriteStream(nodeArchive, { flags: "wx" }));
  }
  if (await sha256(nodeArchive) !== archive.sha256) throw new Error(`Node archive SHA-256 mismatch for ${arch}.`);
  const nodeDirectory = join(staging, "node");
  await mkdir(nodeDirectory);
  const tar = mac ? "/usr/bin/tar" : join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe");
  await run(tar, ["-xf", nodeArchive, "-C", nodeDirectory, "--strip-components", "1"]);

  const licenses = join(staging, "third-party");
  await mkdir(licenses);
  await copyFile(join(root, "packages/config/schemas/LICENSE"), join(licenses, "Pi-LICENSE"));
  const { stdout: head } = await run("git", ["rev-parse", "HEAD"], { cwd: root });
  const { stdout: dirty } = await run("git", ["status", "--porcelain"], { cwd: root });
  const buildInfo = join(staging, "hadis-build.json");
  await writeFile(buildInfo, `${JSON.stringify({
    sourceCommit: head.trim(), dirty: Boolean(dirty.trim()), platform, arch, stage, pi: lock.version,
    node: standaloneNode.version, npm: lock.toolchain.npm, electron: electron.version, electronModules: electron.modules,
    nodeArchiveSha256: archive.sha256,
  }, null, 2)}\n`);

  // A dev install may have skipped node-pty's postinstall. Its macOS helper is executable in the app bundle.
  if (mac) {
    await chmod(join(root, "node_modules", "node-pty", "prebuilds", `${platform}-${arch}`, "spawn-helper"), 0o755)
      .catch((error) => { if (error.code !== "ENOENT") throw error; });
  }
  // Test artifacts use local ad-hoc signatures and never look up a release identity.
  process.env.CSC_IDENTITY_AUTO_DISCOVERY = "false";
  const targets = mac
    ? Platform.MAC.createTarget(["dmg", "zip"], arch === "arm64" ? Arch.arm64 : Arch.x64)
    : Platform.WINDOWS.createTarget(["nsis", "zip"], Arch.x64);
  await build({
    projectDir: root,
    targets,
    publish: "never",
    config: {
      appId: mac ? "dev.hadis.desktop.m0test" : "dev.hadis.desktop.internal",
      productName: "Hadis",
      copyright: "Copyright © Hadis contributors",
      electronVersion: electron.version,
      electronDist: join(root, "node_modules", "electron", "dist"),
      asar: false,
      npmRebuild: true,
      buildDependenciesFromSource: true,
      nativeRebuilder: "sequential",
      directories: { output },
      files: ["dist/apps/desktop/**/*", "dist/packages/**/*", "package.json"],
      extraResources: [
        { from: nodeDirectory, to: "node", filter: ["**/*"] },
        { from: licenses, to: "third-party" },
        { from: buildInfo, to: "hadis-build.json" },
      ],
      mac: {
        category: "public.app-category.developer-tools",
        minimumSystemVersion: minimumOs.darwin,
        identity: "-",
        hardenedRuntime: false,
        notarize: false,
        artifactName: "Hadis-${version}-macos-${arch}.${ext}",
      },
      win: {
        signAndEditExecutable: false,
        artifactName: "Hadis-${version}-windows-${arch}.${ext}",
      },
      nsis: { oneClick: true, perMachine: false, runAfterFinish: false, createDesktopShortcut: false },
    },
  });
  const entries = await readdir(output);
  const stem = `Hadis-${manifest.version}-${mac ? "macos" : "windows"}-${arch}`;
  const files = [`${stem}.${mac ? "dmg" : "exe"}`, `${stem}.zip`];
  if (files.some((file) => !entries.includes(file))) throw new Error("The expected installer and ZIP were not produced.");
  const checksums = await Promise.all(files.map(async (file) => `${await sha256(join(output, file))}  ${file}\n`));
  await writeFile(join(output, "SHA256SUMS"), checksums.join(""));
  console.log(checksums.join("").trimEnd());
} finally {
  await rm(staging, { recursive: true, force: true });
}
