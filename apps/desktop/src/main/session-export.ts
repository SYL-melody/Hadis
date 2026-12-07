import { createHash, randomUUID } from "node:crypto";
import { realpathSync, statSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { type BrowserWindow, clipboard, dialog } from "electron";
import type { DesktopReply, DesktopRequest } from "../../../../packages/contracts/desktop.js";
import { sessionExportLimit, type SessionExportPreview } from "../../../../packages/contracts/session-export.js";
import { writePrivateFile } from "../../../../packages/policy/private-files.js";
import { isWithin } from "../../../../packages/policy/workspace-read.js";
import type { EngineClient } from "./engine-client.js";

type ExportCommand = Extract<DesktopRequest, {
  action: "previewSessionExport" | "saveSessionExport" | "discardSessionExport" | "copyLastReply";
}>;
type Scope = Pick<ExportCommand, "workspaceId" | "sessionId" | "generation">;
const lifetime = 5 * 60_000;

export function sessionExportCommands({ window, engine, dataDir, signal, checkWorkspace }: {
  window: BrowserWindow;
  engine: EngineClient;
  dataDir: string;
  signal: AbortSignal;
  checkWorkspace(id: string): Promise<unknown>;
}) {
  let pending: { scope: Scope; preview: SessionExportPreview; snapshot: Buffer; revision: string; stateRevision: number } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function clear() {
    if (timer) clearTimeout(timer);
    timer = undefined;
    pending = undefined;
  }
  signal.addEventListener("abort", clear, { once: true });
  const reply = (): Extract<DesktopReply, { ok: true }> => ({ ok: true, state: engine.state });

  function assertSession({ workspaceId, sessionId, generation }: Scope, revision?: number) {
    const { workspace, session, status } = engine.state;
    if (signal.aborted || status !== "idle" || workspace?.id !== workspaceId || session?.id !== sessionId ||
        session.generation !== generation || (revision !== undefined && engine.state.revision !== revision)) {
      throw new Error("The session changed. Preview the export again.");
    }
  }

  return async (command: ExportCommand): Promise<DesktopReply> => {
    const { action, workspaceId, sessionId, generation } = command;
    const scope = { workspaceId, sessionId, generation };
    if (action === "discardSessionExport") {
      if (pending?.preview.id === command.previewId && pending.scope.workspaceId === workspaceId &&
          pending.scope.sessionId === sessionId && pending.scope.generation === generation) clear();
      return reply();
    }
    await checkWorkspace(workspaceId);
    assertSession(scope);

    if (action === "copyLastReply") {
      const revision = engine.state.revision;
      const result = await engine.send({ kind: "lastAssistantText", ...scope });
      if (!result.ok) return result;
      await checkWorkspace(workspaceId);
      assertSession(scope, revision);
      if (!result.lastAssistantText) throw new Error("There is no assistant reply to copy.");
      await clipboard.writeText(result.lastAssistantText);
      return reply();
    }

    if (action === "previewSessionExport") {
      clear();
      const stateRevision = engine.state.revision;
      const result = await engine.send({ kind: "stageSessionExport", format: command.format, ...scope });
      if (!result.ok) return result;
      assertSession(scope, stateRevision);
      const artifact = result.sessionArtifact;
      if (!artifact || artifact.contents.format !== command.format || !(artifact.snapshot instanceof Uint8Array) ||
          artifact.snapshot.length === 0 || artifact.snapshot.length > sessionExportLimit) throw new Error("The export snapshot is unavailable.");
      const snapshot = Buffer.from(artifact.snapshot);
      const preview = { ...artifact.contents, id: randomUUID(), bytes: snapshot.length,
        sha256: createHash("sha256").update(snapshot).digest("hex") };
      pending = { scope, preview, snapshot, revision: artifact.revision, stateRevision };
      timer = setTimeout(clear, lifetime);
      timer.unref();
      return { ...reply(), sessionExport: preview };
    }

    const selected = pending;
    if (!selected || selected.preview.id !== command.previewId || selected.scope.workspaceId !== workspaceId ||
        selected.scope.sessionId !== sessionId || selected.scope.generation !== generation) {
      throw new Error("The export preview expired. Preview it again.");
    }
    assertSession(scope, selected.stateRevision);
    const { format } = selected.preview;
    const extension = format === "branch" || format === "tree" ? "jsonl" : "html";
    const chosen = await dialog.showSaveDialog(window, {
      defaultPath: `Hadis-${format}-${sessionId.slice(0, 8)}.${extension}`,
      filters: [{ name: extension === "jsonl" ? "Pi JSONL" : "HTML", extensions: [extension] }],
    });
    if (chosen.canceled || !chosen.filePath) return reply();
    const parentPath = dirname(chosen.filePath);
    const parent = realpathSync(parentPath);
    const target = join(parent, basename(chosen.filePath));
    if (extname(target).toLowerCase() !== `.${extension}`) throw new Error(`Use the .${extension} extension for this export.`);
    if (isWithin(dataDir, target)) throw new Error("Choose a destination outside the Hadis data directory.");
    const folder = statSync(parent, { bigint: true });
    await checkWorkspace(workspaceId);
    const checked = await engine.send({ kind: "checkSessionExport", ...scope, revision: selected.revision });
    if (!checked.ok) { clear(); return checked; }
    assertSession(scope, selected.stateRevision);
    if (pending !== selected) throw new Error("The export preview expired. Preview it again.");
    const currentFolder = statSync(parent, { bigint: true });
    if (realpathSync(parentPath) !== parent || !currentFolder.isDirectory() || currentFolder.dev !== folder.dev || currentFolder.ino !== folder.ino) {
      throw new Error("The selected destination folder changed. Choose it again.");
    }
    if (!writePrivateFile(target, selected.snapshot, "create")) throw new Error("The destination already exists. Choose a new filename.");
    clear();
    return { ...reply(), sessionExported: true };
  };
}
