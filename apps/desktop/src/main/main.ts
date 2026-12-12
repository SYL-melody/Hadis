import { createHash, randomUUID } from "node:crypto";
import { accessSync, constants, mkdirSync, realpathSync, statSync } from "node:fs";
import { mkdir, realpath, unlink } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
  Menu,
  MessageChannelMain,
  type MessagePortMain,
  nativeTheme,
  shell,
} from "electron";
import { guiConflicts, type UiAppearance } from "../../../../packages/contracts/appearance.js";
import { type DesktopReply, type DesktopRequest, desktopRequest, type WorkspaceGrant } from "../../../../packages/contracts/desktop.js";
import { type LocalModelProfile, localModelEndpoint, localModelProfiles } from "../../../../packages/contracts/local-model.js";
import { localMcpEndpoint } from "../../../../packages/contracts/mcp.js";
import { EDIT_APPROVAL_TTL_MS, type ApprovalScope, type EditProposal } from "../../../../packages/contracts/approval.js";
import type { FileChange } from "../../../../packages/contracts/chat.js";
import type { ConfigScope, PiSettingsView } from "../../../../packages/contracts/pi-config.js";
import type { PermissionAuditFilter, PermissionEvent, PermissionResult, WorkspacePermissionsView } from "../../../../packages/contracts/permissions.js";
import { parseShellDraft, type PiTuiMode, type TerminalShell } from "../../../../packages/contracts/terminal.js";
import { instructionFilenames } from "../../../../packages/contracts/workspace-files.js";
import type { WorkbenchPreferences } from "../../../../packages/contracts/workspace.js";
import { probeCompatibility } from "../../../../packages/pi-adapter/compatibility-probe.js";
import { inspectPiTheme, normalizePiAppearance, reviewPiAppearance } from "../../../../packages/pi-adapter/appearance.js";
import { clearUnreferencedResources } from "../../../../packages/pi-adapter/resource-catalog.js";
import { readSessionImport } from "../../../../packages/pi-adapter/session-import.js";
import { clearSessionExportStaging } from "../../../../packages/pi-adapter/session-export.js";
import { readOwnedSession, workspaceSessionDirectory } from "../../../../packages/pi-adapter/session-history.js";
import { controlledPiPreferences, redactPiSettings, resolvePiSettings } from "../../../../packages/pi-adapter/settings-layers.js";
import { acquireTerminalLease, assertSessionUnleased, writeTerminalSnapshot } from "../../../../packages/pi-adapter/terminal-session.js";
import { privateDirectory, readPrivateFile, writePrivateFile } from "../../../../packages/policy/private-files.js";
import { type AppliedFileChange, prepareWorkspaceEdit } from "../../../../packages/policy/workspace-edit.js";
import { listWorkspaceFiles, openWorkspaceFile, resolveWorkspaceEntry } from "../../../../packages/policy/workspace-files.js";
import { matchingPermissions } from "../../../../packages/policy/workspace-permissions.js";
import { isWithin } from "../../../../packages/policy/workspace-read.js";
import { startCompatibilityPty, startShellPty, terminalShellPath } from "../../../../packages/runner/compatibility-pty.js";
import { EngineClient } from "./engine-client.js";
import { mcpCommands } from "./mcp-commands.js";
import { configureMcpFixture } from "./mcp-fixture.js";
import { systemMcpKeySealer } from "./mcp-platform-storage.js";
import { previewPiImport } from "./pi-import.js";
import { readPiSettingsLayer, reviewPiSettings } from "./pi-settings.js";
import { resourceCommands } from "./resource-commands.js";
import { sharingCommands, pendingShares } from "./sharing.js";
import { reportGateway, viewerBase } from "../../../../packages/pi-adapter/share-payload.js";
import { githubBinary } from "../../../../packages/runner/share-delivery.js";
import { shareDestination } from "../../../../packages/contracts/sharing.js";
import { sessionExportCommands } from "./session-export.js";
import { automationCommands } from "./automation.js";
import { terminalTabs } from "./terminal-tabs.js";
import { inspectWorkspace, workspaceDirectory, WorkspaceStore } from "./workspace-store.js";

const renderer = join(import.meta.dirname, "../renderer/index.html");
const rendererUrl = pathToFileURL(renderer).href;
const alternateData = process.env.HADIS_DATA_DIR;
if (alternateData) {
  const isolated = resolve(alternateData);
  mkdirSync(isolated, { recursive: true, mode: 0o700 });
  app.setPath("userData", isolated);
}

function trustedFrame(event: IpcMainEvent | IpcMainInvokeEvent, window: BrowserWindow): boolean {
  if (window.isDestroyed()) return false;
  return (
    event.sender === window.webContents &&
    event.senderFrame === window.webContents.mainFrame &&
    event.senderFrame?.url === rendererUrl
  );
}

