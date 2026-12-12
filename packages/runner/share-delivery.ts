import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, isAbsolute, join, resolve } from "node:path";
import type { ShareDestination, SharingResult } from "../contracts/sharing.js";
import { radiusUpload, viewerBase } from "../pi-adapter/share-payload.js";
import { isWithin } from "../policy/workspace-read.js";

export const sha256 = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");

function fixtureOrigin() {
  const raw = process.env.HADIS_TEST_SHARE_URL;
  if (raw === undefined) return;
  if (!process.env.HADIS_DATA_DIR || !/^http:\/\/127\.0\.0\.1:\d+$/.test(raw) || !new URL(raw).port)
    throw new Error("An isolated loopback fixture is required.");
  return raw;
}

export function githubBinary(root: string) {
  const fixture = fixtureOrigin();
  const candidates = fixture ? [process.env.PATH?.split(delimiter)[0]] : process.platform === "win32"
    ? [join(process.env.ProgramFiles ?? "C:\\Program Files", "GitHub CLI")]
    : ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"];
  for (const dir of candidates) {
    if (!dir || !isAbsolute(dir)) continue;
    const path = join(dir, process.platform === "win32" ? "gh.exe" : "gh");
    if (!existsSync(path)) continue;
    const actual = realpathSync(path);
    if (!isWithin(root, actual) && statSync(actual).isFile()) return actual;
  }
}

function binaryRevision(path: string) {
  const { dev, ino, size, ctimeNs } = statSync(path, { bigint: true });
  return [dev, ino, size, ctimeNs].join("/");
}

interface Cli {
  file: string;
  revision: string;
  fixture?: string;
}

function gh(cli: Cli, args: string[], signal: AbortSignal, token?: string, input?: Buffer): Promise<string> {
  signal.throwIfAborted();
  if (binaryRevision(cli.file) !== cli.revision || realpathSync(cli.file) !== cli.file) throw new Error("GitHub CLI changed.");
  const env: NodeJS.ProcessEnv = {
    GH_HOST: "github.com", GH_PROMPT_DISABLED: "1", GH_NO_UPDATE_NOTIFIER: "1", GH_NO_EXTENSION_UPDATE_NOTIFIER: "1",
    PATH: process.platform === "win32" ? join(process.env.SystemRoot ?? "C:\\Windows", "System32") : "/usr/bin:/bin",
  };
  for (const key of ["HOME", "USERPROFILE", "APPDATA", "SystemRoot", "LANG", "TMPDIR"]) env[key] = process.env[key];
  if (cli.fixture) {
    // Never pass a real account to a synthetic receiver.
    env.HADIS_TEST_SHARE_URL = cli.fixture;
    env.HOME = resolve(process.env.HADIS_DATA_DIR ?? "");
    env.GH_CONFIG_DIR = join(env.HOME, "synthetic-gh");
  }
  if (token) env.GH_TOKEN = token;
  return new Promise((accept, reject) => {
    const child = spawn(cli.file, args, { cwd: env.HOME ?? homedir(), env, signal,
      stdio: ["pipe", "pipe", "ignore"], windowsHide: true, shell: false });
    let output = "";
    const fail = () => reject(new Error("GitHub CLI unavailable. Check gh auth login and gist permissions."));
    child.on("error", fail);
    child.stdin.on("error", fail);
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", chunk => {
      if (output.length + chunk.length > 8192) { child.kill(); fail(); }
      else output += chunk;
    });
    child.on("close", code => code === 0 ? accept(output.trim()) : fail());
    child.stdin.end(input);
  });
}

type Target = {
  destination: "radius" | "gist"; endpoint: string; account: string; viewer?: string;
  revision: string; cli?: Cli;
};

function radiusCredential() {
  // No gateway override for a production Radius key. An isolated fixture always uses synthetic credentials.
  if (fixtureOrigin()) return process.env.HADIS_TEST_RADIUS === "1" ? "synthetic-radius" : undefined;
  return process.env.RADIUS_API_KEY?.trim() || undefined;
}

