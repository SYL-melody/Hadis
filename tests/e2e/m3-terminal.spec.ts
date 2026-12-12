import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rename, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { piCliRuntime, prepareCompatibilityProfile } from "../../packages/pi-adapter/cli-runtime.js";
import { installedRuntime } from "../package/pi-cli.js";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";

const run = promisify(execFile);

async function terminalChildren(parent: number) {
  const { stdout } = await run("/bin/ps", ["-ax", "-o", "pid=,ppid=,tty="]);
  return stdout.split("\n").flatMap((line) => {
    const match = line.match(/^\s*(\d+)\s+(\d+)\s+((?:tty)?s\d+)\s*$/);
    if (!match || Number(match[2]) !== parent) return [];
    return [{ pid: Number(match[1]), tty: `/dev/${match[3].startsWith("tty") ? match[3] : `tty${match[3]}`}` }];
  });
}

async function terminalSize(tty: string) {
  const { stdout } = await run("/bin/stty", ["-f", tty, "size"]);
  const [rows, cols] = stdout.trim().split(/\s+/).map(Number);
  return { rows, cols };
}

async function declinePiTrust(page: Page, screen: Locator) {
  await expect(screen).toContainText("Trust project folder?");
  const input = screen.locator(".xterm-helper-textarea");
  await input.focus();
  for (let index = 0; index < 4; index += 1) await page.keyboard.press("ArrowDown");
  await expect(screen).toContainText(/→\s*Do not trust \(this session only\)/);
  await page.keyboard.press("Enter");
  await expect(screen).toContainText("This project is not trusted");
  return input;
}

for (const mode of ["regular", "fullscreen"] as const) {
  test(`P-A08 launches the approved native Pi ${mode} layout and resizes its PTY`, async () => {
    test.skip(process.platform !== "darwin", "This compatibility terminal currently uses the macOS PTY.");
    test.setTimeout(60_000);
    await m1Desktop(async ({ fixture, launch, provider }) => {
      const { app, page } = await launch();
      const { parent, packaged } = await app.evaluate(({ app }) => ({ parent: process.pid, packaged: app.isPackaged }));
      await app.evaluate(({ dialog }, approved) => {
        let decisions = 0;
        dialog.showMessageBox = async (...args: unknown[]) => {
          const options = args.at(-1) as Electron.MessageBoxOptions;
          if (!/terminal in Pi compatibility mode|以 Pi 兼容模式打开终端/.test(options.message) ||
              !options.detail?.includes(approved.workspace) || !options.detail?.includes(approved.mode)) {
            throw new Error("The terminal approval must show its workspace and startup layout.");
          }
          decisions += 1;
          return { response: decisions === 1 ? 1 : 0, checkboxChecked: false };
        };
      }, { mode, workspace: fixture.workspace });

      await page.getByTestId("terminal-menu").click();
      const selector = page.getByRole("combobox", { name: /(Terminal startup layout|终端启动布局)/ });
      await selector.selectOption(mode);
      const launchButton = page.getByTestId("open-compatibility-terminal");
      const screen = page.getByTestId("compatibility-screen");
      await expect(page.getByTestId("shell-status")).toBeVisible();
      const wrongWorkspace = await page.evaluate((layout) => window.hadis.invoke({
        action: "openCompatibilityTerminal", workspaceId: crypto.randomUUID(), mode: layout,
      }), mode);
      expect(wrongWorkspace.ok).toBe(false);
      await launchButton.click();
      await expect(launchButton).toBeEnabled();
      await expect(screen).toHaveCount(0);
      expect(await terminalChildren(parent)).toEqual([]);

      await launchButton.click();
      const input = await declinePiTrust(page, screen);
      await expect(screen).toContainText("1.8.0");
      const children = await terminalChildren(parent);
      expect(children).toHaveLength(1);
      const [pty] = children;
      const before = await terminalSize(pty.tty);
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setContentSize(792, 600));
      await expect.poll(async () => (await terminalSize(pty.tty)).cols).toBeLessThan(before.cols);
      const after = await terminalSize(pty.tty);
      expect(after.rows).toBeLessThan(before.rows);
      expect(after.rows).toBeGreaterThan(0);

      await input.focus();
      await page.keyboard.type("/settings");
      await page.keyboard.press("Enter");
      await expect(screen).toContainText("Auto-compact");
      await page.keyboard.type("TUI mode");
      await expect(screen).toContainText(new RegExp(`TUI mode\\s+${mode}`));
      await page.keyboard.press("Control+c");

      const message = `Hadis P06 ${mode} input`;
      const response = `Hadis P06 ${mode} response`;
      provider.planText(response);
      await page.keyboard.type(message);
      await page.keyboard.press("Enter");
      await expect(screen).toContainText(response);
      expect(provider.requests).toHaveLength(1);
      expect(provider.requests[0].messages.at(-1)).toMatchObject({ role: "user", content: [{ type: "text", text: message }] });

      await page.keyboard.press("Control+d");
      await expect(page.getByTestId("compatibility-exit")).toHaveAttribute("data-code", "0");
      await expect.poll(() => terminalChildren(parent)).toEqual([]);
      expect(() => process.kill(pty.pid, 0)).toThrow(expect.objectContaining({ code: "ESRCH" }));
      const profiles = await readdir(join(fixture.appData, "m0-2"));
      expect(profiles.some((profile) => profile.startsWith("compatibility-tui-"))).toBe(false);
      await page.getByRole("button", { name: /Return to workbench|返回工作台/ }).click();
      await page.getByTestId("terminal-menu").click();
      await expect(page.getByTestId("shell-status")).toBeVisible();
      await evidence(test.info(), { modeFromNativeSettings: mode, packaged, rejectedBeforeLaunch: true, wrongWorkspaceRejected: true, pi: "1.8.0",
        before, after, requests: provider.requests.length, exitCode: 0, childGone: true,
        temporaryProfileRemoved: true, controlledShell: "disabled" });
    });
  });
}

