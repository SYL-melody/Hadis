import { useEffect, useRef, useState } from "react";
import type { SavedSession, WorkspaceSession } from "../../../../packages/contracts/session-history.js";
import type { DesktopState } from "../../../../packages/contracts/desktop.js";
import type { Invoke } from "./workspace-library.js";
import {
  Button,
  IconButton,
  Input,
  Checkbox,
  Select,
  Search,
  List,
  SessionItem,
  Icon,
  Spinner,
} from "./ui/index.js";

export function SessionLibrary({
  current,
  saved,
  other,
  lock,
  runLock,
  zh,
  invoke,
}: {
  current: { id: string; root: string };
  saved: SavedSession[];
  other?: WorkspaceSession[];
  lock?: string;
  runLock?: string;
  zh: boolean;
  invoke: Invoke;
}) {
  const [all, setAll] = useState(false);
  const [query, setQuery] = useState("");
  const [named, setNamed] = useState(false);
  const [oldest, setOldest] = useState(false);
  const [selectedPath, setSelectedPath] = useState("");
  const local = saved.map((item) => ({
    ...item,
    workspaceId: current.id,
    workspaceRoot: current.root,
    available: true,
  }));
  const items = all
    ? [...local, ...(other ?? []).filter(({ workspaceId }) => workspaceId !== current.id)]
    : [...local];
  items.sort((a, b) => (oldest ? a.updatedAt - b.updatedAt : b.updatedAt - a.updatedAt));
  const term = query.trim().toLocaleLowerCase();
  const results = items.filter(
    (item) =>
      (!named || item.named) &&
      [item.label, item.id, item.model ?? "", item.workspaceRoot, item.path].some((value) =>
        value.toLocaleLowerCase().includes(term),
      ),
  );
  const active = results.find(({ path }) => path === selectedPath) ?? results[0];
  const value = (item: WorkspaceSession) =>
    !all && results.filter(({ id }) => id === item.id).length === 1 ? item.id : item.path;
  useEffect(() => {
    document.querySelector<HTMLInputElement>(".wb-library input[type=search]")?.focus();
  }, []);

  async function restore(item?: WorkspaceSession) {
    if (!item?.available || runLock) return;
    if (
      item.workspaceId !== current.id &&
      !(await invoke({ action: "openRecentWorkspace", workspaceId: item.workspaceId }))
    )
      return;
    await invoke({ action: "restoreSessionAt", workspaceId: item.workspaceId, locator: item.path });
  }
  return (
    <section
      className="wb-library wb-stack"
      aria-label={zh ? "会话库" : "Session library"}
      data-testid="session-library"
    >
      <Search
        label={zh ? "搜索会话" : "Search sessions"}
        hiddenLabel
        data-testid="session-query"
        value={query}
        onChange={({ target }) => setQuery(target.value)}
        placeholder={zh ? "标题、模型、ID 或路径" : "Title, model, ID or path"}
      />
      <div className="wb-row">
        <Button kind="text" aria-pressed={!all} onClick={() => setAll(false)}>
          {zh ? "当前目录" : "Current folder"}
        </Button>
        <Button
          kind="text"
          aria-pressed={all}
          disabledReason={lock}
          onClick={async () => {
            if (await invoke({ action: "listWorkspaceSessions" })) setAll(true);
          }}
        >
          {zh ? "全部" : "All folders"}
        </Button>
        <Checkbox
          label={zh ? "只看已命名" : "Named only"}
          checked={named}
          onChange={({ target }) => setNamed(target.checked)}
        />
      </div>
      <Select
        label={zh ? "按更新时间排序" : "Sort by update time"}
        data-testid="history-sort"
        hiddenLabel
        value={oldest ? "asc" : "desc"}
        onChange={(e) => setOldest(e.target.value === "asc")}
      >
        <option value="desc">{zh ? "最近更新优先" : "Newest first"}</option>
        <option value="asc">{zh ? "较早更新优先" : "Oldest first"}</option>
      </Select>
      <Select
        label={zh ? "已保存会话" : "Saved sessions"}
        data-testid="saved"
        value={active ? value(active) : ""}
        disabledReason={lock || (!active ? (zh ? "无匹配会话" : "No matching sessions") : undefined)}
        onChange={({ target }) =>
          setSelectedPath(results.find((item) => value(item) === target.value)?.path ?? "")
        }
      >
        {!active && <option value="">{zh ? "无匹配会话" : "No matching sessions"}</option>}
        {results.map((item) => (
          <option key={item.path} value={value(item)}>
            {item.label}
          </option>
        ))}
      </Select>
      {active && <SessionDetails item={active} zh={zh} />}
      {active && !active.available ? (
        <Button
          disabledReason={lock}
          onClick={() => void invoke({ action: "relocateWorkspace", workspaceId: active.workspaceId })}
        >
          {zh ? "重新定位工作区" : "Locate workspace"}
        </Button>
      ) : (
        <Button
          data-testid="restore"
          kind="primary"
          disabledReason={runLock || (!active ? (zh ? "无匹配会话" : "No matching sessions") : undefined)}
          onClick={() => void restore(active)}
        >
          {zh ? "恢复" : "Restore"}
        </Button>
      )}
      <details>
        <summary>{zh ? "会话打开方式" : "More ways to open a session"}</summary>
        <Button
          data-testid="restore-latest"
          kind="text"
          disabledReason={
            runLock || (!local.length ? (zh ? "没有已保存会话" : "No saved sessions") : undefined)
          }
          onClick={() => void restore(local[0])}
        >
          {zh ? "继续当前目录最近一次" : "Continue latest in this folder"}
        </Button>
        <form
          className="wb-stack"
          onSubmit={(event) => {
            event.preventDefault();
            const locator = new FormData(event.currentTarget).get("locator");
            if (!runLock && typeof locator === "string" && locator.trim())
              void invoke({ action: "restoreSessionAt", workspaceId: current.id, locator });
          }}
        >
          <Input
            name="locator"
            required
            data-testid="session-locator"
            label={zh ? "会话路径或 ID" : "Session path or ID"}
            maxLength={4096}
          />
          <Button type="submit" data-testid="restore-locator" disabledReason={runLock}>
            {zh ? "按路径或 ID 打开" : "Open by path or ID"}
          </Button>
        </form>
      </details>
    </section>
  );
}

