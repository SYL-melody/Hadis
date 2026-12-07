import { useState } from "react";
import type { DesktopAction } from "../../../../packages/contracts/desktop.js";
import type { PiImportPreview, WorkspaceLibrary as Library } from "../../../../packages/contracts/workspace.js";

type Invoke = (action: DesktopAction) => Promise<boolean>;

export function WorkspaceLibrary({ library, zh, idle, invoke }: { library?: Library; zh: boolean; idle: boolean; invoke: Invoke }) {
  if (!library?.recents.length) return null;
  return (
    <details className="recent-workspaces" data-testid="recent-workspaces">
      <summary>{zh ? "最近工作区" : "Recent workspaces"}</summary>
      <ul>
        {library.recents.map(({ id, root }) => (
          <li key={id}>
            <button type="button" className="recent-path" title={root} aria-label={root} disabled={!idle}
              onClick={() => { void invoke({ action: "openRecentWorkspace", workspaceId: id }); }}>
              {root.split(/[/\\]/).filter(Boolean).at(-1) ?? root}
            </button>
            <div className="recent-actions">
              <button type="button" disabled={!idle} onClick={() => { void invoke({ action: "relocateWorkspace", workspaceId: id }); }}>
                {zh ? "重新定位" : "Locate"}
              </button>
              <button type="button" disabled={!idle} onClick={() => { void invoke({ action: "removeWorkspace", workspaceId: id }); }}>
                {zh ? "移除记录" : "Remove"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function ImportEntry({ zh, idle, invoke }: { zh: boolean; idle: boolean; invoke: Invoke }) {
  return (
    <details className="import-entry">
      <summary>{zh ? "导入 Pi 配置" : "Import Pi configuration"}</summary>
      <button type="button" data-testid="import-directory" disabled={!idle} onClick={() => { void invoke({ action: "previewPiImport", directory: true }); }}>
        {zh ? "选择 Pi 目录" : "Choose Pi directory"}
      </button>
      <button type="button" data-testid="import-file" disabled={!idle} onClick={() => { void invoke({ action: "previewPiImport", directory: false }); }}>
        {zh ? "选择配置文件" : "Choose configuration file"}
      </button>
    </details>
  );
}

export function ImportReview({ preview, zh, idle, invoke, close }: {
  preview: PiImportPreview; zh: boolean; idle: boolean; invoke: Invoke; close: () => void;
}) {
  const [selection, setSelection] = useState(preview.fields.filter((row) => row.existing === null).map((row) => row.key));
  const states = zh ? { previewed: "安全字段可选", manual: "另行配置或授权", invalid: "无法读取或解析" }
    : { previewed: "Safe fields available", manual: "Configure or approve separately", invalid: "Unreadable or invalid" };
  return (
    <section className="import-review" data-testid="import-preview" aria-label={zh ? "配置导入预览" : "Configuration import preview"}>
      <h2>{zh ? "预览 Pi 配置" : "Review Pi configuration"}</h2>
      <ul>{preview.files.map((file) => <li key={file.name}><code>{file.name}</code> · {states[file.status]}</li>)}</ul>
      {preview.excluded > 0 && <p>{zh ? `${preview.excluded} 个字段需要另行处理。` : `${preview.excluded} fields require separate handling.`}</p>}
      <div className="import-fields">{preview.fields.map((row) => (
        <label key={row.key}>
          <input type="checkbox" checked={selection.includes(row.key)} onChange={({ target }) => {
            setSelection(selection => target.checked ? [...selection, row.key] : selection.filter((key) => key !== row.key));
          }} />
          <span><code>{row.key}</code><small>{row.existing && `${row.existing} → `}{row.incoming}</small></span>
        </label>
      ))}</div>
      <div className="action-row">
        <button type="button" onClick={close}>{zh ? "取消" : "Cancel"}</button>
        <button className="primary" type="button" data-testid="commit-import" disabled={!idle || !selection.length} onClick={async () => {
          if (await invoke({ action: "commitPiImport", previewId: preview.id, fields: selection })) close();
        }}>
          {zh ? "导入所选安全项" : "Import selected safe settings"}
        </button>
      </div>
    </section>
  );
}
