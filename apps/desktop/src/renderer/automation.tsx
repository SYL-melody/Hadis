import { useCallback, useEffect, useRef, useState } from "react";
import {
  commands,
  discoveries,
  processOptions,
  terminalCommands,
  rpcCommand,
  rpcGroups,
  runDraft,
  type AutomationAction,
  type AutomationView,
  type NativeRun,
  type RpcKind,
  type RunDraft,
} from "../../../../packages/contracts/automation.js";
import { example, isAgent, nativeArguments, nativeUsage } from "../../../../packages/contracts/native-arguments.js";
import { thinkingLevels } from "../../../../packages/contracts/workspace.js";
import type { ExtensionPrompt } from "../../../../packages/contracts/resources.js";

type Tr = (cn: string, en: string) => string;
type Request = (op: AutomationAction) => Promise<AutomationView | undefined>;
function ExtensionDialog({
  prompt,
  send,
  tr,
}: {
  prompt: ExtensionPrompt;
  send: (v: string | boolean | null) => void;
  tr: Tr;
}) {
  const [value, set] = useState(
    prompt.method === "editor" ? (prompt.initial ?? "") : prompt.method === "select" ? prompt.options[0] : "",
  );
  return (
    <section className="auto-question" data-testid="auto-question">
      <strong>{prompt.title}</strong>
      {prompt.method === "confirm" ? (
        <p>{prompt.message}</p>
      ) : prompt.method === "select" ? (
        <select value={value} onChange={(e) => set(e.target.value)}>
          {prompt.options.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      ) : (
        <textarea
          rows={prompt.method === "editor" ? 5 : 2}
          placeholder={prompt.initial}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      )}
      <button type="button" onClick={() => send(prompt.method === "confirm" ? true : value)}>
        {tr("确认", "Confirm")}
      </button>
      {prompt.method === "confirm" && (
        <button type="button" onClick={() => send(false)}>
          {tr("否", "No")}
        </button>
      )}
      <button type="button" onClick={() => send(null)}>
        {tr("取消对话框", "Cancel dialog")}
      </button>
    </section>
  );
}
const examples: Partial<Record<RpcKind, object>> = {
  new_session: {},
  set_model: { provider: "hadis-local", modelId: "hadis-test" },
  set_thinking_level: { level: "off" },
  set_steering_mode: { mode: "one-at-a-time" },
  set_follow_up_mode: { mode: "one-at-a-time" },
  compact: { customInstructions: "" },
  set_auto_compaction: { enabled: true },
  set_auto_retry: { enabled: true },
  bash: { command: "", excludeFromContext: true },
  switch_session: { sessionPath: "" },
  fork: { entryId: "" },
  export_html: { outputPath: "" },
  get_entries: {},
  set_session_name: { name: "" },
};
function RpcControls({ run, request, tr }: { run: NativeRun; request: Request; tr: Tr }) {
  const [kind, setKind] = useState<RpcKind>("prompt");
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File>();
  const [behavior, setBehavior] = useState("");
  const message = ["prompt", "steer", "follow_up"].includes(kind);
  async function send() {
    setError("");
    try {
      const obj = message
        ? { message: input, ...(kind === "prompt" && behavior ? { streamingBehavior: behavior } : {}) }
        : JSON.parse(input || "{}");
      if (file && message) {
        if (file.size > 2_000_000) throw new Error("2 MB");
        const reader = new FileReader();
        const url = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        obj.images = [{ mimeType: file.type, type: "image", data: url.split(",")[1] }];
      }
      const command = rpcCommand.safeParse({ ...obj, type: kind });
      if (!command.success) throw new Error("RPC");
      if ((await request({ kind: "rpc", id: run.id, command: command.data })) && message) {
        setInput("");
        setFile(undefined);
      }
    } catch {
      setError(tr("检查命令字段或附件格式，图片限 2 MB。", "Check command fields or image format (2 MB maximum)."));
    }
  }
  return (
    <div className="auto-rpc">
      {run.prompt && (
        <ExtensionDialog
          tr={tr}
          key={run.prompt.id}
          prompt={run.prompt}
          send={(value) => void request({ kind: "reply", id: run.id, promptId: run.prompt?.id ?? "", value })}
        />
      )}
      <div className="auto-actions">
        <select
          data-testid="rpc-kind"
          value={kind}
          onChange={(e) => {
            const name = e.target.value as RpcKind;
            setKind(name);
            setInput(examples[name] ? JSON.stringify(examples[name]) : "");
            setFile(undefined);
            setError("");
          }}
        >
          {Object.entries(rpcGroups).map(([group, names]) => (
            <optgroup key={group} label={group}>
              {names.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </optgroup>
          ))}
        </select>
        {kind === "prompt" && (
          <select value={behavior} onChange={(e) => setBehavior(e.target.value)}>
            <option value="">streamingBehavior</option>
            <option>steer</option>
            <option>followUp</option>
          </select>
        )}
        <button data-testid="rpc-send" type="button" onClick={() => void send()}>
          {tr("发送", "Send")}
        </button>
        <button type="button" onClick={() => void request({ kind: "rpc", id: run.id, command: { type: "abort" } })}>
          {tr("中止回合", "Abort turn")}
        </button>
      </div>
      <details>
        <summary>{tr("可用命令和来源", "Commands and sources")}</summary>
        <button
          type="button"
          data-testid="rpc-discover"
          onClick={() => void request({ kind: "rpc", id: run.id, command: { type: "get_commands" } })}
        >
          {tr("刷新命令", "Refresh commands")}
        </button>
        {run.commands?.length === 0 && <small>{tr("没有动态命令", "No dynamic commands")}</small>}
        {run.commands?.map((entry) => (
          <button
            key={JSON.stringify([entry.source, entry.name, entry.path])}
            type="button"
            title={entry.path}
            onClick={() => {
              setKind("prompt");
              setInput("/" + entry.name + " ");
              setFile(undefined);
              setBehavior("");
            }}
          >
            /{entry.name} · {entry.source} {entry.description}
          </button>
        ))}
      </details>
      {(message || examples[kind]) && (
        <textarea
          data-testid="rpc-input"
          aria-label={kind}
          rows={2}
          value={input}
          placeholder={message ? tr("输入消息", "Type a message") : "JSON"}
          onChange={(e) => setInput(e.target.value)}
        />
      )}
      {message && (
        <label>
          {tr("图片", "Image")}{" "}
          <input
            key={kind + String(!!file)}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(e) => setFile(e.target.files?.[0])}
          />
          {file?.name}
        </label>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

function terminalOptions(d: RunDraft, value: RunDraft["terminalCommand"]) {
  const builtin = value === "/llama" ? "builtin:llama.cpp" : value === "/mcp" ? "builtin:mcp" : "";
  return {
    terminalCommand: value,
    ...(builtin ? { extensions: [...new Set([...d.extensions, builtin])] } : {}),
    ...(value === "/mcp" ? { blocked: d.blocked.filter((v) => v !== "mcp") } : {}),
  };
}
export function Automation({
  workspaceId,
  zh,
  close,
  initial,
}: {
  workspaceId: string;
  zh: boolean;
  close: () => void;
  initial?: RunDraft["terminalCommand"];
}) {
  const tr: Tr = (a, b) => (zh ? a : b);
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(() =>
    runDraft.parse(initial ? { command: "tui", ...terminalOptions(runDraft.parse({}), initial) } : {}),
  );
  const [view, setView] = useState<AutomationView>();
  const [busy, setBusy] = useState(false);
  const gate = useRef(false);
  const [error, setError] = useState("");
  const [key, setKey] = useState("");
  const [log, setLog] = useState<"stdout" | "stderr" | "sent">("stdout");
  const [latest, setLatest] = useState(false);
  const [all, setAll] = useState(false);
  const request: Request = useCallback(
    async (op: AutomationAction) => {
      if (gate.current && op.kind === "status") return;
      if (op.kind !== "status") {
        gate.current = true;
        setBusy(true);
        setError("");
      }
      try {
        const reply = await window.hadis.invoke({ action: "automation", workspaceId, operation: op });
        if (!reply.ok) {
          if (op.kind !== "status" || !gate.current) setError(reply.error);
          return;
        }
        const next = reply.automation;
        if (next && (op.kind !== "status" || !gate.current)) {
          setView((prev) =>
            op.kind === "status" && prev?.run && next.run?.id === prev.run.id && prev.run.sequence > next.run.sequence
              ? prev
              : next,
          );
          if (next.saved) setDraft(next.saved);
          if (next.original && op.kind === "status" && next.run?.status === "running") setDraft(next.original);
          if (next.terminal) close();
        }
        return next;
      } catch {
        setError("Pi · IPC disconnected");
      } finally {
        if (op.kind !== "status") {
          gate.current = false;
          setBusy(false);
        }
      }
    },
    [workspaceId, close],
  );
  const run = view?.run;
  const live = run?.status === "running" || run?.status === "stopping";
  const rpc = live && run?.command === "rpc";
  useEffect(() => {
    ref.current?.showModal();
    void request({ kind: "status" });
  }, [request]);
  useEffect(() => {
    if (!live) return;
    let active = true;
    let timer: number;
    async function poll() {
      await request({ kind: "status" });
      if (active) timer = window.setTimeout(poll, 220);
    }
    timer = window.setTimeout(poll, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [live, request]);
  function patch(fields: Partial<RunDraft>) {
    setError("");
    setDraft((old) => ({ ...old, ...fields }));
  }
  const d = draft;
  const agent = isAgent(d.command);
  const fallback = d.agentDir || d.env.includes("PI_CODING_AGENT_DIR") ? undefined : view?.model;
  let preview = "",
    invalid = "",
    terminal = false;
  try {
    const parsed = runDraft.parse(d);
    terminal = nativeArguments(parsed, fallback).terminal;
    preview = example(parsed, d.agentDir || view?.profile || "", d.cwd === "." ? (view?.cwd ?? ".") : d.cwd, fallback);
  } catch (e) {
    invalid =
      e instanceof Error && e.name !== "ZodError"
        ? e.message
        : tr("请检查字段格式和长度。", "Check field format and length.");
  }
  const pick = async (directory: boolean, selected: (path: string) => void) => {
    const path = (await request({ kind: "select", directory }))?.selection;
    if (path) selected(path);
  };
  function override(name: string, value: string) {
    const overrides = { ...d.overrides };
    if (value) overrides[name] = value;
    else delete overrides[name];
    patch({ overrides });
  }
  const field = (k: keyof RunDraft, label: string, choice?: "file" | "dir") => (
    <label key={k}>
      {label}
      <span className="auto-actions">
        <input value={String(d[k])} data-testid={"auto-" + k} onChange={(e) => patch({ [k]: e.target.value })} />
        {choice && (
          <button type="button" onClick={() => void pick(choice === "dir", (v) => patch({ [k]: v }))}>
            …
          </button>
        )}
      </span>
    </label>
  );
  const list = (k: keyof RunDraft, label: string) => (
    <label key={k}>
      {label}
      <textarea
        rows={2}
        data-testid={"auto-" + k}
        value={(d[k] as string[]).join("\n")}
        onChange={(e) => patch({ [k]: e.target.value ? e.target.value.split("\n") : [] })}
      />
    </label>
  );
  const select = (k: keyof RunDraft, label: string, values: readonly string[]) => (
    <label key={k}>
      {label}
      <select value={String(d[k])} data-testid={"auto-" + k} onChange={(e) => patch({ [k]: e.target.value })}>
        {values.map((v) => (
          <option key={v} value={v}>
            {v || tr("默认", "Default")}
          </option>
        ))}
      </select>
    </label>
  );
  const reset = (command: RunDraft["command"]) => {
    setKey("");
    setLog("stdout");
    patch({ ...runDraft.parse({ command }), cwd: d.cwd, agentDir: d.agentDir });
  };
  const actions = (
    <div className="auto-actions">
      {rpc && (
        <button
          type="button"
          data-testid="auto-finish"
          disabled={busy}
          onClick={() => void request({ kind: "finish", id: run.id })}
        >
          {tr("结束 RPC", "Finish RPC")}
        </button>
      )}
      {live && (
        <button
          type="button"
          data-testid="auto-stop"
          disabled={busy}
          onClick={() => void request({ kind: "stop", id: run.id })}
        >
          {tr("取消运行", "Cancel run")}
        </button>
      )}
      <button type="button" disabled={busy} data-testid="auto-close" onClick={close}>
        {live ? tr("后台运行", "Keep running") : tr("关闭", "Close")}
      </button>
    </div>
  );
  return (
    <dialog
      className="automation"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="auto-heading">
        <div>
          <strong>{tr("高级运行与自动化", "Advanced runs")}</strong>
          <span>
            {" "}
            · {tr("Pi 兼容模式", "Pi compatibility")} · {view?.owner}
          </span>
        </div>
        {actions}
      </div>
      <div className="auto-note">
        {tr(
          "本机账户权限 · 可执行 Shell、扩展和联网操作。独立 Pi 配置，凭据可能以明文保存在原生目录。",
          "Local account · Shell, extensions and network access. Separate Pi profile may store plaintext credentials.",
        )}
      </div>
      {view?.marker && (
        <div role="alert">
          {tr(
            "上次进程异常退出。请核对副作用，不会自动重放。",
            "Interrupted run. Check side effects. No automatic replay.",
          )}
          <button type="button" onClick={() => void request({ kind: "acknowledge", id: view.marker ?? "" })}>
            {tr("已核对", "Reviewed")}
          </button>
        </div>
      )}
      {error && (
        <div role="alert" data-testid="auto-error">
          {error}
        </div>
      )}
      {view?.notice && <output data-testid="auto-notice">{view.notice}</output>}
      <div className="auto-body">
        <fieldset disabled={busy || live} className="auto-form">
          <div className="auto-actions">
            <button type="button" onClick={() => reset("print")}>
              {tr("新建运行", "New run")}
            </button>
            <button
              type="button"
              data-testid="auto-load"
              disabled={!view?.revision}
              onClick={() => {
                setKey("");
                void request({ kind: "load" });
              }}
            >
              {tr("载入配置", "Load")}
            </button>
            <button
              type="button"
              data-testid="auto-save"
              disabled={!!invalid || !view}
              onClick={() => void request({ kind: "save", draft, revision: view?.revision ?? "" })}
            >
              {tr("保存配置", "Save")}
            </button>
          </div>
          <label>
            {tr("模式或命令", "Mode or command")}
            <select
              data-testid="auto-mode"
              value={d.command}
              onChange={(e) => reset(e.target.value as RunDraft["command"])}
            >
              {commands.map((c) => (
                <option key={c} value={c}>
                  {c === "print"
                    ? "Print · text"
                    : c === "json"
                      ? "JSON · JSONL"
                      : c === "rpc"
                        ? "RPC"
                        : c === "tui"
                          ? "Pi TUI"
                          : "pi " + c}
                </option>
              ))}
            </select>
          </label>
          {field("cwd", tr("工作目录", "Working directory"), "dir")}
          {nativeUsage[d.command] && (
            <>
              {list("args", tr("命令参数，每行一个", "Command arguments, one per line"))}
              <small>{nativeUsage[d.command]}</small>
            </>
          )}
          {agent && (
            <>
              {d.command === "tui" && (
                <>
                  {select("tui", "--tui-mode", ["regular", "fullscreen"])}
                  <label>
                    {tr("待插入的原生命令，须在终端按回车", "Native draft, press Enter in Pi to submit")}
                    <select
                      data-testid="auto-slash"
                      value={d.terminalCommand}
                      onChange={(e) => {
                        const value = e.target.value as RunDraft["terminalCommand"];
                        patch(terminalOptions(d, value));
                      }}
                    >
                      <option value="">—</option>
                      {terminalCommands.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  {["/share", "/bug"].includes(d.terminalCommand) && (
                    <small>
                      {tr(
                        "使用原生分享或私有报告流程，接收范围由 Pi 决定。",
                        "Native sharing or private reporting uses Pi’s own audience and approval flow.",
                      )}
                    </small>
                  )}
                </>
              )}
              {["print", "json", "tui"].includes(d.command) && (
                <>
                  {list("messages", tr("初始消息或 @路径，每行一条", "Messages or @paths, one per line"))}
                  <button
                    type="button"
                    onClick={() => void pick(false, (v) => patch({ messages: [...d.messages, "@" + v] }))}
                  >
                    {tr("添加文件", "Add file")}
                  </button>
                </>
              )}
              {["json", "print"].includes(d.command) && (
                <>
                  <label>
                    stdin
                    <textarea
                      rows={2}
                      value={d.stdin}
                      data-testid="auto-stdin"
                      onChange={(e) => patch({ stdin: e.target.value })}
                    />
                  </label>
                  {field("stdinFile", tr("或 stdin 文件", "Or stdin file"), "file")}
                </>
              )}
              <details>
                <summary>{tr("模型与思考", "Model and thinking")}</summary>
                {field("model", "--model")} {field("provider", "--provider")} {field("models", "--models")}
                {select("thinking", "--thinking", ["", ...thinkingLevels])}
                {["print", "json", "rpc"].includes(d.command) && (
                  <label>
                    {tr("一次性 API 密钥，不保存、不复制", "One-time API key, never saved or copied")}
                    <input
                      type="password"
                      autoComplete="off"
                      data-testid="auto-key"
                      value={key}
                      onChange={(e) => setKey(e.target.value)}
                    />
                  </label>
                )}
              </details>
              <details>
                <summary>{tr("会话与恢复", "Sessions and recovery")}</summary>
                {select("session", tr("会话", "Session"), [
                  "new",
                  "continue",
                  "session",
                  "session-id",
                  "fork",
                  "no-session",
                  ...(d.command === "tui" ? ["resume"] : []),
                ])}
                {["session", "session-id", "fork"].includes(d.session) &&
                  field("locator", tr("文件或 ID", "File or ID"), "file")}
                {(["fork", "no-session"].includes(d.session) || d.newSessionId) &&
                  field("newSessionId", "--session-id")}
                {field("sessionDir", "--session-dir", "dir")}
                {field("name", "--name")}
              </details>
              <details>
                <summary>{tr("工具、项目与资源", "Tools, project and resources")}</summary>
                {field("tools", "--tools")}
                {field("excludeTools", "--exclude-tools")}
                {select("disable", tr("禁用工具", "Disable tools"), ["", "no-tools", "no-builtin-tools"])}
                {select("trust", tr("项目资源信任", "Project trust"), ["no-approve", "approve", "inherit"])}
                <small>
                  {tr(
                    "关闭自动发现仍允许显式来源。包可能自动安装。--no-mcp 仅关闭原生 MCP。",
                    "Explicit sources can still load and install packages. --no-mcp only disables built-in MCP.",
                  )}
                </small>
                {discoveries.map((resource) => (
                  <label key={resource}>
                    <input
                      type="checkbox"
                      checked={d.blocked.includes(resource)}
                      onChange={(e) =>
                        patch({
                          blocked: e.target.checked
                            ? [...d.blocked, resource]
                            : d.blocked.filter((v) => v !== resource),
                        })
                      }
                    />{" "}
                    --no-{resource}
                  </label>
                ))}
                {list("extensions", "--extension")}
                {list("skills", "--skill")}
                {list("prompts", "--prompt-template")}
                {list("themes", "--theme")}
                {field("theme", "--use-theme")}
                {field("system", "--system-prompt", "file")}
                {list("append", "--append-system-prompt")}
                {list(
                  "argv",
                  tr("扩展 argv，每行 --flag 或 --flag=value", "Extension argv, one --flag or --flag=value per line"),
                )}
                <label>
                  <input type="checkbox" checked={d.verbose} onChange={(e) => patch({ verbose: e.target.checked })} />{" "}
                  --verbose
                </label>
              </details>
            </>
          )}
          <details>
            <summary>{tr("环境变量与独立配置", "Environment and profile")}</summary>
            {field("agentDir", "--agent-dir", "dir")}
            {list("env", tr("引用环境变量名，每行一个", "Environment names, one per line"))}
            <label>
              <input type="checkbox" checked={d.offline} onChange={(e) => patch({ offline: e.target.checked })} />{" "}
              PI_OFFLINE
            </label>
            <small>
              {tr(
                "仅关闭启动自动请求。管理命令仍可联网。",
                "Disables automatic startup requests. Commands still have network access.",
              )}
            </small>
            <p>AI_AGENT=pi · PI_CODING_AGENT=true</p>
            <small>
              {tr(
                "可按名称引用 PI_PACKAGE_DIR 等变量。OSC7577_TOKEN 不传递。PI_SELF_UPDATE_COMMAND 仅供独立用户 CLI 使用。",
                "Reference variables such as PI_PACKAGE_DIR by name. OSC7577_TOKEN is withheld. PI_SELF_UPDATE_COMMAND applies only to the separate user CLI.",
              )}
            </small>
            {Object.entries(processOptions).map(([k, choices]) => (
              <label key={k}>
                {k}
                <select value={d.overrides[k] ?? ""} onChange={(e) => override(k, e.target.value)}>
                  <option value="">—</option>
                  {choices.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ))}
            {["PI_CODEMODE_MAX_WORKERS", "PI_TUI_ESC_TIMEOUT"].map((k) => (
              <label key={k}>
                {k}
                <input
                  type="number"
                  min={1}
                  max={9999}
                  value={d.overrides[k] ?? ""}
                  onChange={(e) => override(k, e.target.value)}
                />
              </label>
            ))}
            <p>{view?.node}</p>
            <p>{view?.profile}</p>
          </details>
          <details>
            <summary>{tr("独立用户 CLI", "Separate user CLI")}</summary>
            <small>
              {tr(
                "选择安装目录的上级文件夹。仅更新 hadis-pi，内置 Pi 仍跟随应用。默认从本机安装 1.8.0。",
                "Select a parent folder. Updates only hadis-pi. Defaults to the bundled 1.8.0 release.",
              )}
            </small>
            <label>
              <input type="checkbox" checked={latest} onChange={(e) => setLatest(e.target.checked)} /> npm · @latest
            </label>
            <label>
              <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> --all ·{" "}
              {tr("另行确认更新兼容扩展", "Review compatibility extensions separately")}
            </label>
            <div className="auto-actions">
              {(["install", "update", "reinstall"] as const).map((op, index) => (
                <button
                  type="button"
                  key={op}
                  data-testid={"cli-" + op}
                  onClick={() => void request({ kind: "userCli", operation: op, all, latest })}
                >
                  {zh ? ["安装", "更新", "强制重装"][index] : op}
                </button>
              ))}
            </div>
          </details>
        </fieldset>
        <section className="auto-output">
          <div className="auto-actions">
            <strong>{tr("调用预览", "Invocation")}</strong>
            <button
              type="button"
              disabled={busy || live || !!invalid || !view}
              data-testid="auto-copy"
              onClick={() => void request({ kind: "copy", draft })}
            >
              {tr("复制调用样例", "Copy sample")}
            </button>
            <button
              className="auto-primary"
              data-testid="auto-run"
              type="button"
              disabled={!view || busy || live || !!invalid || !!view.marker}
              onClick={() => {
                setKey("");
                setLog("stdout");
                void request({ kind: "start", draft, key });
              }}
            >
              {terminal ? tr("在兼容终端运行", "Run in Pi terminal") : tr("运行", "Run")}
            </button>
          </div>
          <pre className="auto-preview" data-testid="auto-preview">
            {invalid || preview}
          </pre>
          {run && (
            <div className="auto-actions">
              <output data-testid="auto-status">
                {run.command} · {run.status} {run.signal ?? run.code}
              </output>
              {run.truncated && <span>{tr("已截断", "Truncated")}</span>}
              {!live && run.sessionFile && (
                <button
                  data-testid="auto-restore"
                  type="button"
                  onClick={() =>
                    patch({
                      ...view?.original,
                      command: "rpc",
                      terminalCommand: "",
                      session: "session",
                      newSessionId: "",
                      locator: run.sessionFile,
                      messages: [],
                      stdin: "",
                      stdinFile: "",
                    })
                  }
                >
                  {tr("恢复持久会话", "Restore saved session")}
                </button>
              )}
            </div>
          )}
          {rpc && <RpcControls request={request} tr={tr} run={run} />}
          {!!run?.notifications.length && (
            <details>
              <summary>{tr("扩展通知与状态", "Extension notifications")}</summary>
              <pre>{run.notifications.join("\n")}</pre>
            </details>
          )}
          {run?.errors.map((e) => (
            <span key={e} role="alert">
              {e}
            </span>
          ))}
          <div className="auto-actions">
            {(["stdout", "stderr", "sent"] as const).map((s) => (
              <button type="button" key={s} aria-pressed={log === s} onClick={() => setLog(s)}>
                {s === "sent" ? tr("命令记录", "Commands") : s}
                {s === "stderr" && run?.stderr ? " •" : ""}
              </button>
            ))}
          </div>
          <pre className="auto-stream" data-testid="auto-stream">
            {run
              ? log === "sent"
                ? run.sent.join("\n")
                : run[log]
              : tr("运行后在这里查看输出。", "Output appears here after launch.")}
          </pre>
        </section>
      </div>
    </dialog>
  );
}
