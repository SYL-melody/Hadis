import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import type { DesktopAction, DesktopReply } from "../../../../packages/contracts/desktop.js";
import type { ConfigRecord, ConfigScope, PiSettingsView } from "../../../../packages/contracts/pi-config.js";
import { FileDiff } from "./workspace-files.js";

const CodeEditor = lazy(() => import("./code-editor.js"));
const sections = [
  ["模型与思考", "Model and thinking", [["defaultModel", "默认模型", "Default model"], ["defaultProvider", "默认提供方", "Default provider"],
    ["defaultThinkingLevel", "思考级别", "Thinking level"], ["enabledModels", "循环模型范围", "Model cycle scope"]]],
  ["会话与压缩", "Sessions and compaction", [["compaction", "压缩策略", "Compaction policy"], ["branchSummary", "分支摘要", "Branch summaries"],
    ["steeringMode", "插入消息模式", "Steering mode"], ["followUpMode", "追问模式", "Follow-up mode"], ["sessionDir", "会话存储目录", "Session directory"]]],
  ["工具与 Shell", "Tools and Shell", [["defaultTools", "默认工具", "Default tools"], ["hadis", "受控工具策略", "Controlled tool policy"],
    ["codemode", "Codemode", "Codemode"]]],
  ["显示与终端", "Display and terminal", [["theme", "Pi 主题", "Pi theme"], ["tuiMode", "终端布局", "Terminal layout"],
    ["terminal", "终端选项", "Terminal options"]]],
  ["网络与重试", "Network and retry", [["retry", "重试设置", "Retry settings"], ["transport", "传输方式", "Transport"],
    ["cacheWarming", "缓存保温", "Cache warming"], ["httpProxy", "HTTP 代理", "HTTP proxy"]]],
  ["资源", "Resources", [["packages", "包", "Packages"], ["skills", "Skills", "Skills"], ["extensions", "扩展", "Extensions"],
    ["prompts", "提示模板", "Prompt templates"], ["themes", "主题路径", "Theme paths"],
    ["sessionShareDestination", "分享目的地", "Share destination"]]],
] as const;
const appliesAtIdle = new Set<string>(["codemode", "enabledModels", "compaction", "branchSummary", "defaultTools", "hadis", "retry", "transport", "cacheWarming"]);
const appliesToNewSession = new Set<string>(["defaultModel", "defaultProvider", "defaultThinkingLevel", "steeringMode", "followUpMode"]);

function parseDraft(text: string): ConfigRecord | undefined {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as ConfigRecord : undefined;
  } catch { return; }
}

function mergeDraft(before: string, mine: string, external: string) {
  const base = parseDraft(before);
  const draft = parseDraft(mine);
  const current = parseDraft(external);
  if (!base || !draft || !current) return;
  const conflicts: string[] = [];
  const next = { ...current };
  for (const key of new Set([...Object.keys(base), ...Object.keys(draft)])) {
    const original = JSON.stringify(base[key]);
    const edited = JSON.stringify(draft[key]);
    const incoming = JSON.stringify(current[key]);
    if (edited === original) continue;
    if (original !== incoming && edited !== incoming) { conflicts.push(key); continue; }
    if (edited === undefined) delete next[key];
    else Object.defineProperty(next, key, { value: draft[key], enumerable: true, configurable: true, writable: true });
  }
  return { text: `${JSON.stringify(next, null, 2)}\n`, conflicts };
}

