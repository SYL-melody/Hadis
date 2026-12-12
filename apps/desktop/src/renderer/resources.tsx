import { type FormEvent, useEffect, useState } from "react";
import type { DesktopReply } from "../../../../packages/contracts/desktop.js";
import type { ExtensionPrompt, PackageFilters, PackageOrigin, PackagePreview, ResourceAction,
  ResourceKind, ResourcePackage, ResourcePanel, ResourceScope } from "../../../../packages/contracts/resources.js";

const kinds = ["skills", "prompts", "extensions", "themes"] as const;
const titles = { skills: "Skills", prompts: "Prompt Templates", extensions: "Extensions", themes: "Themes", packages: "Packages" };

function PackageFilter({ entry, zh, save }: { entry: ResourcePackage; zh: boolean; save: (filters: PackageFilters) => Promise<void> }) {
  const [filters, setFilters] = useState(entry.filters);
  const [text, setText] = useState(() => Object.fromEntries(kinds.map((kind) => [kind, entry.filters[kind]?.join("\n") ?? ""])));
  function submit(event: FormEvent) {
    event.preventDefault();
    void save({ ...filters, ...Object.fromEntries(kinds.filter((kind) => filters[kind] !== undefined)
      .map((kind) => [kind, text[kind].split("\n").map((pattern) => pattern.trim()).filter(Boolean)])) });
  }
  return <form className="resource-filters" onSubmit={submit}>
    <label><input type="checkbox" checked={filters.autoload} onChange={(event) => setFilters({ ...filters, autoload: event.target.checked })} />
      {zh ? "自动加载" : "Autoload"}</label>
    {kinds.map((kind) => <div key={kind}>
      <label><input type="checkbox" checked={filters[kind] !== undefined} onChange={(event) =>
        setFilters({ ...filters, [kind]: event.target.checked ? [] : undefined })} />
        {zh ? `筛选 ${titles[kind]}` : `Filter ${titles[kind]}`}</label>
      {filters[kind] !== undefined && <textarea aria-label={`${titles[kind]} patterns`} rows={2} value={text[kind]}
        onChange={(event) => setText({ ...text, [kind]: event.target.value })} />}
    </div>)}
    <button type="submit">{zh ? "审查并保存过滤规则" : "Review and save filters"}</button>
  </form>;
}

function ExtensionDialog({ prompt, zh, reply }: { prompt: ExtensionPrompt; zh: boolean; reply: (value: string | boolean | null) => void }) {
  const [value, setValue] = useState(prompt.method === "editor" ? prompt.initial ?? "" : "");
  return <form className="extension-dialog" onSubmit={(event) => { event.preventDefault(); reply(prompt.method === "confirm" ? true : value); }}>
    <h3>{prompt.title}</h3>
    {prompt.method === "confirm" && <p>{prompt.message}</p>}
    {prompt.method === "select" && [...new Set(prompt.options)].map((option) =>
      <button type="button" key={option} onClick={() => reply(option)}>{option}</button>)}
    {prompt.method === "input" && <input aria-label={prompt.title} maxLength={8192} placeholder={prompt.initial}
      value={value} onChange={(event) => setValue(event.target.value)} />}
    {prompt.method === "editor" && <textarea aria-label={prompt.title} maxLength={8192} rows={6}
      value={value} onChange={(event) => setValue(event.target.value)} />}
    {prompt.method !== "select" && <button type="submit">{zh ? "确定" : "OK"}</button>}
    <button type="button" onClick={() => reply(prompt.method === "confirm" ? false : null)}>{zh ? "取消" : "Cancel"}</button>
  </form>;
}

