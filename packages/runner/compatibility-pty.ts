import { delimiter, dirname } from "node:path";
import { realpath } from "node:fs/promises";
import type { PiAppearance } from "../contracts/appearance.js";
import type { PiTuiMode, TerminalEvent, TerminalShell } from "../contracts/terminal.js";
import { type PiCliHost, piCliRuntime, prepareCompatibilityProfile, type ReviewedPiShell } from "../pi-adapter/cli-runtime.js";

function signalGroup(pid: number, signal: NodeJS.Signals) {
  try {
    // forkpty/posix_spawn creates a separate terminal session whose leader is the child.
    process.kill(-pid, signal);
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ESRCH") return false;
    throw error;
  }
}

interface PtyScope {
  workspace: string;
  assertCurrent: () => void | Promise<void>;
  publish: (event: TerminalEvent) => void;
}

export async function startPty(options: PtyScope, command: {
  file: string;
  args: string[];
  env: NodeJS.ProcessEnv;
  interrupt: string;
  finish?: () => Promise<void>;
}) {
  const { spawn } = await import("node-pty");
  if (await realpath(options.workspace) !== options.workspace) throw new Error("The compatibility workspace changed.");
  await options.assertCurrent();
  const pty = spawn(command.file, command.args, {
    cwd: options.workspace, name: "xterm-256color", cols: 80, rows: 24, env: { ...command.env, COLORTERM: "truecolor" },
  });
  const settled = Promise.withResolvers<void>();
  let exited = false;
  let stop: Promise<void> | undefined;
  const data = pty.onData((text) => {
    if (!exited) options.publish({ type: "output", text });
  });
  pty.onExit(({ exitCode, signal }) => {
    exited = true;
    data.dispose();
    void (async () => {
      try {
        signalGroup(pty.pid, "SIGKILL");
        await command.finish?.();
      } finally {
        try { options.publish({ type: "exit", code: exitCode, signal }); }
        finally { settled.resolve(); }
      }
    })().catch(console.error);
  });
  return {
    done: settled.promise,
    write(text: string) { if (!exited) pty.write(text); },
    interrupt() { if (!exited) pty.write(command.interrupt); },
    resize(cols: number, rows: number) { if (!exited) pty.resize(cols, rows); },
    close() {
      if (stop) return stop;
      if (exited) return settled.promise;
      if (!signalGroup(pty.pid, "SIGTERM")) pty.kill("SIGTERM");
      const deadline = setTimeout(() => signalGroup(pty.pid, "SIGKILL"), 2000);
      stop = settled.promise.finally(() => clearTimeout(deadline));
      return stop;
    },
  };
}

export async function startCompatibilityPty(options: PiCliHost & PtyScope & {
  dataDir: string;
  modelEndpoint: string;
  appearance?: PiAppearance;
  mode: PiTuiMode;
  sessionFile?: string;
  reviewedShell?: ReviewedPiShell;
  extensionPath?: string;
  nativeOutput?: { command: "/share" | "/bug"; viewer?: string; gateway?: string; gh?: string };
  finish?: () => Promise<void>;
  beforeSpawn?: () => void | Promise<void>;
}) {
  if (process.platform !== "darwin") throw new Error("The Pi compatibility terminal is available on macOS.");
  const profile = await prepareCompatibilityProfile(
    options.dataDir, options.modelEndpoint, options.appearance, options.mode, options.sessionFile, options.reviewedShell,
  );
  try {
    const { node, cli, env } = piCliRuntime(options);
    const native = options.nativeOutput;
    if (native?.command === "/bug") {
      // Pi 1.8.0 checks truthiness for /bug uploads, but the model runtime checks presence
      // for automatic catalog access. Keep the latter offline in this dedicated terminal.
      env.PI_OFFLINE = "";
      env.PI_SKIP_VERSION_CHECK = "1";
      env.PI_RADIUS_GATEWAY = native.gateway;
    } else if (native?.command === "/share") {
      env.PI_SHARE_VIEWER_URL = native.viewer;
      if (native.gh) env.PATH = [dirname(native.gh), env.PATH ?? "/usr/bin:/bin"].join(delimiter);
    }
    return await startPty({ ...options, async assertCurrent() {
      await options.assertCurrent();
      await options.beforeSpawn?.();
    } }, {
      file: node, args: [cli, ...profile.tuiArgs, ...(options.extensionPath ? ["--no-approve", "--extension", options.extensionPath] : [])],
      env: { ...env, PI_CODING_AGENT_DIR: profile.path }, interrupt: profile.interrupt,
      async finish() {
        try { await profile.close(); }
        finally { await options.finish?.(); }
      },
    });
  } catch (error) {
    await profile.close();
    throw error;
  }
}

export const terminalShellPath = (shell: TerminalShell) => `/bin/${shell}`;

export async function startShellPty(options: PtyScope & { shell: TerminalShell }) {
  if (process.platform !== "darwin") throw new Error("The native Shell terminal is available on macOS.");
  // Keep ordinary foreground and background jobs in this terminal's process group.
  const args = options.shell === "zsh" ? ["-f", "-i", "+m"] : ["--noprofile", "--norc", "-i", "+m"];
  const env: NodeJS.ProcessEnv = { PATH: "/usr/bin:/bin:/usr/sbin:/sbin" };
  for (const key of ["HOME", "USER", "LOGNAME", "LANG", "LC_ALL", "TMPDIR"]) env[key] = process.env[key];
  return startPty(options, { file: terminalShellPath(options.shell), args, env, interrupt: "\x03" });
}