test("P-A09 terminal tabs keep clipboard, interruption and close decisions bound to their own PTY", async () => {
  test.skip(process.platform !== "darwin", "This compatibility terminal currently uses the macOS PTY.");
  test.setTimeout(75_000);
  await m1Desktop(async ({ fixture, launch, provider }) => {
    const { app, page } = await launch();
    const parent = await app.evaluate(() => process.pid);
    const multiline = "P06 first line\nP06 second line";
    await app.evaluate(({ clipboard, dialog }, review) => {
      let clipboardText = "";
      clipboard.readText = async () => clipboardText;
      clipboard.writeText = async (text) => { clipboardText = text; };
      let pastes = 0;
      let closes = 0;
      dialog.showMessageBox = async (...args: unknown[]) => {
        const { message, detail } = args.at(-1) as Electron.MessageBoxOptions;
        if (/Paste multiple lines|粘贴多行内容/.test(message)) {
          if (!detail?.includes(review.multiline) || !detail.includes(review.root) || !detail.includes("fullscreen")) throw new Error("Invalid paste preview.");
          return { response: pastes++ === 0 ? 1 : 0, checkboxChecked: false };
        }
        if (/Close a running terminal|关闭运行中的终端/.test(message)) {
          if (!detail?.includes(review.root) || !detail.includes("fullscreen")) throw new Error("Invalid close preview.");
          return { response: closes++ === 0 ? 1 : 0, checkboxChecked: false };
        }
        return { response: 0, checkboxChecked: false };
      };
    }, { multiline, root: fixture.workspace });
    const setClipboard = (text: string) => app.evaluate(({ clipboard }, text) => clipboard.writeText(text), text);
    const chosenMode = page.getByRole("combobox", { name: /(Terminal startup layout|终端启动布局)/ });
    const open = page.getByTestId("open-compatibility-terminal");
    const activePane = page.locator(".compatibility-terminal:visible");
    const screen = activePane.getByTestId("compatibility-screen");
    const button = (name: RegExp) => activePane.getByRole("button", { name });

    await page.getByTestId("terminal-menu").click();
    await chosenMode.selectOption("regular");
    await open.click();
    const first = await declinePiTrust(page, screen);
    const [regular] = await terminalChildren(parent);
    expect(regular).toBeTruthy();
    provider.planText("P06_SELECTABLE_REPLY");
    await setClipboard("P06 single line");
    await button(/^(Paste|粘贴)$/).click();
    await expect(screen).toContainText("P06 single line");
    expect(provider.requests).toHaveLength(0);
    await first.press("Enter");
    await expect(screen).toContainText("P06_SELECTABLE_REPLY");
    await first.press("Meta+a");
    await button(/^(Copy|复制)$/).click();
    await expect.poll(() => app.evaluate(({ clipboard }) => clipboard.readText())).toContain("P06_SELECTABLE_REPLY");

    await page.getByTestId("terminal-menu").click();
    await chosenMode.selectOption("fullscreen");
    await open.click();
    const second = await declinePiTrust(page, screen);
    const running = await terminalChildren(parent);
    expect(running).toHaveLength(2);
    const full = running.find(({ pid }) => pid !== regular.pid);
    expect(full).toBeTruthy();
    await expect(screen).not.toContainText("P06_SELECTABLE_REPLY");
    await setClipboard(multiline);
    await button(/^(Paste|粘贴)$/).click();
    await expect(activePane.locator(".terminal-notice")).toContainText(/Paste cancelled|已取消粘贴/);
    await expect(screen).not.toContainText("P06 first line");
    await button(/^(Paste|粘贴)$/).click();
    await expect(screen).toContainText("P06 second line");
    expect(provider.requests).toHaveLength(1);
    const held = Promise.withResolvers<void>();
    provider.planText("P06_STREAM_STARTED…………P06_LATE_OUTPUT", held.promise);
    await second.press("Enter");
    await expect(screen).toContainText("P06_STREAM_STARTED");
    expect(JSON.stringify(provider.requests.at(-1)?.messages.at(-1)?.content)).toContain("P06 first line\\nP06 second line");
    await button(/^(Interrupt|中断)$/).click();
    await expect(screen).toContainText(/Operation aborted|Aborted/);
    held.resolve();
    await expect(screen).not.toContainText("P06_LATE_OUTPUT");

    await button(/^(Close terminal|关闭终端)$/).click();
    await expect(activePane.locator(".terminal-notice")).toContainText(/Terminal left open|终端仍然打开/);
    expect(await terminalChildren(parent)).toHaveLength(2);
    await button(/^(Close terminal|关闭终端)$/).click();
    await expect.poll(() => terminalChildren(parent)).toEqual([regular]);
    await page.getByRole("button", { name: /Pi TUI · regular 1/ }).click();
    await expect(screen).toContainText("P06_SELECTABLE_REPLY");
    await button(/^(Clear screen|清屏)$/).click();
    await expect(screen).not.toContainText("P06_SELECTABLE_REPLY");
    await screen.locator(".xterm-helper-textarea").press("Control+d");
    await expect(activePane.getByTestId("compatibility-exit")).toHaveAttribute("data-code", "0");
    await button(/^(Close terminal|关闭终端)$/).click();
    await expect(page.getByRole("navigation", { name: /Terminal tabs|终端标签/ })).toHaveCount(0);
    expect(await terminalChildren(parent)).toEqual([]);
    await evidence(test.info(), { packaged: await app.evaluate(({ app }) => app.isPackaged),
      clipboardFixture: true, copyAndPaste: true, multilineDeniedAndApproved: true,
      isolatedTabs: running.length, clearScreen: true, interrupted: true, runningCloseDeniedAndApproved: true, ptysRemaining: 0 });
  });
});

