import { type FormEvent, useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type {
  CompatibilityProbe,
  DesktopAction,
  DesktopBridge,
  DesktopState,
} from "../../../../packages/contracts/desktop.js";
import type { CompatibilityTerminal } from "../../../../packages/contracts/terminal.js";
import type { PiImportPreview, WorkspaceLibrary as Library } from "../../../../packages/contracts/workspace.js";
import { CompatibilityTerminalPane } from "./compatibility-terminal.js";
import { ImportEntry, ImportReview, WorkspaceLibrary } from "./workspace-library.js";
import "./style.css";

declare global {
  interface Window {
    hadis: DesktopBridge;
  }
}

const zh = navigator.language.toLowerCase().startsWith("zh");
const copy = zh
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
      terminal: "Pi 兼容模式 · 本机账户权限",
      closeTerminal: "返回工作台",
      terminalExit: "退出状态",
      connectMcp: "连接本地 MCP 测试服务",
      mcpConfigured: "本地 MCP 已获准",
      mcpUnavailable: "系统安全存储不可用，MCP 已关闭",
      restore: "恢复",
      saved: "已保存会话",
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
      terminal: "Pi compatibility mode · local account permissions",
      closeTerminal: "Return to workbench",
      terminalExit: "Exit status",
      connectMcp: "Connect local MCP test service",
      mcpConfigured: "Local MCP approved",
      mcpUnavailable: "MCP disabled because system secure storage is unavailable",
      restore: "Restore",
      saved: "Saved sessions",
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
document.documentElement.lang = zh ? "zh-CN" : "en";

function App() {
  const [state, setState] = useState<DesktopState>();
  const [library, setLibrary] = useState<Library>();
  const [importPreview, setImportPreview] = useState<PiImportPreview>();
  const [saved, setSaved] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [compat, setCompat] = useState<CompatibilityProbe>();
  const [terminal, setTerminal] = useState<CompatibilityTerminal>();

  const apply = useCallback((next: DesktopState) => {
    setState((current) => (!current || next.revision > current.revision ? next : current));
  }, []);

  useEffect(() => {
    const unsubscribe = window.hadis.subscribe(apply);
    const unsubscribeTerminal = window.hadis.subscribeCompatibilityTerminal(setTerminal);
    void window.hadis.invoke({ action: "snapshot" }).then(
      (reply) => {
        if (reply.ok) { apply(reply.state); if (reply.library) setLibrary(reply.library); }
        else setError(reply.error);
      },
      (reason: unknown) => setError(String(reason)),
    );
    return () => { unsubscribeTerminal(); unsubscribe(); };
  }, [apply]);

  async function invoke(action: DesktopAction) {
    setError("");
    if (action.action === "pickWorkspace") setCompat(undefined);
    setWaiting(true);
    try {
      const reply = await window.hadis.invoke(action);
      if (reply.ok) {
        apply(reply.state);
        if (reply.library) setLibrary(reply.library);
        if (action.action === "previewPiImport") setImportPreview(reply.importPreview);
        if (reply.compatibility) setCompat(reply.compatibility);
      } else setError(reply.error);
      return reply.ok;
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
  const draftKey = workspace?.id ?? "";
  const text = drafts[draftKey] ?? "";
  const setText = (value: string) => setDrafts((previous) => ({ ...previous, [draftKey]: value }));
  const idle = state.status === "idle" && !waiting && !terminal;
  const canRun = idle && state.modelConfigured;
  const selected =
    state.savedSessions.find((item) => item.id === saved)?.id || state.savedSessions[0]?.id || "";
  const scope =
    workspace && session
      ? {
          workspaceId: workspace.id,
          sessionId: session.id,
          generation: session.generation,
        }
      : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (scope && text.trim() && canRun && (await invoke({ ...scope, action: "send", text }))) setText("");
  }

  return (
    <div className="workbench">
      <aside className="workspace-pane" aria-label={copy.workspace}>
        <div className="brand"><span aria-hidden="true">H</span><h1>Hadis</h1></div>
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
            </details>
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
            <label htmlFor="saved">{copy.saved}</label>
            <select
              id="saved"
              data-testid="saved"
              value={selected}
              disabled={!idle || !selected}
              onChange={(event) => setSaved(event.target.value)}
            >
              {!selected && <option value="">—</option>}
              {state.savedSessions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            <button
              data-testid="restore"
              type="button"
              disabled={!canRun || !selected}
              onClick={() => {
                void invoke({ action: "restoreSession", workspaceId: workspace.id, sessionId: selected });
              }}
            >
              {copy.restore}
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
            {navigator.platform.startsWith("Mac") && (
              <button
                data-testid="open-compatibility-terminal"
                type="button"
                disabled={!idle}
                onClick={() => { void invoke({ action: "openCompatibilityTerminal", workspaceId: workspace.id }); }}
              >
                {copy.openTerminal}
              </button>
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
      {terminal ? (
        <CompatibilityTerminalPane connection={terminal} label={copy.terminal} closeLabel={copy.closeTerminal}
          exitLabel={copy.terminalExit} onClose={() => setTerminal(undefined)} />
      ) : <main className="conversation">
        <header className="conversation-header">
          <span
            role="status"
            data-testid="status"
            data-phase={state.status}
            data-result={state.lastRun ?? ""}
            data-session-id={session?.id}
          >
            {state.status === "idle" && (state.lastRun === "cancelled" || state.lastRun === "failed")
              ? copy[state.lastRun]
              : copy[state.status]}
          </span>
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
        <section className="messages" aria-live="polite" aria-label={copy.message}>
          {!workspace && <p className="empty">{copy.absentWorkspace}</p>}
          {workspace && !session && (
            <p className="empty">{state.modelConfigured ? copy.absentSession : copy.absentModel}</p>
          )}
          {session?.messages.map((message) => (
            <article className={["message", message.role].join(" ")} key={message.id} data-testid="message">
              <strong>{message.role === "user" ? copy.you : "Hadis"}</strong>
              <p>{message.text}</p>
            </article>
          ))}
          {state.streamingText && (
            <article className="message assistant" data-testid="stream">
              <strong>Hadis</strong>
              <p>{state.streamingText}</p>
            </article>
          )}
        </section>
        {importPreview && <ImportReview key={importPreview.id} preview={importPreview} zh={zh} idle={idle} invoke={invoke} close={() => setImportPreview(undefined)} />}
        {(error || state.error) && (
          <p role="alert" className="error">
            {error || state.error}
          </p>
        )}
        <form
          className="composer"
          onSubmit={(event) => {
            void submit(event);
          }}
        >
          <textarea
            aria-label={copy.message}
            data-testid="prompt"
            placeholder={copy.message}
            value={text}
            maxLength={32768}
            disabled={!workspace || Boolean(terminal)}
            onChange={(event) => setText(event.target.value)}
          />
          {scope && state.runId && state.status !== "idle" ? (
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
          ) : (
            <button
              type="submit"
              className="primary"
              data-testid="send"
              disabled={!scope || !canRun || !text.trim()}
            >
              {copy.send}
            </button>
          )}
        </form>
      </main>}
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing Hadis renderer root.");
createRoot(root).render(<App />);