async function runApp() {
  await app.whenReady();
  const appData = join(app.getPath("userData"), "m0-2");
  await mkdir(appData, { recursive: true, mode: 0o700 });
  const dataDir = await realpath(appData);
  await clearSessionExportStaging(dataDir);
  await clearUnreferencedResources(dataDir).catch(() => console.error("Could not clean up unused resource revisions."));
  const profileDir = privateDirectory(join(dataDir, "pi-agent"));
  const store = await WorkspaceStore.open(dataDir);
  let zh: boolean;
  function applyAppearance(ui: UiAppearance) {
    zh = ui.locale === "system" ? app.getLocale().toLowerCase().startsWith("zh") : ui.locale === "zh-CN";
    nativeTheme.themeSource = ui.theme;
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      ...(process.platform === "darwin" ? [{ label: "Hadis", submenu: [
        { role: "about", label: zh ? "关于 Hadis" : "About Hadis" },
        { type: "separator" },
        { role: "hide", label: zh ? "隐藏 Hadis" : "Hide Hadis" },
        { role: "quit", label: zh ? "退出 Hadis" : "Quit Hadis" },
      ] } satisfies Electron.MenuItemConstructorOptions] : []),
      { label: zh ? "编辑" : "Edit", submenu: [
        { role: "undo", label: zh ? "撤销" : "Undo" },
        { role: "redo", label: zh ? "重做" : "Redo" },
        { type: "separator" },
        { role: "cut", label: zh ? "剪切" : "Cut" },
        { role: "copy", label: zh ? "复制" : "Copy" },
        { role: "paste", label: zh ? "粘贴" : "Paste" },
        { role: "selectAll", label: zh ? "全选" : "Select All" },
      ] },
      { label: zh ? "窗口" : "Window", submenu: [
        { role: "minimize", label: zh ? "最小化" : "Minimize" },
        { role: "togglefullscreen", label: zh ? "全屏" : "Full Screen" },
        { role: "close", label: zh ? "关闭窗口" : "Close Window" },
      ] },
    ]));
  }
  applyAppearance(store.appearance().settings.ui);
  let modelEndpoint = "";
  if (process.env.HADIS_MODEL_URL) {
    try { modelEndpoint = localModelEndpoint(process.env.HADIS_MODEL_URL).href; }
    catch { console.error("HADIS_MODEL_URL must be a local model fixture URL."); }
  }
  const configuredMcp = process.env.HADIS_MCP_URL;
  let mcpEndpoint = "";
  if (configuredMcp) {
    try {
      mcpEndpoint = localMcpEndpoint(configuredMcp).href;
    } catch {
      console.error("HADIS_MCP_URL must be an approved local MCP fixture URL.");
    }
  }
  const window = new BrowserWindow({
    width: 1040,
    height: 760,
    minWidth: 680,
    minHeight: 560,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#1b1e1e" : "#ffffff",
    ...(process.platform === "darwin" ? {
      titleBarStyle: "hidden" as const,
      trafficLightPosition: { x: 18, y: 20 },
    } : {}),
    webPreferences: {
      preload: join(import.meta.dirname, "../preload/preload.cjs"),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  window.webContents.session.setPermissionRequestHandler((_contents, _permission, decide) => decide(false));
  window.webContents.session.setPermissionCheckHandler(() => false);

  let stream: MessagePortMain | undefined;
  let choosing = false;
  let closing = false;
  let storeClosed = false;
  let resources: string[] = [];
  let importPlan: Awaited<ReturnType<typeof previewPiImport>> | undefined;
  let sessionImport: { workspaceId: string; path: string; previewId: string; sourceSha256: string } | undefined;
  let appliedPreferences: WorkbenchPreferences = {};
  let settingsPending = false;
  const fileUndo = new Map<string, { workspaceId: string; identity: string | undefined; change: AppliedFileChange }>();
  const windowLifetime = new AbortController();
  window.once("closed", () => windowLifetime.abort());
  let auditSession: string | undefined;
  const auditedChanges = new Set<string>();
  const piHost = {
    execPath: process.execPath,
    electron: true,
    resourcesDirectory: app.isPackaged ? process.resourcesPath : undefined,
  };

  async function ask(message: string, detail: string, signal?: AbortSignal): Promise<boolean> {
    const result = await dialog.showMessageBox(window, {
      type: "question",
      message,
      detail,
      buttons: zh ? ["允许", "拒绝"] : ["Allow", "Deny"],
      defaultId: 1,
      cancelId: 1,
      signal,
    });
    return result.response === 0;
  }
  const terminals = terminalTabs(window, () => zh, ask);

  let managedMcp: ReturnType<typeof mcpCommands>;
  let mcpWorkspace: string | undefined;
  const engine = new EngineClient(
    dataDir,
    modelEndpoint,
    (state) => {
      if (mcpWorkspace !== state.workspace?.id) {
        managedMcp?.reset();
        mcpWorkspace = state.workspace?.id;
      }
      if (auditSession !== state.session?.id) { auditSession = state.session?.id; auditedChanges.clear(); }
      for (const change of state.changes) {
        if (auditedChanges.has(change.id)) continue;
        auditedChanges.add(change.id);
        audit(state.workspace?.id, change.operation ?? "file.edit", "applied", state.session?.id);
      }
      stream?.postMessage(state);
    },
    (approval, signal) => confirmEdit(approval, signal, approval.scope),
    mcpEndpoint,
    (event) => recordPermission(event),
    (review,signal) => managedMcp.review(review,signal),
  );
  managedMcp = mcpCommands({ engine,window,dataDir,sealer:systemMcpKeySealer(),zh:() => zh,currentFolder:requireCurrentFolder,ask,audit });

  function recordPermission(event: PermissionEvent) {
    if (storeClosed) return;
    try { store.auditPermission(event); }
    catch { console.error("The permission audit event could not be saved."); }
  }

  function audit(workspaceId: string | undefined, action: PermissionEvent["action"], result: PermissionResult, sessionId?: string) {
    if (workspaceId) recordPermission({ at: Date.now(), workspaceId, sessionId: sessionId ?? null, action, result });
  }

  async function confirmEdit(approval: EditProposal, signal: AbortSignal, scope?: Pick<ApprovalScope, "workspaceId" | "sessionId">) {
    const workspaceId = scope?.workspaceId ?? engine.state.workspace?.id;
    const sessionId = scope?.sessionId ?? engine.state.session?.id;
    const detail = [
      ...(scope ? [scope.sessionId, approval.operation ?? "file.edit"] : []),
      engine.state.workspace?.root ?? "",
      JSON.stringify(approval.path),
      approval.creates ? (zh ? "新建文件" : "Create a file") : (zh ? "原内容 " : "Before ") + JSON.stringify(approval.before),
      (zh ? "改后内容 " : "After ") + JSON.stringify(approval.after),
    ].join("\n\n");
    let allow = false;
    try {
      allow = await ask(zh ? "仅批准此文件变更一次？" : "Allow this file change once?", detail, signal);
      return allow && !signal.aborted;
    } finally {
      if (!scope) audit(workspaceId, approval.operation ?? "file.edit", signal.aborted
        ? (signal.reason?.name === "TimeoutError" ? "expired" : "cancelled") : (allow ? "allowed" : "denied"), sessionId);
    }
  }

  function libraryReply(state = engine.state): Extract<DesktopReply, { ok: true }> {
    return { ok: true, state, appearance: store.appearance(),
      library: { recents: store.list(), resources, preferences: store.preferences().settings } };
  }

  async function loadSettings(workspace: WorkspaceGrant | null, baseline = store.preferences().settings) {
    const [user, project] = await Promise.all([
      readPiSettingsLayer("user", profileDir),
      workspace ? readPiSettingsLayer("project", workspace.root, workspace.readFiles) : undefined,
    ]);
    const preferences = controlledPiPreferences(baseline, user.config, project?.config);
    return { user, project, preferences, resolved: resolvePiSettings(user.config, project?.config) };
  }

  async function syncPreferences(baseline = store.preferences().settings) {
    const { preferences } = await loadSettings(engine.state.workspace, baseline);
    const reply = await engine.send({ kind: "preferences", settings: preferences });
    if (reply.ok) {
      appliedPreferences = preferences;
      settingsPending = false;
    }
    return reply;
  }

  async function commitModels(baseline: ReturnType<WorkspaceStore["models"]>, profiles: LocalModelProfile[]) {
    const next = localModelProfiles.parse(profiles);
    const result = await engine.send({ kind: "models", profiles: next });
    if (!result.ok) return result;
    try {
      store.saveModels(baseline.revision, next);
    } catch (error) {
      await engine.send({ kind: "models", profiles: store.models().profiles });
      throw error;
    }
    return libraryReply(result.state);
  }

  async function localChange(action: () => Promise<DesktopReply>): Promise<DesktopReply> {
    if (engine.state.status !== "idle") return { ok: false, error: "Stop the current run before changing the workbench." };
    choosing = true;
    try {
      return await action();
    } finally {
      choosing = false;
    }
  }

  function themeFile(request: Extract<DesktopRequest, { action: "importPiTheme" | "exportPiTheme" }>): Promise<DesktopReply> {
    const filters = [{ name: "Pi theme JSON", extensions: ["json"] }];
    return localChange(async () => {
      if (request.action === "importPiTheme") {
        const result = await dialog.showOpenDialog(window, { properties: ["openFile"], filters });
        if (result.canceled || !result.filePaths[0]) return { ok: true, state: engine.state };
        if (windowLifetime.signal.aborted) throw new Error("The workbench closed before theme import.");
        const text = readPrivateFile(await realpath(result.filePaths[0]), 128 * 1024)?.toString("utf8");
        if (!text) throw new Error("Choose a readable Pi theme JSON file.");
        const { errors } = inspectPiTheme(text, true);
        if (errors[0]) throw new Error(errors[0]);
        return { ok: true, state: engine.state, importedPiTheme: text };
      }

      const saved = store.appearance();
      if (saved.revision !== request.revision) throw new Error("Appearance changed. Open this settings pane again.");
      const { themeJson } = reviewPiAppearance(saved.settings.pi);
      if (!themeJson) throw new Error("Choose a file-based theme to export.");
      const result = await dialog.showSaveDialog(window, { defaultPath: "hadis-pi-theme.json", filters });
      if (result.canceled || !result.filePath) return { ok: true, state: engine.state };
      const target = join(await realpath(dirname(result.filePath)), basename(result.filePath));
      if (windowLifetime.signal.aborted || store.appearance().revision !== saved.revision) throw new Error("The theme export is out of date.");
      if (!writePrivateFile(target, Buffer.from(themeJson), "create")) throw new Error("Choose a new filename for the theme export.");
      return { ok: true, state: engine.state, themeExported: true };
    });
  }

  async function authorizeWorkspace(id: string, folder: Awaited<ReturnType<typeof workspaceDirectory>>) {
    const { root, identity } = folder;
    const found = await inspectWorkspace(root);
    const names: readonly string[] = [...instructionFilenames, ".pi/SYSTEM.md", ".pi/APPEND_SYSTEM.md"];
    const instructions = found.filter((path) => names.includes(path));
    const rules = await currentRules(root);
    const discloseInstructions = rules.find(({ kind }) => kind === "instructions")?.allow ?? await ask(
      zh ? "允许将工作区指令发送给所选模型？" : "Send workspace instructions to the selected model?",
      [root, ...instructions].join("\n"),
    );
    const readFiles = rules.find(({ kind }) => kind === "read")?.allow ?? await ask(
      zh ? "允许 Hadis 文件浏览器和 Pi read 工具读取此工作区？" : "Allow the Hadis file browser and Pi read tool to read this workspace?",
      root,
    );
    const current = await workspaceDirectory(root);
    if (closing || window.isDestroyed() || current.root !== root || current.identity !== identity) {
      throw new Error("The selected directory changed before it could be opened.");
    }
    if (rules.length) {
      const checked = await currentRules(root);
      for (const kind of ["read", "instructions"] as const) {
        if (rules.find((rule) => rule.kind === kind)?.id !== checked.find((rule) => rule.kind === kind)?.id) {
          throw new Error("The remembered directory rules changed. Select the workspace again.");
        }
      }
    }
    audit(id, "workspace.instructions", discloseInstructions ? "allowed" : "denied");
    audit(id, "workspace.read", readFiles ? "allowed" : "denied");
    return { found, grant: { id, root, identity, discloseInstructions, readFiles } };
  }

  async function openWorkspace(id: string, folder: Awaited<ReturnType<typeof workspaceDirectory>>): Promise<DesktopReply> {
    const { found, grant } = await authorizeWorkspace(id, folder);
    const { preferences } = await loadSettings(grant);
    const bound = await engine.send({ kind: "bindWorkspace", grant, settings: preferences });
    if (!bound.ok) return bound;
    appliedPreferences = preferences;
    settingsPending = false;
    sessionImport = undefined;
    fileUndo.clear();
    store.remember({ id, ...folder });
    resources = found;
    return { ...libraryReply(bound.state), sharing: { uncertain: pendingShares(dataDir, id).receipts().length } };
  }

  async function requireCurrentFolder(workspaceId: string) {
    const { workspace } = engine.state;
    if (!workspace || workspace.id !== workspaceId || closing) throw new Error("Workspace ownership changed.");
    const saved = store.require(workspaceId);
    const current = await workspaceDirectory(saved.root);
    if (saved.root !== workspace.root || current.root !== saved.root || current.identity !== saved.identity) {
      throw new Error("The current workspace changed. Select it again to continue.");
    }
    return workspace;
  }

  async function requireFileAccess(workspaceId: string) {
    const workspace = await requireCurrentFolder(workspaceId);
    if (!workspace.readFiles) throw new Error(zh ? "此工作区未授权读取文件。" : "Workspace file reads have not been authorized.");
    return workspace;
  }

  function verifyWorkspaceIdentity(workspace: WorkspaceGrant) {
    const current = statSync(workspace.root, { bigint: true });
    if (realpathSync(workspace.root) !== workspace.root || !current.isDirectory() || workspace.identity !== `${current.dev}:${current.ino}`) {
      throw new Error("The approved workspace directory changed.");
    }
  }

  async function currentRules(root: string) {
    const matching = matchingPermissions(store.permissionRules(), root);
    const valid = await Promise.all(matching.map(async (rule) => {
      const folder = await workspaceDirectory(rule.root).catch(() => undefined);
      return folder?.root === rule.root && folder.identity === rule.identity;
    }));
    return matching.filter((_, index) => valid[index]);
  }

  async function inspectPermissions(workspaceId: string, filter?: PermissionAuditFilter): Promise<WorkspacePermissionsView> {
    const workspace = await requireCurrentFolder(workspaceId);
    const rules = (await currentRules(workspace.root)).map(({ identity: _identity, ...rule }) => rule);
    return { active: { read: workspace.readFiles, instructions: workspace.discloseInstructions }, rules,
      audit: store.permissionAudit(workspaceId, filter) };
  }

  async function applyPermission(workspace: WorkspaceGrant, readFiles: boolean, discloseInstructions: boolean) {
    const { preferences } = await loadSettings({ ...workspace, readFiles, discloseInstructions });
    const result = await engine.send({ kind: "workspaceAccess", workspaceId: workspace.id, readFiles, discloseInstructions, settings: preferences });
    if (result.ok) {
      appliedPreferences = preferences;
      settingsPending = false;
    }
    return result;
  }

  function changePermission(request: Extract<DesktopRequest, { action: "changePermission" }>): Promise<DesktopReply> {
    return localChange(async () => {
      const workspace = await requireCurrentFolder(request.workspaceId);
      const kind = request.permission;
      const session = engine.state.session?.id;
      const destination = request.remember && request.includeDescendants
        ? (zh ? "此工作区及子目录" : "This workspace and its descendants") : (zh ? "此工作区" : "This workspace");
      const subject = kind === "read" ? (zh ? "读取工作区文件" : "Read workspace files") : (zh ? "向模型发送获准指令" : "Send approved instructions to the model");
      const review = request.allow || request.remember;
      const accepted = !review || await ask(request.allow ? (zh ? "允许工作区权限？" : "Allow workspace access?")
        : (zh ? "记住拒绝规则？" : "Remember a deny rule?"), [subject, workspace.root, destination].join("\n"), windowLifetime.signal);
      if (!accepted || windowLifetime.signal.aborted) {
        audit(workspace.id, `workspace.${kind}`, windowLifetime.signal.aborted ? "cancelled" : "denied", session);
        return { ok: true, state: engine.state, workspacePermissions: await inspectPermissions(workspace.id) };
      }
      await requireCurrentFolder(workspace.id);
      const result = await applyPermission(workspace, kind === "read" ? request.allow : workspace.readFiles,
        kind === "instructions" ? request.allow : workspace.discloseInstructions);
      if (!result.ok) return result;
      if (request.remember) store.savePermissionRule(store.require(workspace.id), kind, request.allow, request.includeDescendants);
      else if (!request.allow) store.clearPermissionRules(workspace.id, kind);
      audit(workspace.id, `workspace.${kind}`, request.allow ? "allowed" : "revoked", session);
      return { ...result, workspacePermissions: await inspectPermissions(workspace.id) };
    });
  }

  function clearPermissions(request: Extract<DesktopRequest, { action: "clearPermissionRules" }>): Promise<DesktopReply> {
    return localChange(async () => {
      const workspace = await requireCurrentFolder(request.workspaceId);
      const result = await applyPermission(workspace, request.permission === "instructions" && workspace.readFiles,
        request.permission === "read" && workspace.discloseInstructions);
      if (!result.ok) return result;
      store.clearPermissionRules(request.workspaceId, request.permission);
      for (const kind of request.permission ? [request.permission] : ["read", "instructions"] as const) {
        audit(workspace.id, `workspace.${kind}`, "revoked", result.state.session?.id);
      }
      return { ...result, workspacePermissions: await inspectPermissions(workspace.id) };
    });
  }

  function exportPermissionAudit(request: Extract<DesktopRequest, { action: "exportPermissionAudit" }>): Promise<DesktopReply> {
    return localChange(async () => {
      const { audit: records } = await inspectPermissions(request.workspaceId, request.filter);
      const selected = await dialog.showSaveDialog(window, { defaultPath: "Hadis-permission-audit.json", filters: [{ name: "JSON", extensions: ["json"] }] });
      if (selected.canceled || !selected.filePath) return libraryReply();
      await requireCurrentFolder(request.workspaceId);
      const path = resolve(selected.filePath);
      const target = join(await realpath(dirname(path)), basename(path));
      if (!writePrivateFile(target, Buffer.from(`${JSON.stringify({ version: 1, records }, null, 2)}\n`), "create")) {
        throw new Error("Choose a new filename for the audit export.");
      }
      return { ok: true, state: engine.state, auditExported: true };
    });
  }

  async function currentSettings(workspaceId: string | undefined): Promise<PiSettingsView> {
    const workspace = workspaceId ? await requireCurrentFolder(workspaceId) : null;
    const { user, project, preferences, resolved } = await loadSettings(workspace);
    return { user: user.layer, project: project?.layer, effective: redactPiSettings(resolved.effective),
      tools: { configured: resolved.configuredTools, active: engine.state.activeTools, hardDisabled: resolved.hardDisabled },
      pendingReload: settingsPending || JSON.stringify(preferences) !== JSON.stringify(appliedPreferences) };
  }

  function settingsRoot(scope: ConfigScope, workspaceId?: string) {
    if (scope === "user") return Promise.resolve(profileDir);
    if (!workspaceId) throw new Error("Select an authorized workspace for project settings.");
    return requireFileAccess(workspaceId).then(({ root }) => root);
  }

  function writePiSettings(request: Extract<DesktopRequest, { action: "writePiSettings" }>): Promise<DesktopReply> {
    return localChange(async () => {
      const root = await settingsRoot(request.scope, request.workspaceId);
      const review = await reviewPiSettings(request.scope, root, request.revision, request.text);
      const signal = AbortSignal.any([windowLifetime.signal, AbortSignal.timeout(EDIT_APPROVAL_TTL_MS)]);
      const workspace = engine.state.workspace?.id;
      const assertCurrent = () => {
        signal.throwIfAborted();
        if (closing || engine.state.workspace?.id !== workspace || engine.state.status !== "idle") throw new Error("The settings scope changed.");
      };
      await review.apply({ signal, assertCurrent, async approve(_proposal, approvalSignal) {
        const detail = [review.baseline.path, review.before ?? (zh ? "原文件缺失或 JSON 已损坏" : "Missing file or invalid JSON"), review.after].join("\n\n");
        const allowed = await ask(zh ? "保存此层 Pi 设置？" : "Save this Pi settings layer?", detail, approvalSignal);
        audit(workspace, "settings.write", approvalSignal.aborted ? "cancelled" : (allowed ? "allowed" : "denied"), engine.state.session?.id);
        if (!allowed || approvalSignal.aborted) throw new Error("The settings write was declined.");
        await settingsRoot(request.scope, request.workspaceId);
      } }, request.requestId, async (original, revision) => {
        const sealer = systemMcpKeySealer();
        if (!(await sealer.available())) throw new Error("System secure storage is required to preserve the original settings.");
        const directory = privateDirectory(join(dataDir, "config-backups"));
        writePrivateFile(join(directory, `${request.scope}-${revision}.bin`), await sealer.seal(original.toString("base64")), "create");
      });
      audit(workspace, "settings.write", "applied", engine.state.session?.id);
      settingsPending = true;
      await syncPreferences();
      const library = libraryReply();
      return library.ok ? { ...library, piSettings: await currentSettings(request.workspaceId) } : library;
    });
  }

  function reloadPiSettings(workspaceId?: string): Promise<DesktopReply> {
    return localChange(async () => {
      if (workspaceId) await requireCurrentFolder(workspaceId);
      settingsPending = true;
      const loaded = await syncPreferences();
      if (!loaded.ok) return loaded;
      const library = libraryReply(loaded.state);
      return library.ok ? { ...library, piSettings: await currentSettings(workspaceId) } : library;
    });
  }

  function ownsFileAccess(workspace: WorkspaceGrant) {
    const current = engine.state.workspace;
    return !closing && current?.id === workspace.id && current.root === workspace.root && current.identity === workspace.identity && current.readFiles;
  }

  async function fileCommand(request: Extract<DesktopRequest, { action: "listFiles" | "openFile" | "revealFile" }>): Promise<DesktopReply> {
    const workspace = await requireFileAccess(request.workspaceId);
    const state = engine.state;
    if (request.action === "listFiles") {
      const files = await listWorkspaceFiles(workspace.root, request.directory, request.search);
      if (!ownsFileAccess(workspace)) throw new Error("Workspace ownership changed.");
      return { ok: true, state, files };
    }
    if (request.action === "openFile") {
      const file = await openWorkspaceFile(workspace.root, request.path);
      if (!ownsFileAccess(workspace)) throw new Error("Workspace ownership changed.");
      return { ok: true, state, file };
    }
    const { candidate } = await resolveWorkspaceEntry(workspace.root, request.path);
    if (!ownsFileAccess(workspace)) throw new Error("Workspace ownership changed.");
    shell.showItemInFolder(candidate);
    return { ok: true, state };
  }

  function saveFile(request: Extract<DesktopRequest, { action: "saveFile" }>): Promise<DesktopReply> {
    return localChange(async () => {
      const workspace = await requireFileAccess(request.workspaceId);
      const plan = prepareWorkspaceEdit(workspace.root, request.path, "file.write");
      const currentDigest = plan.exists ? createHash("sha256").update(plan.original()).digest("hex") : null;
      if (currentDigest !== request.digest) throw new Error(zh ? "文件已在外部更改。重新读取后再预览。" : "The file changed on disk. Reload it before reviewing the edit.");
      const signal = AbortSignal.any([windowLifetime.signal, AbortSignal.timeout(EDIT_APPROVAL_TTL_MS)]);
      const assertCurrent = () => {
        signal.throwIfAborted();
        if (!ownsFileAccess(workspace) || engine.state.status !== "idle") throw new Error("The file edit scope changed.");
      };
      let receipt: FileChange | undefined;
      await plan.commit(request.text, request.requestId, {
        signal,
        assertCurrent,
        async approve(proposal, decisionSignal) {
          if (!(await confirmEdit(proposal, decisionSignal))) throw new Error(zh ? "已拒绝文件变更。" : "File change declined.");
          await requireFileAccess(request.workspaceId);
          assertCurrent();
        },
        applied(change) {
          const id = randomUUID();
          fileUndo.set(id, { workspaceId: request.workspaceId, identity: workspace.identity, change });
          if (fileUndo.size > 50) fileUndo.delete(fileUndo.keys().next().value ?? "");
          receipt = { id, path: change.path, before: change.before, after: change.after, undone: false };
        },
      }, signal);
      audit(workspace.id, "file.write", "applied", engine.state.session?.id);
      const file = await openWorkspaceFile(workspace.root, request.path);
      return { ok: true, state: engine.state, file, fileChange: receipt };
    });
  }

  function undoWorkspaceFile(request: Extract<DesktopRequest, { action: "undoWorkspaceFile" }>): Promise<DesktopReply> {
    return localChange(async () => {
      const workspace = await requireFileAccess(request.workspaceId);
      const receipt = fileUndo.get(request.changeId);
      if (receipt?.workspaceId !== workspace.id || receipt.identity !== workspace.identity) throw new Error("This workspace file change can no longer be undone.");
      receipt.change.undo();
      fileUndo.delete(request.changeId);
      return { ok: true, state: engine.state };
    });
  }

  function changeInstructions(request: Extract<DesktopRequest, { action: "setInstructionDisclosure" | "allowInstructionRoot" }>): Promise<DesktopReply> {
    return localChange(async () => {
      const { workspaceId, sessionId, generation } = request;
      const workspace = await requireCurrentFolder(workspaceId);
      let roots = workspace.instructionRoots ?? [];
      let enabled = workspace.discloseInstructions;
      if (request.action === "setInstructionDisclosure") {
        enabled = request.enabled;
        if (enabled && !workspace.discloseInstructions && !(await ask(
          zh ? "允许发送获准目录中的指令？" : "Send instructions from the approved directories?",
          [workspace.root, ...roots.map(({ root }) => root)].join("\n"), windowLifetime.signal,
        ))) return libraryReply();
      } else {
        if (!enabled) throw new Error("Enable instruction disclosure before approving another source.");
        const selected = await dialog.showOpenDialog(window, {
          title: request.source === "user" ? (zh ? "选择用户指令目录" : "Choose a user instruction directory")
            : (zh ? "选择工作区祖先目录" : "Choose a workspace ancestor"), properties: ["openDirectory"],
        });
        if (selected.canceled || selected.filePaths.length !== 1) return libraryReply();
        const folder = await workspaceDirectory(selected.filePaths[0]);
        if (folder.root === workspace.root || (request.source === "ancestor" && !isWithin(folder.root, workspace.root))) {
          throw new Error("Choose a different directory with the requested scope.");
        }
        const candidates = [...instructionFilenames, ...(request.source === "user" ? ["SYSTEM.md", "APPEND_SYSTEM.md"] : [])];
        if (!(await ask(zh ? "允许此目录的指令发送给模型？" : "Send instructions from this directory to the model?",
          [folder.root, ...candidates].join("\n"), windowLifetime.signal))) return libraryReply();
        const current = await workspaceDirectory(folder.root);
        if (current.root !== folder.root || current.identity !== folder.identity) throw new Error("The approved directory changed.");
        roots = roots.filter((item) => item.root !== folder.root && !(item.kind === "user" && request.source === "user"));
        if (roots.length >= 4) throw new Error("At most four extra instruction directories can be approved.");
        roots.push({ kind: request.source, ...folder });
      }
      await requireCurrentFolder(workspaceId);
      const result = await engine.send({ kind: "instructionAccess", workspaceId, sessionId, generation,
        discloseInstructions: enabled, instructionRoots: roots });
      if (result.ok) audit(workspaceId, "workspace.instructions", enabled ? "allowed" : "revoked", sessionId);
      return result.ok ? libraryReply(result.state) : result;
    });
  }

  function pickSessionImport(workspaceId: string): Promise<DesktopReply> {
    return localChange(async () => {
      sessionImport = undefined;
      await requireCurrentFolder(workspaceId);
      const selected = await dialog.showOpenDialog(window, {
        title: zh ? "导入会话副本" : "Import a session copy",
        properties: ["openFile"], filters: [{ name: "Pi JSONL", extensions: ["jsonl"] }],
      });
      if (selected.canceled || selected.filePaths.length !== 1) return libraryReply();
      const path = await realpath(selected.filePaths[0]);
      const { view, sourceSha256 } = await readSessionImport(path);
      sessionImport = { workspaceId, path, previewId: view.id, sourceSha256 };
      return { ok: true, state: engine.state, sessionImport: view };
    });
  }

  function commitSessionImport(request: Extract<DesktopRequest, { action: "commitSessionImport" }>): Promise<DesktopReply> {
    return localChange(async () => {
      const plan = sessionImport;
      if (!plan || plan.workspaceId !== request.workspaceId || plan.previewId !== request.previewId) {
        throw new Error("The session import preview expired.");
      }
      sessionImport = undefined;
      await requireCurrentFolder(request.workspaceId);
      return engine.send({ kind: "importSession", workspaceId: request.workspaceId, path: plan.path, sourceSha256: plan.sourceSha256 });
    });
  }

  function forkSessionToFolder(request: Extract<DesktopRequest, { action: "forkSessionToFolder" }>): Promise<DesktopReply> {
    return localChange(async () => {
      const { workspaceId, sessionId, generation, treeRevision, requestId, v } = request;
      const source = await requireCurrentFolder(workspaceId);
      const inspected = await engine.send({ kind: "command", command: { action: "inspectSessionTree", workspaceId, sessionId, generation, requestId, v } });
      if (!inspected.ok) return inspected;
      const tree = inspected.sessionTree;
      if (!tree?.copyable || tree.revision !== treeRevision) throw new Error("The source session changed. Review its tree again.");
      const selected = await dialog.showOpenDialog(window, {
        title: zh ? "选择整树副本的目标工作区" : "Choose a workspace for the full session tree",
        properties: ["openDirectory"],
      });
      if (selected.canceled || selected.filePaths.length !== 1) return libraryReply();
      const target = await workspaceDirectory(selected.filePaths[0]);
      if (target.root === source.root) throw new Error("Choose a different workspace to copy the session tree.");
      const detail = [source.root, target.root, zh ? `完整会话树，${tree.entries.length} 个条目` : `Full session tree, ${tree.entries.length} entries`].join("\n");
      if (!(await ask(zh ? "在目标工作区打开整树副本？" : "Open a full session tree copy in the destination workspace?", detail))) return libraryReply();
      const id = store.identify(target.root);
      const { found, grant } = await authorizeWorkspace(id, target);
      const { preferences } = await loadSettings(grant);
      const result = await engine.send({ kind: "forkSessionAcrossFolders", workspaceId, sessionId, generation, treeRevision, target: grant, settings: preferences });
      if (!result.ok) return result;
      appliedPreferences = preferences;
      settingsPending = false;
      sessionImport = undefined;
      store.remember({ id, ...target });
      resources = found;
      return libraryReply(result.state);
    });
  }

  function pickWorkspace(relocateId?: string): Promise<DesktopReply> {
    return localChange(async () => {
      if (relocateId) store.require(relocateId);
      const selected = await dialog.showOpenDialog(window, {
        title: zh ? "选择 Hadis 工作区" : "Choose a Hadis workspace",
        properties: ["openDirectory"],
      });
      if (selected.canceled || selected.filePaths.length !== 1) return libraryReply();
      const folder = await workspaceDirectory(selected.filePaths[0]);
      return openWorkspace(store.identify(folder.root, relocateId), folder);
    });
  }

  function openRecent(workspaceId: string): Promise<DesktopReply> {
    return localChange(async () => {
      const saved = store.require(workspaceId);
      const folder = await workspaceDirectory(saved.root).catch(() => undefined);
      if (!folder || folder.root !== saved.root || folder.identity !== saved.identity) {
        throw new Error(zh ? "目录已移动或替换，请重新定位或移除记录。" : "This folder moved or was replaced. Locate it again or remove its record.");
      }
      return openWorkspace(saved.id, folder);
    });
  }

  async function listWorkspaceSessions(): Promise<DesktopReply> {
    const workspaces = await Promise.all(store.list().map(async ({ id, root }) => {
      const saved = store.require(id);
      const current = await workspaceDirectory(root).catch(() => undefined);
      return { id, root, available: current?.root === root && current.identity === saved.identity };
    }));
    return engine.send({ kind: "listWorkspaceSessions", workspaces });
  }

  function removeWorkspace(workspaceId: string): Promise<DesktopReply> {
    return localChange(async () => {
      const saved = store.require(workspaceId);
      if (!(await ask(zh ? "从最近工作区移除此目录？" : "Remove this folder from recent workspaces?", saved.root))) return libraryReply();
      if (engine.state.workspace?.id === workspaceId) {
        const result = await engine.send({ kind: "unbindWorkspace", workspaceId });
        if (!result.ok) return result;
        resources = [];
      }
      store.remove(workspaceId);
      return libraryReply();
    });
  }

  function pickPiImport(directory: boolean): Promise<DesktopReply> {
    return localChange(async () => {
      importPlan = undefined;
      const selected = await dialog.showOpenDialog(window, {
        title: zh ? "选择配置来源" : "Choose a configuration source",
        properties: [directory ? "openDirectory" : "openFile"],
        filters: directory ? undefined : [{ name: "JSON", extensions: ["json"] }],
      });
      const reply = libraryReply();
      if (!reply.ok || selected.canceled || selected.filePaths.length !== 1) return reply;
      importPlan = await previewPiImport(selected.filePaths[0], directory, store);
      return { ...reply, importPreview: importPlan.view };
    });
  }

  function importPreferences(request: Extract<DesktopRequest, { action: "commitPiImport" }>): Promise<DesktopReply> {
    return localChange(async () => {
      if (!importPlan || importPlan.view.id !== request.previewId) throw new Error("The Pi import preview expired.");
      const plan = importPlan;
      importPlan = undefined;
      await plan.commit(request.fields);
      await syncPreferences();
      return libraryReply();
    });
  }

  function configureModel(request: Extract<DesktopRequest, { action: "connectModel" | "removeModel" }>) {
    return localChange(async () => {
      const baseline = store.models();
      const existing = baseline.profiles.find(({ provider }) => provider === request.provider);
      if (request.provider && !existing) throw new Error("This saved profile is no longer available.");
      if (request.action === "removeModel") {
        if (!existing || !await ask(zh ? "移除本地模型配置？" : "Remove this local model profile?", existing.endpoint)) return libraryReply();
        return commitModels(baseline, baseline.profiles.filter(({ provider }) => provider !== request.provider));
      }
      const profile: LocalModelProfile = {
        ...request.profile,
        endpoint: localModelEndpoint(request.profile.endpoint).href,
        provider: existing?.provider ?? `hadis-local-${randomUUID().replaceAll("-", "")}`,
        verifiedAt: null,
      };
      const detail = [profile.endpoint, profile.modelId,
        zh ? "发送一条合成测试消息，服务可能计费。保存后，选择此模型会将对话和已获准的工作区上下文发送到此端点。"
          : "Send a synthetic test message. The service may charge for this request. When selected after saving, this model receives conversation and authorized workspace context.",
      ].join("\n\n");
      if (!await ask(zh ? "测试并保存此本地模型？" : "Test and save this local model?", detail)) return libraryReply();
      if (closing || window.isDestroyed()) throw new Error("The workbench closed before the connection test.");
      const checked = await engine.send({ kind: "probeModel", profile });
      if (!checked.ok) return checked;
      if (closing || window.isDestroyed()) throw new Error("The workbench closed before the profile could be saved.");
      const verified = { ...profile, verifiedAt: Date.now() };
      const next = existing ? baseline.profiles.map((value) => value.provider === profile.provider ? verified : value)
        : [...baseline.profiles, verified];
      return commitModels(baseline, next);
    });
  }

  function saveModelPreferences(request: Extract<DesktopRequest, { action: "saveModelDefault" | "saveModelThinking" | "saveModelScope" }>) {
    return localChange(async () => {
      const baseline = store.preferences();
      const settings = { ...baseline.settings };
      const assertSelection = () => {
        if (request.action === "saveModelScope") return;
        const { workspace, session, activeModel } = engine.state;
        if (workspace?.id !== request.workspaceId || session?.id !== request.sessionId ||
            session.generation !== request.generation || activeModel?.provider !== request.model.provider ||
            activeModel.modelId !== request.model.modelId) throw new Error("The selected model has changed.");
      };
      assertSelection();
      if (request.action === "saveModelScope") {
        if (!await ask(zh ? "保存模型循环范围？" : "Save the model cycling scope?", request.patterns.join("\n"))) return libraryReply();
        const checked = await engine.send({ kind: "validateModelScope", patterns: request.patterns });
        if (!checked.ok) return checked;
        settings.enabledModels = request.patterns;
      } else if (request.action === "saveModelDefault") {
        if (!await ask(zh ? "将当前模型设为默认？" : "Use the current model as default?", request.model.modelId)) return libraryReply();
        settings.defaultProvider = request.model.provider;
        settings.defaultModel = request.model.modelId;
      } else {
        if (engine.state.activeModel?.thinking !== request.thinking) throw new Error("The thinking level has changed.");
        if (!await ask(zh ? "保存此模型的思考级别？" : "Save the thinking level for this model?", request.thinking)) return libraryReply();
        settings.modelThinkingLevels = { ...settings.modelThinkingLevels, [`${request.model.provider}/${request.model.modelId}`]: request.thinking };
      }
      assertSelection();
      if (closing || window.isDestroyed()) throw new Error("The workbench closed before the settings could be saved.");
      const result = await syncPreferences(settings);
      if (!result.ok) return result;
      try {
        store.savePreferences(baseline.revision, settings);
      } catch (error) {
        await syncPreferences();
        throw error;
      }
      return libraryReply(result.state);
    });
  }

  async function connectMcp(workspaceId: string): Promise<DesktopReply> {
    const workspace = engine.state.workspace;
    if (!mcpEndpoint || !workspace || workspace.id !== workspaceId) {
      return { ok: false, error: "The local MCP fixture is unavailable for this workspace." };
    }
    const assertCurrent = () => {
      if (closing || window.isDestroyed() || engine.state.workspace?.id !== workspace.id || engine.state.status !== "idle" ||
          engine.state.session || engine.state.mcpProfile === "configured") {
        throw new Error("MCP approval must apply to the current workspace before opening a session.");
      }
      verifyWorkspaceIdentity(workspace);
    };
    assertCurrent();
    choosing = true;
    try {
      const allowed = await ask(
        zh ? "允许连接本地 MCP 测试服务？" : "Connect to the local MCP test service?",
        [
          workspace.root, mcpEndpoint,
          zh ? "完成合成 OAuth 登录，在此工作区允许 echo 和 wait 工具。"
            : "Run synthetic OAuth and allow the echo and wait tools in this workspace.",
        ].join("\n\n"),
      );
      audit(workspaceId, "mcp.connect", allowed ? "allowed" : "denied");
      if (!allowed) return { ok: true, state: engine.state };
      const result = await configureMcpFixture(engine, dataDir, workspace, mcpEndpoint, systemMcpKeySealer(), assertCurrent);
      audit(workspaceId, "mcp.connect", result.ok && result.state.mcpProfile === "configured" ? "applied" : "failed");
      return result;
    } finally {
      choosing = false;
    }
  }

  async function compatibility(workspaceId: string): Promise<DesktopReply> {
    const workspace = engine.state.workspace;
    if (!workspace || workspaceId !== workspace.id)
      return { ok: false, error: "Workspace ownership changed." };
    const assertCurrent = () => {
      if (
        window.isDestroyed() ||
        engine.state.workspace?.id !== workspace.id ||
        engine.state.status !== "idle"
      ) {
        throw new Error("The compatibility workspace is no longer active.");
      }
      verifyWorkspaceIdentity(workspace);
    };
    choosing = true;
    try {
      const result = await probeCompatibility({
        ...piHost,
        workspace: workspace.root,
        dataDirectory: dataDir,
        assertCurrent,
        confirm: () =>
          ask(
            zh ? "以兼容模式运行 Pi 版本探测？" : "Run the Pi version probe in compatibility mode?",
            zh
              ? "此次运行使用本机账户权限，命令为 Pi --version。"
              : "This invocation runs with your local account permissions. The command is Pi --version.",
          ),
      });
      audit(workspaceId, "compatibility", result.status === "completed" ? "applied" : "denied", engine.state.session?.id);
      return { ok: true, state: engine.state, compatibility: result };
    } finally {
      choosing = false;
    }
  }

  function terminalWorkspace(workspaceId: string) {
    const workspace = engine.state.workspace;
    if (process.platform !== "darwin" || !workspace || workspace.id !== workspaceId) {
      throw new Error("The Pi compatibility terminal is unavailable for this workspace.");
    }
    const assertCurrent = () => {
      if (closing || window.isDestroyed() || engine.state.workspace?.id !== workspaceId ||
          engine.state.status !== "idle") {
        throw new Error("The compatibility workspace is no longer active.");
      }
      verifyWorkspaceIdentity(workspace);
    };
    assertCurrent();
    return { workspace, assertCurrent };
  }

  const nativeNotice = () => zh
    ? "Pi 原生 /share 独立于 Hadis 授权。Radius 向组织分享活动分支、系统提示与工具定义。Gist 可包含所有已加载分支的 HTML，持链接者可读。/bug 面向 Pi 开发者。"
    : "Native /share uses Pi's own consent flow. Radius shares the branch, system prompt and tool schemas with the organization. Gist HTML may include all loaded branches and is readable by link. /bug reports go to Pi developers.";

  function piTerminal(
    workspace: WorkspaceGrant,
    mode: PiTuiMode,
    assertCurrent: () => void,
    parameters: Pick<Parameters<typeof startCompatibilityPty>[0], "sessionFile" | "beforeSpawn" | "finish" | "reviewedShell" | "extensionPath" | "nativeOutput"> & {
      draft?: string;
    } = {},
  ) {
    const sessionId = engine.state.session?.id;
    const title = parameters.sessionFile ? (zh ? "Pi 会话" : "Pi session") : "Pi TUI";
    const shellDraft = parameters.draft && parseShellDraft(parameters.draft);
    return terminals.open({
      workspaceId: workspace.id, directory: workspace.root, command: `${title} · ${mode}`,
      assertCurrent,
      draft: parameters.draft,
      nativeDraft: parameters.nativeOutput?.command,
      shellDraft: shellDraft ? { excludeFromContext: shellDraft.excludeFromContext } : undefined,
      launch: (publish) => startCompatibilityPty({
        ...piHost, workspace: workspace.root, dataDir, modelEndpoint, mode, ...parameters,
        appearance: store.appearance().settings.pi, assertCurrent,
        publish: (event) => {
          if (event.type === "exit") audit(workspace.id, "compatibility", event.code === 0 && !event.signal ? "applied" : "failed", sessionId);
          publish(event);
        },
      }),
    });
  }

  async function openCompatibilityTerminal(workspaceId: string, mode: PiTuiMode = "fullscreen"): Promise<DesktopReply> {
    const { workspace, assertCurrent } = terminalWorkspace(workspaceId);
    choosing = true;
    try {
      const layout = zh ? `Pi TUI 启动布局 ${mode}` : `Pi TUI startup layout ${mode}`;
      const allowed = await ask(
        zh ? "以 Pi 兼容模式打开终端？" : "Open a terminal in Pi compatibility mode?",
        `${workspace.root}\n${layout}\n\n${zh
          ? "Pi 以本机账户权限运行，可访问此目录及账户可访问的文件并执行本机命令。此次使用独立的临时 Pi 配置。"
          : "Pi runs with your local account permissions. It can access files available to that account and run local commands. This session uses a separate, temporary Pi profile."}\n\n${nativeNotice()}`,
      );
      const sessionId = engine.state.session?.id;
      audit(workspaceId, "compatibility", allowed ? "allowed" : "denied", sessionId);
      if (!allowed) return { ok: true, state: engine.state };
      try {
        await piTerminal(workspace, mode, assertCurrent);
        return { ok: true, state: engine.state };
      } catch (error) {
        audit(workspaceId, "compatibility", "failed", sessionId);
        throw error;
      }
    } finally {
      choosing = false;
    }
  }

  function openShellTerminal(workspaceId: string, shellName: TerminalShell) {
    return localChange(async () => {
      const { workspace, assertCurrent } = terminalWorkspace(workspaceId);
      const selected = await dialog.showOpenDialog(window, { properties: ["openDirectory"], defaultPath: workspace.root,
        title: zh ? "选择 Shell 工作目录" : "Choose a Shell working directory" });
      if (selected.canceled || selected.filePaths.length !== 1) return libraryReply();
      const folder = await workspaceDirectory(selected.filePaths[0]);
      if (folder.root !== workspace.root && !isWithin(workspace.root, folder.root)) throw new Error("Choose a directory inside the active workspace.");
      const command = terminalShellPath(shellName);
      const { check } = executableReview(command);
      const verify = () => {
        assertCurrent();
        const current = statSync(folder.root, { bigint: true });
        if (!current.isDirectory() || realpathSync(folder.root) !== folder.root || folder.identity !== `${current.dev}:${current.ino}`) {
          throw new Error("The approved Shell directory changed.");
        }
        check();
      };
      verify();
      const allowed = await ask(zh ? "以本机账户权限启动 Shell？" : "Start a Shell with local account permissions?",
        [command, folder.root, zh ? "此 Shell 在独立标签中运行。账户权限和网络访问由系统管理。"
          : "This Shell runs in its own tab. The operating system manages its account permissions and network access."].join("\n\n"), windowLifetime.signal);
      audit(workspaceId, "compatibility", allowed ? "allowed" : "denied", engine.state.session?.id);
      if (allowed) {
        await terminals.open({ workspaceId, directory: folder.root, command, assertCurrent: verify,
          launch: (publish) => startShellPty({ workspace: folder.root, shell: shellName, assertCurrent: verify, publish }) });
      }
      return libraryReply();
    });
  }

  function executableReview(path: string) {
    const canonical = realpathSync(path);
    function revision() {
      accessSync(canonical, constants.X_OK);
      const stat = statSync(canonical, { bigint: true });
      if (!stat.isFile() || realpathSync(canonical) !== canonical) throw new Error("Choose a valid Shell executable.");
      return [stat.dev, stat.ino, stat.mtimeNs, stat.ctimeNs].join(":");
    }
    const reviewed = revision();
    return { path: canonical, check() {
      if (realpathSync(path) !== canonical || revision() !== reviewed) throw new Error("The approved Shell executable changed.");
    } };
  }

  function reviewShellDraft(request: Extract<DesktopRequest, { action: "reviewShellDraft" }>) {
    return localChange(async () => {
      const { workspaceId, sessionId, generation, mode, text } = request;
      const scope = { workspaceId, sessionId, generation };
      const { workspace, assertCurrent } = terminalWorkspace(workspaceId);
      const draft = parseShellDraft(text);
      if (!draft?.command) throw new Error("Enter a Shell command after ! or !!.");
      function assertSession() {
        assertCurrent();
        if (engine.state.session?.id !== sessionId || engine.state.session.generation !== generation) {
          throw new Error("The reviewed Shell draft is no longer active.");
        }
      }
      assertSession();
      const { resolved: { shell }, user, project } = await loadSettings(workspace);
      // On macOS, the locked Pi default is /bin/bash.
      const executable = executableReview(resolve(workspace.root, shell.path || "/bin/bash"));
      const reviewedShell = { shellPath: executable.path, shellCommandPrefix: shell.prefix ?? "" };
      const temporary = Boolean(engine.state.session?.temporary);
      let artifact: Extract<DesktopReply, { ok: true }>["sessionArtifact"];
      if (engine.state.savedSessions.some(({ id }) => id === sessionId)) {
        const staged = await engine.send({ kind: "stageSessionExport", ...scope, format: "branch" });
        if (!staged.ok) return staged;
        artifact = staged.sessionArtifact;
        if (!artifact?.sourcePath || !artifact.contents.leaf) throw new Error("Choose a saved session branch.");
        assertSessionUnleased(artifact.sourcePath);
      }
      assertSession();
      const plan = [
        workspace.root, `Pi TUI · ${mode}`, executable.path,
        JSON.stringify(reviewedShell.shellCommandPrefix ? `${reviewedShell.shellCommandPrefix}\n${draft.command}` : draft.command),
        draft.excludeFromContext
          ? (zh ? "!! 命令的结果保留在 Pi 会话里，不进入下一次模型请求。" : "!! keeps its result in the Pi session and out of the next model request.")
          : (zh ? "! 命令的结果会随下一次对话发给模型。" : "! includes its result in the next model request."),
        artifact
          ? (zh ? "Pi 使用当前会话分支的副本。" : "Pi continues a copy of the current session branch.")
          : temporary ? (zh ? "Pi 使用新的临时会话。" : "Pi opens a new temporary session.")
            : (zh ? "Pi 使用新的会话。在首条对话消息后落盘。" : "Pi opens a new session that is saved on the first chat message."),
        zh ? "受控 Shell 关闭。已审核命令在使用本机账户权限的 Pi 终端中执行。此标签的 Shell 命令沿用上方的配置前缀。"
          : "Controlled Shell is disabled. Run the reviewed command in Pi with local account permissions. Shell commands in this tab use the reviewed prefix.",
      ].join("\n\n");
      const allowed = await ask(zh ? "在 Pi 兼容模式审核此 Shell 命令？" : "Review this Shell command for Pi compatibility mode?", plan, windowLifetime.signal);
      audit(workspaceId, "compatibility", allowed ? "allowed" : "denied", sessionId);
      if (!allowed) return libraryReply();
      const current = await loadSettings(workspace);
      if (current.user.layer.revision !== user.layer.revision || current.project?.layer.revision !== project?.layer.revision) {
        throw new Error("Shell settings changed after approval. Review the command again.");
      }
      if (artifact?.sourcePath) {
        const checked = await engine.send({ kind: "checkSessionExport", ...scope, revision: artifact.revision });
        if (!checked.ok) return checked;
        assertSessionUnleased(artifact.sourcePath);
      }
      assertSession();
      executable.check();
      const copy = artifact?.sourcePath ? writeTerminalSnapshot(artifact.sourcePath, Buffer.from(artifact.snapshot), workspace.root) : undefined;
      const sessionFile = copy ?? (temporary ? undefined
        : join(privateDirectory(workspaceSessionDirectory(dataDir, workspace.root)), `${randomUUID()}.jsonl`));
      try {
        await piTerminal(workspace, mode, () => { assertSession(); executable.check(); }, { sessionFile, draft: text, reviewedShell,
          finish: async () => {
            if (sessionFile && !closing) await engine.send({ kind: "refreshSavedSessions", workspaceId });
          },
        });
      } catch (error) {
        if (copy) await unlink(copy);
        throw error;
      }
      return { ok: true, state: engine.state, shellDraftOpened: true };
    });
  }

  function openTerminalSnapshot(request: Extract<DesktopRequest, { action: "openTerminalSnapshot" }>) {
    return localChange(async () => {
      const { workspaceId, sessionId, generation, mode, source, native, v } = request;
      if (native && source !== "copy") throw new Error("Pi output commands require a separate snapshot.");
      const scope = { workspaceId, sessionId, generation };
      const { workspace, assertCurrent } = terminalWorkspace(workspaceId);
      function assertSession() {
        assertCurrent();
        const session = engine.state.session;
        if (session?.id !== sessionId || session.generation !== generation || session.temporary) {
          throw new Error("The reviewed session is no longer active.");
        }
      }
      assertSession();
      const staged = await engine.send({ kind: "stageSessionExport", ...scope, format: source === "copy" ? "branch" : "tree" });
      if (!staged.ok) return staged;
      const artifact = staged.sessionArtifact;
      if (!artifact?.sourcePath || !artifact.contents.leaf) throw new Error("Choose a branch with saved messages.");
      const path = artifact.sourcePath;
      const directory = workspaceSessionDirectory(dataDir, workspace.root);
      assertSessionUnleased(path);
      const reviewed = await readOwnedSession(directory, workspace.root, path);
      if (reviewed.header.id !== sessionId) throw new Error("The saved session identity changed.");
      const nativeOutput = native === "/bug" ? { command: native, gateway: reportGateway() } :
        native === "/share" ? { command: native, viewer: viewerBase(), gh: githubBinary(workspace.root) } : undefined;
      const detail = [
        nativeNotice(),
        ...(nativeOutput ? [nativeOutput.command, nativeOutput.gateway
          ? (zh ? "可选择向 Pi 私下上传报告，或将 ZIP 写入工作区。接收方 " : "Optional private report upload to Pi or ZIP in workspace. Recipient ") + nativeOutput.gateway
          : [nativeOutput.gh ?? "gh unavailable", nativeOutput.viewer].join("\n")] : []),
        workspace.root, path, `Pi TUI · ${mode}`,
        source === "copy"
          ? (zh ? "在新标签继续当前分支的独立副本。" : "Continue a separate copy of the active branch in a new tab.")
          : (zh ? "备份原文件后交给 Pi 写入。从最后保存的节点恢复，退出 Pi 后归还工作台。" : "Back up the original and hand write access to Pi. Pi resumes the last saved node and returns access when it exits."),
        zh ? "Pi 和模型使用此会话记录。Pi 以本机账户权限运行。" : "The conversation is available to Pi and the selected model. Pi runs with your local account permissions.",
      ].join("\n\n");
      const approved = await ask(source === "copy"
        ? (zh ? "以 Pi 兼容模式打开会话快照副本？" : "Open a session snapshot copy in Pi compatibility mode?")
        : (zh ? "将原会话的写入租约交给 Pi？" : "Hand the original session's write lease to Pi?"), detail, windowLifetime.signal);
      audit(workspaceId, "compatibility", approved ? "allowed" : "denied", sessionId);
      if (!approved) return libraryReply();
      assertSession();
      const current = await readOwnedSession(directory, workspace.root, path);
      if (current.stamp !== reviewed.stamp || !current.bytes.equals(reviewed.bytes)) {
        throw new Error("The session changed after approval. Review it again.");
      }
      const checked = await engine.send({ kind: "checkSessionExport", ...scope, revision: artifact.revision });
      if (!checked.ok) return checked;
      assertSession();
      if (source === "copy") {
        assertSessionUnleased(path);
        const sessionFile = writeTerminalSnapshot(path, Buffer.from(artifact.snapshot), workspace.root);
        try {
          await piTerminal(workspace, mode, assertCurrent, { sessionFile, draft: native, nativeOutput, finish: async () => {
            if (!closing) await engine.send({ kind: "refreshSavedSessions", workspaceId });
          } });
        } catch (error) {
          await unlink(sessionFile);
          throw error;
        }
        return libraryReply();
      }

      const lease = acquireTerminalLease(dataDir, path, current);
      let returnSession = false;
      const restore = async () => {
        if (!returnSession || closing) return;
        returnSession = false;
        const restored = await engine.send({ kind: "command",
          command: { v, requestId: randomUUID(), workspaceId, locator: path, action: "restoreSessionAt" } });
        if (!restored.ok) throw new Error(restored.error);
      };
      try {
        const suspended = await engine.send({ kind: "suspendTerminalSession", ...scope });
        if (!suspended.ok) {
          lease.cancel();
          return suspended;
        }
        returnSession = true;
        let stopWatching: (() => void) | undefined;
        await terminals.open({
          workspaceId, directory: workspace.root, command: `Pi TUI · ${mode} · ${zh ? "原会话" : "original session"}`,
          assertCurrent: () => { assertCurrent(); lease.check(); },
          launch: async (publish) => {
            const child = await startCompatibilityPty({
              ...piHost, workspace: workspace.root, dataDir, modelEndpoint, mode,
              appearance: store.appearance().settings.pi, sessionFile: path, assertCurrent,
              beforeSpawn: () => lease.check(true), publish,
              finish: async () => {
                stopWatching?.();
                try {
                  lease.finish();
                  await restore();
                  audit(workspaceId, "compatibility", "applied", sessionId);
                } catch {
                  audit(workspaceId, "compatibility", "failed", sessionId);
                  publish({ type: "notice", text: zh ? "原会话无法恢复。请检查私有备份和租约。" : "The original session could not be reopened. Review its private backup and lease." });
                }
              },
            });
            try {
              stopWatching = lease.watch(() => { void child.close().catch(console.error); });
            } catch (error) {
              await child.close();
              throw error;
            }
            return child;
          },
        });
      } catch (error) {
        lease.cancel();
        await restore();
        throw error;
      }
      return libraryReply();
    });
  }

  const nativeRuns=automationCommands({window,dataDir,piHost,terminals,endpoint:modelEndpoint,signal:windowLifetime.signal,
    zh:()=>zh,scope:terminalWorkspace,ask,audit:(id,result)=>audit(id,"compatibility",result,engine.state.session?.id)});
  const sharing = sharingCommands({
    window, engine, dataDir, signal: windowLifetime.signal, zh: () => zh, ask, audit, currentFolder: requireCurrentFolder,
    async settings(workspace) {
      const { user, project, resolved } = await loadSettings(workspace);
      const preferred = shareDestination.parse(resolved.effective.sessionShareDestination ?? "auto");
      const revision = createHash("sha256").update(JSON.stringify([user.layer.revision, project?.layer.revision,
        user.layer.status, project?.layer.status, workspace.readFiles, workspace.discloseInstructions, preferred])).digest("hex");
      return { preferred, revision };
    },
  });
  const exportSession = sessionExportCommands({ window, engine, dataDir, signal: windowLifetime.signal, checkWorkspace: requireCurrentFolder });
  const managedResources = resourceCommands({
    window, dataDir, engine, piHost, modelEndpoint, chinese: () => zh, signal: windowLifetime.signal, currentFolder: requireCurrentFolder, ask, audit,
    applyTheme(text) {
      const current = store.appearance();
      const pi = normalizePiAppearance({ ...current.settings.pi, theme: "custom", customTheme: text });
      const next = { ...current.settings, pi };
      store.saveAppearance(current.revision, next);
      return libraryReply();
    },
    openTui(workspace, path, beforeSpawn) {
      const { assertCurrent } = terminalWorkspace(workspace.id);
      return piTerminal(workspace, "fullscreen", assertCurrent, { extensionPath: path, beforeSpawn });
    },
  });
  ipcMain.handle("hadis:command", async (event, input): Promise<DesktopReply> => {
    if (!trustedFrame(event, window)) return { ok: false, error: "Unrecognized Hadis window." };
    const request = desktopRequest.safeParse(input);
    if (!request.success) return { ok: false, error: "Invalid Hadis request." };
    if (request.data.action === "snapshot") return libraryReply();
    if (request.data.action === "sharing" && request.data.operation.kind === "cancel") return sharing(request.data);
    if (request.data.action === "mcpServers" && request.data.operation.kind === "cancel")
      return managedMcp.handle(request.data.workspaceId,request.data.operation).catch(() => ({ ok:false,error:"MCP cancellation failed." }));
    if (choosing) return { ok: false, error: "A workspace selection is already in progress." };
    if (managedResources.running && request.data.action !== "resources") {
      return { ok: false, error: "Close the compatibility extension before continuing in Hadis." };
    }
    if (terminals.running && request.data.action !== "openCompatibilityTerminal" && request.data.action !== "openShellTerminal") {
      return { ok: false, error: "Close the running terminal before continuing in Hadis." };
    }
    try {
      if (request.data.action === "automation") {
        const {workspaceId,operation}=request.data;
        return await localChange(async()=>({ok:true,state:engine.state,automation:await nativeRuns.handle(workspaceId,operation)}));
      }
      if(nativeRuns.running) return {ok:false,error:"Stop the active Pi automation run first."};
      if (request.data.action === "sharing") {
        const command = request.data;
        return await localChange(() => sharing(command));
      }
      if (request.data.action === "mcpServers") {
        const { workspaceId,operation } = request.data;
        choosing = true;
        try { return await managedMcp.handle(workspaceId,operation); }
        finally { choosing = false; }
      }
      if (request.data.action === "resources") {
        const { workspaceId, operation } = request.data;
        if (["list", "extensionStatus"].includes(operation.kind)) return await managedResources.handle(workspaceId, operation);
        choosing = true;
        try { return await managedResources.handle(workspaceId, operation); }
        finally { choosing = false; }
      }
      if (request.data.action === "previewPiAppearance") {
        return { ok: true, state: engine.state, piAppearance: reviewPiAppearance(request.data.settings) };
      }
      if (request.data.action === "saveAppearance") {
        const { settings, revision } = request.data;
        if (guiConflicts(settings.ui.bindings).length) throw new Error("Resolve the workbench shortcut conflicts first.");
        const next = { ...settings, pi: normalizePiAppearance(settings.pi) };
        store.saveAppearance(revision, next);
        applyAppearance(next.ui);
        return libraryReply();
      }
      if (request.data.action === "importPiTheme" || request.data.action === "exportPiTheme") return await themeFile(request.data);
      if (request.data.action === "discardSessionExport") return await exportSession(request.data);
      if (request.data.action === "previewSessionExport" || request.data.action === "saveSessionExport" || request.data.action === "copyLastReply") {
        const command = request.data;
        return await localChange(() => exportSession(command));
      }
      if (request.data.action === "pickWorkspace") return await pickWorkspace();
      if (request.data.action === "openRecentWorkspace") return await openRecent(request.data.workspaceId);
      if (request.data.action === "listWorkspaceSessions") return await listWorkspaceSessions();
      if (request.data.action === "connectModel" || request.data.action === "removeModel") return await configureModel(request.data);
      if (request.data.action === "saveModelDefault" || request.data.action === "saveModelThinking" ||
          request.data.action === "saveModelScope") return await saveModelPreferences(request.data);
      if (request.data.action === "relocateWorkspace") return await pickWorkspace(request.data.workspaceId);
      if (request.data.action === "removeWorkspace") return await removeWorkspace(request.data.workspaceId);
      if (request.data.action === "previewPiImport") return await pickPiImport(request.data.directory);
      if (request.data.action === "commitPiImport") return await importPreferences(request.data);
      if (request.data.action === "previewSessionImport") return await pickSessionImport(request.data.workspaceId);
      if (request.data.action === "commitSessionImport") return await commitSessionImport(request.data);
      if (request.data.action === "forkSessionToFolder") return await forkSessionToFolder(request.data);
      if (request.data.action === "setInstructionDisclosure" || request.data.action === "allowInstructionRoot") return await changeInstructions(request.data);
      if (request.data.action === "listFiles" || request.data.action === "openFile" || request.data.action === "revealFile") return await fileCommand(request.data);
      if (request.data.action === "saveFile") return await saveFile(request.data);
      if (request.data.action === "undoWorkspaceFile") return await undoWorkspaceFile(request.data);
      if (request.data.action === "inspectPermissions") return { ok: true, state: engine.state,
        workspacePermissions: await inspectPermissions(request.data.workspaceId, request.data.filter) };
      if (request.data.action === "changePermission") return await changePermission(request.data);
      if (request.data.action === "clearPermissionRules") return await clearPermissions(request.data);
      if (request.data.action === "exportPermissionAudit") return await exportPermissionAudit(request.data);
      if (request.data.action === "inspectPiSettings") return { ok: true, state: engine.state, piSettings: await currentSettings(request.data.workspaceId) };
      if (request.data.action === "writePiSettings") return await writePiSettings(request.data);
      if (request.data.action === "reloadPiSettings") return await reloadPiSettings(request.data.workspaceId);
      if (request.data.action === "revealPiSettings") {
        const root = await settingsRoot(request.data.scope, request.data.workspaceId);
        const { candidate } = await resolveWorkspaceEntry(root, request.data.scope === "user" ? "settings.json" : ".pi/settings.json");
        shell.showItemInFolder(candidate);
        return libraryReply();
      }
      if (request.data.action === "send" && settingsPending) throw new Error("Reload the saved Pi settings before starting a new turn.");
      if (request.data.action === "compatibilityProbe") return await compatibility(request.data.workspaceId);
      if (request.data.action === "openCompatibilityTerminal") {
        return await openCompatibilityTerminal(request.data.workspaceId, request.data.mode);
      }
      if (request.data.action === "openTerminalSnapshot") return await openTerminalSnapshot(request.data);
      if (request.data.action === "openShellTerminal") return await openShellTerminal(request.data.workspaceId, request.data.shell);
      if (request.data.action === "reviewShellDraft") return await reviewShellDraft(request.data);
      if (request.data.action === "configureMcp") return await connectMcp(request.data.workspaceId);
      return await engine.send({ kind: "command", command: request.data });
    } catch (cause) {
      return {
        ok: false,
        error: cause instanceof Error ? cause.message.slice(0, 512) : "The operation failed.",
      };
    }
  });

  ipcMain.on("hadis:subscribe", (event) => {
    if (!trustedFrame(event, window)) return;
    const { port1, port2 } = new MessageChannelMain();
    stream?.close();
    stream = port1;
    port1.on("close", () => {
      if (stream === port1) stream = undefined;
    });
    port1.start();
    event.senderFrame?.postMessage("hadis:state-port", null, [port2]);
    port1.postMessage(engine.state);
  });
  window.once("closed", () => {
    stream?.close();
  });

  let shutdownApproved = false;
  let reviewingShutdown = false;
  function mayCloseWindow(resume: () => void) {
    if (shutdownApproved || (!terminals.running && !nativeRuns.running) || window.isDestroyed()) return true;
    if (!reviewingShutdown) {
      reviewingShutdown = true;
      void ask(zh ? "关闭所有运行中的终端？" : "Close all running terminals?",
        zh ? "关闭工作台会终止这些终端的进程。" : "Closing the workbench terminates the processes in these terminals.",
        windowLifetime.signal).then((allowed) => {
        if (allowed) { shutdownApproved = true; resume(); }
      }).catch(console.error).finally(() => { reviewingShutdown = false; });
    }
    return false;
  }
  window.on("close", (event) => { if (!closing && !mayCloseWindow(() => window.close())) event.preventDefault(); });
  let engineClosed = false;
  app.on("before-quit", (event) => {
    if (engineClosed) return;
    event.preventDefault();
    if (closing || !mayCloseWindow(() => app.quit())) return;
    closing = true;
    void Promise.allSettled([engine.close(), terminals.closeAll(), nativeRuns.close(), managedResources.close()]).finally(() => {
      storeClosed = true;
      store.close();
      engineClosed = true;
      app.quit();
    });
  });
  app.on("window-all-closed", () => app.quit());
  const loadedModels = await engine.send({ kind: "models", profiles: store.models().profiles });
  if (!loadedModels.ok) throw new Error(loadedModels.error);
  const loadedPreferences = await syncPreferences();
  if (!loadedPreferences.ok) throw new Error(loadedPreferences.error);
  await window.loadFile(renderer);
}

if (app.requestSingleInstanceLock()) {
  // Finish evaluating the ESM entry before waiting for Electron's ready event.
  void runApp().catch((error: unknown) => {
    console.error("Hadis could not start", error);
    app.exit(1);
  });
} else {
  app.quit();
}
