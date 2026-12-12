import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, mkdir, readFile, realpath, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { _electron as electron, type ElectronApplication, expect } from "@playwright/test";
import { startFakeProvider } from "../support/fake-provider.js";
import { assertPersisted, createFixture } from "../support/pa11.js";
import { verifyInstalledWorkbench } from "./installed-workbench.js";
import { installedRuntime, verifyInstalledAssets, verifyInstalledCli } from "./pi-cli.js";

const run = promisify(execFile);

async function sha256(path: string) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}

function processExists(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ESRCH") return false;
    throw error;
  }
}

async function findPty(parent: number, runtime: ReturnType<typeof installedRuntime>) {
  const { stdout } = await run("/bin/ps", ["-axww", "-o", "pid=,ppid=,tty=,command="]);
  for (const line of stdout.split("\n")) {
    const match = line.match(/^\s*(\d+)\s+(\d+)\s+((?:tty)?s[0-9]+)\s+(.+)$/);
    if (!match || Number(match[2]) !== parent) continue;
    const pid = Number(match[1]);
    const tty = `/dev/${match[3].startsWith("tty") ? match[3] : `tty${match[3]}`}`;
    if (match[4].includes(runtime.cli)) return { pid, tty, matchedBy: "cli-argument" };
    // Pi can set its process title before the renderer has mounted the terminal.
    const files = await run("/usr/sbin/lsof", ["-nP", "-a", "-p", String(pid), "-d", "txt", "-Fn"])
      .then(({ stdout }) => stdout.split("\n"), (error: unknown): string[] => {
        if (error instanceof Error && "code" in error && error.code === 1) return [];
        throw error;
      });
    if (files.includes(`n${runtime.node}`)) return { pid, tty, matchedBy: "bundled-node-executable" };
  }
}

async function terminalSize(tty: string) {
  const { stdout } = await run("/bin/stty", ["-f", tty, "size"]);
  const [rows, cols] = stdout.trim().split(/\s+/).map(Number);
  assert.ok(rows > 0 && cols > 0);
  return { rows, cols };
}

async function verifyNativeHost() {
  const [machine, cpu] = await Promise.all([
    run("/usr/bin/uname", ["-m"]).then(({ stdout }) => stdout.trim()),
    run("/usr/sbin/sysctl", ["-n", "machdep.cpu.brand_string"]).then(({ stdout }) => stdout.trim()),
  ]);
  const translation = await run("/usr/sbin/sysctl", ["-n", "sysctl.proc_translated"])
    .then(({ stdout }) => stdout.trim(), (error: unknown) => {
      // Native Intel systems can lack the Rosetta sysctl.
      if (error instanceof Error && /unknown oid|no such file or directory/i.test(error.message)) return "0";
      throw error;
    });
  assert.equal(translation, "0", "Acceptance requires a native macOS runner.");
  assert.equal(machine, process.arch === "x64" ? "x86_64" : "arm64");
  if (process.arch === "x64") assert.match(cpu, /Intel/i, "The x64 installation requires an Intel host.");
  return { machine, cpu, translated: false };
}

async function verifyInstalledKeychain(executablePath: string, env: NodeJS.ProcessEnv, cwd: string) {
  // Keychain belongs to the logged-in OS account. Keep the empty application profile and system-only PATH.
  const app = await electron.launch({ executablePath, env: { ...env, HOME: homedir() }, cwd, timeout: 23_000 });
  try {
    return await app.evaluate(async ({ app, safeStorage }) => {
      await app.whenReady();
      const mock = app.commandLine.hasSwitch("use-mock-keychain") || app.commandLine.hasSwitch("password-store");
      const available = !mock && await safeStorage.isAsyncEncryptionAvailable();
      if (!available) return { mock, available, roundTrip: false, sealedBytes: 0 };
      try {
        const expected = "HADIS_M05_SYNTHETIC_KEYCHAIN_PROBE";
        const sealed = await safeStorage.encryptStringAsync(expected);
        const unsealed = await safeStorage.decryptStringAsync(sealed);
        return { mock, available, roundTrip: unsealed.result === expected, sealedBytes: sealed.length };
      } catch (cause) {
        return { mock, available, roundTrip: false, sealedBytes: 0, error: String(cause) };
      }
    });
  } finally {
    await app.close();
  }
}

