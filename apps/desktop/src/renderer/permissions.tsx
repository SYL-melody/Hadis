import { useCallback, useEffect, useState } from "react";
import type { DesktopAction, DesktopReply } from "../../../../packages/contracts/desktop.js";
import { permissionResult, type PermissionAuditFilter, type WorkspacePermission, type WorkspacePermissionsView } from "../../../../packages/contracts/permissions.js";

export function PermissionsPane({ workspaceId, sessionId, zh, close, receive }: {
  workspaceId: string; sessionId?: string; zh: boolean; close(): void; receive: (reply: Extract<DesktopReply, { ok: true }>) => void;
}) {
  const [view, setView] = useState<WorkspacePermissionsView>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [exported, setExported] = useState(false);
  const [remember, setRemember] = useState(false);
  const [descendants, setDescendants] = useState(false);
  const [query, setQuery] = useState<PermissionAuditFilter>({});
  const [filter, setFilter] = useState<PermissionAuditFilter>();
  const kinds = { read: zh ? "读取工作区文件" : "Read workspace files", instructions: zh ? "发送工作区指令" : "Send workspace instructions" };
  const states = zh ? { allowed: "允许", denied: "拒绝", revoked: "撤销", expired: "超时", cancelled: "取消", applied: "已执行", failed: "失败" }
    : { allowed: "Allowed", denied: "Denied", revoked: "Revoked", expired: "Expired", cancelled: "Cancelled", applied: "Applied", failed: "Failed" };

  const request = useCallback(async (action: DesktopAction) => {
    setPending(true);
    setError("");
    setExported(false);
    try {
      const reply = await window.hadis.invoke(action);
      if (reply.ok) {
        receive(reply);
        if (reply.workspacePermissions) setView(reply.workspacePermissions);
        setExported(Boolean(reply.auditExported));
        return true;
      }
      setError(reply.error);
    } catch (reason) { setError(String(reason)); }
    finally { setPending(false); }
    return false;
  }, [receive]);

  useEffect(() => {
    void request({ action: "inspectPermissions", workspaceId });
  }, [request, workspaceId]);

  async function change(permission: WorkspacePermission, allow: boolean) {
    if (await request({ action: "changePermission", workspaceId, permission, allow, remember, includeDescendants: descendants }) && filter) {
      await request({ action: "inspectPermissions", workspaceId, filter });
    }
  }

  function queryAudit() {
    setFilter(query);
    void request({ action: "inspectPermissions", workspaceId, filter: query });
  }

  return <dialog ref={(node) => { if (node && !node.open) node.showModal(); }} className="session-tree-dialog permissions-dialog"
    data-testid="permissions-pane" aria-labelledby="permissions-title" onCancel={(event) => { event.preventDefault(); if (!pending) close(); }}>
    <header><h2 id="permissions-title">{zh ? "工作区权限与审计" : "Workspace permissions and audit"}</h2>
      <button type="button" disabled={pending} onClick={close}>{zh ? "关闭" : "Close"}</button></header>
    {error && <p role="alert">{error}</p>}
    {view && <>
      <div className="tree-controls">
        <label><input type="checkbox" checked={remember} onChange={({ currentTarget }) => setRemember(currentTarget.checked)} />
          {zh ? "记住此项目的决定" : "Remember for this workspace"}</label>
        <label><input type="checkbox" checked={descendants && remember} disabled={!remember} onChange={({ currentTarget }) => setDescendants(currentTarget.checked)} />
          {zh ? "包括子工作区" : "Include descendant workspaces"}</label>
      </div>
      <div className="permission-rules">
        {(["read", "instructions"] as const).map((kind) => <section key={kind} data-testid={`permission-${kind}`}>
          <h3>{kinds[kind]}</h3>
          <span data-testid="permission-state" data-allowed={view.active[kind]}>{view.active[kind] ? states.allowed : states.denied}</span>
          <div className="tree-controls">
            <button type="button" disabled={pending} onClick={() => void change(kind, true)}>{zh ? "允许" : "Allow"}</button>
            <button type="button" disabled={pending} onClick={() => void change(kind, false)}>{zh ? "拒绝或撤销" : "Deny or revoke"}</button>
          </div>
          {view.rules.filter((rule) => rule.kind === kind).map((rule) => <div key={rule.id} className="permission-origin">
            <small>{rule.allow ? states.allowed : states.denied} · {rule.workspaceId === workspaceId ? (zh ? "本工作区" : "This workspace") : (zh ? "继承" : "Inherited")}</small>
            <code>{rule.root}</code>
            {rule.workspaceId === workspaceId && <button type="button" disabled={pending} onClick={() => void request({ action: "clearPermissionRules", workspaceId, permission: kind })}>
              {zh ? "撤销规则" : "Revoke rule"}</button>}
          </div>)}
        </section>)}
      </div>
      <button type="button" disabled={pending || !view.rules.some((rule) => rule.workspaceId === workspaceId)}
        onClick={() => void request({ action: "clearPermissionRules", workspaceId })}>{zh ? "清除本工作区规则" : "Clear workspace rules"}</button>
      <h3>{zh ? "权限审计" : "Permission audit"}</h3>
      <form className="tree-controls" onSubmit={(event) => { event.preventDefault(); queryAudit(); }}>
        <select aria-label={zh ? "按结果筛选" : "Filter results"} value={query.result ?? ""} onChange={({ currentTarget }) =>
          setQuery({ ...query, result: permissionResult.safeParse(currentTarget.value).data })}>
          <option value="">{zh ? "全部结果" : "All results"}</option>
          {Object.entries(states).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        {sessionId && <label><input type="checkbox" checked={query.sessionId === sessionId}
          onChange={({ currentTarget }) => setQuery({ ...query, sessionId: currentTarget.checked ? sessionId : undefined })} />
          {zh ? "当前会话" : "Current session"}</label>}
        <label>{zh ? "开始日期" : "From date"}<input type="date" onChange={({ currentTarget }) => {
          const since = Date.parse(`${currentTarget.value}T00:00:00`);
          setQuery({ ...query, since: since >= 0 && Number.isFinite(since) ? since : undefined });
        }} /></label>
        <button type="submit" disabled={pending}>{zh ? "筛选" : "Filter"}</button>
        <button type="button" disabled={pending || !view.audit.length} onClick={() => void request({ action: "exportPermissionAudit", workspaceId, filter })}>
          {zh ? "导出所列脱敏记录" : "Export displayed audit"}</button>
      </form>
      {exported && <p role="status">{zh ? "脱敏审计已保存" : "Redacted audit saved"}</p>}
      <div className="audit-events"><table><thead><tr><th>{zh ? "时间" : "Time"}</th><th>{zh ? "操作" : "Action"}</th>
        <th>{zh ? "结果" : "Result"}</th><th>{zh ? "会话" : "Session"}</th></tr></thead><tbody>
        {view.audit.map((record) => <tr key={record.id} data-testid="permission-event"
          data-action={record.action} data-result={record.result}>
          <td>{new Date(record.at).toLocaleString(zh ? "zh-CN" : "en")}</td><td><code>{record.action}</code></td><td>{states[record.result]}</td>
          <td><code title={record.sessionId ?? undefined}>{record.sessionId?.slice(0, 8) ?? "—"}</code></td>
        </tr>)}
      </tbody></table></div>
    </>}
  </dialog>;
}
