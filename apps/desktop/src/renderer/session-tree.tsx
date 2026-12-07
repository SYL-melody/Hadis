import { useEffect, useRef, useState } from "react";
import type { DesktopAction } from "../../../../packages/contracts/desktop.js";
import type { SessionImportPreview, SessionTree, TreeEntry } from "../../../../packages/contracts/session-tree.js";

type Scope = Pick<Extract<DesktopAction, { action: "inspectSessionTree" }>, "workspaceId" | "sessionId" | "generation">;
type Filter = "default" | "noTools" | "user" | "labels" | "all";

function outline(entries: TreeEntry[]) {
  const byParent = new Map<string | null, TreeEntry[]>();
  for (const entry of entries) {
    const siblings = byParent.get(entry.parentId) ?? [];
    siblings.push(entry);
    byParent.set(entry.parentId, siblings);
  }
  const pending = (byParent.get(null) ?? []).slice().reverse();
  const result: TreeEntry[] = [];
  for (let entry = pending.pop(); entry; entry = pending.pop()) {
    result.push(entry);
    const children = byParent.get(entry.id) ?? [];
    for (let index = children.length - 1; index >= 0; index--) pending.push(children[index]);
  }
  return result;
}

export function SessionTreePane({ scope, zh, operationError, close, invoke }: {
  scope: Scope; zh: boolean; operationError: string; close(): void; invoke(action: DesktopAction): Promise<boolean>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<SessionTree>();
  const [filter, setFilter] = useState<Filter>("default");
  const [graph, setGraph] = useState(true);
  const [query, setQuery] = useState("");
  const [label, setLabel] = useState("");
  const [summary, setSummary] = useState(false);
  const [instructions, setInstructions] = useState("");
  const [pending, setPending] = useState(false);
  const [canCancel, setCanCancel] = useState(false);
  const [error, setError] = useState("");
  const { workspaceId, sessionId, generation } = scope;
  const filters = { default: zh ? "默认" : "Default", noTools: zh ? "排除工具" : "Exclude tools", user: zh ? "仅用户" : "Users only",
    labels: zh ? "仅标签" : "Labels only", all: zh ? "全部" : "All entries" };
  const kinds = { user: zh ? "用户" : "User", assistant: "Hadis", tool: zh ? "工具" : "Tool", custom: zh ? "自定义" : "Custom",
    summary: zh ? "分支摘要" : "Branch summary", compaction: zh ? "压缩" : "Compaction", state: zh ? "状态" : "State" };
  const selected = data?.entries.find(({ id }) => id === data.preview?.entryId);
  const eligible = (item: TreeEntry) => {
    if (query && !`${item.text}\n${item.label ?? ""}\n${kinds[item.kind]}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())) return false;
    if (filter === "all") return true;
    if (filter === "user") return item.kind === "user";
    if (filter === "labels") return Boolean(item.label);
    if (filter === "noTools") return item.kind !== "tool";
    return !["tool", "state"].includes(item.kind) || Boolean(item.label);
  };
  const visible = data ? (graph ? outline(data.entries) : data.entries).filter(eligible) : [];

  useEffect(() => {
    dialog.current?.showModal();
    let mounted = true;
    setPending(true);
    void window.hadis.invoke({ action: "inspectSessionTree", workspaceId, sessionId, generation }).then((reply) => {
      if (!mounted) return;
      if (reply.ok) setData(reply.sessionTree);
      else setError(reply.error);
    }, (reason: unknown) => { if (mounted) setError(String(reason)); }).finally(() => {
      if (mounted) setPending(false);
    });
    return () => { mounted = false; };
  }, [workspaceId, sessionId, generation]);

  async function inspect(entryId?: string) {
    setPending(true);
    setError("");
    try {
      const reply = await window.hadis.invoke({ ...scope, action: "inspectSessionTree", entryId });
      if (reply.ok) {
        setData(reply.sessionTree);
        setLabel(reply.sessionTree?.entries.find(({ id }) => id === entryId)?.label ?? "");
      } else setError(reply.error);
    } catch (reason) { setError(String(reason)); }
    finally { setPending(false); }
  }

  async function change(action: DesktopAction, options: { cancellable?: boolean; exit?: boolean } = {}) {
    setPending(true);
    setCanCancel(Boolean(options.cancellable));
    try {
      const ok = await invoke(action);
      if (ok && options.exit) close();
      else await inspect(selected?.id);
    } finally { setPending(false); setCanCancel(false); }
  }

  function current() {
    setFilter("all");
    setQuery("");
    void inspect(data?.leafId ?? undefined);
  }

  return <dialog ref={dialog} className="session-tree-dialog" data-testid="session-tree" aria-labelledby="tree-title"
    onCancel={(event) => { event.preventDefault(); if (!pending) close(); }}>
    <header>
      <h2 id="tree-title">{zh ? "会话树" : "Session tree"}</h2>
      <button type="button" disabled={pending} onClick={close}>{zh ? "关闭" : "Close"}</button>
    </header>
    <div className="tree-controls">
      <input type="search" aria-label={zh ? "搜索节点" : "Search entries"} placeholder={zh ? "搜索节点" : "Search entries"}
        value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
      <select aria-label={zh ? "节点筛选" : "Entry filter"} value={filter} onChange={(event) => setFilter(event.currentTarget.value as Filter)}>
        {Object.entries(filters).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
      <button type="button" aria-pressed={graph} onClick={() => setGraph(!graph)}>{graph ? (zh ? "列表" : "List view") : (zh ? "树图" : "Tree view")}</button>
      <button type="button" disabled={pending || !data?.leafId} onClick={current}>{zh ? "回到当前" : "Locate current"}</button>
    </div>
    <p className="tree-leaves"><span data-testid="active-tree-leaf" data-entry={data?.leafId ?? ""}>{zh ? "活动叶子" : "Active leaf"} <code>{data?.leafId ?? "∅"}</code></span>
      <span data-testid="saved-tree-leaf" data-entry={data?.savedLeafId ?? ""}>{zh ? "落盘叶子" : "Saved leaf"} <code>{data?.savedLeafId ?? "∅"}</code></span></p>
    {(error || operationError) && <p data-testid="tree-error" role="alert">{error || operationError}</p>}
    <div className="tree-columns">
      <ul className="tree-nodes" aria-label={zh ? "会话节点" : "Session entries"}>
        {visible.map((entry) => <li key={entry.id} data-active={entry.active || undefined}
          style={{ paddingInlineStart: graph ? `${Math.min(entry.depth, 14) * 9}px` : undefined }}>
          <button type="button" data-testid="tree-node" data-entry={entry.id} disabled={pending}
            aria-pressed={selected?.id === entry.id} onClick={() => { void inspect(entry.id); }}>
            <small>{kinds[entry.kind]}{entry.label && ` · ${entry.label}`}</small>
            <span>{entry.text || entry.id}</span>
          </button>
        </li>)}
      </ul>
      <section className="tree-preview" aria-label={zh ? "上下文预览" : "Context preview"}>
        {data?.preview && chosenDetails(data.preview, zh)}
        {selected && data && <>
          <input aria-label={zh ? "节点标签" : "Entry label"} value={label} maxLength={120} onChange={(event) => setLabel(event.currentTarget.value)} />
          <button type="button" disabled={pending || label.trim() === (selected.label ?? "")} onClick={() => void change({
            ...scope, action: "labelSessionEntry", treeRevision: data.revision, entryId: selected.id, label,
          })}>{zh ? "保存标签" : "Save label"}</button>
          <label><input type="checkbox" checked={summary} onChange={(event) => setSummary(event.currentTarget.checked)} /> {zh ? "切换时生成摘要" : "Summarize when switching"}</label>
          <button type="button" disabled={pending} onClick={() => void change({ ...scope, action: "navigateSessionTree",
            treeRevision: data.revision, entryId: selected.id, summary: summary ? { instructions } : undefined,
          }, { cancellable: summary })}>{zh ? "切换到此处" : "Switch to this entry"}</button>
          <button type="button" disabled={pending || !data.copyable || selected.kind !== "user"} onClick={() => void change({
            ...scope, action: "forkSessionBranch", treeRevision: data.revision, entryId: selected.id,
          }, { exit: true })}>{zh ? "在此前分叉" : "Fork before this message"}</button>
        </>}
        <textarea aria-label={zh ? "摘要指令" : "Summary instructions"} placeholder={zh ? "摘要或压缩指令（可选）" : "Summary or compaction instructions (optional)"}
          maxLength={8192} value={instructions} onChange={(event) => setInstructions(event.currentTarget.value)} />
      </section>
    </div>
    {data && <footer className="tree-controls">
      <button type="button" disabled={pending || !data.leafId} onClick={() => void change({ ...scope, action: "compactSession",
        treeRevision: data.revision, instructions }, { cancellable: true })}>{zh ? "压缩活动分支" : "Compact active branch"}</button>
      <button type="button" disabled={pending || !data.copyable} onClick={() => void change({ ...scope, action: "cloneSessionBranch",
        treeRevision: data.revision }, { exit: true })}>{zh ? "克隆活动分支" : "Clone active branch"}</button>
      <button type="button" disabled={pending || !data.copyable} onClick={() => void change({ ...scope, action: "forkSessionToFolder",
        treeRevision: data.revision }, { exit: true })}>{zh ? "跨目录复制整树" : "Copy full tree to another folder"}</button>
      {canCancel && <button type="button" onClick={() => void window.hadis.invoke({ ...scope, action: "cancelSessionTreeOperation" })}>
        {zh ? "取消摘要或压缩" : "Cancel summary or compaction"}</button>}
    </footer>}
  </dialog>;
}

function chosenDetails(preview: NonNullable<SessionTree["preview"]>, zh: boolean) {
  return <div data-testid="tree-context-preview">
    <strong>{zh ? `目标上下文（${preview.messageCount} 条）` : `Target context (${preview.messageCount} messages)`}</strong>
    {preview.restoresDraft && <p>{zh ? "所选消息会回到编辑器。" : "The selected message will return to the editor."}</p>}
    <ol>{preview.context.map(({ id, role, text }) => <li key={id}><small>{role}</small><p>{text}</p></li>)}</ol>
  </div>;
}

export function SessionImportDialog({ preview, root, zh, close, commit }: {
  preview: SessionImportPreview; root: string; zh: boolean; close(): void; commit(): Promise<boolean>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} data-testid="session-import-preview" className="session-tree-dialog" aria-labelledby="import-session-title"
    onCancel={(event) => { event.preventDefault(); if (!pending) close(); }}>
    <h2 id="import-session-title">{zh ? "导入会话副本" : "Import a session copy"}</h2>
    <dl><dt>{zh ? "来源文件" : "Source file"}</dt><dd>{preview.path}</dd>
      <dt>{zh ? "目标工作区" : "Destination workspace"}</dt><dd>{root}</dd>
      <dt>{zh ? "Pi JSONL 版本与条目" : "Pi JSONL version and entries"}</dt><dd>v{preview.version} · {preview.entries}</dd></dl>
    {preview.skippedTail && <p data-testid="skipped-tail">{zh ? "副本将跳过损坏的末行。" : "The copy will skip the malformed final line."}</p>}
    {preview.missingNewline && <p>{zh ? "副本会补齐末行换行。" : "The copy will add the final newline."}</p>}
    {preview.unknownTypes.length > 0 && <p>{zh ? "副本保留未知条目类型" : "The copy preserves these unknown entry types"} {preview.unknownTypes.join(", ")}</p>}
    <footer className="tree-controls">
      <button type="button" disabled={pending} onClick={close}>{zh ? "取消" : "Cancel"}</button>
      <button type="button" disabled={pending} onClick={() => {
        setPending(true);
        void commit().finally(close);
      }}>{zh ? "创建副本" : "Create copy"}</button>
    </footer>
  </dialog>;
}
