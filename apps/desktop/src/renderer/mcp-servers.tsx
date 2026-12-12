import { useCallback, useEffect, useRef, useState } from "react";
import type { Exposure, McpAction, McpPanel, McpScope, ServerFields } from "../../../../packages/contracts/mcp-servers.js";

const modes: Exposure[] = ["codemode", "deferred", "direct", "hidden"];
const status = {
  pending: ["待审批", "Awaiting approval"],
  connecting: ["连接中", "Connecting"],
  online: ["在线", "Online"],
  login: ["待登录", "Sign in required"],
  failed: ["失败", "Failed"],
  closed: ["关闭", "Closed"],
};
type Draft = {
  name: string;
  scope: McpScope;
  config: ServerFields;
  edit: boolean;
  autoEnableCodemode: boolean;
  revision: string;
};
type Text = (cn: string, en: string) => string;

function ExposurePicker({ value, change, label }: { value: Exposure; change: (mode: Exposure) => void; label: string }) {
  return (
    <select aria-label={label} value={value} onChange={(event) => change(event.target.value as Exposure)}>
      {modes.map((mode) => (
        <option key={mode}>{mode}</option>
      ))}
    </select>
  );
}

function Entries({
  title,
  initial,
  change,
  mode = false,
  t,
}: {
  title: string;
  initial?: Record<string, string>;
  change: (value: Record<string, string>) => void;
  mode?: boolean;
  t: Text;
}) {
  const [rows, set] = useState(() => Object.entries(initial ?? {}));
  const ids = useRef(rows.map(() => crypto.randomUUID()));
  const update = (next: string[][]) => {
    set(next.map(([key, value]) => [key, value]));
    change(Object.fromEntries(next));
  };
  return (
    <fieldset className="mcp-entries">
      <legend>{title}</legend>
      {rows.map(([key, value], i) => (
        <div className="mcp-row" key={ids.current[i]}>
          <input
            aria-label={title + " key " + (i + 1)}
            placeholder={mode ? "echo / prefix*" : "Name"}
            value={key}
            required
            onChange={(event) => update(rows.map((row, index) => (index === i ? [event.target.value, value] : row)))}
          />
          {mode ? (
            <ExposurePicker
              label={title + " " + key}
              value={value as Exposure}
              change={(next) => update(rows.map((row, index) => (index === i ? [key, next] : row)))}
            />
          ) : (
            <input
              type="password"
              autoComplete="new-password"
              aria-label={title + " value " + (i + 1)}
              value={value}
              placeholder={t("值或环境变量引用", "Value or variable")}
              onChange={(event) => update(rows.map((row, index) => (index === i ? [key, event.target.value] : row)))}
            />
          )}
          <button
            type="button"
            aria-label={t("删除行", "Remove row")}
            onClick={() => {
              ids.current.splice(i, 1);
              update(rows.filter((_, index) => index !== i));
            }}
          >
            −
          </button>
        </div>
      ))}
      {new Set(rows.map(([key]) => key)).size !== rows.length && (
        <small role="alert">{t("名称重复", "Duplicate name")}</small>
      )}
      <button
        type="button"
        onClick={() => {
          ids.current.push(crypto.randomUUID());
          update([...rows, ["", mode ? "hidden" : ""]]);
        }}
      >
        ＋ {title}
      </button>
    </fieldset>
  );
}