export function SessionDetails({
  item,
  zh,
}: {
  item: SavedSession & { workspaceRoot?: string };
  zh: boolean;
}) {
  const [feedback, setFeedback] = useState("");
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(zh ? "已复制" : "Copied");
    } catch {
      setFeedback(
        zh ? "无法写入剪贴板，请选中文本复制。" : "Clipboard unavailable. Select and copy the text.",
      );
    }
  }
  return (
    <>
      <dl className="wb-meta">
        {item.workspaceRoot && (
          <>
            <dt>{zh ? "工作区" : "Workspace"}</dt>
            <dd>{item.workspaceRoot}</dd>
          </>
        )}
        <dt>{zh ? "模型" : "Model"}</dt>
        <dd>{item.model ?? "—"}</dd>
        <dt>{zh ? "更新" : "Updated"}</dt>
        <dd>{new Date(item.updatedAt).toLocaleString(zh ? "zh-CN" : "en")}</dd>
        <dt>ID</dt>
        <dd>{item.id}</dd>
        <dt>{zh ? "路径" : "Path"}</dt>
        <dd>{item.path}</dd>
      </dl>
      <div className="wb-row">
        <Button icon="copy" kind="text" onClick={() => void copy(item.id)}>
          {zh ? "复制 ID" : "Copy ID"}
        </Button>
        <Button icon="copy" kind="text" onClick={() => void copy(item.path)}>
          {zh ? "复制路径" : "Copy path"}
        </Button>
        {feedback && <small role="status">{feedback}</small>}
      </div>
    </>
  );
}

function dayGroup(time: number, today: Date, zh: boolean) {
  const delta = (today.getTime() - time) / 86400000;
  if (delta <= 0) return zh ? "今天" : "Today";
  if (delta <= 1) return zh ? "昨天" : "Yesterday";
  if (delta <= 6) return zh ? "过去 7 天" : "Last 7 days";
  return zh ? "更早" : "Earlier";
}