test("Install and exercise the macOS DMG with no Node on PATH", {
  timeout: process.env.HADIS_REQUIRE_P14 === "true" ? 900_000 : process.env.HADIS_PACKAGE_STAGE === "m2" ? 480_000 : 220_000,
}, async () => {
  assert.equal(process.platform, "darwin", "Use a matching macOS machine for this smoke test.");
  const { version } = JSON.parse(await readFile("package.json", "utf8"));
  const stage = process.env.HADIS_PACKAGE_STAGE ?? "m0-5";
  const nativeHost = stage === "m0-5" ? undefined : await verifyNativeHost();
  const output = stage === "m0-5" ? `release/m0-5/${process.arch}` : `release/${stage}/darwin-${process.arch}`;
  const dmg = await realpath(process.env.HADIS_M05_DMG ?? `${output}/Hadis-${version}-macos-${process.arch}.dmg`);
  const digest = await sha256(dmg);
  const sums = await readFile(join(dirname(dmg), "SHA256SUMS"), "utf8");
  assert.ok(sums.split("\n").includes(`${digest}  ${basename(dmg)}`), "DMG must match the package build checksums");
  const zip = join(dirname(dmg), `Hadis-${version}-macos-${process.arch}.zip`);
  const zipDigest = await sha256(zip);
  assert.ok(sums.split("\n").includes(`${zipDigest}  ${basename(zip)}`), "ZIP must match the package build checksums");
  const fixture = await createFixture();
  const provider = await startFakeProvider().catch(async (error) => {
    await fixture.close();
    throw error;
  });
  let app: ElectronApplication | undefined;
  try {
    const mount = join(fixture.directory, "volume");
    const applications = join(fixture.directory, "Clean Install", "Applications");
    const home = join(fixture.directory, "home");
    const temp = join(fixture.directory, "tmp");
    await Promise.all([mount, applications, home, temp].map((path) => mkdir(path, { recursive: true })));
    const bundle = join(applications, "Hadis.app");
    await run("/usr/bin/hdiutil", ["attach", "-readonly", "-nobrowse", "-mountpoint", mount, dmg], { timeout: 45_000 });
    const copyStarted = performance.now();
    let copyDurationMs: number;
    try {
      // Copying the unpacked resources from a compressed image can exceed 45s on Intel runners.
      await run("/usr/bin/ditto", [join(mount, "Hadis.app"), bundle], { timeout: 150_000 });
      copyDurationMs = Math.round(performance.now() - copyStarted);
      console.log(`Copied the installed application in ${copyDurationMs}ms.`);
    } finally {
      await run("/usr/bin/hdiutil", ["detach", mount], { timeout: 20_000 });
    }
    const resources = join(bundle, "Contents", "Resources");
    const executable = join(bundle, "Contents", "MacOS", "Hadis");
    const dataDir = join(fixture.appData, "m0-2");
    const env = { HOME: home, TMPDIR: temp, PATH: "/usr/bin:/bin:/usr/sbin:/sbin", LANG: "en_US.UTF-8",
      HADIS_DATA_DIR: fixture.appData, HADIS_MODEL_URL: provider.endpoint };
    await run("/bin/sh", ["-c", "! command -v node && ! command -v npm"], { env, cwd: fixture.workspace });
    const build = JSON.parse(await readFile(join(resources, "hadis-build.json"), "utf8"));
    assert.equal(build.arch, process.arch);
    assert.equal(build.platform, "darwin");
    if (stage !== "m0-5") assert.equal(build.stage, stage, "Use the selected installation stage.");
    const runtime = installedRuntime(resources, env);
    const nodeVersion = await run(runtime.node, ["-p", "JSON.stringify({version:process.versions.node,arch:process.arch})"], { env });
    const installedNode = JSON.parse(nodeVersion.stdout);
    assert.deepEqual(installedNode, { version: build.node, arch: build.arch });
    const npm = await run(runtime.node, [join(resources, "node", "lib", "node_modules", "npm", "bin", "npm-cli.js"), "--version"], { env });
    assert.equal(npm.stdout.trim(), build.npm);
    const pi = await run(runtime.node, [runtime.cli, "--version"], { env });
    assert.equal(pi.stdout.trim(), build.pi);
    const nativePath = join(runtime.appDirectory, "node_modules", "node-pty", "build", "Release", "pty.node");
    const { stdout: lipoOutput } = await run("/usr/bin/lipo", ["-archs", nativePath]);
    const lipoArch = lipoOutput.trim();
    const nativeArch = lipoArch === "x86_64" ? "x64" : lipoArch;
    assert.equal(nativeArch, build.arch, "The installed PTY binary must match the package architecture");
    await access(join(resources, "third-party", "Pi-LICENSE"));

    const cli = await verifyInstalledCli(runtime, provider, fixture.workspace, fixture.directory);
    const assets = await verifyInstalledAssets(runtime);
    app = await electron.launch({ executablePath: executable, env, cwd: fixture.workspace, timeout: 23_000 });
    const processId = app.process().pid;
    assert.ok(processId);
    const actualApp = await app.evaluate(({ app }) => ({ path: app.getAppPath(), packaged: app.isPackaged, electron: process.versions.electron,
      modules: process.versions.modules, node: process.versions.node, arch: process.arch }));
    assert.deepEqual(actualApp, { path: runtime.appDirectory, packaged: true, electron: build.electron,
      modules: build.electronModules, node: build.node, arch: build.arch });
    await app.evaluate(({ dialog }, workspace) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [workspace] });
      let terminalConfirmations = 0;
      dialog.showMessageBox = async (...args: unknown[]) => {
        const options = args.at(-1) as { message?: string; detail?: string };
        if (/terminal in Pi compatibility mode|以 Pi 兼容模式打开终端/.test(options.message ?? "")) {
          if (!options.detail?.includes(workspace)) throw new Error("The terminal confirmation omitted the workspace.");
          terminalConfirmations += 1;
          if (terminalConfirmations === 1) return { response: 1, checkboxChecked: false };
        }
        return { response: 0, checkboxChecked: false };
      };
    }, fixture.workspace);
    const win = await app.firstWindow();
    win.setDefaultTimeout(12_000);
    await win.getByTestId("pick").click();
    await expect(win.getByTestId("workspace")).toHaveText(fixture.workspace);
    await win.getByTestId("terminal-menu").click();
    await expect(win.getByTestId("shell-status")).toBeVisible();
    await win.keyboard.press("Escape");
    await win.getByTestId("new").click();
    await expect(win.getByTestId("prompt")).toBeEnabled();
    provider.planText("M05_INSTALLED_DESKTOP_REPLY");
    await win.getByTestId("prompt").fill("M05_INSTALLED_DESKTOP_PROMPT");
    await win.getByTestId("send").click();
    await expect(win.getByTestId("status")).toHaveAttribute("data-result", "completed");
    await expect(win.getByTestId("message").last()).toContainText("M05_INSTALLED_DESKTOP_REPLY");
    const desktopRequest = provider.requests.at(-1);
    assert.ok(JSON.stringify(desktopRequest?.messages).includes("M05_INSTALLED_DESKTOP_PROMPT"));
    const sessionId = await win.getByTestId("status").getAttribute("data-session-id");
    assert.ok(sessionId);
    const persisted = await assertPersisted(dataDir, sessionId);

    await win.getByTestId("terminal-menu").click();
    const openTerminal = win.getByTestId("open-compatibility-terminal");
    const wrongWorkspace = await win.evaluate(() => window.hadis.invoke({
      action: "openCompatibilityTerminal", workspaceId: crypto.randomUUID(),
    }));
    assert.equal(wrongWorkspace.ok, false);
    await openTerminal.click();
    await expect(openTerminal).toBeEnabled();
    await expect(win.getByTestId("compatibility-screen")).toHaveCount(0);
    assert.equal(await findPty(processId, runtime), undefined);
    await openTerminal.click();
    const screen = win.getByTestId("compatibility-screen");
    await expect(screen).toBeVisible();
    await expect.poll(() => findPty(processId, runtime), { timeout: 12_000 }).toBeTruthy();
    const terminal = await findPty(processId, runtime);
    assert.ok(terminal);
    const competingRequest = await win.evaluate(() => window.hadis.invoke({ action: "pickWorkspace" }));
    assert.equal(competingRequest.ok, false);
    const focusTerminal = () => screen.locator(".xterm-helper-textarea").focus();
    await focusTerminal();
    await expect(screen).toContainText("Trust project folder?");
    for (let index = 0; index < 4; index += 1) await win.keyboard.press("ArrowDown");
    await expect(screen).toContainText(/→\s*Do not trust \(this session only\)/);
    await win.keyboard.press("Enter");
    await expect(screen).toContainText("1.8.0");
    provider.planText("M05_REAL_TUI_REPLY");
    await win.keyboard.type("M05_REAL_TUI_PROMPT");
    await win.keyboard.press("Enter");
    await expect(screen).toContainText("M05_REAL_TUI_REPLY");
    assert.ok(JSON.stringify(provider.requests.at(-1)?.messages).includes("M05_REAL_TUI_PROMPT"));
    const before = await terminalSize(terminal.tty);
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setContentSize(792, 600));
    await expect.poll(async () => (await terminalSize(terminal.tty)).cols).toBeLessThan(before.cols);
    const after = await terminalSize(terminal.tty);
    assert.ok(after.rows < before.rows);

    await focusTerminal();
    await win.keyboard.type("!/bin/sh -c 'echo $$ > hadis-pty-child.pid; exec /bin/sleep 30'");
    await win.keyboard.press("Enter");
    const childFile = join(fixture.workspace, "hadis-pty-child.pid");
    await expect.poll(() => readFile(childFile, "utf8").catch(() => "")).toMatch(/^\d+\s*$/);
    const shellChild = Number((await readFile(childFile, "utf8")).trim());
    assert.ok(shellChild > 1 && processExists(shellChild));
    await win.keyboard.press("Control+d");
    await expect(win.getByTestId("compatibility-exit")).toHaveAttribute("data-code", "0");
    await expect.poll(() => processExists(terminal.pid) || processExists(shellChild)).toBe(false);
    provider.assertDrained();
    await app.close();
    app = undefined;
    assert.ok((await readdir(dataDir)).every((name) => !name.startsWith("compatibility-tui-")));
    const storage = await verifyInstalledKeychain(executable, env, fixture.workspace);
    const keychainPassed = !storage.mock && storage.available && storage.roundTrip && storage.sealedBytes > 0;
    const m1 = build.stage ? await verifyInstalledWorkbench(executable, env, fixture, provider) : undefined;

    const { stdout: os } = await run("/usr/bin/sw_vers", ["-productVersion"]);
    const { stdout: osBuild } = await run("/usr/bin/sw_vers", ["-buildVersion"]);
    const evidenceDirectory = resolve(process.env.HADIS_M05_EVIDENCE_DIR ?? `test-results/${stage}`, `darwin-${process.arch}`);
    await mkdir(evidenceDirectory, { recursive: true });
    if (stage === "m2") {
      const desktop = join(evidenceDirectory, "desktop");
      const regression = ["m35-workbench\\.spec\\.js", "P-A0[345] ", "P-A08 launches the approved native Pi ", "P-A10 ", "P-A11\\.[123] "];
      if (process.env.HADIS_REQUIRE_P06 === "true") regression.push("m3-terminal\\.spec\\.js");
      if (process.env.HADIS_REQUIRE_P09 === "true") regression.push("m3-resources\\.spec\\.js");
      if (process.env.HADIS_REQUIRE_P10 === "true") regression.push("m3-mcp\\.spec\\.js");
      if (process.env.HADIS_REQUIRE_P14 === "true") regression.push("m3-automation\\.spec\\.js");
      if (process.env.HADIS_REQUIRE_P13 === "true") regression.push("m3-sharing\\.spec\\.js");
      const { stdout, stderr } = await run(process.execPath, [
        "node_modules/@playwright/test/cli.js", "test", "--grep", regression.join("|"),
        "--output", join(desktop, "electron"),
      ], { env: { ...env, HADIS_TEST_INSTALLED_APP: executable, HADIS_TEST_KEYCHAIN_HOME: homedir(),
        HADIS_EVIDENCE_DIR: join(desktop, "pa11"), HADIS_M03_EVIDENCE_DIR: join(desktop, "m0-3"),
        HADIS_M04_EVIDENCE_DIR: join(desktop, "m0-4"), PLAYWRIGHT_JSON_OUTPUT_FILE: join(desktop, "e2e-report.json"),
      }, timeout: process.env.HADIS_REQUIRE_P14 === "true" ? 720_000 : 300_000, maxBuffer: 1024 * 1024 });
      process.stdout.write(stdout);
      process.stderr.write(stderr);
    }
    const evidence = join(evidenceDirectory, "installed-smoke.json");
    await writeFile(evidence, `${JSON.stringify({
      result: keychainPassed ? "passed" : "keychain-unverified", os: os.trim(), osBuild: osBuild.trim(), build,
      artifacts: [{ file: basename(dmg), sha256: digest }, { file: basename(zip), sha256: zipDigest }],
      installation: { method: "read-only DMG mount + ditto", copyDurationMs, detachedBeforeLaunch: true,
        freshHome: true, path: env.PATH, nodeOrNpmOnPath: false, app: { ...actualApp, path: "<installation>/Hadis.app/Contents/Resources/app" } },
      requiredRegressions: ["P06", "P09", "P10", "P13", "P14"].filter(id => process.env["HADIS_REQUIRE_" + id] === "true"),
      installedRuntime: { node: installedNode, npm: npm.stdout.trim(), pi: pi.stdout.trim(), nativeArch, lipoArch },
      cli, assets, keychain: storage, m1, nativeHost,
      desktop: { response: "M05_INSTALLED_DESKTOP_REPLY", provider: desktopRequest?.model, persisted },
      pty: { wrongWorkspaceRejected: true, competingWorkspaceSwitchRejected: true,
        matchedBy: terminal.matchedBy,
        confirmationDeniedBeforeApprovedLaunch: true, piProjectTrust: "denied for this session", before, after,
        response: "M05_REAL_TUI_REPLY", exitCode: 0,
        piProcessGone: true, detachedShellChildGone: true, temporaryPiProfileRemoved: true, controlledShell: "disabled" },
    }, null, 2)}\n`);
    console.log(`${stage} install evidence: ${evidence}`);
    assert.ok(keychainPassed, storage.error ?? "Installed app Keychain round trip could not be verified.");
  } finally {
    try { await app?.close(); } finally {
      await provider.close();
      await fixture.close();
    }
  }
});