export function PiSettingsPane({ workspaceId, zh, close, receive }: {
  workspaceId?: string; zh: boolean; close(): void; receive: (reply: Extract<DesktopReply, { ok: true }>) => void;
}) {
  const [settings, setSettings] = useState<PiSettingsView>();
  const [scope, setScope] = useState<ConfigScope>("user");
  const [mode, setMode] = useState<"fields" | "json" | "diff">("fields");
  const [draft, setDraft] = useState("{}\n");
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [external, setExternal] = useState<PiSettingsView>();
  const [editing, setEditing] = useState<{ key: string; value: string }>();
  const layer = settings?.[scope];
  const fresh = external?.[scope];
  const dirty = Boolean(layer && draft !== layer.view);
  const lookup = parseDraft(draft);
  const user = parseDraft(settings?.user.view ?? "{}");
  const project = parseDraft(settings?.project?.view ?? "{}");

  const request = useCallback(async (action: DesktopAction) => {
    setPending(true);
    setError("");
    try {
      const reply = await window.hadis.invoke(action);
      if (reply.ok) { receive(reply); return reply; }
      setError(reply.error);
    } catch (cause) { setError(String(cause)); }
    finally { setPending(false); }
  }, [receive]);

  useEffect(() => {
    let active = true;
    void request({ action: "inspectPiSettings", workspaceId }).then((reply) => {
      if (!active || !reply?.piSettings) return;
      setSettings(reply.piSettings);
      setDraft(reply.piSettings.user.view);
    });
    return () => { active = false; };
  }, [request, workspaceId]);

  function adopt(next: PiSettingsView) {
    setSettings(next);
    setDraft(next[scope]?.view ?? "{}\n");
    setExternal(undefined);
    setEditing(undefined);
  }

  async function fetchCurrent() {
    const result = await request({ action: "inspectPiSettings", workspaceId });
    if (!result?.piSettings) return;
    if (dirty) { setExternal(result.piSettings); setMode("diff"); }
    else adopt(result.piSettings);
  }

  const fieldSections = sections.map(([cn, en, fields]) => ({ label: zh ? cn : en, fields: fields.filter(
    ([key, chinese, english]) => !query || `${key} ${chinese} ${english} ${layer?.path}`.toLowerCase().includes(query.toLowerCase()),
  ) }));
  const settingsLabel = zh ? "Hadis 设置" : "Hadis settings";
  return <dialog ref={(node) => { if (node && !node.open) node.showModal(); }} className="session-tree-dialog settings-dialog" aria-labelledby="pi-settings-title"
    data-testid="pi-settings" onCancel={(event) => { event.preventDefault(); if (!pending && !dirty) close(); }}>
    <header><h2 id="pi-settings-title">{settingsLabel}</h2>
      <button type="button" disabled={pending} onClick={close}>{dirty ? (zh ? "取消编辑" : "Cancel editing") : (zh ? "关闭" : "Close")}</button></header>
    {error && <p role="alert">{error}</p>}
    {layer && <>
      <div className="tree-controls">
        <select aria-label={zh ? "设置层" : "Settings layer"} value={scope} disabled={pending || dirty} onChange={(event) => {
          const target = event.currentTarget.value === "project" ? "project" : "user";
          setScope(target);
          setDraft(settings?.[target]?.view ?? "{}\n");
          setExternal(undefined);
          setEditing(undefined);
        }}>
          <option value="user">{zh ? "用户" : "User"}</option>{settings?.project && <option value="project">{zh ? "项目" : "Project"}</option>}
        </select>
        <button type="button" aria-pressed={mode === "fields"} onClick={() => setMode("fields")}>{zh ? "设置项" : "Fields"}</button>
        <button type="button" aria-pressed={mode === "json"} onClick={() => setMode("json")}>{zh ? "编辑 JSON" : "Edit JSON"}</button>
        <button type="button" aria-pressed={mode === "diff"} onClick={() => setMode("diff")}>{zh ? "预览差异" : "Preview diff"}</button>
        <button type="button" disabled={pending} onClick={() => void fetchCurrent()}>{zh ? "读取新版本" : "Read latest version"}</button>
        <button type="button" disabled={pending || dirty} onClick={() => void request({ action: "reloadPiSettings", workspaceId }).then((next) => {
          if (next?.piSettings) adopt(next.piSettings);
        })}>{zh ? "重新加载" : "Reload settings"}</button>
        <button type="button" disabled={pending || layer.revision === null} onClick={() => void request({ action: "revealPiSettings", workspaceId, scope })}>
          {zh ? "在文件管理器中显示" : "Show in file manager"}</button>
      </div>
      <p><code>{layer.path}</code></p>
      {settings?.pendingReload && <p role="status">{zh ? "配置有待应用的修改" : "Settings changes are pending reload"}</p>}
      {layer.migrated && <p>{zh ? "保存时会写入迁移后的值并备份原文件。" : "Saving writes the migrated values and backs up the original."}</p>}
      {layer.diagnostics.length > 0 && <ul>{layer.diagnostics.map(({ message, path }) => <li key={`${path}/${message}`}><code>{path || "/"}</code> {message}</li>)}</ul>}
      {settings && <div className="tree-controls" data-testid="settings-tool-summary">
        <span>{zh ? "Pi 选择" : "Pi selection"} <code>{settings.tools.configured === null ? (zh ? "默认" : "Default") : JSON.stringify(settings.tools.configured)}</code></span>
        <span>{zh ? "会话活跃工具" : "Active session tools"} <code>{JSON.stringify(settings.tools.active)}</code></span>
        {settings.tools.hardDisabled && <strong>{zh ? "受控工具已全部禁用" : "All controlled tools disabled"}</strong>}
      </div>}
      {mode === "fields" && <div className="settings-fields">
        <input type="search" aria-label={zh ? "搜索设置" : "Search settings"} value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
        {fieldSections.filter(({ fields }) => fields.length).map(({ label, fields }) => <details key={label} open={Boolean(query) || undefined}>
          <summary>{label}</summary>
          {fields.map(([key, cn, en]) => <div className="settings-field" key={key}>
            <strong>{zh ? cn : en} <code>{key}</code></strong>
            <small>{zh ? "来源" : "Source"} {project?.[key] !== undefined ? (zh ? "项目或 Pi 合并" : "Project or Pi merge")
              : user?.[key] !== undefined ? (zh ? "用户" : "User") : (zh ? "默认或工作台" : "Default or workbench")}</small>
            <small>{zh ? "有效值" : "Effective"} <code>{JSON.stringify(settings?.effective[key]) ?? "—"}</code></small>
            <small>{zh ? "当前层" : "Current layer"} <code>{JSON.stringify(lookup?.[key]) ?? (zh ? "继承" : "Inherited")}</code></small>
            <small>{appliesAtIdle.has(key) ? (zh ? "空闲时应用" : "Applies when idle")
              : appliesToNewSession.has(key) ? (zh ? "新会话应用" : "Applies in a new session") : (zh ? "保存在 Pi 文件" : "Saved to the Pi file")}</small>
            <button type="button" disabled={pending || !layer.editable || !lookup || key === "httpProxy"} onClick={() => setEditing({ key, value: JSON.stringify(lookup?.[key]) ?? "" })}>
              {zh ? "更改" : "Edit"}</button>
            <button type="button" disabled={pending || !layer.editable || !lookup || lookup[key] === undefined || key === "httpProxy"} onClick={() => {
              const next = { ...lookup };
              delete next[key];
              setDraft(`${JSON.stringify(next, null, 2)}\n`);
            }}>{zh ? "使用继承值" : "Use inherited value"}</button>
            {editing?.key === key && <form className="tree-controls" onSubmit={(event) => {
              event.preventDefault();
              try {
                const value = JSON.parse(editing.value);
                setDraft(`${JSON.stringify({ ...lookup, [key]: value }, null, 2)}\n`);
                setEditing(undefined);
                setError("");
              } catch { setError(zh ? "请输入 JSON 值。" : "Enter a JSON value."); }
            }}><input aria-label={key} value={editing.value} onChange={(event) => setEditing({ key, value: event.currentTarget.value })} />
              <button type="submit">{zh ? "应用到草稿" : "Apply to draft"}</button>
              <button type="button" onClick={() => setEditing(undefined)}>{zh ? "取消" : "Cancel"}</button></form>}
          </div>)}
        </details>)}
      </div>}
      {mode === "json" && <Suspense fallback={<p role="status">{zh ? "正在加载编辑器" : "Loading editor"}</p>}>
        <CodeEditor path={layer.path} value={draft} label={settingsLabel} onChange={layer.editable ? setDraft : undefined} />
      </Suspense>}
      {mode === "diff" && <FileDiff change={{ path: layer.path, before: fresh?.view ?? layer.view, after: draft }} zh={zh} />}
      <footer className="tree-controls">
        <button type="button" disabled={pending || !layer.editable || Boolean(external) || (!dirty && !layer.migrated && layer.status !== "invalid")}
          onClick={() => void request({ action: "writePiSettings", workspaceId, scope, revision: layer.revision, text: draft }).then((result) => {
            if (result?.piSettings) adopt(result.piSettings);
          })}>{zh ? "保存设置" : "Save settings"}</button>
        {dirty && <button type="button" disabled={pending} onClick={() => { setDraft(layer.view); setExternal(undefined); setError(""); }}>
          {zh ? "丢弃草稿" : "Discard draft"}</button>}
        {external && fresh && <>
          <button type="button" onClick={() => adopt(external)}>{zh ? "使用新版本" : "Use latest version"}</button>
          <button type="button" onClick={() => {
            const merged = mergeDraft(layer.view, draft, fresh.view);
            if (!merged || merged.conflicts.length) {
              setError(zh ? `请手动解决配置冲突 ${merged?.conflicts.join(", ") ?? "JSON"}` : `Resolve settings conflicts manually ${merged?.conflicts.join(", ") ?? "JSON"}`);
              return;
            }
            adopt(external);
            setDraft(merged.text);
            setMode("json");
          }}>{zh ? "合并无冲突修改" : "Merge non-conflicting changes"}</button>
        </>}
      </footer>
    </>}
  </dialog>;
}
