import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { localModelEndpoint, localModelId, localModelKey, localProviderId } from "../contracts/local-model.js";
import type { PiAppearance } from "../contracts/appearance.js";
import type { PiTuiMode } from "../contracts/terminal.js";
import { compatibilityKeybindings, inspectPiTheme, normalizePiAppearance } from "./appearance.js";

export interface PiCliHost {
  execPath: string;
  electron: boolean;
  resourcesDirectory?: string;
}

export interface ReviewedPiShell {
  shellPath: string;
  shellCommandPrefix: string;
}

export function piCliRuntime(host: PiCliHost) {
  const sdk = fileURLToPath(import.meta.resolve("@earendil-works/pi-coding-agent"));
  const cli = join(dirname(sdk), "bundle", "cli.js");
  const node = host.resourcesDirectory
    ? join(host.resourcesDirectory, "node", ...(process.platform === "win32" ? ["node.exe"] : ["bin", "node"]))
    : host.execPath;
  const env: NodeJS.ProcessEnv = { PI_OFFLINE: "1" };
  for (const name of ["HOME", "USER", "LOGNAME", "LANG", "LC_ALL", "TMPDIR", "TEMP", "TMP", "SystemRoot", "WINDIR"]) {
    const value = process.env[name];
    if (value !== undefined) env[name] = value;
  }
  if (host.resourcesDirectory) {
    const windows = env.SystemRoot ?? "C:\\Windows";
    const system = process.platform === "win32" ? [join(windows, "System32"), windows] : ["/usr/bin", "/bin", "/usr/sbin", "/sbin"];
    env.PATH = [dirname(node), ...system].join(delimiter);
  }
  else if (host.electron) env.ELECTRON_RUN_AS_NODE = "1";
  return { node, cli, env };
}

export async function prepareCompatibilityProfile(
  dataDir: string, endpoint?: string, appearance?: PiAppearance, mode?: PiTuiMode, sessionFile?: string, shell?: ReviewedPiShell,
) {
  const baseUrl = endpoint ? localModelEndpoint(endpoint).href : undefined;
  const path = await mkdtemp(join(dataDir, "compatibility-tui-"));
  const close = () => rm(path, { recursive: true, force: true });
  let modelArgs: string[] = [];
  try {
    if (baseUrl) {
      const models = { providers: { [localProviderId]: {
        api: "openai-completions", baseUrl, apiKey: localModelKey,
        models: [{ id: localModelId, reasoning: false, compat: { supportsMidConvoSystemMessages: false } }],
      } } };
      await writeFile(join(path, "models.json"), JSON.stringify(models), { mode: 0o600 });
      modelArgs = ["--provider", localProviderId, "--model", localModelId, "--thinking", "off"];
    }
    const themeArgs = ["--no-themes"];
    const { keybindings, interrupt } = compatibilityKeybindings(appearance?.keybindings ?? "{}");
    await writeFile(join(path, "keybindings.json"), JSON.stringify(keybindings), { mode: 0o600 });
    if (appearance) {
      const reviewed = normalizePiAppearance(appearance);
      if (reviewed.theme === "custom") {
        const themePath = join(path, "previewed-theme.json");
        const name = inspectPiTheme(reviewed.customTheme, true).raw?.name as string;
        await writeFile(themePath, reviewed.customTheme, { mode: 0o600 });
        themeArgs.push("--theme", themePath, "--use-theme", name);
      } else {
        themeArgs.push("--use-theme", reviewed.theme);
      }
    }
    const sessionArgs = sessionFile ? ["--session", sessionFile, "--session-dir", join(path, "sessions")] : ["--no-session"];
    const tuiArgs = [...modelArgs, ...themeArgs, ...sessionArgs, "--no-extensions", "--no-skills", "--no-mcp",
      "--no-context-files", "--no-prompt-templates"];
    if (shell) {
      await writeFile(join(path, "settings.json"), JSON.stringify(shell), { mode: 0o600 });
      tuiArgs.push("--no-approve");
    }
    if (mode) tuiArgs.push("--tui-mode", mode);
    return { path, modelArgs, tuiArgs, interrupt, close };
  } catch (error) {
    await close();
    throw error;
  }
}
