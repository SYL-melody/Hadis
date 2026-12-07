import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { FileChange } from "../../../../packages/contracts/chat.js";
import type { DesktopAction, DesktopReply } from "../../../../packages/contracts/desktop.js";
import { editPreviewBytes, type WorkspaceFile, type WorkspaceFileList } from "../../../../packages/contracts/workspace-files.js";

const CodeEditor = lazy(() => import("./code-editor.js"));
const openDialog = (element: HTMLDialogElement | null) => { if (element && !element.open) element.showModal(); };

export function FileDiff({ change, zh }: { change: Pick<FileChange, "path" | "before" | "after">; zh: boolean }) {
  return <Suspense fallback={<p role="status">{zh ? "正在加载差异" : "Loading diff"}</p>}>
    <CodeEditor path={change.path} label={zh ? "文件差异" : "File diff"} before={change.before ?? ""} value={change.after} />
  </Suspense>;
}

export function WorkspaceFilesPane({ workspaceId, initialPath, enabled, zh, close }: {
  workspaceId: string; initialPath?: string; enabled: boolean; zh: boolean; close(): void;
}) {
  const [listing, setListing] = useState<WorkspaceFileList>();
  const [file, setFile] = useState<WorkspaceFile>();
  const [draft, setDraft] = useState("");
  const [change, setChange] = useState<FileChange>();
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"name" | "content">("name");
  const [name, setName] = useState("");
  const [searching, setSearching] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [discard, setDiscard] = useState<() => void>();
  const working = useRef(false);
  const dirty = Boolean(file?.editable && (file.digest === null || draft !== file.text));
  const folder = listing?.directory ?? "";
  const oversized = new TextEncoder().encode(draft).length > editPreviewBytes;

  function leaveDraft(next: () => void) {
    if (dirty) setDiscard(() => next);
    else next();
  }

  const request = useCallback(async (action: DesktopAction): Promise<Extract<DesktopReply, { ok: true }> | undefined> => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError("");
    try {
      const reply = await window.hadis.invoke(action);
      if (reply.ok) return reply;
      setError(reply.error);
    } catch (cause) { setError(String(cause)); }
    finally { working.current = false; setBusy(false); }
  }, []);

  const display = useCallback((next?: WorkspaceFile) => {
    setFile(next);
    setDraft(next?.text ?? "");
    setPreview(false);
  }, []);

  useEffect(() => {
    let active = true;
    if (!enabled) return;
    void (async () => {
      const folders = await request({ action: "listFiles", workspaceId, directory: "" });
      if (!active) return;
      if (folders?.files) setListing(folders.files);
      if (initialPath) {
        const reply = await request({ action: "openFile", workspaceId, path: initialPath });
        if (active && reply?.file) display(reply.file);
      }
    })();
    return () => { active = false; };
  }, [workspaceId, enabled, initialPath, request, display]);

  async function browse(directory: string, search = false) {
    const reply = await request({ action: "listFiles", workspaceId, directory,
      search: search && query.trim() ? { mode, value: query } : undefined });
    if (reply?.files) { setListing(reply.files); setSearching(search && Boolean(query.trim())); }
  }

  async function open(path: string) {
    const reply = await request({ action: "openFile", workspaceId, path });
    if (reply?.file) display(reply.file);
  }

  async function save() {
    if (!file || !dirty || oversized || !preview) return;
    const reply = await request({ action: "saveFile", workspaceId, path: file.path, digest: file.digest, text: draft });
    if (reply?.file) {
      display(reply.file);
      setChange(reply.fileChange);
      await browse(folder, searching);
    }
  }

  async function undo() {
    if (!change) return;
    const reply = await request({ action: "undoWorkspaceFile", workspaceId, changeId: change.id });
    if (!reply) return;
    setChange(undefined);
    if (change.path.replaceAll("\\", "/") === file?.path) {
      if (change.before === null) display();
      else {
        const reopened = await request({ action: "openFile", workspaceId, path: file.path });
        if (reopened?.file) display(reopened.file);
      }
    }
    await browse(folder, searching);
  }

  return <dialog ref={openDialog} className="session-tree-dialog workspace-files-dialog" aria-labelledby="workspace-files-title" data-testid="workspace-files"
    onCancel={(event) => { event.preventDefault(); if (discard) setDiscard(undefined); else if (!busy) leaveDraft(close); }}>
    <header><h2 id="workspace-files-title">{zh ? "工作区文件" : "Workspace files"}</h2>
      <button type="button" disabled={busy} onClick={() => leaveDraft(close)}>{zh ? "关闭" : "Close"}</button></header>
    {error && <p role="alert">{error}</p>}
    {!enabled ? <p>{zh ? "当前目录的文件读取授权已关闭。" : "File read access is disabled for this workspace."}</p> : <>
      <form className="tree-controls" onSubmit={(event) => { event.preventDefault(); void browse(folder, true); }}>
        <input type="search" aria-label={zh ? "文件查询" : "File query"} value={query} maxLength={256} onChange={(event) => setQuery(event.currentTarget.value)} />
        <select aria-label={zh ? "查询方式" : "Search mode"} value={mode} onChange={(event) => setMode(event.currentTarget.value === "content" ? "content" : "name")}>
          <option value="name">{zh ? "名称或 glob" : "Name or glob"}</option><option value="content">{zh ? "文本内容" : "Text contents"}</option>
        </select>
        <button type="submit" disabled={busy}>{zh ? "搜索" : "Search"}</button>
        <button type="button" disabled={busy} onClick={() => void browse(folder, searching)}>{zh ? "刷新列表" : "Refresh list"}</button>
        {searching && <button type="button" disabled={busy} onClick={() => void browse(folder)}>{zh ? "结束搜索" : "Clear search"}</button>}
      </form>
      <div className="tree-columns files-columns">
        <section className="tree-preview">
          <div className="tree-controls"><code>{folder || "/"}</code>
            {folder && <button type="button" disabled={busy} onClick={() => void browse(folder.split("/").slice(0, -1).join("/"))}>{zh ? "上一级" : "Parent folder"}</button>}
          </div>
          <ul className="tree-nodes file-list" aria-label={zh ? "文件列表" : "File list"}>
            {listing?.entries.map((entry) => <li key={entry.path}>
              <button disabled={busy || entry.kind === "link"} type="button" title={entry.path} onClick={() => {
                if (entry.kind === "directory") void browse(entry.path);
                else leaveDraft(() => { void open(entry.path); });
              }}>{entry.kind === "directory" ? `${entry.name}/` : entry.name}</button>
              {entry.matches?.map(({ line, text }) => <small key={line}>{line} · {text}</small>)}
            </li>)}
          </ul>
          {listing?.truncated && <small role="status">{zh ? "结果已截断，请缩小查询目录。" : "Results truncated. Search a smaller folder."}</small>}
          <form className="tree-controls" onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim() || /[/\\:]/.test(name) || name === "." || name === "..") return;
            const path = [folder, name.trim()].filter(Boolean).join("/");
            leaveDraft(() => {
              display({ path, text: "", digest: null, modifiedAt: 0, size: 0, editable: true });
              setName("");
            });
          }}>
            <input aria-label={zh ? "新文件名称" : "New file name"} value={name} maxLength={128} onChange={(event) => setName(event.currentTarget.value)} />
            <button type="submit" disabled={busy || !name.trim()}>{zh ? "新建文本" : "New text file"}</button>
          </form>
        </section>
        <section className="tree-preview" aria-label={zh ? "文件编辑" : "File editor"}>
          {file && <>
            <strong title={file.path}>{file.path}</strong>
            {!file.editable && <small>{zh ? "只读" : "Read only"} · {file.size} B</small>}
            {file.text === null ? <p>{zh ? "此文件为二进制或超出文本预览上限。" : "Binary file or text exceeds the preview limit."}</p>
              : <Suspense fallback={<p role="status">{zh ? "正在加载编辑器" : "Loading editor"}</p>}>
                <CodeEditor path={file.path} value={draft} label={zh ? "文件内容" : "File contents"} onChange={file.editable ? setDraft : undefined} />
              </Suspense>}
            {dirty && <small role="status">{oversized ? (zh ? "文本超过 8 KiB 审批上限" : "Text exceeds the 8 KiB approval limit") : (zh ? "尚未保存" : "Unsaved changes")}</small>}
            <div className="tree-controls">
              {file.digest !== null && <button type="button" disabled={busy} onClick={() => leaveDraft(() => { void open(file.path); })}>{zh ? "重新读取文件" : "Reload file"}</button>}
              {file.modifiedAt !== 0 && <button type="button" disabled={busy} onClick={() => void request({ action: "revealFile", workspaceId, path: file.path })}>{zh ? "在系统中显示" : "Show in file manager"}</button>}
              <button type="button" disabled={busy || !dirty || oversized} onClick={() => setPreview(!preview)}>{zh ? "预览差异" : "Preview changes"}</button>
            </div>
          </>}
          {file && preview && <section>
            <FileDiff change={{ path: file.path, before: file.digest === null ? null : file.text, after: draft }} zh={zh} />
            <button type="button" disabled={busy || !dirty || oversized} onClick={() => void save()}>{zh ? "审批并保存" : "Review and save"}</button>
          </section>}
          {change && <button type="button" disabled={busy} onClick={() => leaveDraft(() => { void undo(); })}>{zh ? "撤销文件保存" : "Undo file save"}</button>}
        </section>
      </div>
    </>}
    {discard && <dialog ref={openDialog} onCancel={(event) => { event.preventDefault(); setDiscard(undefined); }} aria-label={zh ? "未保存的文件变更" : "Unsaved file changes"}>
      <p>{zh ? "丢弃未保存的文件变更？" : "Discard unsaved file changes?"}</p>
      <div className="tree-controls">
        <button type="button" onClick={() => setDiscard(undefined)}>{zh ? "继续编辑" : "Keep editing"}</button>
        <button type="button" onClick={() => { setDiscard(undefined); discard(); }}>{zh ? "丢弃草稿" : "Discard draft"}</button>
      </div>
    </dialog>}
  </dialog>;
}