function Editor({
  draft,
  set,
  t,
  trusted,
  save,
  running,
}: {
  running: boolean;
  draft: Draft;
  set: (value?: Draft) => void;
  t: Text;
  trusted: boolean;
  save: () => void;
}) {
  const { config: c } = draft;
  const update = (change: Partial<ServerFields>) => set({ ...draft, config: { ...c, ...change } });
  const argvIds = useRef((c.args ?? []).map(() => crypto.randomUUID()));
  const oauth = c.oauth;
  const transport = c.command !== undefined ? "stdio" : c.url !== undefined ? "http" : "override";
  return (
    <form
      className="mcp-editor"
      onSubmit={(event) => {
        event.preventDefault();
        if (!event.currentTarget.querySelector('[role="alert"]')) save();
      }}
    >
      <h3>{draft.edit ? t("编辑配置", "Edit configuration") : t("添加 MCP 服务器", "Add an MCP server")}</h3>
      <div className="mcp-row">
        <label>
          {t("名称", "Name")}
          <input
            data-testid="mcp-name"
            required
            pattern="[A-Za-z0-9_\-]+"
            maxLength={80}
            disabled={draft.edit}
            value={draft.name}
            onChange={(e) => set({ ...draft, name: e.target.value })}
          />
        </label>
        <label>
          {t("范围", "Scope")}
          <select
            disabled={draft.edit || transport === "override"}
            value={draft.scope}
            onChange={(e) => set({ ...draft, scope: e.target.value as McpScope })}
          >
            <option value="global">{t("用户", "User")}</option>
            <option value="project" disabled={!trusted}>
              {t("项目", "Project")}
            </option>
          </select>
        </label>
        <label>
          {t("传输", "Transport")}
          <select
            data-testid="mcp-transport"
            value={transport}
            onChange={(e) =>
              set({
                ...draft,
                config: e.target.value === "stdio" ? { command: "" } : e.target.value === "http" ? { url: "" } : {},
              })
            }
          >
            <option value="stdio">stdio</option>
            <option value="http">Streamable HTTP</option>
            {draft.scope === "project" && <option value="override">{t("覆盖用户设置", "Override user settings")}</option>}
          </select>
        </label>
      </div>
      {transport === "stdio" && (
        <>
          <label>
            {t("可执行文件", "Executable")}
            <input
              required
              data-testid="mcp-command"
              value={c.command}
              onChange={(e) => update({ command: e.target.value })}
            />
          </label>
          {(c.args ?? []).map((arg, i) => (
            <div className="mcp-row" key={argvIds.current[i]}>
              <input
                aria-label={"argv " + (i + 1)}
                value={arg}
                onChange={(e) => update({ args: c.args?.map((v, index) => (index === i ? e.target.value : v)) })}
              />
              <button
                type="button"
                onClick={() => {
                  argvIds.current.splice(i, 1);
                  update({ args: c.args?.filter((_, index) => i !== index) });
                }}
              >
                −
              </button>
            </div>
          ))}
          <button
            type="button"
            data-testid="mcp-add-arg"
            onClick={() => {
              argvIds.current.push(crypto.randomUUID());
              update({ args: [...(c.args ?? []), ""] });
            }}
          >
            ＋ {t("独立参数", "Argument")}
          </button>
          <label>
            {t("工作目录", "Working directory")}
            <input
              value={c.cwd ?? ""}
              placeholder={t("当前工作区", "Current workspace")}
              onChange={(e) => update({ cwd: e.target.value || undefined })}
            />
          </label>
          <Entries title="env" initial={c.env} change={(env) => update({ env })} t={t} />
        </>
      )}
      {transport === "http" && (
        <>
          <label>
            URL
            <input
              type="url"
              required
              data-testid="mcp-url"
              value={c.url}
              onChange={(e) => update({ url: e.target.value })}
            />
          </label>
          <Entries title="Headers" initial={c.headers} change={(headers) => update({ headers })} t={t} />
          <label>
            {t("认证方式", "Authentication")}
            <select
              data-testid="mcp-auth"
              value={oauth ? "oauth" : c.auth ? "provider" : "auto"}
              onChange={(e) =>
                update({
                  oauth: e.target.value === "oauth" ? {} : undefined,
                  auth: e.target.value === "provider" ? { provider: "" } : undefined,
                })
              }
            >
              <option value="auto">{t("按需登录或使用请求头", "On demand or headers")}</option>
              <option value="oauth">OAuth</option>
              <option value="provider" disabled={draft.scope !== "global"}>
                auth.provider
              </option>
            </select>
          </label>
          {c.auth && (
            <label>
              Provider ID
              <input required value={c.auth.provider} onChange={(e) => update({ auth: { provider: e.target.value } })} />
            </label>
          )}
          {oauth && (
            <fieldset>
              <legend>OAuth</legend>
              <label>
                clientRegistration
                <select
                  value={oauth.clientRegistration ?? "auto"}
                  onChange={(e) =>
                    update({ oauth: { ...oauth, clientRegistration: e.target.value as "auto" | "dcr" | "cimd" } })
                  }
                >
                  <option>auto</option>
                  <option>dcr</option>
                  <option>cimd</option>
                </select>
              </label>
              {(["clientId", "clientSecret", "clientName", "scope", "callbackUrl", "authServerMetadataUrl"] as const).map(
                (key) => (
                  <label key={key}>
                    {key}
                    <input
                      value={oauth[key] ?? ""}
                      type={key === "clientSecret" ? "password" : "text"}
                      autoComplete="off"
                      onChange={(e) => update({ oauth: { ...oauth, [key]: e.target.value || undefined } })}
                    />
                  </label>
                ),
              )}
              <label>
                callbackPort
                <input
                  type="number"
                  min={1}
                  max={65535}
                  value={oauth.callbackPort ?? ""}
                  onChange={(e) => update({ oauth: { ...oauth, callbackPort: Number(e.target.value) || undefined } })}
                />
              </label>
            </fieldset>
          )}
        </>
      )}
      {transport !== "override" && (
        <>
          <label>
            {t("描述", "Description")}
            <input value={c.description ?? ""} onChange={(e) => update({ description: e.target.value })} />
          </label>
          <div className="mcp-row">
            <label>
              {t("协议", "Protocol")}
              <select
                value={c.protocol ?? "auto"}
                onChange={(e) => update({ protocol: e.target.value as ServerFields["protocol"] })}
              >
                <option>auto</option>
                <option>2026-07-28</option>
              </select>
            </label>
            <label>
              {t("请求超时（秒）", "Timeout (s)")}
              <input
                type="number"
                min={0.01}
                step="any"
                value={c.timeout ?? 60}
                onChange={(e) => update({ timeout: Number(e.target.value) })}
              />
            </label>
          </div>
        </>
      )}
      <div>
        {t("默认暴露", "Default exposure")}{" "}
        <ExposurePicker label="exposure" value={c.exposure ?? "codemode"} change={(exposure) => update({ exposure })} />
      </div>
      <Entries
        title="toolExposure"
        mode
        initial={c.toolExposure}
        change={(map) => update({ toolExposure: map as Record<string, Exposure> })}
        t={t}
      />
      <label>
        <input type="checkbox" checked={c.enabled !== false} onChange={(e) => update({ enabled: e.target.checked })} />{" "}
        {t("启用", "Enabled")}
      </label>
      <label>
        <input
          type="checkbox"
          checked={draft.autoEnableCodemode}
          onChange={(e) => set({ ...draft, autoEnableCodemode: e.target.checked })}
        />
        {t("此层自动启用 Codemode", "Auto-enable Codemode for this layer")}
      </label>
      <small>
        {t(
          "密钥请放在专用字段或使用环境变量引用。保存后须另行批准连接。",
          "Use credential fields or variable references for secrets. Connecting needs separate approval.",
        )}
      </small>
      <div className="tree-controls">
        <button type="submit" disabled={running} data-testid="mcp-save">
          {t("保存草稿", "Save draft")}
        </button>
        <button type="button" onClick={() => set()}>
          {t("取消编辑", "Discard")}
        </button>
      </div>
    </form>
  );
}

