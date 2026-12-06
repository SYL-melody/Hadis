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
import { type DesktopReply, desktopRequest } from "../../../../packages/contracts/desktop.js";
import { localMcpEndpoint } from "../../../../packages/contracts/mcp.js";
import { terminalCommand } from "../../../../packages/contracts/terminal.js";
import { probeCompatibility } from "../../../../packages/pi-adapter/compatibility-probe.js";
import { startCompatibilityPty } from "../../../../packages/runner/compatibility-pty.js";
import { EngineClient } from "./engine-client.js";
import { configureMcpFixture } from "./mcp-fixture.js";
import { systemMcpKeySealer } from "./mcp-platform-storage.js";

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
    process.env.HADIS_MODEL_URL ?? "",
    (state) => stream?.postMessage(state),
    (approval, signal) => {
      const detail = [
        JSON.stringify(approval.path),
        (zh ? "原内容 " : "Before ") + JSON.stringify(approval.before),
        (zh ? "改后内容 " : "After ") + JSON.stringify(approval.after),
      ].join("\n\n");
      return ask(zh ? "仅批准此文件编辑一次？" : "Allow this file edit once?", detail, signal);
    },
    mcpEndpoint,
  );

  async function pickWorkspace(): Promise<DesktopReply> {
    if (engine.state.status !== "idle")
      return { ok: false, error: "Stop the current run before switching workspaces." };
    choosing = true;
    try {
      const selected = await dialog.showOpenDialog(window, {
        title: zh ? "选择 Hadis 工作区" : "Choose a Hadis workspace",
        properties: ["openDirectory"],
      });
      if (selected.canceled || selected.filePaths.length !== 1) return { ok: true, state: engine.state };
      const root = await realpath(selected.filePaths[0]);
      const discloseInstructions = await ask(
        zh ? "允许将工作区指令发送给本地测试模型？" : "Send workspace instructions to the local test model?",
        root,
      );
      const readFiles = await ask(
        zh
          ? "允许 Pi 的 read 工具读取此工作区内的文件？"
          : "Allow the Pi read tool to read files inside this workspace?",
        root,
      );
      if (window.isDestroyed()) return { ok: false, error: "The workspace window has closed." };
      return await engine.send({
        kind: "bindWorkspace",
        grant: { id: randomUUID(), root, discloseInstructions, readFiles },
      });
    } finally {
      choosing = false;
    }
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
          modelEndpoint: process.env.HADIS_MODEL_URL ?? "",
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
    if (request.data.action === "snapshot") return { ok: true, state: engine.state };
    if (choosing) return { ok: false, error: "A workspace selection is already in progress." };
    if (activeTerminal) return { ok: false, error: "Close the Pi compatibility terminal before continuing in Hadis." };
    try {
      if (request.data.action === "pickWorkspace") return await pickWorkspace();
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
      engineClosed = true;
      app.quit();
    });
  });
  app.on("window-all-closed", () => app.quit());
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
