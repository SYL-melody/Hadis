import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { release } from "node:os";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { startFakeProvider } from "../support/fake-provider.js";
import { createFixture } from "../support/pa11.js";
import { verifyInstalledWorkbench } from "./installed-workbench.js";
import { installedRuntime, verifyInstalledAssets, verifyInstalledCli } from "./pi-cli.js";

const run = promisify(execFile);

async function artifact(path: string, sums: string[]) {
  const hash = createHash("sha256");
  for await (const bytes of createReadStream(path)) hash.update(bytes);
  const sha256 = hash.digest("hex");
  assert.ok(sums.includes(`${sha256}  ${basename(path)}`), "The artifact must match the build checksums.");
  return { file: basename(path), sha256 };
}

test("P-A01 install the Windows x64 NSIS candidate with no Node on PATH", { timeout: 240_000 }, async () => {
  assert.deepEqual([process.platform, process.arch], ["win32", "x64"]);
  const { version } = JSON.parse(await readFile("package.json", "utf8"));
  const stem = `Hadis-${version}-windows-x64`;
  const setup = await realpath(process.env.HADIS_WINDOWS_INSTALLER ?? `release/m1/win32-x64/${stem}.exe`);
  const sums = (await readFile(join(dirname(setup), "SHA256SUMS"), "utf8")).split(/\r?\n/);
  const installers = await Promise.all([artifact(setup, sums), artifact(join(dirname(setup), `${stem}.zip`), sums)]);
  const fixture = await createFixture();
  const installed = join(fixture.directory, "installed");
  const systemRoot = process.env.SystemRoot ?? "C:\\Windows";
  const system32 = join(systemRoot, "System32");
  const temp = join(fixture.directory, "tmp");
  const profile = join(fixture.directory, "profile");
  const roaming = join(profile, "Roaming");
  const local = join(profile, "Local");
  const env = { SystemRoot: systemRoot, WINDIR: systemRoot, ComSpec: join(system32, "cmd.exe"),
    PATH: [system32, systemRoot].join(";"), USERPROFILE: profile, APPDATA: roaming, LOCALAPPDATA: local,
    TEMP: temp, TMP: temp, HADIS_DATA_DIR: fixture.appData };
  let provider: Awaited<ReturnType<typeof startFakeProvider>> | undefined;
  try {
    await Promise.all([installed, temp, roaming, local].map((directory) => mkdir(directory, { recursive: true })));
    for (const executable of ["node.exe", "npm.cmd"]) {
      await assert.rejects(run(join(system32, "where.exe"), [executable], { cwd: fixture.workspace, env }), { code: 1 });
    }
    await run(setup, ["/S", `/D=${installed}`], { windowsVerbatimArguments: true, timeout: 70_000 });
    const executable = join(installed, "Hadis.exe");
    const resources = join(installed, "resources");
    const build = JSON.parse(await readFile(join(resources, "hadis-build.json"), "utf8"));
    assert.deepEqual([build.platform, build.arch, build.stage], ["win32", "x64", "m1"]);
    const runtime = installedRuntime(resources, env);
    const embeddedNode = await run(runtime.node, ["-p", "JSON.stringify([process.version,process.arch])"], { env, timeout: 15_000 });
    assert.deepEqual(JSON.parse(embeddedNode.stdout), [`v${build.node}`, "x64"]);
    const embeddedNpm = await run(runtime.node, [join(resources, "node", "node_modules", "npm", "bin", "npm-cli.js"), "--version"], { env });
    assert.equal(embeddedNpm.stdout.trim(), build.npm);
    const pi = await run(runtime.node, [runtime.cli, "--version"], { env });
    assert.equal(pi.stdout.trim(), build.pi);
    provider = await startFakeProvider();
    const cli = await verifyInstalledCli(runtime, provider, fixture.workspace, fixture.directory);
    const assets = await verifyInstalledAssets(runtime);
    const pty = await run(executable, ["-e", `
      const assert = require("node:assert/strict");
      const pty = require("node-pty").spawn(process.env.ComSpec, ["/d", "/c", "echo HADIS_INSTALLED_PTY"], {
        cwd: process.cwd(), cols: 80, rows: 24, env: process.env,
      });
      let output = "";
      pty.onData(text => { output += text; });
      pty.onExit(({ exitCode }) => {
        assert.equal(exitCode, 0);
        assert.match(output, /HADIS_INSTALLED_PTY/);
        console.log(JSON.stringify({ arch: process.arch, modules: process.versions.modules, exitCode }));
      });
    `], { cwd: runtime.appDirectory, env: { ...env, ELECTRON_RUN_AS_NODE: "1" }, timeout: 30_000 });
    const native = JSON.parse(pty.stdout);
    assert.deepEqual(native, { arch: "x64", modules: build.electronModules, exitCode: 0 });
    const desktop = await verifyInstalledWorkbench(executable, env, fixture, provider);
    const directory = join("test-results", "m1", "win32-x64");
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, "installed-smoke.json"), JSON.stringify({
      result: "passed", os: release(), build, installers, installation: { method: "per-user NSIS", path: env.PATH,
        nodeOrNpmOnPath: false, freshHadisData: true }, cli, assets, native, desktop,
    }, null, 2));
  } finally {
    try {
      const uninstaller = (await readdir(installed).catch(() => [])).find((file) => /^uninstall .*\.exe$/i.test(file));
      if (uninstaller) await run(join(installed, uninstaller), ["/S"], { timeout: 45_000 });
    } finally {
      try { await provider?.close(); }
      finally { await fixture.close(); }
    }
  }
});