export function History({
  state,
  zh,
  runLock,
  select,
  details,
}: {
  state: DesktopState;
  zh: boolean;
  runLock?: string;
  select: (item: SavedSession) => void;
  details: (item: SavedSession) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const current = state.session?.id;
  const [unread, setUnread] = useState<string[]>([]);
  const previous = useRef(state.savedSessions);
  useEffect(() => {
    const prior = new Map(previous.current.map((row) => [row.path, row.updatedAt]));
    previous.current = state.savedSessions;
    const changed = state.savedSessions
      .filter((row) => prior.get(row.path) !== row.updatedAt && (row.id !== current || !document.hasFocus()))
      .map((row) => row.path);
    setUnread((list) =>
      [...new Set([...list, ...changed])].filter((path) =>
        state.savedSessions.some((row) => row.path === path && (row.id !== current || !document.hasFocus())),
      ),
    );
    function read() {
      setUnread((list) =>
        list.filter((path) => !state.savedSessions.some((row) => row.path === path && row.id === current)),
      );
    }
    window.addEventListener("focus", read);
    return () => window.removeEventListener("focus", read);
  }, [state.savedSessions, current]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const groups = Map.groupBy(state.savedSessions, (item) => dayGroup(item.updatedAt, today, zh));
  const saved = state.savedSessions.some((row) => row.id === current);
  const live =
    state.status !== "idle" ? (
      <Spinner label={zh ? "运行中" : "Running"} />
    ) : state.lastRun === "failed" ? (
      <span className="hd-error" role="img" aria-label={zh ? "失败" : "Failed"}>
        <Icon name="warn" />
      </span>
    ) : null;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: delegate arrow keys and context menus to native session buttons.
    <div
      ref={container}
      className="wb-history"
      data-testid="history"
      onKeyDown={(event) => {
        const buttons = Array.from(
          container.current?.querySelectorAll<HTMLButtonElement>("li button:first-of-type:not(.hd-icon)") ??
            [],
        );
        const index = buttons.indexOf(event.target as HTMLButtonElement);
        if (index < 0) return;
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? buttons.length - 1
              : event.key === "ArrowDown"
                ? index + 1
                : event.key === "ArrowUp"
                  ? index - 1
                  : null;
        if (next !== null) {
          event.preventDefault();
          buttons[next]?.focus();
        }
        if (event.key === "F10" && event.shiftKey) {
          event.preventDefault();
          buttons[index]?.closest("li")?.querySelector<HTMLButtonElement>(".hd-icon")?.click();
        }
      }}
      onContextMenu={(event) => {
        const row = (event.target as HTMLElement).closest("li");
        const more = row?.querySelector<HTMLButtonElement>(".hd-icon");
        if (more) {
          event.preventDefault();
          more.focus();
          more.click();
        }
      }}
    >
      {current && !saved && (
        <div className="wb-live" data-testid={state.session?.temporary ? "private-session" : "not-saved"}>
          {state.session?.temporary ? (zh ? "临时会话" : "Temporary session") : zh ? "尚未保存" : "Unsaved"}
          {live}
        </div>
      )}
      {!current && !state.savedSessions.length && (
        <p className="wb-empty">{zh ? "保存的对话会显示在这里" : "Saved chats will appear here"}</p>
      )}
      {[...groups].map(([title, items]) => (
        <section key={title}>
          <h3>{title}</h3>
          <List label={title}>
            {items.map((item) => (
              <SessionItem
                key={item.path}
                current={item.id === current}
                label={item.label}
                onSelect={() => select(item)}
                disabledReason={item.id === current ? undefined : runLock}
                trailing={
                  <>
                    {item.id === current ? (
                      live
                    ) : unread.includes(item.path) ? (
                      <span className="wb-unread" role="img" aria-label={zh ? "未读" : "Unread"} />
                    ) : null}
                    <IconButton
                      icon="more"
                      label={(zh ? "会话操作 · " : "Session actions · ") + item.label}
                      onClick={() => details(item)}
                    />
                  </>
                }
              />
            ))}
          </List>
        </section>
      ))}
    </div>
  );
}