test("P-A08/P-A09 native Pi recovers a snapshot copy and hands back the leased original", async () => {
  test.skip(process.platform !== "darwin", "This compatibility terminal currently uses the macOS PTY.");
  test.setTimeout(75_000);
  await m1Desktop(async ({ fixture, launch, provider }) => {
    const { app, page } = await launch();
    const parent = await app.evaluate(() => process.pid);
    const state = () => page.evaluate(async () => {
      const reply = await window.hadis.invoke({ action: "snapshot" });
      if (!reply.ok) throw new Error(reply.error);
      return reply.state;
    });
    const active = page.locator(".compatibility-terminal:visible");
    const screen = active.getByTestId("compatibility-screen");
    const snapshot = page.getByTestId("open-terminal-snapshot");
    const original = page.getByTestId("handoff-terminal-session");
    const returnButton = page.getByRole("button", { name: /Return to workbench|返回工作台/ });
    const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

    await page.getByTestId("new").click();
    provider.planText("P06_SAVED_REPLY");
    await send(page, "Work from the P06 saved conversation");
    await completed(page, "P06_SAVED_REPLY");
    const initial = await state();
    const [item] = initial.savedSessions;
    const before = await readFile(item.path);
    const previous = JSON.parse(before.toString().trimEnd().split("\n").at(-1) ?? "{}").id;
    const added = JSON.stringify({ type: "custom", id: "8a71d634", parentId: previous, timestamp: new Date().toISOString(),
      customType: "p06-review-fixture", data: "synthetic external append" });
    await app.evaluate(({ dialog }, fixture) => {
      let copy = 0;
      let lease = 0;
      dialog.showMessageBox = async (...args: unknown[]) => {
        const { message, detail } = args.at(-1) as Electron.MessageBoxOptions;
        if (!detail?.includes(fixture.path) || !detail.includes(fixture.root)) throw new Error("Invalid session approval.");
        if (/snapshot copy|会话快照副本/.test(message)) return { response: copy++ === 0 ? 1 : 0, checkboxChecked: false };
        if (!/write lease|写入租约/.test(message)) throw new Error("Invalid lease approval.");
        if (lease++ === 0) return { response: 1, checkboxChecked: false };
        if (lease === 2) process.getBuiltinModule("node:fs")?.appendFileSync(fixture.path, `${fixture.added}\n`);
        return { response: 0, checkboxChecked: false };
      };
    }, { path: item.path, root: fixture.workspace, added });
    const submitInPi = async (text: string, response: string) => {
      provider.planText(response);
      await page.keyboard.type(text);
      await page.keyboard.press("Enter");
      await expect(screen).toContainText(response);
    };
    const exitPi = async () => {
      await page.keyboard.press("Control+d");
      await expect(active.getByTestId("compatibility-exit")).toHaveAttribute("data-code", "0");
      await expect.poll(() => terminalChildren(parent)).toEqual([]);
      await returnButton.click();
    };

    await page.getByTestId("terminal-menu").click();
    await snapshot.click();
    await expect(snapshot).toBeEnabled();
    expect(await terminalChildren(parent)).toEqual([]);
    expect(await readdir(dirname(item.path))).toEqual([item.path.split("/").at(-1)]);
    await snapshot.click();
    await declinePiTrust(page, screen);
    await expect(screen).toContainText("P06_SAVED_REPLY");
    await submitInPi("P06 continue the copy", "P06_COPY_REPLY");
    expect(JSON.stringify(provider.requests.at(-1)?.messages)).toContain("P06_SAVED_REPLY");
    await exitPi();
    const copied = (await state()).savedSessions.find(({ id }) => id !== item.id);
    expect(copied).toBeDefined();
    expect((await readFile(copied?.path ?? "")).includes("P06_COPY_REPLY")).toBe(true);
    expect(await readFile(item.path)).toEqual(before);

    const duplicate = join(dirname(item.path), "000-duplicate-session-id.jsonl");
    await writeFile(duplicate, before, { mode: 0o600 });
    const reopen = () => page.evaluate(
      ({ workspaceId, locator }) => window.hadis.invoke({ action: "restoreSessionAt", workspaceId, locator }),
      { workspaceId: initial.workspace?.id ?? "", locator: item.path },
    );
    expect((await reopen()).ok).toBe(true);
    const lock = `${item.path}.hadis-lease`;
    await page.getByTestId("terminal-menu").click();
    await original.click();
    await expect(original).toBeEnabled();
    await expect(stat(lock)).rejects.toMatchObject({ code: "ENOENT" });
    expect(await terminalChildren(parent)).toEqual([]);
    await original.click();
    await expect(page.getByRole("alert")).toContainText("The session changed after approval");
    expect(await terminalChildren(parent)).toEqual([]);
    await expect(stat(lock)).rejects.toMatchObject({ code: "ENOENT" });
    const reviewed = await readFile(item.path);

    await original.click();
    await declinePiTrust(page, screen);
    const lease = JSON.parse(await readFile(lock, "utf8")) as { backup: string };
    const backup = await readFile(lease.backup);
    expect(backup).toEqual(reviewed);
    expect((await stat(lease.backup)).mode & 0o777).toBe(0o600);
    expect((await state()).session).toBeNull();
    const competing = await reopen();
    expect(competing.ok).toBe(false);
    await expect(screen).toContainText("P06_SAVED_REPLY");
    await submitInPi("P06 continue the original", "P06_ORIGINAL_REPLY");
    expect(JSON.stringify(provider.requests.at(-1)?.messages)).not.toContain("P06_COPY_REPLY");
    await exitPi();
    await expect(page.getByTestId("status")).toHaveAttribute("data-session-id", item.id);
    await expect(page.getByTestId("message").last()).toContainText("P06_ORIGINAL_REPLY");
    await expect(stat(lock)).rejects.toMatchObject({ code: "ENOENT" });
    const returned = await readFile(item.path);
    expect(returned.subarray(0, reviewed.length)).toEqual(reviewed);
    expect(returned.includes("P06_ORIGINAL_REPLY")).toBe(true);
    expect(await readFile(duplicate)).toEqual(before);

    await page.getByTestId("terminal-menu").click();
    await original.click();
    await declinePiTrust(page, screen);
    const replaced = join(dirname(item.path), "replacement.jsonl");
    await writeFile(replaced, returned);
    await rename(replaced, item.path);
    await expect(active.locator(".terminal-notice")).toContainText(/could not be reopened|原会话无法恢复/);
    await expect.poll(() => terminalChildren(parent)).toEqual([]);
    expect(await readFile(item.path)).toEqual(returned);
    expect((await state()).session).toBeNull();
    expect((await stat(lock)).isFile()).toBe(true);
    await returnButton.click();
    const restore = await reopen();
    expect(restore).toMatchObject({ ok: false, error: expect.stringContaining("leased") });
    await evidence(test.info(), { packaged: await app.evaluate(({ app }) => app.isPackaged),
      original: item.id, copy: copied?.id, sourceSha256: digest(before), backupSha256: digest(backup),
      restoredSha256: digest(returned), copyResumedByNativePi: true, copyAndLeaseDeniedWithoutSideEffects: true,
      staleApprovalRejected: true, writeLeaseBlockedWorkbench: true, automaticLeaseReturn: true, replacementStoppedNativeWriter: true,
      duplicateIdFileUntouched: true });
  });
});

