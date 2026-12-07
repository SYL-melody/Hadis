import { useEffect, useRef, useState } from "react";
import type { DesktopAction } from "../../../../packages/contracts/desktop.js";
import type { SessionExportKind, SessionExportPreview } from "../../../../packages/contracts/session-export.js";

const formats = {
  branch: ["导出活动分支 JSONL", "Export active branch JSONL"],
  tree: ["备份整棵会话树", "Back up the whole tree"],
  html: ["导出原生 HTML", "Export native HTML"],
  "redacted-html": ["导出脱敏 HTML", "Export redacted HTML"],
} satisfies Record<SessionExportKind, [string, string]>;
type Scope = Pick<Extract<DesktopAction, { action: "previewSessionExport" }>, "workspaceId" | "sessionId" | "generation">;

export function SessionExportDialog({ scope, zh, persisted, canCopy, close }: {
  scope: Scope; zh: boolean; persisted: boolean; canCopy: boolean; close(): void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<SessionExportPreview>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const label = zh ? "会话导出" : "Export session";
  const tr = (chinese: string, english: string) => zh ? chinese : english;
  const discard = () => {
    if (preview) void window.hadis.invoke({ action: "discardSessionExport", ...scope, previewId: preview.id });
    close();
  };
  useEffect(() => { ref.current?.showModal(); }, []);

  async function run(command: DesktopAction) {
    setError("");
    setMessage("");
    setPending(true);
    if (command.action === "previewSessionExport") setPreview(undefined);
    try {
      const reply = await window.hadis.invoke(command);
      if (!reply.ok) { setError(reply.error); return; }
      if (reply.sessionExport) setPreview(reply.sessionExport);
      if (reply.sessionExported) { setPreview(undefined); setMessage(tr("会话已导出", "Session exported")); }
      if (command.action === "copyLastReply") setMessage(tr("已复制最后回复", "Last reply copied"));
    } catch (cause) { setError(String(cause)); }
    finally { setPending(false); }
  }

  const yesNo = (present: boolean) => present ? tr("包含", "Included") : tr("无", "Absent");
  return <dialog ref={ref} className="session-tree-dialog export-dialog" aria-label={label} onCancel={(event) => {
    event.preventDefault();
    if (!pending) discard();
  }}>
    <header className="action-row"><h2>{label}</h2><button type="button" disabled={pending} onClick={discard}>{tr("关闭", "Close")}</button></header>
    <fieldset className="action-row appearance-actions" aria-label={tr("导出格式", "Export formats")}>
      <button type="button" disabled={pending || !canCopy} onClick={() => void run({ action: "copyLastReply", ...scope })}>
        {tr("复制最后回复", "Copy last reply")}
      </button>
      {(Object.keys(formats) as SessionExportKind[]).map((format) => <button key={format} type="button" aria-pressed={preview?.format === format}
        disabled={pending || (!persisted && (format === "html" || format === "tree"))}
        onClick={() => void run({ action: "previewSessionExport", ...scope, format })}>{formats[format][zh ? 0 : 1]}</button>)}
    </fieldset>
    {!persisted && <p>{tr("普通会话落盘后可备份整树或导出原生 HTML。", "Whole-tree backups and native HTML are available after a normal session is saved.")}</p>}
    {preview && <section aria-label={tr("导出预览", "Export preview")} data-testid="session-export-preview">
      <h3>{formats[preview.format][zh ? 0 : 1]}</h3>
      <p>{preview.format === "branch" ? tr("仅活动分支，可由同版 Pi 打开。", "The active branch can be opened in the same Pi version.")
        : preview.format === "tree" ? tr("按最后落盘条目恢复，保留原文件的全部分支。", "All saved branches are preserved. Pi restores the last saved entry.")
        : preview.format === "html" ? tr("原生浏览文件包含全部已加载分支及当前选中位置。", "The native viewer contains every loaded branch and the active position.")
        : tr("仅保留活动分支的用户与助手轮次顺序。正文、工具、指令和路径已移除，不能恢复原会话。",
          "Keeps user and assistant turn order on the active branch. Message bodies, tools, instructions and paths are omitted. The original session cannot be restored.")}</p>
      <dl className="session-metadata">
        <dt>{tr("条目数", "Entries")}</dt><dd data-testid="export-entries">{preview.entries}</dd>
        <dt>{tr("分支末端", "Branch tips")}</dt><dd data-testid="export-tips">{preview.branchTips}</dd>
        <dt>{tr("默认叶子", "Default leaf")}</dt><dd data-testid="export-leaf"><code>{preview.leaf ?? "—"}</code></dd>
        <dt>{tr("系统提示", "System instructions")}</dt><dd data-testid="export-system">{yesNo(preview.system)}</dd>
        <dt>{tr("工具记录和定义", "Tool records and schemas")}</dt><dd data-testid="export-tools">{yesNo(preview.tools)}</dd>
        <dt>{tr("嵌入图片", "Embedded images")}</dt><dd>{yesNo(preview.attachments)}</dd>
        <dt>{tr("会话附加记录", "Session metadata")}</dt><dd>{yesNo(preview.metadata)}</dd>
        <dt>{tr("工作区路径", "Workspace path")}</dt><dd>{yesNo(preview.workspacePath)}</dd>
        <dt>{tr("大小", "Size")}</dt><dd>{preview.bytes} {tr("字节", "bytes")}</dd>
        <dt>SHA-256</dt><dd data-testid="export-sha"><code>{preview.sha256}</code></dd>
      </dl>
      {preview.format !== "redacted-html" && <p>{tr("文本附件可能随消息一同导出。", "Text attachments may be included in message bodies.")}</p>}
      <button type="button" className="primary" disabled={pending} onClick={() => void run({
        action: "saveSessionExport", ...scope, previewId: preview.id,
      })}>{tr("选择保存位置", "Choose save location")}</button>
    </section>}
    {error && <p role="alert">{error}</p>}
    <output aria-live="polite">{message}</output>
  </dialog>;
}
