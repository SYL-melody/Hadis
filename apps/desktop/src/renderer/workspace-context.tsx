import { useEffect, useState } from "react";
import type { DesktopAction, DesktopState } from "../../../../packages/contracts/desktop.js";
import type { WorkspaceContext } from "../../../../packages/contracts/workspace-files.js";

type Scope = Omit<Extract<DesktopAction, { action: "inspectWorkspaceContext" }>, "action">;

export function WorkspaceContextPane({ scope, zh, close, openFile, receive }: {
  scope: Scope; zh: boolean; close(): void; openFile?: (path: string) => void; receive: (state: DesktopState) => void;
}) {
  const [context, setContext] = useState<WorkspaceContext>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const { workspaceId, sessionId, generation } = scope;
  const roles = zh ? { identity: "应用追加 · Hadis 身份", user: "用户指令", ancestor: "祖先目录指令", project: "项目指令",
    system: "SYSTEM.md 前言", append: "APPEND_SYSTEM.md 追加", templates: "提示模板", skills: "Skill 描述" }
    : { identity: "Application addition · Hadis identity", user: "User instructions", ancestor: "Ancestor instructions", project: "Project instructions",
      system: "SYSTEM.md preamble", append: "APPEND_SYSTEM.md addition", templates: "Prompt templates", skills: "Skill descriptions" };
  const statuses = zh ? { loaded: "已加载", registered: "已注册", disclosedDescription: "描述已披露", unread: "未读取" }
    : { loaded: "Loaded", registered: "Registered", disclosedDescription: "Description disclosed", unread: "Unread" };

  useEffect(() => {
    let active = true;
    setPending(true);
    void window.hadis.invoke({ action: "inspectWorkspaceContext", workspaceId, sessionId, generation }).then((reply) => {
      if (!active) return;
      if (reply.ok) setContext(reply.workspaceContext);
      else setError(reply.error);
    }, (cause: unknown) => { if (active) setError(String(cause)); }).finally(() => { if (active) setPending(false); });
    return () => { active = false; };
  }, [workspaceId, sessionId, generation]);

  async function change(action: DesktopAction) {
    setPending(true);
    setError("");
    try {
      const result = await window.hadis.invoke(action);
      if (!result.ok) { setError(result.error); return; }
      receive(result.state);
      const reply = await window.hadis.invoke({ action: "inspectWorkspaceContext", ...scope });
      if (reply.ok) setContext(reply.workspaceContext);
      else setError(reply.error);
    } catch (cause) { setError(String(cause)); }
    finally { setPending(false); }
  }

  return <dialog ref={(node) => { if (node && !node.open) node.showModal(); }} className="session-tree-dialog workspace-context-dialog"
    data-testid="workspace-context" aria-labelledby="workspace-context-title" onCancel={(event) => { event.preventDefault(); if (!pending) close(); }}>
    <header><h2 id="workspace-context-title">{zh ? "模型上下文来源" : "Model context sources"}</h2>
      <button type="button" disabled={pending} onClick={close}>{zh ? "关闭" : "Close"}</button></header>
    {error && <p role="alert">{error}</p>}
    {context && <>
      <div className="tree-controls">
        <label><input data-testid="disclose-instructions" type="checkbox" checked={context.disclosure} disabled={pending}
          onChange={(event) => void change({ ...scope, action: "setInstructionDisclosure", enabled: event.currentTarget.checked })} />
          {zh ? "发送工作区指令" : "Send workspace instructions"}</label>
        <button type="button" disabled={pending || !context.disclosure} onClick={() => void change({ ...scope, action: "allowInstructionRoot", source: "user" })}>{zh ? "授权用户指令目录" : "Approve user instruction folder"}</button>
        <button type="button" disabled={pending || !context.disclosure} onClick={() => void change({ ...scope, action: "allowInstructionRoot", source: "ancestor" })}>{zh ? "授权祖先目录" : "Approve ancestor folder"}</button>
        <button type="button" disabled={pending} onClick={() => void change({ ...scope, action: "reloadResources" })}>{zh ? "重载上下文" : "Reload context"}</button>
      </div>
      <ul className="context-sources" aria-label={zh ? "上下文来源" : "Context sources"}>
        {context.sources.map((source) => <li key={source.id} data-testid="context-source" data-kind={source.kind} data-status={source.status}>
          <strong>{roles[source.kind]}</strong> <small>{statuses[source.status]}{source.kind === "identity" ? (zh ? " · 只读" : " · Read only") : ""}</small>
          {source.path && <code>{source.path}</code>}
          {source.text !== undefined && <details>
            <summary>{zh ? "查看生效文本" : "View loaded text"}</summary><pre>{source.text}</pre>
          </details>}
          {source.workspacePath && openFile && <button type="button" disabled={pending} onClick={() => openFile(source.workspacePath ?? "")}>
            {zh ? "打开源文件" : "Open source file"}
          </button>}
        </li>)}
      </ul>
    </>}
  </dialog>;
}
