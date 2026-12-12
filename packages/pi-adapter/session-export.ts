import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { type AgentSession, parseSessionEntries, type SessionEntry, type SessionHeader, SessionManager } from "@earendil-works/pi-coding-agent";
import { type SessionExportContents, type SessionExportKind, sessionExportLimit } from "../contracts/session-export.js";
import { privateDirectory, readPrivateFile } from "../policy/private-files.js";

const stagePrefix = "snapshot-";
const stagingDirectory = (dataDir: string) => privateDirectory(join(dataDir, "session-export-staging"));

export async function clearSessionExportStaging(dataDir: string) {
  const directory = stagingDirectory(dataDir);
  const items = await readdir(directory, { withFileTypes: true });
  await Promise.all(items.filter((entry) => entry.isDirectory() && /^snapshot-[a-zA-Z0-9]{6}$/.test(entry.name))
    .map(({ name }) => rm(join(directory, name), { recursive: true, force: true })));
}

interface HtmlSessionData {
  header: SessionHeader;
  entries: SessionEntry[];
  leafId: string | null;
  systemPrompt?: string;
  tools?: unknown[];
  renderedTools?: object;
}

function inspect(format: SessionExportKind, data: HtmlSessionData): SessionExportContents {
  const parents = new Set(data.entries.map(({ parentId }) => parentId));
  const messages = data.entries.flatMap((entry) => entry.type === "message" ? [entry.message] : []);
  return { format, entries: data.entries.length, branchTips: data.entries.filter(({ id }) => !parents.has(id)).length, leaf: data.leafId,
    system: Boolean(data.systemPrompt) || messages.some(({ role }) => role === "system"),
    tools: Boolean(data.tools?.length || data.renderedTools) || messages.some((message) =>
      message.role === "toolResult" || (message.role === "assistant" && message.content.some(({ type }) => type === "toolCall")) ||
      (message.role === "system" && Boolean(message.toolsAdded?.length))),
    attachments: data.entries.some((entry) => {
      const content = entry.type === "message" && "content" in entry.message ? entry.message.content
        : entry.type === "custom_message" ? entry.content : undefined;
      return Array.isArray(content) && content.some((part) => part?.type === "image");
    }),
    workspacePath: Boolean(data.header.cwd),
    metadata: format !== "redacted-html" && data.entries.some(({ type }) => type !== "message"),
  };
}

export function htmlData(bytes: Buffer): HtmlSessionData {
  const encoded = /<script id="session-data" type="application\/json">([A-Za-z0-9+/=]+)<\/script>/.exec(bytes.toString("utf8"))?.[1];
  if (!encoded) throw new Error("The locked Pi HTML exporter did not produce a session snapshot.");
  return JSON.parse(Buffer.from(encoded, "base64").toString("utf8")) as HtmlSessionData;
}

async function redactedHtml(directory: string, output: string, entries: readonly SessionEntry[]) {
  const filtered = SessionManager.inMemory("");
  const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } };
  const first = Date.UTC(2000, 0, 1);
  for (const [index, entry] of entries.entries()) {
    if (entry.type !== "message") continue;
    const { message } = entry;
    const timestamp = first + index;
    if (message.role === "user") filtered.appendMessage({ role: "user", content: "[Message omitted]", timestamp });
    if (message.role === "assistant" && message.content.some(({ type }) => type === "text")) {
      filtered.appendMessage({ role: "assistant", content: [{ type: "text", text: "[Reply omitted]" }], api: "openai-completions",
        provider: "redacted", model: "redacted", stopReason: "stop", usage, timestamp });
    }
  }
  const source = join(directory, "redacted.jsonl");
  const header = { ...filtered.getHeader(), timestamp: new Date(first).toISOString(), cwd: "" };
  await writeFile(source, `${[header, ...filtered.getEntries()].map((entry) => JSON.stringify(entry)).join("\n")}\n`, { flag: "wx", mode: 0o600 });
  await htmlFromFile(source, output);
}

async function htmlFromFile(source: string, output: string) {
  // The public interactive export accepts the live session. The locked CLI helper accepts a filtered file.
  const { exportFromFile } = await import(new URL("core/export-html/index.js", import.meta.resolve("@earendil-works/pi-coding-agent")).href) as {
    exportFromFile(input: string, options: { outputPath: string; themeName: string }): Promise<string>;
  };
  await exportFromFile(source, { outputPath: output, themeName: "light" });
}

export async function exportPiSession(options: {
  format: SessionExportKind;
  session: AgentSession;
  manager: SessionManager;
  dataDir: string;
  persisted?: Buffer;
  share?: "radius" | "branch-html";
}) {
  const { format, session, manager } = options;
  if (format === "tree") {
    if (!options.persisted) throw new Error("Save a normal session before backing up the tree.");
    const [header, ...entries] = parseSessionEntries(options.persisted.toString("utf8")) as [SessionHeader, ...SessionEntry[]];
    return { snapshot: options.persisted, contents: inspect(format, { header, entries, leafId: entries.at(-1)?.id ?? null }) };
  }
  if (format === "html" && !options.share && !options.persisted) throw new Error("Save a normal session before exporting native HTML.");
  const directory = await mkdtemp(join(stagingDirectory(options.dataDir), stagePrefix));
  try {
    if (format === "branch") {
      const path = join(directory, "branch.jsonl");
      if (options.share === "radius") {
        // Use the same branch serializer and trailing pi.share entry as Pi 1.8.0 /share.
        const { exportSessionForShare } = await import(new URL("modes/interactive/session-share.js",
          import.meta.resolve("@earendil-works/pi-coding-agent")).href) as {
          exportSessionForShare(file: string, session: AgentSession): void;
        };
        exportSessionForShare(path, session);
      } else session.exportToJsonl(path);
      const snapshot = readPrivateFile(path, sessionExportLimit);
      if (!snapshot) throw new Error("Pi did not write the active-branch export.");
      const [header, ...entries] = parseSessionEntries(snapshot.toString("utf8")) as [SessionHeader, ...SessionEntry[]];
      const tail = entries.at(-1);
      if (options.share === "radius") {
        if (tail?.type !== "custom" || tail.customType !== "pi.share") throw new Error("Missing Pi sharing metadata.");
        const { systemPrompt, tools } = tail.data as Pick<HtmlSessionData, "systemPrompt" | "tools">;
        return { snapshot, contents: inspect(format, { header, entries, leafId: tail.parentId, systemPrompt, tools }) };
      }
      return { snapshot, contents: inspect(format, { header, entries, leafId: tail?.id ?? null }) };
    }
    const path = join(directory, "session.html");
    if (options.share === "branch-html") {
      const source = join(directory, "active.jsonl");
      session.exportToJsonl(source);
      await htmlFromFile(source, path);
    } else if (format === "html") await session.exportToHtml(path);
    else await redactedHtml(directory, path, manager.getBranch());
    const snapshot = readPrivateFile(path, sessionExportLimit);
    if (!snapshot) throw new Error("Pi did not write the reviewed HTML export.");
    return { snapshot, contents: inspect(format, htmlData(snapshot)) };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