test("P-A09 an interrupted desktop leaves the original session lease and backup for recovery", async () => {
  test.skip(process.platform !== "darwin", "This compatibility terminal currently uses the macOS PTY.");
  test.setTimeout(60_000);
  await m1Desktop(async ({ launch, provider }) => {
    const { app, page } = await launch();
    await page.getByTestId("new").click();
    provider.planText("P06_CRASH_FIXTURE_REPLY");
    await send(page, "Save the lease recovery fixture");
    await completed(page, "P06_CRASH_FIXTURE_REPLY");
    const saved = await page.evaluate(async () => {
      const reply = await window.hadis.invoke({ action: "snapshot" });
      if (!reply.ok) throw new Error(reply.error);
      return reply.state.savedSessions[0];
    });
    const parent = await app.evaluate(() => process.pid);
    await page.getByTestId("terminal-menu").click();
    await page.getByTestId("handoff-terminal-session").click();
    await declinePiTrust(page, page.getByTestId("compatibility-screen"));
    const [native] = await terminalChildren(parent);
    expect(native).toBeDefined();
    const lock = `${saved.path}.hadis-lease`;
    const marker = await readFile(lock);
    const { backup } = JSON.parse(marker.toString()) as { backup: string };
    const savedBeforeCrash = await readFile(saved.path);
    const termination = app.waitForEvent("close");
    expect(app.process().pid).toBe(parent);
    expect(app.process().kill("SIGKILL")).toBe(true);
    await termination;
    await expect.poll(() => {
      try { process.kill(native.pid, 0); return false; }
      catch (error) { return (error as NodeJS.ErrnoException).code === "ESRCH"; }
    }).toBe(true);

    const restarted = await launch();
    const restored = await restarted.page.evaluate(async (sessionId) => {
      const reply = await window.hadis.invoke({ action: "snapshot" });
      if (!reply.ok || !reply.state.workspace) throw new Error("Workspace was not reopened.");
      return window.hadis.invoke({ action: "restoreSession", workspaceId: reply.state.workspace.id, sessionId });
    }, saved.id);
    expect(restored).toMatchObject({ ok: false, error: expect.stringContaining("leased") });
    expect(await readFile(saved.path)).toEqual(savedBeforeCrash);
    expect(await readFile(lock)).toEqual(marker);
    expect(await readFile(backup, "utf8")).toContain("P06_CRASH_FIXTURE_REPLY");
    expect(provider.requests).toHaveLength(1);
    await evidence(test.info(), { packaged: await restarted.app.evaluate(({ app }) => app.isPackaged),
      killedDesktopPid: parent, nativePtyGone: true, staleLeaseIntact: true, backupReadable: true,
      rebootRestoreBlocked: true, originalIntact: true, providerRequests: 1 });
  });
});

