import { useState } from "react";
import type { DesktopAction } from "../../../../packages/contracts/desktop.js";
import type { SavedSession, WorkspaceSession } from "../../../../packages/contracts/session-history.js";

export function SessionLibrary({ current, saved, other, idle, canRun, zh, invoke }: {
  current: { id: string; root: string };
  saved: SavedSession[];
  other?: WorkspaceSession[];
  idle: boolean;
  canRun: boolean;
  zh: boolean;
  invoke: (action: DesktopAction) => Promise<boolean>;
}) {
  const [all, setAll] = useState(false);
  const [query, setQuery] = useState("");
  const [named, setNamed] = useState(false);
  const [selectedPath, setSelectedPath] = useState("");
  const local = saved.map((item) => ({ ...item, workspaceId: current.id, workspaceRoot: current.root, available: true }));
  const items = all
    ? [...local, ...(other ?? []).filter(({ workspaceId }) => workspaceId !== current.id)].sort((a, b) => b.updatedAt - a.updatedAt)
    : local;
  const term = query.trim().toLocaleLowerCase();
  const results = items.filter((item) => (!named || item.named) &&
    [item.label, item.id, item.model ?? "", item.workspaceRoot, item.path].some((value) => value.toLocaleLowerCase().includes(term)));
  const active = results.find(({ path }) => path === selectedPath) ?? results[0];
  const value = (item: WorkspaceSession) => !all && results.filter(({ id }) => id === item.id).length === 1 ? item.id : item.path;

  async function restore(item?: WorkspaceSession) {
    if (!item?.available) return;
    if (item.workspaceId !== current.id && !await invoke({ action: "openRecentWorkspace", workspaceId: item.workspaceId })) return;
    await invoke({ action: "restoreSessionAt", workspaceId: item.workspaceId, locator: item.path });
  }

  return (
    <section className="session-library" aria-label={zh ? "会话库" : "Session library"} data-testid="session-library">
      <label htmlFor="saved">{zh ? "已保存会话" : "Saved sessions"}</label>
      <div className="library-filter">
        <button type="button" aria-pressed={!all} onClick={() => setAll(false)}>{zh ? "当前目录" : "Current folder"}</button>
        <button type="button" aria-pressed={all} disabled={!idle} onClick={async () => {
          if (await invoke({ action: "listWorkspaceSessions" })) setAll(true);
        }}>{zh ? "全部" : "All folders"}</button>
      </div>
      <input type="search" aria-label={zh ? "搜索会话" : "Search sessions"} data-testid="session-query" value={query}
        onChange={({ target }) => setQuery(target.value)} placeholder={zh ? "标题、模型、ID 或路径" : "Title, model, ID or path"} />
      <label className="named-filter"><input type="checkbox" checked={named}
        onChange={({ target }) => setNamed(target.checked)} />{zh ? "只看已命名" : "Named only"}</label>
      <select id="saved" data-testid="saved" value={active ? value(active) : ""} disabled={!idle || !active}
        onChange={({ target }) => setSelectedPath(results.find((item) => value(item) === target.value)?.path ?? "")}>
        {!active && <option value="">{zh ? "无匹配会话" : "No matching sessions"}</option>}
        {results.map((item) => <option key={item.path} value={value(item)}>{item.label}</option>)}
      </select>
      {active && <dl className="session-metadata">
        {all && <><dt>{zh ? "工作区" : "Workspace"}</dt><dd>{active.workspaceRoot}</dd></>}
        <dt>{zh ? "模型" : "Model"}</dt><dd>{active.model ?? "—"}</dd>
        <dt>{zh ? "更新" : "Updated"}</dt><dd>{new Date(active.updatedAt).toLocaleString()}</dd>
        <dt>ID</dt><dd title={active.path}>{active.id}</dd>
      </dl>}
      {active && !active.available ? (
        <button type="button" disabled={!idle} onClick={() => void invoke({ action: "relocateWorkspace", workspaceId: active.workspaceId })}>
          {zh ? "重新定位工作区" : "Locate workspace"}
        </button>
      ) : (
        <button data-testid="restore" type="button" disabled={!canRun || !active} onClick={() => void restore(active)}>
          {zh ? "恢复" : "Restore"}
        </button>
      )}
      <details>
        <summary>{zh ? "会话打开方式" : "More ways to open a session"}</summary>
        <button type="button" data-testid="restore-latest" disabled={!canRun || local.length === 0} onClick={() => void restore(local[0])}>
          {zh ? "继续当前目录最近一次" : "Continue latest in this folder"}
        </button>
        <form onSubmit={(event) => {
          event.preventDefault();
          const locator = new FormData(event.currentTarget).get("locator");
          if (typeof locator === "string" && locator.trim()) void invoke({ action: "restoreSessionAt", workspaceId: current.id, locator });
        }}>
          <input name="locator" data-testid="session-locator" aria-label={zh ? "会话路径或 ID" : "Session path or ID"} maxLength={4096} />
          <button type="submit" data-testid="restore-locator" disabled={!canRun}>{zh ? "按路径或 ID 打开" : "Open by path or ID"}</button>
        </form>
      </details>
    </section>
  );
}
