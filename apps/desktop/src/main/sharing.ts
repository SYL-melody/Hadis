import { randomUUID } from "node:crypto";
import { readdirSync, realpathSync, statSync, unlinkSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { app, type BrowserWindow, dialog } from "electron";
import type { DesktopReply, DesktopRequest, WorkspaceGrant } from "../../../../packages/contracts/desktop.js";
import type { PermissionEvent, PermissionResult } from "../../../../packages/contracts/permissions.js";
import { sessionExportLimit, type SessionExportKind } from "../../../../packages/contracts/session-export.js";
import type { ShareDestination, SharePreview, SharingResult } from "../../../../packages/contracts/sharing.js";
import { reportFiles, reportZip, reviewPayload } from "../../../../packages/pi-adapter/share-payload.js";
import { privateDirectory, writePrivateFile } from "../../../../packages/policy/private-files.js";
import { isWithin } from "../../../../packages/policy/workspace-read.js";
import { publish, resolveTarget, sha256 } from "../../../../packages/runner/share-delivery.js";
import type { EngineClient } from "./engine-client.js";

type Request = Extract<DesktopRequest, { action: "sharing" }>;
type Scope = Pick<Request, "workspaceId" | "sessionId" | "generation">;
interface Plan {
  scope: Scope;
  stateRevision: number;
  settingsRevision: string;
  snapshotRevision?: string;
  bytes: Buffer;
  preview: SharePreview;
  target?: Awaited<ReturnType<typeof resolveTarget>>;
  choice?: ShareDestination;
}

export function pendingShares(dataDir: string, workspaceId: string) {
  const directory = privateDirectory(join(dataDir, "share-receipts", workspaceId));
  return { directory, receipts: () => readdirSync(directory).filter(name => /^pending-[0-9a-f-]{36}$/.test(name)) };
}

export function sharingCommands(options: {
  window: BrowserWindow; dataDir: string; engine: EngineClient; signal: AbortSignal;
  zh(): boolean;
  settings(workspace: WorkspaceGrant): Promise<{ preferred: ShareDestination; revision: string }>;
  currentFolder(id: string): Promise<WorkspaceGrant>;
  ask(message: string, detail: string, signal: AbortSignal): Promise<boolean>;
  audit(workspace: string, action: PermissionEvent["action"], result: PermissionResult, session?: string): void;
}) {
  const { window, engine, dataDir, currentFolder, ask, settings } = options;
  const tr = (cn: string, en: string) => options.zh() ? cn : en;
  const reply = (sharing: SharingResult): DesktopReply => ({ ok: true, state: engine.state, sharing });
  let pending: Plan | undefined;
  let running: { plan: Plan; stop: AbortController } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function forget() {
    clearTimeout(timer);
    pending = undefined;
  }
  options.signal.addEventListener("abort", forget, { once: true });
  function assertCurrent(scope: Scope, revision?: number) {
    const state = engine.state;
    if (options.signal.aborted || state.status !== "idle" || state.workspace?.id !== scope.workspaceId ||
      state.session?.id !== scope.sessionId || state.session?.generation !== scope.generation ||
      (revision !== undefined && revision !== state.revision)) throw new Error("Session changed. Preview again.");
  }

  async function handle(request: Request): Promise<DesktopReply> {
    const { workspaceId, sessionId, generation, operation: op } = request;
    const scope = { workspaceId, sessionId, generation };
    const owns = (plan?: Plan) => plan && workspaceId === plan.scope.workspaceId && sessionId === plan.scope.sessionId &&
      generation === plan.scope.generation;
    if (op.kind === "cancel") {
      if (running && owns(running.plan) && running.plan.preview.id === op.id) running.stop.abort();
      if (pending && owns(pending) && pending.preview.id === op.id) forget();
      return reply({ outcome: "cancelled" });
    }
    const workspace = await currentFolder(workspaceId);
    assertCurrent(scope);
    const { directory, receipts } = pendingShares(dataDir, workspaceId);
    const sessionScope = () => {
      if (!sessionId || !generation) throw new Error("Select a session before sharing its contents.");
      return { workspaceId, sessionId, generation };
    };
    if (!sessionId && (op.kind === "preview" || op.kind === "publish" || (op.kind === "report" && op.transcript)))
      throw new Error("Select a session before sharing its contents.");
    const audit = (action: PermissionEvent["action"], result: PermissionResult) => options.audit(workspaceId, action, result, sessionId);
    const config = await settings(workspace);
    assertCurrent(scope);
    if (op.kind === "status" || op.kind === "acknowledge") {
      const files = receipts();
      if (op.kind === "acknowledge" && files.length && await ask(
        tr("已核对未确认的分享？", "Reviewed the unconfirmed uploads?"),
        tr("仅清除本机提醒，不会再次上传或撤回远端内容。", "Dismiss local warnings only. No retry or remote deletion."), options.signal)) {
        await currentFolder(workspaceId);
        assertCurrent(scope);
        for (const name of files) unlinkSync(join(directory, name));
      }
      return reply({ preferred: config.preferred, uncertain: receipts().length });
    }

    if (op.kind === "preview" || op.kind === "report") {
      forget();
      const stateRevision = engine.state.revision;
      const controller = AbortSignal.any([options.signal, AbortSignal.timeout(60_000)]);
      const stage = async (format: SessionExportKind, share?: "radius" | "branch-html") => {
        const result = await engine.send({ kind: "stageSessionExport", ...sessionScope(), format, share });
        const artifact = result.ok ? result.sessionArtifact : undefined;
        if (!artifact || !(artifact.snapshot instanceof Uint8Array) || !artifact.snapshot.length ||
            artifact.snapshot.length > sessionExportLimit || artifact.contents.format !== format)
          throw new Error("Could not prepare the session. Review the selected range.");
        return artifact;
      };
      let data: Omit<Plan, "scope" | "settingsRevision" | "stateRevision" | "preview">;
      let view: Omit<SharePreview, "id" | "expires" | "bytes" | "sha256">;
      if (op.kind === "report") {
        const artifact = op.transcript ? await stage("branch") : undefined;
        const files = reportFiles(op, engine.state, app.getVersion(), artifact && Buffer.from(artifact.snapshot));
        data = { bytes: await reportZip(dataDir, files), snapshotRevision: artifact?.revision };
        view = { destination: "report", account: "SYL-melody/Hadis", endpoint: "ZIP", range: op.transcript ? "branch" : "diagnostics",
          text: files.map(({ name, data }) => name + "\n" + data).join("\n"), sensitive: false };
      } else {
        const target = await resolveTarget(op.destination, workspace.root, controller, async (file, endpoint) => {
          const allowed = await ask(tr("检查 GitHub CLI 的当前账户？", "Check the active GitHub CLI account?"),
            [file, endpoint, tr("使用已登录凭据核对 GitHub 账户，上传前将复核。此步不发送会话。", "Verify the GitHub account now and before upload. No conversation is sent in either check.")].join("\n"),
            controller);
          audit("share.account", allowed ? "allowed" : "denied");
          return allowed;
        });
        const { destination, account, endpoint, viewer } = target;
        if (destination === "radius" && op.range !== "branch") throw new Error("Radius only accepts the active branch.");
        const artifact = destination === "radius" ? await stage("branch", "radius") :
          await stage(op.range === "redacted" ? "redacted-html" : "html", op.range === "branch" ? "branch-html" : undefined);
        data = { target, bytes: Buffer.from(artifact.snapshot), choice: op.destination, snapshotRevision: artifact.revision };
        view = { destination, account, endpoint, viewer, range: op.range, contents: artifact.contents,
          ...reviewPayload(data.bytes, destination === "gist") };
      }
      controller.throwIfAborted();
      assertCurrent(scope, stateRevision);
      const preview = { ...view, id: randomUUID(), expires: Date.now() + 300_000, bytes: data.bytes.length, sha256: sha256(data.bytes) };
      pending = { ...data, preview, scope, stateRevision, settingsRevision: config.revision };
      timer = setTimeout(forget, 300_000);
      timer.unref();
      return reply({ preview });
    }

    const plan = pending;
    if (!plan || !owns(plan) || plan.preview.id !== op.id) throw new Error("Preview expired. Prepare a new preview.");
    forget(); // Consume before the first prompt, including refusal and cancellation.
    const { preview, bytes, target, choice } = plan;
    const action = target ? target.destination === "radius" ? "share.radius" : "share.gist" : "report.export";
    const stop = new AbortController();
    const signal = AbortSignal.any([stop.signal, options.signal, AbortSignal.timeout(Math.max(0, Math.min(120_000, preview.expires - Date.now())))]);
    running = { plan, stop };
    let dispatched = false;
    const receipt = join(directory, "pending-" + preview.id);
    function verify() {
      signal.throwIfAborted();
      assertCurrent(scope, plan?.stateRevision);
      if (Date.now() >= preview.expires || preview.bytes !== bytes.length || preview.sha256 !== sha256(bytes) || preview.sensitive)
        throw new Error("Preview changed.");
    }
    async function recheck() {
      verify();
      const current = await currentFolder(workspaceId);
      if ((await settings(current)).revision !== plan?.settingsRevision) throw new Error("Sharing configuration changed.");
      if (plan?.snapshotRevision) {
        const result = await engine.send({ kind: "checkSessionExport", ...sessionScope(), revision: plan.snapshotRevision });
        if (!result.ok) throw new Error("Snapshot changed.");
      }
      verify();
    }
    try {
      verify();
      if (config.revision !== plan.settingsRevision) throw new Error("Settings changed.");
      if (op.kind === "saveReport" && !target) {
        const selected = await dialog.showSaveDialog(window, { defaultPath: "Hadis-report.zip", filters: [{ name: "ZIP", extensions: ["zip"] }] });
        if (selected.canceled || !selected.filePath) { audit(action, "cancelled"); return reply({ outcome: "cancelled" }); }
        const folder = dirname(selected.filePath);
        const parent = realpathSync(folder);
        const identity = statSync(parent, { bigint: true });
        const path = join(parent, basename(selected.filePath));
        await recheck();
        const current = statSync(parent, { bigint: true });
        if (realpathSync(folder) !== parent || identity.dev !== current.dev || identity.ino !== current.ino ||
            isWithin(dataDir, path) || extname(path).toLowerCase() !== ".zip" || !writePrivateFile(path, bytes, "create"))
          throw new Error("Choose a new ZIP path.");
        audit(action, "applied");
        return reply({ outcome: "saved" });
      }
      if (op.kind !== "publish" || !target || !choice || preview.sha256 !== op.sha256) throw new Error("Invalid preview.");
      const c = preview.contents;
      const allowed = await ask(tr("仅批准上传本次预览的文件？", "Upload this exact preview once?"), [
        target.endpoint, target.account, target.viewer,
        target.destination === "radius" ? tr("组织可见 · JSONL", "Organization access · JSONL")
          : tr("持链接者可查看 · 非公开 Gist HTML", "Anyone with the link · secret Gist HTML"),
        preview.range === "all" ? tr("包含所有已加载分支", "All loaded branches") :
          preview.range === "redacted" ? tr("脱敏活动分支", "Redacted active branch") : tr("仅活动分支", "Active branch only"),
        c?.system && tr("含系统提示", "Includes system instructions"), c?.tools && tr("含工具数据", "Includes tool data"),
        c?.attachments && tr("含图片", "Includes images"), c?.workspacePath && tr("含本机路径", "Includes local paths"),
        String(bytes.length) + " bytes", "SHA-256 " + preview.sha256,
      ].filter(Boolean).join("\n"), signal);
      if (!allowed) { audit(action, "denied"); return reply({ outcome: "cancelled" }); }
      audit(action, "allowed");
      const outcome = await publish(target, choice, workspace.root, bytes, signal, recheck, () => {
        verify();
        if (!writePrivateFile(receipt, Buffer.from(JSON.stringify({ action, at: Date.now() })), "create"))
          throw new Error("Pending receipt exists.");
        dispatched = true;
      });
      unlinkSync(receipt);
      audit(action, outcome.outcome === "uploaded" ? "applied" : "failed");
      return reply(outcome);
    } catch {
      audit(action, stop.signal.aborted ? "cancelled" : signal.aborted ? "expired" : dispatched ? "failed" : "revoked");
      return reply({ outcome: dispatched ? "unknown" : stop.signal.aborted ? "cancelled" : "unsent", uncertain: receipts().length });
    } finally { running = undefined; }
  }
  return handle;
}
