import { useCallback, useEffect, useRef, useState } from "react";
import type { DesktopAction } from "../../../../packages/contracts/desktop.js";
import type { ShareDestination, SharePreview, SharingAction, SharingResult } from "../../../../packages/contracts/sharing.js";

type Scope = Pick<Extract<DesktopAction, { action: "sharing" }>, "workspaceId" | "sessionId" | "generation">;

export function SharingDialog({ scope: initialScope, zh, report, persisted, close, openNative, recovery }: {
  scope: Scope; zh: boolean; report: boolean; persisted: boolean; close(): void; openNative(action: DesktopAction): Promise<boolean>; recovery(count: number): void;
}) {
  // The parent keys this dialog by workspace, session and generation.
  const [scope] = useState(initialScope);
  const tr = useCallback((cn: string, en: string) => zh ? cn : en, [zh]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [bug, setBug] = useState(report);
  const [destination, setDestination] = useState<ShareDestination>("auto");
  const [range, setRange] = useState<"branch" | "redacted" | "all">("branch");
  const [description, setDescription] = useState("");
  const [versions, setVersions] = useState(true);
  const [diagnostics, setDiagnostics] = useState(true);
  const [transcript, setTranscript] = useState(false);
  const [preview, setPreview] = useState<SharePreview>();
  const [busy, setBusy] = useState<SharingAction["kind"]>();
  const [error, setError] = useState("");
  const [result, setResult] = useState<SharingResult>({});
  const [unknown, setUnknown] = useState(0);
  const cancel = useCallback((id: string) => window.hadis.invoke({ action: "sharing", ...scope, operation: { kind: "cancel", id } }), [scope]);

  const run = useCallback(async (operation: SharingAction) => {
    setBusy(operation.kind);
    setError("");
    try {
      const response = await window.hadis.invoke({ action: "sharing", ...scope, operation });
      if (!response.ok) { setError(response.error); setPreview(undefined); return; }
      const value = response.sharing ?? {};
      if (value.uncertain !== undefined) { setUnknown(value.uncertain); recovery(value.uncertain); }
      if (operation.kind === "status" && value.preferred) setDestination(value.preferred);
      if (operation.kind !== "acknowledge") setPreview(value.preview);
      setResult(value);
    } catch { setError(tr("操作中断，请核对分享记录。", "Interrupted. Check the destination before trying again.")); }
    finally { setBusy(undefined); }
  }, [scope, tr, recovery]);
  useEffect(() => {
    dialog.current?.showModal();
    void run({ kind: "status" });
  }, [run]);
  useEffect(() => {
    if (!preview) return;
    const timer = setTimeout(() => {
      setError(tr("预览已过期，请重新预览。", "Preview expired. Prepare a new preview."));
      setPreview(undefined);
    }, Math.max(0, preview.expires - Date.now()));
    return () => { clearTimeout(timer); void cancel(preview.id); };
  }, [preview, cancel, tr]);

  function reset() {
    setResult({});
    setError("");
    setPreview(undefined);
  }
  function dismiss() {
    if (busy === "publish" && preview) void cancel(preview.id);
    else if (!busy) close();
  }
  const c = preview?.contents;
  const outcome = result.outcome;
  const messages = {
    cancelled: tr("已取消。没有发送文件。", "Cancelled. No file sent."),
    unsent: tr("内容、授权或保存位置无效。未发送或写入，请重新预览。", "Content, approval or save path changed. Nothing sent or written. Preview again."),
    rejected: tr("接收方拒绝上传。未尝试其他目的地。", "The destination refused this upload. No fallback attempted."),
    unknown: tr("无法确认结果。请先在接收方核对，避免重复发送。", "Outcome unknown. Check the destination before trying again."),
    uploaded: tr("分享成功。请妥善保管链接。", "Shared. Treat these links as sensitive."),
    saved: tr("已在本机保存 ZIP。", "ZIP saved locally."),
  };

  return <dialog ref={dialog} className="session-tree-dialog sharing-dialog" aria-label={tr("分享与报告", "Share & report")}
    onCancel={event => { event.preventDefault(); dismiss(); }}>
    <header>
      <h2>{bug ? tr("准备 Hadis 问题报告", "Prepare a Hadis issue report") : tr("分享会话", "Share conversation")}</h2>
      <button type="button" disabled={!!busy && busy !== "publish"} onClick={dismiss} data-testid="share-close">
        {busy === "publish" ? tr("取消上传", "Cancel upload") : tr("关闭", "Close")}
      </button>
    </header>
    {unknown > 0 && <div className="share-warning" role="alert" data-testid="share-uncertain">
      {tr("未确认的上传", "Unconfirmed uploads")} · {unknown} · {tr("重启后不会重发。", "Never automatically retried.")}
      <button type="button" disabled={!!busy} onClick={() => void run({ kind: "acknowledge" })}>{tr("已核对", "Reviewed")}</button>
    </div>}
    <fieldset disabled={!!busy}>
      <div className="action-row">
        <button type="button" disabled={!scope.sessionId} aria-pressed={!bug} onClick={() => { reset(); setBug(false); }}>{tr("分享", "Share")}</button>
        <button type="button" data-testid="report-tab" aria-pressed={bug} onClick={() => { reset(); setBug(true); }}>
          {tr("问题报告", "Issue report")}
        </button>
      </div>
      {bug ? <>
        <p>{tr("供 SYL-melody/Hadis 项目排查问题，仅在本机生成 ZIP。请在提交前检查文本。", "For SYL-melody/Hadis. This creates a local ZIP only. Review the text before submitting it.")}</p>
        <label>{tr("复现步骤和预期结果", "Steps to reproduce and expected result")}
          <textarea maxLength={4096} rows={3} data-testid="report-description" value={description} onChange={e => {
            reset(); setDescription(e.currentTarget.value);
          }} />
        </label>
        <div className="action-row">
          <label><input type="checkbox" checked={versions} onChange={() => { reset(); setVersions(!versions); }} />{tr("版本与系统", "Versions and OS")}</label>
          <label><input type="checkbox" checked={diagnostics} onChange={() => { reset(); setDiagnostics(!diagnostics); }} />{tr("诊断摘要", "Diagnostic counters")}</label>
          <label><input type="checkbox" disabled={!scope.sessionId} data-testid="report-transcript" checked={transcript} onChange={() => { reset(); setTranscript(!transcript); }} />
            {tr("附活动分支对话文本", "Attach active branch message text")}</label>
        </div>
        <small>{tr("排除工具结果、图片、系统指令和原始配置。自动遮蔽常见凭据和路径，仍需人工核查。", "Omits tool results, images, instructions and raw settings. Check for secrets and paths missed by automatic masking.")}</small>
      </> : <>
        <div className="share-options">
          <label>{tr("目的地", "Destination")}
            <select value={destination} data-testid="share-destination" onChange={e => {
              reset(); setRange("branch"); setDestination(e.currentTarget.value as ShareDestination);
            }}>
              <option value="auto">{tr("自动选择", "Automatic")}</option>
              <option value="radius">Radius</option><option value="gist">GitHub Gist</option>
            </select>
          </label>
          <label>{tr("范围", "Range")}
            <select value={range} data-testid="share-range" onChange={e => { reset(); setRange(e.currentTarget.value as typeof range); }}>
              <option value="branch">{tr("仅活动分支", "Active branch only")}</option>
              {destination === "gist" && <>
                <option value="all">{tr("全部已加载分支", "All loaded branches")}</option>
                <option value="redacted">{tr("脱敏，仅保留轮次", "Redacted turn order only")}</option>
              </>}
            </select>
          </label>
        </div>
        <small>{destination === "auto" ? tr("有 Radius 凭据时使用 Radius，否则检查 GitHub CLI。上传失败后不会切换。", "Uses Radius if authenticated, otherwise checks GitHub CLI. No fallback after approval.")
          : destination === "radius" ? tr("Radius 组织内可见，包含系统提示和工具定义。", "Visible to your Radius organization. Includes system instructions and tool schemas.")
          : tr("Gist 为非公开 HTML，任何持链接者均可能访问。", "Anyone with the link may access this secret HTML Gist.")}</small>
      </>}
      <div className="action-row">
        <button type="button" data-testid="share-preview" className={preview ? "" : "primary"} onClick={() =>
          void run(bug ? { kind: "report", description, transcript, versions, diagnostics } : { kind: "preview", destination, range })}>
          {tr("生成预览", "Prepare preview")}
        </button>
        {persisted && <button type="button" data-testid="native-output" onClick={async () => {
          if (!scope.sessionId || !scope.generation) return;
          reset();
          close();
          await openNative({ action: "openTerminalSnapshot", ...scope, sessionId: scope.sessionId, generation: scope.generation, source: "copy", mode: "regular",
            native: bug ? "/bug" : "/share" });
        }}>{tr("在兼容终端使用 Pi", "Use Pi in terminal")} {bug ? "/bug" : "/share"}</button>}
      </div>
    </fieldset>
    {preview && <section className="share-review" data-testid="share-review" aria-label={tr("文件预览", "File preview")}>
      <h3>{preview.destination === "radius" ? tr("Radius · 组织内可见", "Radius · organization access")
        : preview.destination === "gist" ? tr("Gist · 持链接可见", "Gist · accessible by link") : tr("本机 ZIP", "Local ZIP")}</h3>
      <dl className="session-metadata">
        <dt>{tr("接收方", "Destination")}</dt><dd data-testid="share-target">{preview.endpoint}</dd>
        <dt>{tr("账户或项目", "Account or project")}</dt><dd>{preview.account}</dd>
        {preview.viewer && <><dt>{tr("查看器", "Viewer")}</dt><dd>{preview.viewer}</dd></>}
        {c && <>
          <dt>{tr("分支末端", "Branch tips")}</dt><dd data-testid="share-tips">{c.branchTips} · {c.entries} {tr("条记录", "entries")}</dd>
          <dt>{tr("额外内容", "Also included")}</dt>
          <dd>{[c.system && tr("系统提示", "System instructions"), c.tools && tr("工具记录或定义", "Tool records or schemas"),
            c.attachments && tr("图片", "Images"), c.metadata && tr("会话元数据", "Metadata"), c.workspacePath && tr("工作区路径", "Workspace path")]
            .filter(Boolean).join(" · ") || "—"}</dd>
        </>}
        <dt>{preview.bytes} bytes</dt><dd><code data-testid="share-sha">{preview.sha256}</code></dd>
      </dl>
      {preview.sensitive ? <p role="alert" className="share-warning">{tr("疑似凭据已在预览中遮蔽。原文件禁止上传，请移除敏感内容或选择脱敏 HTML。", "Potential secrets masked in preview. Upload blocked. Remove secrets or choose redacted HTML.")}</p>
        : c && <small>{tr("请检查文本中的附件和敏感信息。下方显示文件中的会话数据，HTML 不会执行。", "Review text attachments and sensitive information. Embedded session data is shown below without executing HTML.")}</small>}
      <textarea readOnly rows={8} aria-label={tr("预览内容", "Preview contents")} data-testid="share-text" value={preview.text} />
      <button type="button" className="primary" data-testid="share-confirm" disabled={!!busy || preview.sensitive} onClick={() =>
        void run(preview.destination === "report" ? { kind: "saveReport", id: preview.id }
          : { kind: "publish", id: preview.id, sha256: preview.sha256 })}>
        {bug ? tr("选择 ZIP 保存位置", "Save ZIP as…") : tr("确认上传…", "Review upload…")}
      </button>
    </section>}
    {error && <p role="alert">{error}</p>}
    <output data-testid="share-result" aria-live="polite">
      {busy ? tr("处理中…", "Working…") : outcome ? messages[outcome] : ""}
      {result.url && <code>{result.url}</code>}{result.viewer && <code>{result.viewer}</code>}
    </output>
  </dialog>;
}
