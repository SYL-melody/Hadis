import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { mkdir, realpath } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
  MessageChannelMain,
  type MessagePortMain,
} from "electron";
import { type DesktopReply, type DesktopRequest, desktopRequest } from "../../../../packages/contracts/desktop.js";
import { type LocalModelProfile, localModelEndpoint, localModelProfiles } from "../../../../packages/contracts/local-model.js";
import { localMcpEndpoint } from "../../../../packages/contracts/mcp.js";
import { terminalCommand } from "../../../../packages/contracts/terminal.js";
import { probeCompatibility } from "../../../../packages/pi-adapter/compatibility-probe.js";
import { readSessionImport } from "../../../../packages/pi-adapter/session-import.js";
import { startCompatibilityPty } from "../../../../packages/runner/compatibility-pty.js";
import { EngineClient } from "./engine-client.js";
import { configureMcpFixture } from "./mcp-fixture.js";
import { systemMcpKeySealer } from "./mcp-platform-storage.js";
import { previewPiImport } from "./pi-import.js";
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
  const store = await WorkspaceStore.open(dataDir);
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
    backgroundColor: "#f5f4ef",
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
  let activeTerminal: Awaited<ReturnType<typeof startCompatibilityPty>> | undefined;
  let resources: string[] = [];
  let importPlan: Awaited<ReturnType<typeof previewPiImport>> | undefined;
  let sessionImport: { workspaceId: string; path: string; previewId: string; sourceSha256: string } | undefined;
  const zh = app.getLocale().toLowerCase().startsWith("zh");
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

  const engine = new EngineClient(
    dataDir,
    modelEndpoint,
    (state) => stream?.postMessage(state),
    (approval, signal) => {
      const detail = [
        JSON.stringify(approval.path),
        approval.creates ? (zh ? "新建文件" : "Create a file") : (zh ? "原内容 " : "Before ") + JSON.stringify(approval.before),
        (zh ? "改后内容 " : "After ") + JSON.stringify(approval.after),
      ].join("\n\n");
      return ask(zh ? "仅批准此文件变更一次？" : "Allow this file change once?", detail, signal);
    },
    mcpEndpoint,
  );

  function libraryReply(state = engine.state): DesktopReply {
    return { ok: true, state, library: { recents: store.list(), resources, preferences: store.preferences().settings } };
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

  async function authorizeWorkspace(id: string, folder: Awaited<ReturnType<typeof workspaceDirectory>>) {
    const { root, identity } = folder;
    const found = await inspectWorkspace(root);
    const instructions = found.filter((path) => ["AGENTS.md", ".pi/SYSTEM.md", ".pi/APPEND_SYSTEM.md"].includes(path));
    const discloseInstructions = await ask(
      zh ? "允许将工作区指令发送给所选模型？" : "Send workspace instructions to the selected model?",
      [root, ...instructions].join("\n"),
    );
    const readFiles = await ask(
      zh ? "允许 Pi 的 read 工具读取此工作区内的文件？" : "Allow the Pi read tool to read files inside this workspace?",
      root,
    );
    const current = await workspaceDirectory(root);
    if (closing || window.isDestroyed() || current.root !== root || current.identity !== identity) {
      throw new Error("The selected directory changed before it could be opened.");
    }
    return { found, grant: { id, root, discloseInstructions, readFiles } };
  }

  async function openWorkspace(id: string, folder: Awaited<ReturnType<typeof workspaceDirectory>>): Promise<DesktopReply> {
    const { found, grant } = await authorizeWorkspace(id, folder);
    const settings = await engine.send({ kind: "preferences", settings: store.preferences().settings });
    if (!settings.ok) return settings;
    const bound = await engine.send({ kind: "bindWorkspace", grant });
    if (!bound.ok) return bound;
    sessionImport = undefined;
    store.remember({ id, ...folder });
    resources = found;
    return libraryReply(bound.state);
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

  function pickSessionImport(workspaceId: string): Promise<DesktopReply> {
    return localChange(async () => {
      sessionImport = undefined;
      await requireCurrentFolder(workspaceId);
      const selected = await dialog.showOpenDialog(window, {
        title: zh ? "导入 Pi 会话副本" : "Import a Pi session copy",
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
      const result = await engine.send({ kind: "forkSessionAcrossFolders", workspaceId, sessionId, generation, treeRevision, target: grant });
      if (!result.ok) return result;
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
        title: zh ? "选择 Pi 配置来源" : "Choose a Pi configuration source",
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
      await engine.send({ kind: "preferences", settings: store.preferences().settings });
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
      const result = await engine.send({ kind: "preferences", settings });
      if (!result.ok) return result;
      try {
        store.savePreferences(baseline.revision, settings);
      } catch (error) {
        await engine.send({ kind: "preferences", settings: store.preferences().settings });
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
      if (!allowed) return { ok: true, state: engine.state };
      return await configureMcpFixture(engine, dataDir, workspace, mcpEndpoint, systemMcpKeySealer(), assertCurrent);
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
      return { ok: true, state: engine.state, compatibility: result };
    } finally {
      choosing = false;
    }
  }

  async function openCompatibilityTerminal(workspaceId: string): Promise<DesktopReply> {
    const workspace = engine.state.workspace;
    if (process.platform !== "darwin" || !workspace || workspace.id !== workspaceId) {
      return { ok: false, error: "The Pi compatibility terminal is unavailable for this workspace." };
    }
    const assertCurrent = () => {
      if (closing || window.isDestroyed() || engine.state.workspace?.id !== workspaceId ||
          engine.state.status !== "idle" || activeTerminal) {
        throw new Error("The compatibility workspace is no longer active.");
      }
    };
    assertCurrent();
    choosing = true;
    try {
      const allowed = await ask(
        zh ? "以 Pi 兼容模式打开终端？" : "Open a terminal in Pi compatibility mode?",
        `${workspace.root}\n\n${zh
          ? "Pi 以本机账户权限运行，可访问此目录及账户可访问的文件并执行本机命令。此次使用独立的临时 Pi 配置。"
          : "Pi runs with your local account permissions. It can access files available to that account and run local commands. This session uses a separate, temporary Pi profile."}`,
      );
      if (!allowed) return { ok: true, state: engine.state };
      const { port1, port2 } = new MessageChannelMain();
      try {
        const terminal = await startCompatibilityPty({
          ...piHost,
          workspace: workspace.root,
          dataDir,
          modelEndpoint,
          assertCurrent,
          publish: (event) => port1.postMessage(event),
        });
        activeTerminal = terminal;
        void terminal.done.then(() => {
          if (activeTerminal === terminal) activeTerminal = undefined;
        });
        port1.on("message", ({ data }) => {
          if (activeTerminal !== terminal || engine.state.workspace?.id !== workspaceId || closing || window.isDestroyed()) return;
          const parsed = terminalCommand.safeParse(data);
          if (!parsed.success) return;
          const command = parsed.data;
          if (command.action === "input") terminal.write(command.text);
          if (command.action === "resize") terminal.resize(command.cols, command.rows);
          if (command.action === "close") void terminal.close();
        });
        port1.on("close", () => void terminal.close());
        port1.start();
        window.webContents.mainFrame.postMessage("hadis:compatibility-terminal", workspaceId, [port2]);
        return { ok: true, state: engine.state };
      } catch (error) {
        port1.close();
        port2.close();
        await activeTerminal?.close();
        throw error;
      }
    } finally {
      choosing = false;
    }
  }

  ipcMain.handle("hadis:command", async (event, input): Promise<DesktopReply> => {
    if (!trustedFrame(event, window)) return { ok: false, error: "Unrecognized Hadis window." };
    const request = desktopRequest.safeParse(input);
    if (!request.success) return { ok: false, error: "Invalid Hadis request." };
    if (request.data.action === "snapshot") return libraryReply();
    if (choosing) return { ok: false, error: "A workspace selection is already in progress." };
    if (activeTerminal) return { ok: false, error: "Close the Pi compatibility terminal before continuing in Hadis." };
    try {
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
      if (request.data.action === "compatibilityProbe") return await compatibility(request.data.workspaceId);
      if (request.data.action === "openCompatibilityTerminal") return await openCompatibilityTerminal(request.data.workspaceId);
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

  let engineClosed = false;
  app.on("before-quit", (event) => {
    if (engineClosed) return;
    event.preventDefault();
    if (closing) return;
    closing = true;
    void Promise.allSettled([engine.close(), activeTerminal?.close()]).finally(() => {
      store.close();
      engineClosed = true;
      app.quit();
    });
  });
  app.on("window-all-closed", () => app.quit());
  const loadedModels = await engine.send({ kind: "models", profiles: store.models().profiles });
  if (!loadedModels.ok) throw new Error(loadedModels.error);
  const loadedPreferences = await engine.send({ kind: "preferences", settings: store.preferences().settings });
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