export function McpServers({
  workspaceId,
  zh,
  close,
  running,
}: {
  workspaceId: string;
  zh: boolean;
  close: () => void;
  running: boolean;
}) {
  const t: Text = (cn, en) => (zh ? cn : en);
  const [view, setView] = useState<McpPanel>();
  const [selection, select] = useState("");
  const [busy, setBusy] = useState<McpAction["kind"]>();
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Draft>();
  const [uri, setUri] = useState("");
  const sequence = useRef(0);
  const run = useCallback(
    async (operation: McpAction) => {
      const id = ++sequence.current;
      setBusy(operation.kind);
      setError("");
      try {
        const result = await window.hadis.invoke({ action: "mcpServers", workspaceId, operation });
        if (id !== sequence.current) return;
        if (!result.ok) {
          setError(result.error);
          return;
        }
        if (result.mcpPanel) setView(result.mcpPanel);
        if (operation.kind === "save") {
          select(operation.scope + ":" + operation.name);
          setDraft(undefined);
        }
      } finally {
        if (id === sequence.current) setBusy(undefined);
      }
    },
    [workspaceId],
  );
  useEffect(() => {
    void run({ kind: "list" });
  }, [run]);
  const current =
    view?.entries.find((entry) => entry.scope + ":" + entry.name === selection) ?? view?.entries.find((e) => !e.shadowed);
  const live = view?.live.find((item) => item.name === current?.name);
  const online = live?.status === "online";
  const selected = current && view ? { name: current.name, scope: current.scope, revision: view.revision } : undefined;
  const effective = current?.effective;
  const canLogin =
    effective?.url &&
    !effective.auth &&
    !Object.keys(effective.headers ?? {}).some((key) => key.toLowerCase() === "authorization");
  const name = current?.name ?? "";
  const state = live?.status ?? (effective?.enabled === false ? "closed" : "pending");
  const action = (kind: "login" | "logout" | "connect" | "disconnect" | "reconnect" | "test" | "refresh") => {
    if (view) void run({ kind, name, revision: view.revision });
  };
  const cancel = () => window.hadis.invoke({ action: "mcpServers", workspaceId, operation: { kind: "cancel" } });
  return (
    <dialog
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      className="session-tree-dialog resources-dialog mcp-dialog"
      aria-label="MCP"
      onCancel={(event) => {
        event.preventDefault();
        if (busy) void cancel();
        else close();
      }}
    >
      <header>
        <h2>{t("MCP 服务器", "MCP servers")}</h2>
        <div className="tree-controls">
          <button type="button" disabled={!!busy} onClick={() => run({ kind: "list" })}>
            {t("刷新", "Refresh")}
          </button>
          <button type="button" data-testid="mcp-close" disabled={!!busy} onClick={close}>
            {t("关闭", "Close")}
          </button>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      {!!view?.uncertain && (
        <div role="alert" data-testid="mcp-interrupted">
          {view.uncertain}{" "}
          {t(
            "次 MCP 请求未确认结果。操作可能已生效，未自动重试。请先核对服务器。",
            "MCP requests have no confirmed result. Check the server for possible effects. No retries were made.",
          )}
          <button
            type="button"
            disabled={!!busy || running}
            onClick={() => run({ kind: "acknowledge", revision: view.revision })}
          >
            {t("已核对", "Acknowledge")}
          </button>
        </div>
      )}
      {busy && busy !== "list" && (
        <div role="status" className="tree-controls">
          {busy === "login"
            ? t("等待浏览器登录，最长 120 秒", "Waiting for sign-in · 120 seconds")
            : t("审核或连接中", "Reviewing or connecting")}
          <button type="button" onClick={cancel}>
            {t("取消", "Cancel")}
          </button>
        </div>
      )}
      {running && (
        <p>
          {t(
            "当前请求使用已批准配置。结束后可应用更改。",
            "The current request keeps its approved settings. Apply changes after it finishes.",
          )}
        </p>
      )}
      <div className="mcp-grid">
        <nav>
          <button type="button" disabled={!!busy} onClick={() => run({ kind: "trust", allow: !view?.trusted })}>
            {view?.trusted ? t("撤销项目信任", "Revoke project trust") : t("信任项目 MCP", "Trust project MCP")}
          </button>
          {view?.entries.map((item) => (
            <button
              type="button"
              key={item.scope + item.name}
              aria-pressed={item === current}
              onClick={() => {
                select(item.scope + ":" + item.name);
                setUri("");
                setDraft(undefined);
              }}
            >
              <strong>{item.name}</strong>
              <small>
                {item.scope === "global" ? t("用户", "User") : t("项目", "Project")}
                {item.shadowed ? t(" · 已被覆盖", " · shadowed") : item.override ? t(" · 覆盖", " · override") : ""}
              </small>
            </button>
          ))}
          {view && (
            <button
              type="button"
              data-testid="mcp-add"
              onClick={() =>
                setDraft({
                  name: "",
                  scope: "global",
                  edit: false,
                  config: { command: "" },
                  revision: view.revision,
                  autoEnableCodemode: view.autoEnableCodemode,
                })
              }
            >
              ＋ {t("添加", "Add")}
            </button>
          )}
          {view &&
            (["global", "project"] as const).map((scope) => (
              <button
                type="button"
                key={scope}
                disabled={!!busy || running || (scope === "project" && !view.trusted)}
                onClick={() => run({ kind: "import", scope, revision: view.revision })}
                data-testid={"mcp-import-" + scope}
              >
                {scope === "global"
                  ? t("从文件导入 · 用户", "Import file · User")
                  : t("从文件导入 · 项目", "Import file · Project")}
              </button>
            ))}
        </nav>
        <fieldset disabled={!!busy || (running && !draft)} className="mcp-detail">
          {draft ? (
            <>
              {current && (
                <small>
                  {t("当前生效", "Current")} · {current.name} · {status[state][zh ? 0 : 1]} ·{" "}
                  {effective?.exposure ?? "codemode"}
                </small>
              )}
              <p>
                {t("待应用", "Pending")} · {draft.name || "—"} · {draft.config.exposure ?? "codemode"}
              </p>
              <Editor
                running={running}
                key={draft.scope + String(draft.edit)}
                draft={draft}
                set={setDraft}
                t={t}
                trusted={!!view?.trusted}
                save={() => run({ kind: "save", ...draft })}
              />
            </>
          ) : current && effective && view && selected ? (
            <>
              <header>
                <h3>{name}</h3>
                <strong data-testid="mcp-state" data-status={state}>
                  {status[state][zh ? 0 : 1]}
                </strong>
              </header>
              <p>
                <code>{effective.url ?? JSON.stringify([effective.command, ...(effective.args ?? [])])}</code>
              </p>
              <p>{effective.description}</p>
              <small>
                {live?.protocol ?? effective.protocol ?? "auto"} · {effective.exposure ?? "codemode"} ·{" "}
                {effective.auth?.provider ?? (effective.url ? (canLogin ? "OAuth" : "Headers") : "stdio")}{" "}
                {live?.signedIn && t(" · 已登录", " · Signed in")}
              </small>
              {current.override && (
                <p>{t("项目覆盖保留用户端点和认证", "Project override retains user endpoint and authentication")}</p>
              )}
              <div className="tree-controls">
                <button
                  type="button"
                  data-testid="mcp-edit"
                  onClick={() =>
                    setDraft({
                      ...selected,
                      edit: true,
                      config: current.config,
                      autoEnableCodemode: view.autoEnableCodemode,
                    })
                  }
                >
                  {t("编辑", "Edit")}
                </button>
                <button
                  type="button"
                  data-testid="mcp-toggle"
                  onClick={() => run({ kind: "toggle", ...selected, enabled: current.config.enabled === false })}
                >
                  {current.config.enabled === false ? t("启用", "Enable") : t("禁用", "Disable")}
                </button>
                <button type="button" data-testid="mcp-remove" onClick={() => run({ kind: "remove", ...selected })}>
                  {t("移除", "Remove")}
                </button>
              </div>
              {!current.shadowed && effective.enabled !== false && (
                <div className="tree-controls">
                  <button type="button" data-testid="mcp-test" onClick={() => action("test")}>
                    {t("测试连接", "Test connection")}
                  </button>
                  <button type="button" data-testid="mcp-connect" onClick={() => action(online ? "disconnect" : "connect")}>
                    {online ? t("断开", "Disconnect") : t("连接", "Connect")}
                  </button>
                  {online && (
                    <button type="button" onClick={() => action("reconnect")}>
                      {t("重连", "Reconnect")}
                    </button>
                  )}
                  {canLogin && (
                    <button
                      type="button"
                      data-testid="mcp-login"
                      onClick={() => action(live?.signedIn ? "logout" : "login")}
                    >
                      {live?.signedIn ? t("退出登录", "Sign out") : t("登录", "Sign in")}
                    </button>
                  )}
                  {online && (
                    <button type="button" onClick={() => action("refresh")}>
                      {t("更新列表", "Refresh lists")}
                    </button>
                  )}
                </div>
              )}
              {live && !current.shadowed && (
                <>
                  <h3>
                    {t("工具", "Tools")} · {live.tools.length}
                  </h3>
                  <ul className="resource-list">
                    {live.tools.map((tool) => (
                      <li key={tool.name} className="mcp-tool">
                        <div>
                          <code>{tool.name}</code>
                          <small>{tool.description}</small>
                        </div>
                        <code>{tool.exposure}</code>
                      </li>
                    ))}
                  </ul>
                  <h3>
                    {t("资源和模板", "Resources and templates")} · {live.resources.length}
                  </h3>
                  {live.resources.map((resource) => (
                    <button type="button" key={resource.uri} disabled={!online} onClick={() => setUri(resource.uri)}>
                      {resource.name} · {resource.uri}
                    </button>
                  ))}
                  {online && (
                    <div className="mcp-row">
                      <input
                        aria-label="Resource URI"
                        value={uri}
                        onChange={(e) => setUri(e.target.value)}
                        placeholder="URI"
                      />
                      <button
                        type="button"
                        data-testid="mcp-read"
                        disabled={!uri}
                        onClick={() => run({ kind: "read", name, uri, revision: view.revision })}
                      >
                        {t("读取", "Read")}
                      </button>
                    </div>
                  )}
                  {live.content && <pre className="resource-preview">{live.content}</pre>}
                  <details open={state === "failed"}>
                    <summary>{t("诊断日志", "Diagnostics")}</summary>
                    <pre className="resource-preview">{live.log.join("\n")}</pre>
                  </details>
                </>
              )}
            </>
          ) : (
            <p>
              {t(
                "添加服务器或导入 mcp.json。只有获准的连接会向当前会话提供工具。",
                "Add a server or import mcp.json. Only approved connections provide tools to this session.",
              )}
            </p>
          )}
        </fieldset>
      </div>
    </dialog>
  );
}
