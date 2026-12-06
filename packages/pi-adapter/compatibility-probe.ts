import { execFile } from "node:child_process";
import { mkdtemp, realpath, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { CompatibilityProbe } from "../contracts/desktop.js";

const run = promisify(execFile);

export async function probeCompatibility(options: {
  workspace: string;
  dataDirectory: string;
  execPath: string;
  electron: boolean;
  confirm: () => Promise<boolean>;
  assertCurrent: () => void;
}): Promise<CompatibilityProbe> {
  options.assertCurrent();
  if (!(await options.confirm())) return { mode: "compatibility", status: "denied" };
  options.assertCurrent();

  const pi = fileURLToPath(import.meta.resolve("@earendil-works/pi-coding-agent"));
  const cli = join(dirname(pi), "bundle", "cli.js");
  const env: Record<string, string> = {};
  for (const name of ["SystemRoot", "WINDIR", "TEMP", "TMP", "TMPDIR"]) {
    const value = process.env[name];
    if (value !== undefined) env[name] = value;
  }
  if (options.electron) env.ELECTRON_RUN_AS_NODE = "1";
  const agentDir = await mkdtemp(join(options.dataDirectory, "compatibility-"));
  try {
    const cwd = await realpath(options.workspace);
    options.assertCurrent();
    if (cwd !== options.workspace) throw new Error("The compatibility workspace changed.");
    // Compatibility smoke only accepts the fixed CLI version command.
    const result = await run(options.execPath, [cli, "--version"], {
      cwd,
      env: { ...env, PI_CODING_AGENT_DIR: agentDir },
      timeout: 8000,
      maxBuffer: 8192,
      windowsHide: true,
      encoding: "utf8",
    });
    const piVersion = result.stdout.trim();
    if (!/^\d+\.\d+\.\d+$/.test(piVersion))
      throw new Error("The compatibility Pi version could not be verified.");
    return { mode: "compatibility", status: "completed", piVersion };
  } finally {
    await rm(agentDir, { recursive: true, force: true });
  }
}
