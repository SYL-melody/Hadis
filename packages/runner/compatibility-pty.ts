import { realpath } from "node:fs/promises";
import type { PiAppearance } from "../contracts/appearance.js";
import type { TerminalEvent } from "../contracts/terminal.js";
import { type PiCliHost, piCliRuntime, prepareCompatibilityProfile } from "../pi-adapter/cli-runtime.js";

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

export async function startCompatibilityPty(options: PiCliHost & {
  workspace: string;
  dataDir: string;
  modelEndpoint: string;
  appearance?: PiAppearance;
  assertCurrent: () => void;
  publish: (event: TerminalEvent) => void;
}) {
  if (process.platform !== "darwin") throw new Error("The Pi compatibility terminal is available on macOS.");
  const { spawn } = await import("node-pty");
  const profile = await prepareCompatibilityProfile(options.dataDir, options.modelEndpoint, options.appearance);
  const { node, cli, env } = piCliRuntime(options);
  try {
    if (await realpath(options.workspace) !== options.workspace) throw new Error("The compatibility workspace changed.");
    options.assertCurrent();
    const pty = spawn(node, [cli, ...profile.modelArgs, ...profile.themeArgs, "--no-session", "--no-extensions", "--no-skills", "--no-mcp",
      "--no-context-files", "--no-prompt-templates"], {
      cwd: options.workspace,
      name: "xterm-256color",
      cols: 80,
      rows: 24,
      env: { ...env, COLORTERM: "truecolor", PI_CODING_AGENT_DIR: profile.path },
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
          await profile.close();
        } finally {
          options.publish({ type: "exit", code: exitCode, signal });
          settled.resolve();
        }
      })().catch(console.error);
    });
    return {
      done: settled.promise,
      write(text: string) { if (!exited) pty.write(text); },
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
  } catch (error) {
    await profile.close();
    throw error;
  }
}