export async function resolveTarget(choice: ShareDestination, root: string, signal: AbortSignal,
  approveCli: (path: string, endpoint: string) => Promise<boolean>): Promise<Target> {
  const fixture = fixtureOrigin();
  const key = choice === "gist" ? undefined : radiusCredential();
  if (key) {
    const revision = sha256(key);
    return { destination: "radius", endpoint: radiusUpload(fixture), account: "Radius · " + revision.slice(0, 12), revision };
  }
  if (choice === "radius") throw new Error("Radius authentication unavailable. Configure RADIUS_API_KEY.");
  const file = githubBinary(root);
  if (!file) throw new Error("GitHub CLI (gh) unavailable. Install gh and run gh auth login.");
  const cli = { file, revision: binaryRevision(file), fixture };
  if (!await approveCli(file, (fixture ?? "https://api.github.com") + "/user")) throw new Error("GitHub account check declined.");
  const token = await gh(cli, ["auth", "token", "--hostname", "github.com"], signal);
  if (!token) throw new Error("GitHub CLI is signed out.");
  const account = await gh(cli, ["api", "--hostname", "github.com", "user", "--jq", ".login"], signal, token);
  if (!/^[a-z\d-]{1,39}$/i.test(account)) throw new Error("Invalid GitHub account.");
  return { destination: "gist", endpoint: (fixture ?? "https://api.github.com") + "/gists",
    account, revision: sha256(token), viewer: viewerBase(), cli };
}

export async function publish(target: Target, choice: ShareDestination, root: string, bytes: Buffer,
  signal: AbortSignal, beforeSend: () => Promise<void>, dispatch: () => void): Promise<SharingResult> {
  const { cli, account, revision, destination, endpoint } = target;
  const fixture = fixtureOrigin();
  const token = cli ? await gh(cli, ["auth", "token", "--hostname", "github.com"], signal) : radiusCredential();
  if (!token || sha256(token) !== revision) throw new Error("Sharing authorization changed.");
  if (cli && await gh(cli, ["api", "--hostname", "github.com", "user", "--jq", ".login"], signal, token) !== account)
    throw new Error("GitHub account changed.");
  await beforeSend();
  signal.throwIfAborted();
  if (cli) {
    if (destination !== "gist" || choice === "radius" || endpoint !== (fixture ?? "https://api.github.com") + "/gists" || fixture !== cli.fixture || target.viewer !== viewerBase() ||
      githubBinary(root) !== cli.file || binaryRevision(cli.file) !== cli.revision ||
      (choice === "auto" && radiusCredential())) throw new Error("Sharing destination changed.");
    dispatch();
    // stdin is the immutable reviewed file, so another process cannot replace a temporary filename.
    const link = await gh(cli, ["gist", "create", "--public=false", "--filename", "session.html", "-"], signal, token, bytes);
    const match = /^https:\/\/gist\.github\.com\/([a-z\d-]+)\/([a-f\d]{5,64})$/i.exec(link);
    if (!match || match[1].toLowerCase() !== account.toLowerCase()) throw new Error("Unconfirmed Gist.");
    return { outcome: "uploaded", url: link, viewer: target.viewer + "#" + match[2] };
  }
  if (destination !== "radius" || choice === "gist" || token !== radiusCredential() || endpoint !== radiusUpload(fixture))
    throw new Error("Sharing destination changed.");
  dispatch();
  const response = await fetch(endpoint, { method: "POST", headers: {
    Authorization: "Bearer " + token, "Content-Type": "application/x-ndjson", "Content-Length": String(bytes.length),
  }, body: new Uint8Array(bytes), redirect: "error", signal });
  if (response.status >= 400 && response.status < 500 && response.status !== 408) {
    await response.body?.cancel();
    return { outcome: "rejected" };
  }
  if (!response.ok || !response.body) throw new Error("Unconfirmed Radius upload.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 65536) throw new Error("Invalid Radius receipt.");
      chunks.push(value);
    }
  } finally { await reader.cancel(); }
  const receipt = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  const url = new URL(receipt.artifact.canonical_url);
  if (url.username || url.password || url.origin !== new URL(endpoint).origin) throw new Error("Invalid Radius link.");
  return { outcome: "uploaded", url: url.href };
}
