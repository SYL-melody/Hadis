import { type FormEvent, lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { type AppearanceProfile, defaultUiAppearance, guiActions } from "../../../../packages/contracts/appearance.js";
import type {
  CompatibilityProbe,
  DesktopAction,
  DesktopBridge,
  DesktopReply,
  DesktopState,
} from "../../../../packages/contracts/desktop.js";
import { type CompatibilityTerminal, parseShellDraft, type PiTuiMode, shellDraft, type TerminalShell } from "../../../../packages/contracts/terminal.js";
import type { Attachment } from "../../../../packages/contracts/chat.js";
import type { PiImportPreview, WorkspaceLibrary as Library } from "../../../../packages/contracts/workspace.js";
import type { WorkspaceSession } from "../../../../packages/contracts/session-history.js";
import { ActivityPanel, Queues, stageAttachment } from "./chat-controls.js";
import { AppearancePane } from "./appearance.js";
import { ModelControls, ModelSettings } from "./model-settings.js";
import { PiSettingsPane } from "./pi-settings.js";
import { PermissionsPane } from "./permissions.js";
import { McpServers } from "./mcp-servers.js";
import { ResourcesPane } from "./resources.js";
import { terminalCommands } from "../../../../packages/contracts/automation.js";
import { Automation } from "./automation.js";
import { SharingDialog } from "./sharing.js";
import { SessionExportDialog } from "./session-export.js";
import { SessionLibrary } from "./session-library.js";
import { SessionImportDialog, SessionTreePane } from "./session-tree.js";
import { guiChord } from "./shortcuts.js";
import type { SessionImportPreview } from "../../../../packages/contracts/session-tree.js";
import { ImportEntry, ImportReview, WorkspaceLibrary } from "./workspace-library.js";
import { WorkspaceContextPane } from "./workspace-context.js";
import { WorkspaceFilesPane } from "./workspace-files.js";
import "./style.css";

const CompatibilityTerminalPane = lazy(async () => ({ default: (await import("./compatibility-terminal.js")).CompatibilityTerminalPane }));

declare global {
  interface Window {
    hadis: DesktopBridge;
  }
}

const workbenchCopy = (zh: boolean) => zh
  ? {
      workspace: "工作区",
      choose: "打开工作区",
      newSession: "新建会话",
      newEdit: "新建受控编辑会话",
      shellDisabled: "受控 Shell 已关闭",
      compat: "兼容模式版本探测",
      compatDenied: "兼容模式探测已拒绝",
      compatVersion: "兼容模式 · Pi",
      openTerminal: "打开 Pi 兼容终端",
      terminalMode: "Pi TUI 启动布局",
      regularTerminal: "常规",
      fullscreenTerminal: "全屏",
      closeTerminal: "返回工作台",
      connectMcp: "连接本地 MCP 测试服务",
      mcpConfigured: "本地 MCP 已获准",
      mcpUnavailable: "系统安全存储不可用，MCP 已关闭",
      reload: "重载资源",
      message: "消息",
      send: "发送",
      stop: "停止",
      you: "你",
      idle: "就绪",
      running: "正在回复",
      stopping: "正在停止",
      cancelled: "已停止",
      failed: "运行失败",
      waiting: "正在启动 Hadis",
      absentWorkspace: "请选择工作区。",
      absentSession: "新建会话或恢复已有会话。",
      absentModel: "尚未连接模型。可以先起草消息。",
    }
  : {
      workspace: "Workspace",
      choose: "Open workspace",
      newSession: "New session",
      newEdit: "New controlled-edit session",
      shellDisabled: "Controlled Shell is disabled",
      compat: "Compatibility version probe",
      compatDenied: "Compatibility probe denied",
      compatVersion: "Compatibility mode · Pi",
      openTerminal: "Open Pi compatibility terminal",
      terminalMode: "Pi TUI startup layout",
      regularTerminal: "Regular",
      fullscreenTerminal: "Fullscreen",
      closeTerminal: "Return to workbench",
      connectMcp: "Connect local MCP test service",
      mcpConfigured: "Local MCP approved",
      mcpUnavailable: "MCP disabled because system secure storage is unavailable",
      reload: "Reload resources",
      message: "Message",
      send: "Send",
      stop: "Stop",
      you: "You",
      idle: "Ready",
      running: "Responding",
      stopping: "Stopping",
      cancelled: "Stopped",
      failed: "Run failed",
      waiting: "Starting Hadis",
      absentWorkspace: "Choose a workspace to get started.",
      absentSession: "Start a new session or restore a saved one.",
      absentModel: "No model is connected. You can draft a message now.",
    };
function App() {
  const [automation, setAutomation] = useState<{ workspaceId: string; slash?: typeof terminalCommands[number] }>();
  const closeAutomation=useCallback(()=>setAutomation(undefined),[]);
  const [state, setState] = useState<DesktopState>();
  const [appearance, setAppearance] = useState<AppearanceProfile>();
  const [showAppearance, setShowAppearance] = useState(false);
  const ui = appearance?.settings.ui ?? defaultUiAppearance;
  const zh = ui.locale === "system" ? navigator.language.toLowerCase().startsWith("zh") : ui.locale === "zh-CN";
  const copy = workbenchCopy(zh);
  const [library, setLibrary] = useState<Library>();
  const [importPreview, setImportPreview] = useState<PiImportPreview>();
  const [workspaceSessions, setWorkspaceSessions] = useState<WorkspaceSession[]>();
  const [sessionImport, setSessionImport] = useState<SessionImportPreview>();
  const [showTree, setShowTree] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [showPiSettings, setShowPiSettings] = useState(false);
  const [showPermissions, setShowPermissions] = useState(false);
  const [mcpWorkspace,setMcpWorkspace] = useState<string>();
  const [resourceWorkspace, setResourceWorkspace] = useState<string>();
  const [resourceCommands, setResourceCommands] = useState<{ key: string; text: string; source: string }[]>([]);
  const [pendingShares, setPendingShares] = useState(0);
  const [sharing, setSharing] = useState<{ key: string; report: boolean }>();
  const [exportScope, setExportScope] = useState<string>();
  const [filesPane, setFilesPane] = useState<{ workspaceId: string; path?: string }>();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, { id: string; attachment: Attachment }[]>>({});
  const returned = useRef<string>(undefined);
  const fileInput = useRef<HTMLInputElement>(null);
  const messages = useRef<HTMLElement>(null);
  const [followTail, setFollowTail] = useState(true);
  const observeMessages = useCallback((body: HTMLDivElement | null) => {
    if (!followTail || !body?.parentElement) return;
    const container = body.parentElement;
    const observer = new ResizeObserver(() => { container.scrollTop = container.scrollHeight; });
    observer.observe(body);
    return () => observer.disconnect();
  }, [followTail]);
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [compat, setCompat] = useState<CompatibilityProbe>();
  const [terminalList, setTerminalList] = useState<{ connection: CompatibilityTerminal; running: boolean }[]>([]);
  const [selectedTerminal, selectTerminal] = useState<string>();
  const workspaceTerminals = terminalList.filter(({ connection }) => connection.workspaceId === state?.workspace?.id);
  const terminal = workspaceTerminals.find(({ connection }) => connection.id === selectedTerminal)?.connection;
  const terminalRunning = workspaceTerminals.some(({ running }) => running);
  const terminalExited = useCallback((id: string) => {
    setTerminalList((previous) => previous.map((tab) => tab.connection.id === id ? { ...tab, running: false } : tab));
  }, []);
  const terminalClosed = useCallback((id: string) => {
    setTerminalList((previous) => previous.filter((tab) => tab.connection.id !== id));
    selectTerminal((current) => current === id ? undefined : current);
  }, []);
  const [terminalMode, setTerminalMode] = useState<PiTuiMode>("fullscreen");
  const [shell, setShell] = useState<TerminalShell>("zsh");
  const [palette, setPalette] = useState<string>();
  const paletteDialog = useRef<HTMLDialogElement>(null);
  const promptInput = useRef<HTMLTextAreaElement>(null);

  const apply = useCallback((next: DesktopState) => {
    setState((current) => (!current || next.revision > current.revision ? next : current));
  }, []);

  const receiveSettings = useCallback((reply: Extract<DesktopReply, { ok: true }>) => {
    apply(reply.state);
    if (reply.library) setLibrary(reply.library);
    if (reply.sharing?.uncertain !== undefined) setPendingShares(reply.sharing.uncertain);
    const next = reply.appearance;
    if (next) setAppearance((current) => !current || next.revision >= current.revision ? next : current);
  }, [apply]);

  useEffect(() => {
    const unsubscribe = window.hadis.subscribe(apply);
    const unsubscribeTerminal = window.hadis.subscribeCompatibilityTerminal((connection) => {
      setTerminalList((previous) => [...previous, { connection, running: true }]);
      selectTerminal(connection.id);
    });
    void window.hadis.invoke({ action: "snapshot" }).then(
      (reply) => {
        if (reply.ok) receiveSettings(reply);
        else setError(reply.error);
      },
      (reason: unknown) => setError(String(reason)),
    );
    return () => { unsubscribeTerminal(); unsubscribe(); };
  }, [apply, receiveSettings]);

  useEffect(() => {
    const root = document.documentElement;
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const refresh = () => { root.dataset.theme = ui.theme === "system" ? system.matches ? "dark" : "light" : ui.theme; };
    root.lang = zh ? "zh-CN" : "en";
    root.dataset.motion = ui.reduceMotion ? "reduced" : "system";
    root.style.setProperty("--ui-font-scale", String(ui.fontScale));
    refresh();
    system.addEventListener("change", refresh);
    return () => system.removeEventListener("change", refresh);
  }, [ui, zh]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (terminal || event.defaultPrevented || event.repeat || document.querySelector("dialog[open]")) return;
      const chord = guiChord(event);
      if (!chord || (event.target instanceof Element && event.target.closest(".monaco-editor, .xterm"))) return;
      const action = guiActions.find((id) => ui.bindings[id].includes(chord));
      if (action === "palette") { event.preventDefault(); setPalette(""); }
      if (action === "focusComposer" && promptInput.current && !promptInput.current.disabled) {
        event.preventDefault();
        promptInput.current.focus();
      }
      if (action === "send" && event.target === promptInput.current) {
        const form = promptInput.current?.form;
        const send = form?.querySelector<HTMLButtonElement>("button[type=submit]:enabled");
        if (!form || !send) return;
        event.preventDefault();
        form.requestSubmit(send);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [terminal, ui.bindings]);

  const paletteOpen = palette !== undefined;
  useEffect(() => { if (paletteOpen) paletteDialog.current?.showModal(); }, [paletteOpen]);
  const paletteWorkspace = state?.workspace?.id;
  useEffect(() => {
    if (!paletteOpen || !paletteWorkspace) return;
    let active = true;
    void window.hadis.invoke({ action: "resources", workspaceId: paletteWorkspace, operation: { kind: "list" } }).then((reply) => {
      if (!active || !reply.ok || !reply.resourcePanel) return;
      setResourceCommands(reply.resourcePanel.items.flatMap((item) =>
        item.enabled && !item.shadowedBy && item.command ? [{ key: item.id, text: item.command, source: item.origin }] : []));
    }).catch(() => { if (active) setResourceCommands([]); });
    return () => { active = false; setResourceCommands([]); };
  }, [paletteOpen, paletteWorkspace]);

  const temporaryKey = state?.session?.temporary ? state.session.id : undefined;
  const draftKey = temporaryKey ?? state?.workspace?.id ?? "";
  useEffect(() => () => {
    if (!temporaryKey) return;
    setDrafts(({ [temporaryKey]: _draft, ...remaining }) => remaining);
    setFiles(({ [temporaryKey]: _files, ...remaining }) => remaining);
  }, [temporaryKey]);

  const returnedDraft = state?.returnedDraft;
  useEffect(() => {
    if (!returnedDraft || returned.current === returnedDraft.id) return;
    returned.current = returnedDraft.id;
    setDrafts((previous) => ({
      ...previous,
      [draftKey]: [previous[draftKey], returnedDraft.text].filter(Boolean).join("\n\n"),
    }));
  }, [draftKey, returnedDraft]);

  async function invoke(action: DesktopAction) {
    setError("");
    if (action.action === "pickWorkspace") setCompat(undefined);
    setWaiting(true);
    try {
      const reply = await window.hadis.invoke(action);
      if (reply.ok) {
        receiveSettings(reply);
        if (reply.workspaceSessions) setWorkspaceSessions(reply.workspaceSessions);
        if (action.action === "previewPiImport") setImportPreview(reply.importPreview);
        if (action.action === "previewSessionImport") setSessionImport(reply.sessionImport);
        if (reply.compatibility) setCompat(reply.compatibility);
      } else setError(reply.error);
      return reply.ok && (action.action !== "reviewShellDraft" || reply.shellDraftOpened === true);
    } catch (reason) {
      setError(String(reason));
      return false;
    } finally {
      setWaiting(false);
    }
  }

  if (!state)
    return (
      <main className="startup" role="status">
        {error || copy.waiting}
      </main>
    );
  const workspace = state.workspace;
  const session = state.session;
  const text = drafts[draftKey] ?? "";
  const setText = (value: string) => setDrafts((previous) => ({ ...previous, [draftKey]: value }));
  const attachments = files[draftKey] ?? [];
  const canOpenTerminal = state.status === "idle" && !waiting;
  const idle = canOpenTerminal && !terminalRunning && !terminal;
  const canRun = idle && state.modelConfigured;
  const shellInput = parseShellDraft(text);
  const macTerminal = navigator.platform.startsWith("Mac");
  const canSubmit = shellInput
    ? idle && macTerminal && !attachments.length && shellDraft.safeParse(text).success
    : canRun && Boolean(state.activeModel) && Boolean(text.trim());
  const activeSaved = state.savedSessions.find(({ id }) => session?.id === id);
  const scope =
    workspace && session
      ? {
          workspaceId: workspace.id,
          sessionId: session.id,
          generation: session.generation,
        }
      : undefined;
  const exportKey = scope ? `${scope.workspaceId}/${scope.sessionId}/${scope.generation}` : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!scope || !canSubmit) return;
    if (/^\/(share|bug)(?:\s|$)/.test(text.trim()) && exportKey) {
      setSharing({ key: exportKey, report: text.trim().startsWith("/bug") });
      if (text.trim() === "/share" || text.trim() === "/bug") setText("");
      return;
    }
    if (/^\/mcp(?:\s|$)/.test(text.trim()) && workspace) {
      setMcpWorkspace(workspace.id);
      setText("");
      return;
    }
    const submitted = shellInput
      ? await invoke({ ...scope, action: "reviewShellDraft", text, mode: terminalMode })
      : await invoke({ ...scope, action: "send", text, attachments: attachments.map(({ attachment }) => attachment) });
    if (submitted) {
      setText("");
      setFiles((previous) => ({ ...previous, [draftKey]: [] }));
    }
  }

  async function addFiles(incoming: FileList | File[]) {
    if (!workspace || terminal) return;
    const selected = [...incoming];
    if (selected.length + attachments.length > 4) { setError(zh ? "每条消息最多四个附件。" : "Attach up to four files per message."); return; }
    try {
      const staged = await Promise.all(selected.map(async (file) => ({
        id: crypto.randomUUID(),
        attachment: await stageAttachment(file),
      })));
      setFiles((previous) => ({ ...previous, [draftKey]: [...(previous[draftKey] ?? []), ...staged].slice(0, 4) }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }

  async function queue(intent: "steering" | "followUp") {
    if (!scope || !state?.runId || !text.trim() || attachments.length || shellInput) return;
    if (await invoke({ action: "enqueue", ...scope, runId: state.runId, intent, text })) setText("");
  }

  const commands: { label: string; action: DesktopAction }[] = [];
  if (idle) commands.push({ label: copy.choose, action: { action: "pickWorkspace" } });
  if (workspace && canRun) commands.push(
    { label: copy.newSession, action: { action: "newSession", workspaceId: workspace.id } },
    { label: zh ? "临时会话" : "Temporary session", action: { action: "newSession", workspaceId: workspace.id, temporary: true } },
  );
  if (scope && canRun) commands.push({ label: copy.reload, action: { action: "reloadResources", ...scope } });
  if (scope && canRun && state.activeModel) commands.push({ label: zh ? "下一个模型" : "Next model", action: { action: "cycleModel", ...scope } });
  if (scope && state.runId && state.status === "running") commands.push({ label: copy.stop, action: { action: "stop", ...scope, runId: state.runId } });

  return (
    <div className="workbench">
      <aside className="workspace-pane" aria-label={copy.workspace}>
        <div className="brand"><span aria-hidden="true">H</span><h1>Hadis</h1></div>
        <ModelSettings profiles={state.modelProfiles} patterns={library?.preferences.enabledModels ?? []} idle={idle} zh={zh} invoke={invoke} />
        <button type="button" disabled={!idle} onClick={() => setShowPiSettings(true)}>{zh ? "Pi 设置" : "Pi settings"}</button>
        {workspace && <button type="button" disabled={Boolean(terminal) || terminalRunning || waiting}
          onClick={() => setResourceWorkspace(workspace.id)}>{zh ? "资源与包" : "Resources and packages"}</button>}
        {workspace && <button type="button" data-testid="mcp-servers" disabled={Boolean(terminal) || terminalRunning || waiting}
          onClick={() => setMcpWorkspace(workspace.id)}>{zh ? "MCP 服务器" : "MCP servers"}</button>}
        {workspace && macTerminal && <button type="button" data-testid="automation" disabled={!idle}
          onClick={() => setAutomation({ workspaceId: workspace.id })}>{zh?"高级运行":"Advanced runs"}</button>}
        {workspace && automation?.workspaceId === workspace.id && <Automation initial={automation.slash} key={workspace.id} workspaceId={workspace.id} zh={zh} close={closeAutomation}/>}
        {workspace && !scope && <button type="button" data-testid="report-open" disabled={!idle}
          onClick={() => setSharing({ key: workspace.id, report: true })}>{zh ? "准备问题报告" : "Prepare issue report"}</button>}
        {workspace && pendingShares > 0 && <p className="share-warning" data-testid="pending-shares" role="alert">
          {zh ? "上传结果未确认，未自动重发。请在分享与报告中核对。" : "Upload unconfirmed. No automatic retry. Review in Share & report."}
        </p>}
        <button type="button" disabled={!idle || !appearance} onClick={() => setShowAppearance(true)}>
          {zh ? "外观与快捷键" : "Appearance and shortcuts"}
        </button>
        <button
          data-testid="pick"
          type="button"
          disabled={!idle}
          onClick={() => {
            void invoke({ action: "pickWorkspace" });
          }}
        >
          {copy.choose}
        </button>
        <WorkspaceLibrary library={library} zh={zh} idle={idle} invoke={invoke} />
        <ImportEntry zh={zh} idle={idle} invoke={invoke} />
        {workspace && (
          <p className="workspace-path" data-testid="workspace" title={workspace.root}>
            {workspace.root}
          </p>
        )}
        {workspace && (
          <div className="session-actions">
            <details className="workspace-access">
              <summary>{zh ? "工作区权限" : "Workspace permissions"}</summary>
              <small>{workspace.readFiles ? (zh ? "允许读取" : "Read allowed") : (zh ? "已禁止读取" : "Read denied")}</small>
              <small>{workspace.discloseInstructions ? (zh ? "允许发送指令" : "Instruction disclosure allowed") : (zh ? "已禁止发送指令" : "Instruction disclosure denied")}</small>
              <small>{zh ? "写入需逐次审批" : "Each write requires approval"}</small>
              {(library?.resources.length ?? 0) > 0 && <ul>{library?.resources.map((path) => <li key={path}><code>{path}</code></li>)}</ul>}
              <button type="button" disabled={!idle} onClick={() => setShowPermissions(true)}>{zh ? "管理权限与审计" : "Manage permissions and audit"}</button>
            </details>
            <button type="button" disabled={!idle} onClick={() => setFilesPane({ workspaceId: workspace.id })}>
              {zh ? "文件" : "Files"}
            </button>
            <button
              data-testid="new"
              type="button"
              disabled={!canRun}
              onClick={() => {
                void invoke({ action: "newSession", workspaceId: workspace.id });
              }}
            >
              {copy.newSession}
            </button>
            <button data-testid="new-temporary" type="button" disabled={!canRun} onClick={() => {
              void invoke({ action: "newSession", workspaceId: workspace.id, temporary: true });
            }}>{zh ? "临时会话" : "Temporary session"}</button>
            <button
              data-testid="new-edit"
              type="button"
              disabled={!canRun || !workspace.readFiles}
              onClick={() => {
                void invoke({ action: "newSession", workspaceId: workspace.id, fileEdits: true });
              }}
            >
              {copy.newEdit}
            </button>
            <SessionLibrary key={workspace.id} current={workspace} saved={state.savedSessions} other={workspaceSessions}
              idle={idle} canRun={canRun} zh={zh} invoke={invoke} />
            <button type="button" disabled={!canRun} onClick={() => void invoke({ action: "previewSessionImport", workspaceId: workspace.id })}>
              {zh ? "导入会话 JSONL" : "Import session JSONL"}
            </button>
            <button
              data-testid="compatibility"
              type="button"
              disabled={!idle}
              onClick={() => {
                void invoke({ action: "compatibilityProbe", workspaceId: workspace.id });
              }}
            >
              {copy.compat}
            </button>
            {macTerminal && (
              <>
                <label>
                  {copy.terminalMode}
                  <select value={terminalMode} disabled={!canOpenTerminal}
                    onChange={({ currentTarget }) => setTerminalMode(currentTarget.value === "regular" ? "regular" : "fullscreen")}>
                    <option value="fullscreen">{copy.fullscreenTerminal}</option>
                    <option value="regular">{copy.regularTerminal}</option>
                  </select>
                </label>
                <button
                  data-testid="open-compatibility-terminal"
                  type="button"
                  disabled={!canOpenTerminal}
                  onClick={() => { void invoke({ action: "openCompatibilityTerminal", workspaceId: workspace.id, mode: terminalMode }); }}
                >
                  {copy.openTerminal}
                </button>
                <label>
                  {zh ? "本机 Shell" : "Native Shell"}
                  <select value={shell} disabled={!canOpenTerminal}
                    onChange={({ currentTarget }) => setShell(currentTarget.value === "bash" ? "bash" : "zsh")}>
                    <option value="zsh">zsh</option>
                    <option value="bash">bash</option>
                  </select>
                </label>
                <button data-testid="open-shell-terminal" type="button" disabled={!canOpenTerminal}
                  onClick={() => { void invoke({ action: "openShellTerminal", workspaceId: workspace.id, shell }); }}>
                  {zh ? "新建终端" : "New terminal"}
                </button>
                {scope && activeSaved && !session?.temporary && <>
                  <button data-testid="open-terminal-snapshot" type="button" disabled={!idle}
                    onClick={() => { void invoke({ ...scope, action: "openTerminalSnapshot", source: "copy", mode: terminalMode }); }}>
                    {zh ? "在终端打开会话快照" : "Open session snapshot in terminal"}
                  </button>
                  <button data-testid="handoff-terminal-session" type="button" disabled={!idle}
                    onClick={() => { void invoke({ ...scope, action: "openTerminalSnapshot", source: "original", mode: terminalMode }); }}>
                    {zh ? "在终端接管原会话" : "Hand original session to terminal"}
                  </button>
                </>}
              </>
            )}
            {compat && (
              <output data-testid="compatibility-result">
                {compat.status === "completed"
                  ? [copy.compatVersion, compat.piVersion].join(" ")
                  : copy.compatDenied}
              </output>
            )}
            {state.controlledShell === "disabled" && (
              <small data-testid="shell-status">{copy.shellDisabled}</small>
            )}
            {state.mcpFixtureOffered && !session && state.mcpProfile !== "configured" && (
              <button data-testid="connect-mcp" type="button" disabled={!idle} onClick={() => {
                void invoke({ action: "configureMcp", workspaceId: workspace.id });
              }}>
                {copy.connectMcp}
              </button>
            )}
            {state.mcpProfile !== "disabled" && (
              <small data-testid="mcp-status" data-profile={state.mcpProfile}>
                {state.mcpProfile === "configured" ? copy.mcpConfigured : copy.mcpUnavailable}
              </small>
            )}
          </div>
        )}
      </aside>
      <div className="workbench-main">
      {workspaceTerminals.length > 0 && <nav className="terminal-tabs" aria-label={zh ? "终端标签" : "Terminal tabs"}>
        <button type="button" aria-pressed={!terminal} onClick={() => selectTerminal(undefined)}>{copy.closeTerminal}</button>
        {workspaceTerminals.map(({ connection }, index) => <button key={connection.id} type="button"
          aria-pressed={terminal?.id === connection.id} onClick={() => selectTerminal(connection.id)}>
          {connection.command} {index + 1}
        </button>)}
      </nav>}
      <Suspense fallback={<main className="startup">{copy.waiting}</main>}>
        {workspaceTerminals.map(({ connection }) => <CompatibilityTerminalPane key={connection.id} connection={connection}
          visible={connection.id === terminal?.id} zh={zh} onExit={terminalExited} onClose={terminalClosed} />)}
      </Suspense>
      {!terminal && <main className="conversation">
        <header className="conversation-header">
          <span
            role="status"
            data-testid="status"
            data-phase={state.status}
            data-result={state.lastRun ?? ""}
            data-session-id={session?.id}
            data-activity={state.activity ?? ""}
            data-retries={state.retryCount}
          >
            {state.activity === "retrying" ? (zh ? "正在重试" : "Retrying")
              : state.activity === "approval" ? (zh ? "等待审批" : "Waiting for approval")
              : state.status === "idle" && (state.lastRun === "cancelled" || state.lastRun === "failed")
              ? copy[state.lastRun]
              : copy[state.status]}
          </span>
          {session && !session.temporary && !activeSaved && <small data-testid="not-saved">{zh ? "尚未保存" : "Unsaved"}</small>}
          {scope && activeSaved && <form className="session-title" key={session?.id} onSubmit={(event) => {
            event.preventDefault();
            const name = new FormData(event.currentTarget).get("session-name");
            if (typeof name === "string") void invoke({ action: "nameSession", ...scope, name });
          }}>
            <input name="session-name" data-testid="session-name" aria-label={zh ? "会话名称" : "Session name"}
              defaultValue={activeSaved.named ? activeSaved.label : ""} maxLength={120} disabled={!idle} />
            <button data-testid="name-session" type="submit" disabled={!idle}>{zh ? "保存名称" : "Save name"}</button>
          </form>}
          <button type="button" className="quiet" onClick={() => setPalette("")}>{zh ? "命令" : "Commands"}</button>
          {scope && <button type="button" disabled={!idle} onClick={() => { setError(""); setShowTree(true); }}>
            {zh ? "会话树" : "Session tree"}
          </button>}
          {scope && <button type="button" disabled={!idle} onClick={() => setShowContext(true)}>
            {zh ? "查看上下文" : "View context"}
          </button>}
          {exportKey && <button type="button" data-testid="share-open" disabled={!idle}
            onClick={() => setSharing({ key: exportKey, report: false })}>
            {zh ? "分享与报告" : "Share & report"}
          </button>}
          {exportKey && <button type="button" disabled={!idle || !session?.messages.length} onClick={() => setExportScope(exportKey)}>
            {zh ? "会话导出" : "Export session"}
          </button>}
          {scope && (
            <button
              data-testid="reload"
              type="button"
              disabled={!canRun}
              onClick={() => {
                void invoke({ ...scope, action: "reloadResources" });
              }}
            >
              {copy.reload}
            </button>
          )}
        </header>
        {scope && showTree && <SessionTreePane key={`${scope.sessionId}/${scope.generation}`} scope={scope} zh={zh}
          operationError={error} close={() => setShowTree(false)} invoke={invoke} />}
        {workspace && sessionImport && <SessionImportDialog preview={sessionImport} root={workspace.root} zh={zh}
          close={() => setSessionImport(undefined)} commit={() => invoke({ action: "commitSessionImport", workspaceId: workspace.id, previewId: sessionImport.id })} />}
        {workspace && filesPane?.workspaceId === workspace.id && <WorkspaceFilesPane key={workspace.id} workspaceId={workspace.id}
          initialPath={filesPane.path} enabled={workspace.readFiles} zh={zh} close={() => setFilesPane(undefined)} />}
        {scope && showContext && <WorkspaceContextPane key={`${scope.sessionId}/${scope.generation}`} scope={scope} zh={zh} receive={apply}
          close={() => setShowContext(false)} openFile={workspace?.readFiles ? (path) => {
            setShowContext(false);
            setFilesPane({ workspaceId: scope.workspaceId, path });
          } : undefined} />}
        {workspace && mcpWorkspace === workspace.id && <McpServers key={workspace.id} workspaceId={workspace.id} zh={zh}
          close={() => setMcpWorkspace(undefined)} running={state.status !== "idle"} />}
        {workspace && resourceWorkspace === workspace.id && <ResourcesPane key={workspace.id} workspaceId={workspace.id} zh={zh}
          reload={state.resourceReload} close={() => setResourceWorkspace(undefined)} receiveReply={receiveSettings}
          openCommand={(command) => {
            setResourceWorkspace(undefined);
            setPalette(command);
          }} />}
        {showPiSettings && <PiSettingsPane key={workspace?.id ?? "user"} workspaceId={workspace?.id} zh={zh}
          close={() => setShowPiSettings(false)} receive={receiveSettings} />}
        {showAppearance && appearance && <AppearancePane profile={appearance} zh={zh} close={() => setShowAppearance(false)} receive={receiveSettings} />}
        {workspace && showPermissions && <PermissionsPane key={workspace.id} workspaceId={workspace.id} sessionId={session?.id} zh={zh}
          close={() => setShowPermissions(false)} receive={receiveSettings} />}
        {workspace && sharing && (exportKey ?? workspace.id) === sharing.key && <SharingDialog key={sharing.key}
          scope={scope ?? { workspaceId: workspace.id }} zh={zh} recovery={setPendingShares}
          report={sharing.report} openNative={invoke} persisted={Boolean(activeSaved && !session?.temporary && macTerminal)}
          close={() => setSharing(undefined)} />}
        {scope && exportKey === exportScope && <SessionExportDialog key={exportKey} scope={scope} zh={zh}
          persisted={Boolean(activeSaved && !session?.temporary)}
          canCopy={session?.messages.some(({ role, text }) => role === "assistant" && Boolean(text)) ?? false}
          close={() => setExportScope(undefined)} />}
        <section className="messages" ref={messages} onScroll={(event) => {
          const panel = event.currentTarget;
          setFollowTail(panel.scrollHeight - panel.scrollTop - panel.clientHeight < 48);
        }} aria-live="polite" aria-label={copy.message}>
          {!workspace && <p className="empty">{copy.absentWorkspace}</p>}
          {workspace && !session && (
            <p className="empty">{state.modelConfigured ? copy.absentSession : copy.absentModel}</p>
          )}
          <div ref={observeMessages}>
          {session?.temporary && <p className="temporary-note" data-testid="temporary-note">
            {zh ? "临时会话仅在内存中保留。工作区变更及模型服务可能留有记录。" : "This session stays in memory. File changes and model service activity can persist."}
          </p>}
          {session?.messages.map((message) => (
            <article className={["message", message.role].join(" ")} key={message.id} data-testid="message">
              <strong>{message.role === "user" ? copy.you : "Hadis"}</strong>
              {message.thinking && <details><summary>{zh ? "思考" : "Thinking"}</summary><p>{message.thinking}</p></details>}
              <p>{message.text}</p>
            </article>
          ))}
          {(state.streamingText || state.streamingThinking) && (
            <article className="message assistant" data-testid="stream">
              <strong>Hadis</strong>
              {state.streamingThinking && <details><summary>{zh ? "思考" : "Thinking"}</summary><p>{state.streamingThinking}</p></details>}
              <p>{state.streamingText}</p>
            </article>
          )}
          <ActivityPanel tools={state.tools} changes={state.changes} zh={zh} canUndo={Boolean(scope) && idle} undo={(changeId) => {
            if (scope) void invoke({ action: "undoFileChange", ...scope, changeId });
          }} />
          </div>
        </section>
        {!followTail && <button className="tail" type="button" onClick={() => setFollowTail(true)}>{zh ? "回到底部" : "Back to bottom"}</button>}
        {importPreview && <ImportReview key={importPreview.id} preview={importPreview} zh={zh} idle={idle} invoke={invoke} close={() => setImportPreview(undefined)} />}
        {(error || state.error) && (
          <p role="alert" className="error">
            {error || state.error}
          </p>
        )}
        {(state.modelNotice || state.modelDiagnostics.length > 0) && <output className="model-notice" data-testid="model-notice">
          {[state.modelNotice, ...state.modelDiagnostics].filter(Boolean).join(" ")}
        </output>}
        <form
          className="composer"
          onSubmit={(event) => {
            void submit(event);
          }}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => { event.preventDefault(); void addFiles(event.dataTransfer.files); }}
        >
          {scope && state.activeModel && <ModelControls profiles={state.modelProfiles} model={state.activeModel}
            scope={scope} idle={idle} zh={zh} invoke={invoke} />}
          {scope && state.runId && state.status === "running" && <Queues queue={state.queue} zh={zh} clear={() => {
            if (state.runId) void invoke({ ...scope, runId: state.runId, action: "clearQueue" });
          }} change={(queue, mode) => { void invoke({ ...scope, action: "setQueueMode", queue, mode }); }} />}
          {(state.lastRun === "failed" || state.lastRun === "cancelled") && !text && session?.messages.some(({ role }) => role === "user") && (
            <button type="button" onClick={() => setText(session.messages.findLast(({ role }) => role === "user")?.text ?? "")}>
              {zh ? "编辑后重发" : "Edit and resend"}
            </button>
          )}
          <input ref={fileInput} type="file" data-testid="attachment-input" hidden multiple onChange={({ target }) => {
            if (target.files) void addFiles(target.files);
            target.value = "";
          }} />
          {attachments.length > 0 && <ul className="attachments" aria-label={zh ? "附件" : "Attachments"}>
            {attachments.map(({ id, attachment }) => <li key={id}>
              <details>
                <summary>{attachment.name}</summary>
                {attachment.kind === "image" ? (
                  <span>{attachment.mimeType}</span>
                ) : (
                  <pre>{attachment.text}</pre>
                )}
              </details><button type="button" aria-label={`${zh ? "移除" : "Remove"} ${attachment.name}`} onClick={() => {
                setFiles((previous) => ({ ...previous, [draftKey]: (previous[draftKey] ?? []).filter((item) => item.id !== id) }));
              }}>×</button>
            </li>)}
          </ul>}
          <textarea
            ref={promptInput}
            aria-label={copy.message}
            data-testid="prompt"
            placeholder={copy.message}
            value={text}
            maxLength={32768}
            disabled={!workspace || Boolean(terminal)}
            onChange={(event) => setText(event.target.value)}
            onPaste={(event) => { if (event.clipboardData.files.length) { event.preventDefault(); void addFiles(event.clipboardData.files); } }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.keyCode === 229) return;
              if (event.key === "/" && !text) { event.preventDefault(); setPalette(""); }
              else if (event.key === "@" && !text) { event.preventDefault(); fileInput.current?.click(); }
            }}
          />
          <div className="composer-actions">
          <button type="button" className="quiet" disabled={!workspace} onClick={() => fileInput.current?.click()}>
            {zh ? "添加附件" : "Attach file"}
          </button>
          {scope && state.runId && state.status !== "idle" ? (
            <>
            <button type="button" data-testid="steer" disabled={!text.trim() || waiting || state.status === "stopping" || attachments.length > 0 || Boolean(shellInput)} onClick={() => void queue("steering")}>
              {zh ? "插入当前轮" : "Steer"}
            </button>
            <button type="button" data-testid="follow-up" disabled={!text.trim() || waiting || state.status === "stopping" || attachments.length > 0 || Boolean(shellInput)} onClick={() => void queue("followUp")}>
              {zh ? "整轮后发送" : "Follow up"}
            </button>
            <button
              type="button"
              className="primary"
              data-testid="stop"
              disabled={state.status === "stopping"}
              onClick={() => {
                if (state.runId) void invoke({ ...scope, action: "stop", runId: state.runId });
              }}
            >
              {copy.stop}
            </button>
            </>
          ) : (
            <button
              type="submit"
              className="primary"
              data-testid="send"
              disabled={!scope || !canSubmit}
            >
              {shellInput ? (zh ? "审核 Shell 命令" : "Review Shell command") : copy.send}
            </button>
          )}
          </div>
        </form>
        {palette !== undefined && <dialog ref={paletteDialog} className="command-palette" aria-label={zh ? "命令面板" : "Command palette"} onCancel={(event) => {
          event.preventDefault();
          setPalette(undefined);
        }}>
          <div className="action-row"><input aria-label={zh ? "搜索命令" : "Search commands"} value={palette}
            onChange={({ target }) => setPalette(target.value)} /><button type="button" onClick={() => setPalette(undefined)}>{zh ? "关闭" : "Close"}</button></div>
          {commands.filter(({ label }) => label.toLowerCase().includes(palette.toLowerCase())).map(({ label, action }) => (
            <button type="button" key={label} onClick={() => { setPalette(undefined); void invoke(action); }}>{label}</button>
          ))}
          {resourceCommands.filter(({ text }) => text.toLowerCase().includes(palette.toLowerCase())).map((entry) =>
            <button key={entry.key} type="button" title={entry.source} aria-label={entry.text} onClick={() => {
              setText(entry.text + " ");
              setPalette(undefined);
              requestAnimationFrame(() => promptInput.current?.focus());
            }}>{entry.text} <small>{entry.source}</small></button>)}
          {workspace && macTerminal && terminalCommands.filter((v) => v.includes(palette.toLowerCase())).map((slash) =>
            <button type="button" key={slash} disabled={!idle} onClick={() => {
              setPalette(undefined);
              setAutomation({ workspaceId: workspace.id, slash });
            }}>{slash} · Pi TUI</button>)}
        </dialog>}
      </main>}
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing Hadis renderer root.");
createRoot(root).render(<App />);
