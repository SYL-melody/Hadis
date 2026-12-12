import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { DEFAULT_RADIUS_GATEWAY } from "@earendil-works/pi-ai/providers/radius-config";
import { parseSessionEntries } from "@earendil-works/pi-coding-agent";
import type { DesktopState } from "../contracts/desktop.js";
import type { SharingAction } from "../contracts/sharing.js";
import { sessionExportLimit } from "../contracts/session-export.js";
import { privateDirectory, readPrivateFile } from "../policy/private-files.js";
import { htmlData } from "./session-export.js";

export const radiusGateway = DEFAULT_RADIUS_GATEWAY;
export function radiusUpload(origin = radiusGateway) {
  const url = new URL("/v1/artifacts", origin);
  url.searchParams.set("visibility", "organization");
  url.searchParams.set("title", "Pi session");
  return url.href;
}

export function viewerBase() {
  const viewer = new URL(process.env.PI_SHARE_VIEWER_URL || "https://pi.dev/session/");
  if (viewer.protocol !== "https:" || viewer.username || viewer.password || viewer.hash || viewer.search)
    throw new Error("Check PI_SHARE_VIEWER_URL. Use an HTTPS viewer without query, credentials or fragment.");
  return viewer.href;
}

export function reportGateway() {
  const url = new URL(process.env.PI_RADIUS_GATEWAY || radiusGateway);
  if ((url.protocol !== "https:" && !(url.protocol === "http:" && url.hostname === "127.0.0.1")) ||
    url.username || url.password || url.search || url.hash || url.pathname !== "/") throw new Error("Invalid Pi report gateway.");
  return url.origin;
}

const mask = "[redacted]";
const secretKey = /(?:authorization|cookie|password|passphrase|credential|secret|api[_-]?key|(?:access|refresh|id)[_-]?token|^token$)/i;
export function redactText(value: string) {
  return value
    .replace(/-----BEGIN [\w ]*PRIVATE KEY-----[\s\S]*?(?:-----END [\w ]*PRIVATE KEY-----|$)/g, mask)
    .replace(/\b(?:Basic|Bearer)\s+[^\s"',;]+/gi, mask)
    .replace(/\b(?:gh[pousr]_|github_pat_|sk-|xox[baprs]-)[\w.-]{6,}/gi, mask)
    .replace(/(?:^|[^\w])[\w.-]{0,128}(?:api[_-]?key|secret|credential|password|passwd|cookie|token|authorization|passphrase)["']?\s*[:=]\s*(?:"[^"\n]*"|'[^'\n]*'|[^\s,;]+)/gi, " " + mask)
    .replace(/https?:\/\/[^\s"'<>]+@[^\s"'<>]+/gi, mask);
}

// Inspect the serialized data, including the base64 session block, never execute an HTML preview.
export function reviewPayload(bytes: Buffer, html: boolean) {
  const data = html ? htmlData(bytes) : bytes.toString("utf8").trimEnd().split("\n").map(line => JSON.parse(line));
  let sensitive = false;
  const text = JSON.stringify(data, (key, value) => {
    if (secretKey.test(key) && value && typeof value !== "number") {
      sensitive = true;
      return mask;
    }
    if (typeof value !== "string") return value;
    const clean = redactText(value);
    if (clean !== value) sensitive = true;
    return clean;
  }, 2);
  if (text.length > sessionExportLimit) throw new Error("This preview is too large.");
  return { sensitive, text };
}

function diagnosticText(value: string, root?: string) {
  const scrubbed = redactText(value);
  return (root ? scrubbed.replaceAll(root, "[workspace]") : scrubbed)
    .replace(/(?:https?|file):\/\/[^\s"'<>]+/gi, "[url]")
    .replace(/(?:\/(?:Users|home|private|var|tmp|Volumes)\/|[A-Z]:[\\/])[^\s"']+/gi, "[path]")
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[email]");
}

export function reportFiles(plan: Extract<SharingAction, { kind: "report" }>, state: DesktopState, version: string, branch?: Buffer) {
  const clean = (text: string) => diagnosticText(text, state.workspace?.root);
  const metadata = {
    project: "SYL-melody/Hadis", description: clean(plan.description),
    versions: plan.versions ? { hadis: version, pi: "1.8.0", electron: process.versions.electron,
      node: process.versions.node, platform: process.platform, architecture: process.arch } : undefined,
  };
  const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
  const files = [{ name: "report.json", data: json(metadata) }];
  if (plan.diagnostics) {
    // Allowlist counters and enums. Never include exception strings, auth files, raw configuration or host names.
    files.push({ name: "diagnostics.json", data: json({
      lastRun: state.lastRun, retryCount: state.retryCount, modelConfigured: state.modelConfigured,
      tools: state.activeTools.length, changes: state.changes.length, shell: state.controlledShell,
      resourceReload: state.resourceReload, modelDiagnostics: state.modelDiagnostics.length, errorPresent: !!state.error,
    }) });
  }
  if (plan.transcript) {
    if (!branch) throw new Error("Preview the active branch again.");
    const messages = parseSessionEntries(branch.toString("utf8")).flatMap(entry => {
      if (entry.type !== "message") return [];
      const { role } = entry.message;
      if (role !== "user" && role !== "assistant") return [];
      const { content } = entry.message;
      const text = typeof content === "string" ? content : content.map(part => part.type === "text" ? part.text : "").join("");
      return text ? [{ role, text: clean(text) }] : [];
    });
    files.push({ name: "conversation.json", data: json(messages) });
  }
  return files;
}

export async function reportZip(dataDir: string, files: { name: string; data: string }[]) {
  // Use the locked Pi ZIP implementation with the Hadis-specific set of reviewed files.
  const { writeZipArchive } = await import(new URL("utils/zip.js", import.meta.resolve("@earendil-works/pi-coding-agent")).href) as {
    writeZipArchive(path: string, entries: typeof files): Promise<void>;
  };
  const directory = await mkdtemp(join(privateDirectory(join(dataDir, "session-export-staging")), "snapshot-"));
  try {
    const file = join(directory, "report.zip");
    await writeZipArchive(file, files);
    const bytes = readPrivateFile(file, sessionExportLimit);
    if (!bytes?.length) throw new Error("Report unavailable.");
    return bytes;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