export function ResourcesPane({ workspaceId, zh, reload, close, receiveReply, openCommand }: {
  workspaceId: string;
  zh: boolean;
  reload?: "pending" | "applied" | "failed";
  close: () => void;
  receiveReply: (reply: Extract<DesktopReply, { ok: true }>) => void;
  openCommand: (command: string) => void;
}) {
  const [tab, setTab] = useState<ResourceKind | "packages">("skills");
  const [panel, setPanel] = useState<ResourcePanel>({ items: [], packages: [] });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [origin, setOrigin] = useState<PackageOrigin>("npm");
  const [scope, setScope] = useState<ResourceScope>("project");
  const [source, setSource] = useState("");
  const [downloads, setDownloads] = useState<PackagePreview[]>([]);
  const [filter, setFilter] = useState<string>();
  const invoke = (operation: ResourceAction) => window.hadis.invoke({ action: "resources", workspaceId, operation });
  const extension = panel.extension;
  const runId = extension?.runId;
  const activeExtension = extension && !["closed", "failed"].includes(extension.status);

  useEffect(() => {
    let alive = true;
    void window.hadis.invoke({ action: "resources", workspaceId, operation: { kind: "list" } }).then((reply) => {
      if (!alive) return;
      if (reply.ok && reply.resourcePanel) setPanel(reply.resourcePanel);
      else if (!reply.ok) setError(reply.error);
    }).catch(() => { if (alive) setError("The resource inventory could not be opened."); });
    return () => { alive = false; };
  }, [workspaceId]);

  useEffect(() => {
    if (!runId || !activeExtension) return;
    let pending = false;
    let stopped = false;
    const interval = setInterval(() => {
      if (pending) return;
      pending = true;
      void window.hadis.invoke({ action: "resources", workspaceId, operation: { kind: "extensionStatus", runId } }).then((reply) => {
        const next = reply.ok ? reply.resourcePanel?.extension : undefined;
        if (!stopped && next) setPanel((previous) => previous.extension?.runId === runId ? { ...previous, extension: next } : previous);
      }).catch(() => {}).finally(() => { pending = false; });
    }, 300);
    return () => { stopped = true; clearInterval(interval); };
  }, [workspaceId, runId, activeExtension]);

  async function action(operation: ResourceAction) {
    setBusy(true);
    setError("");
    try {
      const reply = await invoke(operation);
      if (!reply.ok) { setError(reply.error); return; }
      receiveReply(reply);
      if (reply.resourcePanel) {
        const next = reply.resourcePanel;
        setPanel((previous) => ({ ...next, preview: next.preview ?? previous.preview }));
        if (next.downloads) setDownloads(next.downloads);
      }
      if (operation.kind === "extension" && operation.mode === "tui" && !reply.resourcePanel?.message) close();
    } catch (cause) { setError(String(cause)); }
    finally {
      if (operation.kind === "download") setDownloads((previous) => previous.filter(({ ticket }) => ticket !== operation.ticket));
      setBusy(false);
    }
  }

  async function dismiss() {
    if (runId && activeExtension) {
      const reply = await invoke({ kind: "extensionClose", runId });
      if (!reply.ok) { setError(reply.error); return; }
    }
    close();
  }

  const preview = panel.preview;
  const current = preview && panel.items.find(({ id }) => id === preview.id);
  return <dialog ref={(node) => { if (node && !node.open) node.showModal(); }} className="session-tree-dialog resources-dialog"
    aria-label={zh ? "资源与包" : "Resources and packages"} onCancel={(event) => { event.preventDefault(); if (!busy) void dismiss(); }}>
    <header className="action-row">
      <h2>{zh ? "资源与包" : "Resources and packages"}</h2>
      <button type="button" onClick={() => void action({ kind: "list" })} disabled={busy}>{zh ? "刷新列表" : "Refresh list"}</button>
      <button type="button" onClick={() => void action({ kind: "reload" })} disabled={busy || activeExtension}>{zh ? "重载资源" : "Reload resources"}</button>
      <button type="button" onClick={() => void dismiss()} disabled={busy}>{zh ? "关闭" : "Close"}</button>
    </header>
    {reload && <output data-testid="resource-reload" data-state={reload}>
      {reload === "pending" ? (zh ? "当前任务完成后重载。" : "Reload scheduled after the current run.")
        : reload === "applied" ? (zh ? "资源已重载。" : "Resources applied.")
          : (zh ? "重载失败。请检查资源后重试。" : "Resource reload failed. Review the resources and retry.")}
    </output>}
    {error && <p role="alert">{error}</p>}
    {panel.message && <p role="status">{panel.message}</p>}
    <nav className="action-row" aria-label={zh ? "资源类型" : "Resource categories"}>
      {(["skills", "prompts", "extensions", "packages", "themes"] as const).map((kind) =>
        <button key={kind} type="button" aria-pressed={tab === kind} onClick={() => setTab(kind)}>{titles[kind]}</button>)}
    </nav>
    {activeExtension || tab === "packages" ? null : <div className="resource-grid">
      <ul className="resource-list">
        {panel.items.filter(({ kind }) => kind === tab).map((item) => <li key={item.id} data-resource-id={item.id}>
          <button type="button" onClick={() => void action({ kind: "preview", id: item.id })} disabled={busy}>{item.name}</button>
          <small>{item.scope === "user" ? (zh ? "用户" : "User") : (zh ? "项目" : "Project")} · {item.origin}</small>
          <small>{item.enabled ? (zh ? "已启用" : "Enabled") : (zh ? "已停用" : "Disabled")} · {item.priority} ·
            {item.compatibility === "static" ? (zh ? "静态" : "Static") : (zh ? "Pi 兼容" : "Pi compatibility")}</small>
          {item.shadowedBy && <small>{zh ? "被此来源覆盖" : "Shadowed by"} {panel.items.find(({ id }) => id === item.shadowedBy)?.origin}</small>}
          {item.diagnostic && <small>{item.diagnostic}</small>}
        </li>)}
      </ul>
      {preview?.kind === tab && current && <section aria-label={zh ? "资源预览" : "Resource preview"}>
        <h3>{current.name}</h3>
        <p>{current.origin}</p>
        <p><code>{preview.revision}</code></p>
        {preview.permissions.map((permission) => <p key={permission}>{permission}</p>)}
        <div className="action-row">
          <button type="button" disabled={busy || !current.reviewable || preview.revision !== current.revision} onClick={() =>
            void action({ kind: "toggle", id: current.id, revision: preview.revision, enabled: !current.enabled })}>
            {current.enabled ? (zh ? "停用" : "Disable") : (zh ? "审查并启用" : "Review and enable")}
          </button>
          <button type="button" disabled={busy} onClick={() => void action({ kind: "reveal", id: current.id })}>{zh ? "显示源文件" : "Reveal source"}</button>
          {current.enabled && !current.shadowedBy && current.command && <button type="button" onClick={() => openCommand(current.command ?? "")}>
            {zh ? "在命令面板打开" : "Open in command palette"}</button>}
          {current.kind === "themes" && current.enabled && !current.shadowedBy && <button type="button" disabled={busy}
            onClick={() => void action({ kind: "applyTheme", id: current.id, revision: preview.revision })}>{zh ? "使用主题" : "Use theme"}</button>}
          {current.kind === "extensions" && current.enabled && !current.shadowedBy && <>
            <button type="button" disabled={busy} onClick={() => void action({ kind: "extension", id: current.id, revision: preview.revision, mode: "gui" })}>
              {zh ? "在 GUI 中打开 Pi 扩展" : "Open Pi extension in GUI"}</button>
            <button type="button" disabled={busy} onClick={() => void action({ kind: "extension", id: current.id, revision: preview.revision, mode: "tui" })}>
              {zh ? "在 Pi TUI 打开" : "Open in Pi TUI"}</button>
          </>}
        </div>
        {preview.text && <pre className="resource-preview">{preview.text}</pre>}
        {current.reviewable && !current.packageId && ["skills", "prompts"].includes(current.kind)
          && preview.text !== undefined && new TextEncoder().encode(preview.text).length <= 8192
          && preview.revision === current.revision &&
          <details key={preview.id + preview.revision}>
            <summary>{zh ? "编辑源文件" : "Edit source"}</summary>
            <form onSubmit={(event) => {
              event.preventDefault();
              const text = String(new FormData(event.currentTarget).get("text"));
              void action({ kind: "edit", id: current.id, revision: preview.revision, text });
            }}>
              <textarea name="text" aria-label={zh ? "资源正文" : "Resource text"} rows={9} maxLength={8192} defaultValue={preview.text} />
              <button type="submit" disabled={busy}>{zh ? "审查并保存修改" : "Review and save edits"}</button>
            </form>
          </details>}
      </section>}
    </div>}
    {!activeExtension && tab === "packages" && <>
      <form className="action-row" onSubmit={(event) => { event.preventDefault(); void action({ kind: "resolvePackage", origin, scope, source }); }}>
        <label>{zh ? "来源类型" : "Package source"} <select value={origin} onChange={(event) => { setOrigin(event.target.value as PackageOrigin); setSource(""); }}>
          <option value="npm">npm</option><option value="git">Git</option><option value="local">{zh ? "本地目录" : "Local directory"}</option>
        </select></label>
        <label>{zh ? "作用域" : "Scope"} <select value={scope} onChange={(event) => setScope(event.target.value as ResourceScope)}>
          <option value="project">{zh ? "项目" : "Project"}</option><option value="user">{zh ? "用户" : "User"}</option>
        </select></label>
        {origin !== "local" && <input aria-label={zh ? "包地址" : "Package address"} value={source} maxLength={1024}
          placeholder={origin === "npm" ? "npm:package@version" : "https://host/repo.git"} onChange={(event) => setSource(event.target.value)} />}
        <button type="submit" disabled={busy || origin === "npm" && !source.trim()}>{zh ? "预览安装" : "Preview installation"}</button>
        <button type="button" disabled={busy} onClick={() => void action({ kind: "updatePackages", scope })}>{zh ? "预览更新全部" : "Preview all updates"}</button>
      </form>
      {downloads.map((plan) => <section key={plan.ticket} className="resource-package" aria-label={zh ? "下载预览" : "Download preview"}>
        <h3>{plan.name} · {plan.version}</h3>
        <p>{plan.source} · {plan.scope}</p><p><code>{plan.integrity}</code></p>
        {plan.previous && <p>{zh ? "上一版本" : "Previous version"} {plan.previous}</p>}
        {plan.permissions.map((permission) => <p key={permission}>{permission}</p>)}
        {plan.dependencies.length > 0 && <p>{zh ? "依赖" : "Dependencies"} {plan.dependencies.join(", ")}</p>}
        {plan.scripts.length > 0 && <p>{zh ? "清单脚本" : "Manifest scripts"} {plan.scripts.join(", ")}</p>}
        <button type="button" disabled={busy} onClick={() => void action({ kind: "download", ticket: plan.ticket })}>{zh ? "批准下载和暂存" : "Approve download and staging"}</button>
      </section>)}
      {panel.packages.map((pkg) => <section className="resource-package" key={pkg.id} aria-label={pkg.name}>
        <h3>{pkg.name}</h3>
        <p>{pkg.source} · {pkg.scope}</p>
        {pkg.active && <p>{zh ? "已激活" : "Active"} {pkg.active}</p>}
        {pkg.staged && <p>{zh ? "已暂存" : "Staged"} {pkg.staged.version}</p>}
        {pkg.diagnostics.map((diagnostic) => <p key={diagnostic}>{diagnostic}</p>)}
        <div className="action-row">
          {pkg.staged && <button type="button" disabled={busy} onClick={() =>
            void action({ kind: "activate", packageId: pkg.id, revision: pkg.staged?.revision ?? "" })}>{zh ? "审查并激活" : "Review and activate"}</button>}
          <button type="button" disabled={busy} onClick={() => void action({ kind: "updatePackage", packageId: pkg.id })}>{zh ? "预览更新" : "Preview update"}</button>
          <button type="button" disabled={busy} onClick={() => setFilter(filter === pkg.id ? undefined : pkg.id)}>{zh ? "配置资源" : "Configure resources"}</button>
          <button type="button" disabled={busy} onClick={() => void action({ kind: "remove", packageId: pkg.id })}>{zh ? "移除包" : "Remove package"}</button>
        </div>
        {filter === pkg.id && <PackageFilter entry={pkg} zh={zh} save={async (filters) => { await action({ kind: "filter", packageId: pkg.id, filters }); }} />}
        <details><summary>{zh ? "查看变更" : "View changes"}</summary><pre>{pkg.changes.join("\n")}</pre></details>
      </section>)}
    </>}
    {extension && <section className="resource-package" aria-label={zh ? "Pi 兼容扩展" : "Pi compatibility extension"}>
      <h3>{extension.title ?? extension.name}</h3>
      <output data-testid="extension-status" data-state={extension.status}>{extension.notice ?? extension.status}</output>
      {extension.statuses?.map(({ key, text }) => <p key={key}>{text}</p>)}
      <div className="action-row">
        {extension.commands.map((command) => <button key={command} type="button" disabled={busy || extension.status !== "ready" || Boolean(extension.prompt)}
          onClick={() => void action({ kind: "extensionCommand", runId: extension.runId, command })}>/{command}</button>)}
        <button type="button" disabled={busy} onClick={() => void action({ kind: "extensionClose", runId: extension.runId })}>{zh ? "关闭扩展" : "Close extension"}</button>
      </div>
      {extension.widgets?.filter(({ placement }) => placement !== "belowEditor").map(({ key, lines }) =>
        <pre key={key} className="resource-preview">{lines.join("\n")}</pre>)}
      {extension.prompt && <ExtensionDialog key={extension.prompt.id} prompt={extension.prompt} zh={zh} reply={(value) =>
        void action({ kind: "extensionReply", runId: extension.runId, promptId: extension.prompt?.id ?? "", value })} />}
      {extension.widgets?.filter(({ placement }) => placement === "belowEditor").map(({ key, lines }) =>
        <pre key={key} className="resource-preview">{lines.join("\n")}</pre>)}
    </section>}
  </dialog>;
}