test("P-A09 native Shell checks the selected directory and stops its foreground process", async () => {
  test.skip(process.platform !== "darwin", "This compatibility terminal currently uses the macOS PTY.");
  test.setTimeout(65_000);
  await m1Desktop(async ({ fixture, launch, provider }) => {
    const directory = join(fixture.workspace, "shell directory");
    await mkdir(directory);
    const { app, page } = await launch();
    const parent = await app.evaluate(() => process.pid);
    await app.evaluate(({ dialog }, paths) => {
      let selections = 0;
      let reviews = 0;
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [selections++ === 0 ? paths.outside : paths.directory] });
      dialog.showMessageBox = async (...args: unknown[]) => {
        const { message, detail } = args.at(-1) as Electron.MessageBoxOptions;
        if (/Start a Shell|启动 Shell/.test(message)) {
          if (!detail?.includes(paths.directory) || !/\/bin\/(zsh|bash)/.test(detail)) throw new Error("Invalid Shell review.");
          reviews += 1;
          if (reviews === 2) {
            const fs = process.getBuiltinModule("node:fs");
            fs?.renameSync(paths.directory, `${paths.directory}-old`);
            fs?.mkdirSync(paths.directory);
          }
          return { response: reviews === 1 ? 1 : 0, checkboxChecked: false };
        }
        if (!/Close a running terminal|关闭运行中的终端/.test(message)) throw new Error("Unexpected Shell approval.");
        return { response: 0, checkboxChecked: false };
      };
    }, { directory, outside: fixture.directory });
    const open = page.getByTestId("open-shell-terminal");
    const active = page.locator(".compatibility-terminal:visible");
    const screen = active.getByTestId("compatibility-screen");
    const type = async (command: string) => {
      await screen.locator(".xterm-helper-textarea").focus();
      await page.keyboard.type(command);
      await page.keyboard.press("Enter");
    };

    await page.getByTestId("terminal-menu").click();
    await expect(page.getByTestId("shell-status")).toContainText(/disabled|关闭/);
    await open.click();
    await expect(page.getByRole("alert")).toContainText("inside the active workspace");
    await open.click();
    await expect(open).toBeEnabled();
    expect(await terminalChildren(parent)).toEqual([]);
    await open.click();
    await expect(page.getByRole("alert")).toContainText("approved Shell directory changed");
    expect(await terminalChildren(parent)).toEqual([]);
    await open.click();
    await expect(active).toBeVisible();
    await type("/bin/pwd");
    await expect(screen).toContainText(directory);
    await type("printf '\\033[38;2;12;34;56mP06_SHELL_%s\\033[0m\\n' COLOR");
    await expect(screen.locator(".xterm-accessibility-tree")).toContainText("P06_SHELL_COLOR");

    const startChild = async (label: string) => {
      await type(`/bin/sh -c 'echo ${label}=$$; exec /bin/sleep 45'`);
      const pattern = new RegExp(`${label}=(\\d+)`);
      await expect(screen.locator(".xterm-accessibility-tree")).toContainText(pattern);
      const pid = Number(pattern.exec(await screen.locator(".xterm-accessibility-tree").textContent() ?? "")?.[1]);
      expect(pid).toBeGreaterThan(1);
      expect(() => process.kill(pid, 0)).not.toThrow();
      return pid;
    };
    const interrupted = await startChild("P06_INTERRUPT_CHILD");
    await active.getByRole("button", { name: /^(Interrupt|中断)$/ }).click();
    await expect.poll(() => {
      try { process.kill(interrupted, 0); return false; }
      catch (error) { return (error as NodeJS.ErrnoException).code === "ESRCH"; }
    }).toBe(true);
    const closed = await startChild("P06_CLOSE_CHILD");
    await active.getByRole("button", { name: /^(Close terminal|关闭终端)$/ }).click();
    await expect(active).toHaveCount(0);
    await expect.poll(() => terminalChildren(parent)).toEqual([]);
    expect(() => process.kill(closed, 0)).toThrow(expect.objectContaining({ code: "ESRCH" }));

    await page.getByTestId("terminal-menu").click();
    await page.getByRole("combobox", { name: /Native Shell|本机 Shell/ }).selectOption("bash");
    await open.click();
    await expect(active).toBeVisible();
    await type("exit 7");
    await expect(active.getByTestId("compatibility-exit")).toHaveAttribute("data-code", "7");
    expect(provider.requests).toHaveLength(0);
    await evidence(test.info(), { packaged: await app.evaluate(({ app }) => app.isPackaged),
      controlledShell: "disabled", outsideDirectoryRejected: true, rejectedWithoutProcess: true,
      staleApprovalRejected: true, shell: "/bin/zsh", approvedDirectory: directory, trueColorTextRendered: true,
      foregroundInterrupted: true, childReapedOnClose: true, shellExit: { executable: "/bin/bash", code: 7 }, modelRequests: 0 });
  });
});

