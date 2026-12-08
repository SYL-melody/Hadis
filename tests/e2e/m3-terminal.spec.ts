import { execFile } from "node:child_process";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";
import { evidence, m1Desktop } from "../support/m1-desktop.js";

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

      const selector = page.getByRole("combobox", { name: /Pi TUI (startup layout|启动布局)/ });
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
      await expect(screen).toContainText("Trust project folder?");
      const input = screen.locator(".xterm-helper-textarea");
      await input.focus();
      for (let index = 0; index < 4; index += 1) await page.keyboard.press("ArrowDown");
      await expect(screen).toContainText(/→\s*Do not trust \(this session only\)/);
      await page.keyboard.press("Enter");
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
      await expect(page.getByTestId("shell-status")).toBeVisible();
      await evidence(test.info(), { modeFromNativeSettings: mode, packaged, rejectedBeforeLaunch: true, wrongWorkspaceRejected: true, pi: "1.8.0",
        before, after, requests: provider.requests.length, exitCode: 0, childGone: true,
        temporaryProfileRemoved: true, controlledShell: "disabled" });
    });
  });
}
