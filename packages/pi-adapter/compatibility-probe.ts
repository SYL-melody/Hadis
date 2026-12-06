import { execFile } from "node:child_process";
import { mkdtemp, realpath, rm } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import type { CompatibilityProbe } from "../contracts/desktop.js";
import { type PiCliHost, piCliRuntime } from "./cli-runtime.js";

const run = promisify(execFile);

export async function probeCompatibility(options: PiCliHost & {
  workspace: string;
  dataDirectory: string;
  confirm: () => Promise<boolean>;
  assertCurrent: () => void;
}): Promise<CompatibilityProbe> {
  options.assertCurrent();
  if (!(await options.confirm())) return { mode: "compatibility", status: "denied" };
  options.assertCurrent();

  const { node, cli, env } = piCliRuntime(options);
  const agentDir = await mkdtemp(join(options.dataDirectory, "compatibility-"));
  try {
    const cwd = await realpath(options.workspace);
    options.assertCurrent();
    if (cwd !== options.workspace) throw new Error("The compatibility workspace changed.");
    // Compatibility smoke only accepts the fixed CLI version command.
    const result = await run(node, [cli, "--version"], {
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