test("P-A08/P-A09 reviewed ! and !! reach native Pi and preserve distinct model context", async () => {
  test.skip(process.platform !== "darwin", "This compatibility terminal currently uses the macOS PTY.");
  test.setTimeout(80_000);
  await m1Desktop(async ({ fixture, launch, provider }) => {
    const profile = join(fixture.appData, "m0-2", "pi-agent");
    await mkdir(profile, { recursive: true });
    const settings = join(profile, "settings.json");
    const prefix = "export HADIS_P06_PREFIX=APPROVED";
    await writeFile(settings, JSON.stringify({ shellPath: "/bin/bash", shellCommandPrefix: prefix }));
    const { app, page } = await launch();
    const parent = await app.evaluate(() => process.pid);
    await app.evaluate(({ dialog }, review) => {
      let hidden = 0;
      dialog.showMessageBox = async (...args: unknown[]) => {
        const { message, detail } = args.at(-1) as Electron.MessageBoxOptions;
        if (!/Review this Shell command|在 Pi 兼容模式审核/.test(message) ||
            !detail?.includes(review.prefix) || !detail.includes(review.cwd) || !detail.includes("/bin/bash")) {
          throw new Error("Expected the effective Shell command, prefix, directory and context review.");
        }
        if (detail.includes("P06_PRIVATE_")) {
          if (!/out of the next model request|不进入下一次模型请求/.test(detail)) throw new Error("Missing !! context exclusion.");
          if (hidden++ === 0) return { response: 1, checkboxChecked: false };
        } else if (!/includes its result in the next model request|随下一次对话发给模型/.test(detail)) {
          throw new Error("Missing ! context inclusion.");
        }
        return { response: 0, checkboxChecked: false };
      };
    }, { prefix, cwd: fixture.workspace });

    await page.getByTestId("new").click();
    await expect(page.getByTestId("status")).toHaveAttribute("data-session-id", /[0-9a-f-]{36}/);
    const state = async () => {
      const reply = await page.evaluate(() => window.hadis.invoke({ action: "snapshot" }));
      if (!reply.ok) throw new Error(reply.error);
      return reply.state;
    };
    const initial = await state();
    const scope = { workspaceId: initial.workspace?.id ?? "", sessionId: initial.session?.id ?? "", generation: initial.session?.generation ?? 0 };
    const hidden = "!!printf 'P06_PRIVATE_%s\\n' \"$HADIS_P06_PREFIX\"; exit 7";
    const included = "!printf 'P06_SHARED_%s\\n' \"$HADIS_P06_PREFIX\"";
    for (const text of [hidden, included]) {
      const rejected = await page.evaluate((input) => window.hadis.invoke({ action: "send", ...input }), { ...scope, text });
      expect(rejected).toMatchObject({ ok: false, error: expect.stringContaining("Review Shell commands") });
    }
    await page.getByTestId("terminal-menu").click();
    await expect(page.getByTestId("shell-status")).toContainText(/disabled|关闭/);
    await page.keyboard.press("Escape");
    await send(page, hidden);
    await expect(page.getByTestId("send")).toBeEnabled();
    await expect(page.getByTestId("prompt")).toHaveValue(hidden);
    expect(await terminalChildren(parent)).toEqual([]);
    expect(provider.requests).toHaveLength(0);

    const active = page.locator(".compatibility-terminal:visible");
    const screen = active.getByTestId("compatibility-screen");
    const display = screen.locator(".xterm-accessibility-tree");
    const draft = active.getByTestId("insert-shell-draft");
    const typeInPi = async (text: string) => {
      await screen.locator(".xterm-helper-textarea").focus();
      await page.keyboard.type(text);
      await page.keyboard.press("Enter");
    };
    const exitPi = async () => {
      await screen.locator(".xterm-helper-textarea").press("Control+d");
      await expect(active.getByTestId("compatibility-exit")).toHaveAttribute("data-code", "0");
      await page.getByRole("button", { name: /Return to workbench|返回工作台/ }).click();
    };
    await send(page, hidden);
    await draft.click();
    await expect(draft).toBeDisabled();
    await expect(display).toContainText("P06_PRIVATE_%s");
    await expect(display).not.toContainText("P06_PRIVATE_APPROVED");
    await page.keyboard.press("Enter");
    await expect(display).toContainText("P06_PRIVATE_APPROVED");
    await expect(display).toContainText(/\(exit 7\)/i);
    await typeInPi(included);
    await expect(display).toContainText("P06_SHARED_APPROVED");
    expect(provider.requests).toHaveLength(0);
    const [sessionDir] = await readdir(join(fixture.appData, "m0-2", "sessions"));
    const ownedSessions = join(fixture.appData, "m0-2", "sessions", sessionDir);
    expect(await readdir(ownedSessions)).toEqual([]);

    provider.planText("P06 WIRE VERIFIED");
    await typeInPi("Compare the two Shell commands");
    await expect(display).toContainText("P06 WIRE VERIFIED");
    expect(provider.requests).toHaveLength(1);
    const wire = JSON.stringify(provider.requests[0]);
    expect(wire).toContain("P06_SHARED_APPROVED");
    expect(wire).not.toContain("P06_PRIVATE_");
    await exitPi();
    const [saved] = (await state()).savedSessions;
    const records = (await readFile(saved.path, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
    const shells = records.filter(({ message }) => message?.role === "bashExecution").map(({ message }) => message);
    expect(shells).toMatchObject([
      { excludeFromContext: true, exitCode: 7, output: expect.stringContaining("P06_PRIVATE_APPROVED") },
      { excludeFromContext: false, exitCode: 0, output: expect.stringContaining("P06_SHARED_APPROVED") },
    ]);
    await page.evaluate(({ workspaceId, sessionId }) => window.hadis.invoke({ action: "restoreSession", workspaceId, sessionId }),
      { workspaceId: scope.workspaceId, sessionId: saved.id });
    await expect(page.getByTestId("status")).toHaveAttribute("data-session-id", saved.id);
    const originalBytes = await readFile(saved.path);
    await send(page, "!printf 'P06_BASH_%s\\n' BEGUN; /bin/sleep 45");
    await draft.click();
    await page.keyboard.press("Enter");
    await expect(display).toContainText("P06_BASH_BEGUN");
    await active.getByRole("button", { name: /^(Interrupt|中断)$/ }).click();
    await expect(display).toContainText(/cancelled/i);
    await exitPi();
    const copy = (await state()).savedSessions.find(({ id }) => id !== saved.id);
    expect(copy).toBeDefined();
    const copiedRecords = (await readFile(copy?.path ?? "", "utf8")).trim().split("\n").map((line) => JSON.parse(line));
    expect(copiedRecords.at(-1)?.message).toMatchObject({ role: "bashExecution", cancelled: true, excludeFromContext: false });
    expect(await readFile(saved.path)).toEqual(originalBytes);
    expect(provider.requests).toHaveLength(1);
    expect(await terminalChildren(parent)).toEqual([]);
    await evidence(test.info(), { packaged: await app.evaluate(({ app }) => app.isPackaged),
      providerRequest: provider.requests[0], prefixApplied: prefix, rejectedDraftPreserved: true,
      directPromptRejected: true, beforeFirstChatFiles: 0,
      nativeSessionShells: shells.map(({ excludeFromContext, exitCode, output }) => ({ excludeFromContext, exitCode, output })),
      workbenchShell: "disabled", includedPreviewApproved: true, independentBashCancelled: true, originalUnchanged: true });
  });
});

test("F23 native Pi TUI emits user_bash and F11 bash keeps partial output on timeout", async () => {
  test.skip(process.platform !== "darwin", "This native PTY probe runs on macOS.");
  await m1Desktop(async ({ fixture, provider }) => {
    const trace = join(fixture.directory, "user-bash.jsonl");
    const extension = join(fixture.directory, "observe-user-bash.mjs");
    const directory = join(fixture.workspace, "directory with spaces");
    await mkdir(directory);
    await writeFile(extension, [
      'import { appendFileSync } from "node:fs";',
      'export default function (pi) { pi.on("user_bash", (event) => {',
      `  appendFileSync(${JSON.stringify(trace)}, JSON.stringify(event) + "\\n");`,
      "}); }",
    ].join("\n"), { mode: 0o600 });
    const profile = await prepareCompatibilityProfile(fixture.appData, provider.endpoint, undefined, "regular", undefined,
      { shellPath: "/bin/bash", shellCommandPrefix: "" });
    const { spawn } = await import("node-pty");
    const executable = process.env.HADIS_TEST_INSTALLED_APP;
    const source = piCliRuntime({ execPath: process.execPath, electron: false });
    const { node, cli, env } = executable ? installedRuntime(join(dirname(executable), "..", "Resources"), source.env) : source;
    const pty = spawn(node, [cli, ...profile.tuiArgs, "--extension", extension], { cwd: fixture.workspace,
      name: "xterm-256color", cols: 100, rows: 35, env: { ...env, PI_CODING_AGENT_DIR: profile.path } });
    const exited = Promise.withResolvers<number>();
    let screen = "";
    const output = pty.onData((chunk) => { screen = (screen + chunk).slice(-32_768); });
    const subscription = pty.onExit(({ exitCode }) => exited.resolve(exitCode));
    try {
      await expect.poll(() => screen).toContain("1.8.0");
      pty.write("!printf 'P06_EVENT_%s\\n' SHARED\r");
      await expect.poll(() => screen).toContain("P06_EVENT_SHARED");
      pty.write("!!printf 'P06_EVENT_%s\\n' PRIVATE\r");
      await expect.poll(() => screen).toContain("P06_EVENT_PRIVATE");
      const timed = provider.planTool("bash",
        { command: "cd 'directory with spaces'; /bin/pwd; printf 'P06_TIMEOUT_CHILD=%s\\n' \"$$\"; exec /bin/sleep 45", timeout: 1 },
        "P06 BASH TIMEOUT RECEIVED");
      pty.write("Run the local Bash timeout fixture\r");
      await expect.poll(() => screen).toContain("P06 BASH TIMEOUT RECEIVED");
      const [initial, followup] = provider.requests;
      expect(initial.tools?.some(({ function: tool }) => tool.name === "bash")).toBe(true);
      const result = followup.messages.find(({ tool_call_id }) => tool_call_id === timed.id);
      expect(result?.role).toBe("tool");
      const resultText = JSON.stringify(result?.content);
      expect(resultText).toContain(directory);
      expect(resultText).toMatch(/timed out after 1 second/);
      const pid = Number(/P06_TIMEOUT_CHILD=(\d+)/.exec(resultText)?.[1]);
      expect(pid).toBeGreaterThan(1);
      expect(() => process.kill(pid, 0)).toThrow(expect.objectContaining({ code: "ESRCH" }));
      pty.write("\x04");
      expect(await exited.promise).toBe(0);
      const observed = (await readFile(trace, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
      expect(observed).toMatchObject([
        { type: "user_bash", cwd: fixture.workspace, command: "printf 'P06_EVENT_%s\\n' SHARED", excludeFromContext: false },
        { type: "user_bash", cwd: fixture.workspace, command: "printf 'P06_EVENT_%s\\n' PRIVATE", excludeFromContext: true },
      ]);
      await evidence(test.info(), { packaged: Boolean(executable), observed, pi: "1.8.0", exitCode: 0,
        tool: { id: timed.id, result, childReaped: true } });
    } finally {
      pty.kill();
      output.dispose();
      subscription.dispose();
      await profile.close();
    }
  });
});
