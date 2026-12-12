import { useState } from "react";
import type { DesktopAction } from "../../../../packages/contracts/desktop.js";
import type {
  PiImportPreview,
  WorkspaceLibrary as Library,
} from "../../../../packages/contracts/workspace.js";
import { Button, Checkbox, IconButton, List } from "./ui/index.js";

export type Invoke = (action: DesktopAction) => Promise<boolean>;
export const basename = (root: string) => root.split(/[/\\]/).filter(Boolean).at(-1) ?? root;

export function WorkspaceLibrary({
  library,
  zh,
  lock,
  invoke,
}: {
  library?: Library;
  zh: boolean;
  lock?: string;
  invoke: Invoke;
}) {
  const [broken, setBroken] = useState("");
  if (!library?.recents.length) return null;
  const title = zh ? "最近的工作区" : "Recent workspaces";
  return (
    <section className="wb-recent" data-testid="recent-workspaces">
      <h3>{title}</h3>
      <List label={title}>
        {library.recents.map(({ id, root }) => (
          <li key={id}>
            <Button
              kind="text"
              icon="folder"
              aria-label={root}
              disabledReason={lock}
              onClick={async () => {
                if (!(await invoke({ action: "openRecentWorkspace", workspaceId: id }))) setBroken(id);
              }}
            >
              <span className="hd-truncate" title={root}>
                {basename(root)}
              </span>
              {broken === id && <small className="hd-error">{zh ? "需要重新定位" : "Locate again"}</small>}
            </Button>
            <IconButton
              icon="edit"
              disabledReason={lock}
              label={zh ? "重新定位" : "Locate"}
              onClick={() => void invoke({ action: "relocateWorkspace", workspaceId: id })}
            />
            <IconButton
              icon="close"
              disabledReason={lock}
              label={zh ? "移除记录" : "Remove"}
              onClick={() => void invoke({ action: "removeWorkspace", workspaceId: id })}
            />
          </li>
        ))}
      </List>
    </section>
  );
}

export function ImportEntry({ zh, lock, invoke }: { zh: boolean; lock?: string; invoke: Invoke }) {
  return (
    <>
      <p className="hd-muted">
        {zh
          ? "先预览，再选择要导入的设置。密钥和可执行资源不会自动导入。"
          : "Review the settings first. Credentials and executable resources are never imported automatically."}
      </p>
      <div className="wb-row">
        <Button
          icon="folder"
          data-testid="import-directory"
          disabledReason={lock}
          onClick={() => void invoke({ action: "previewPiImport", directory: true })}
        >
          {zh ? "选择配置目录" : "Choose configuration folder"}
        </Button>
        <Button
          icon="file"
          data-testid="import-file"
          disabledReason={lock}
          onClick={() => void invoke({ action: "previewPiImport", directory: false })}
        >
          {zh ? "选择配置文件" : "Choose configuration file"}
        </Button>
      </div>
    </>
  );
}

export function ImportReview({
  preview,
  zh,
  lock,
  invoke,
  close,
}: {
  preview: PiImportPreview;
  zh: boolean;
  lock?: string;
  invoke: Invoke;
  close: () => void;
}) {
  const [selection, setSelection] = useState(
    preview.fields.filter((row) => row.existing === null).map((row) => row.key),
  );
  const states = zh
    ? { previewed: "安全字段可选", manual: "另行配置或授权", invalid: "无法读取或解析" }
    : {
        previewed: "Safe fields available",
        manual: "Configure or approve separately",
        invalid: "Unreadable or invalid",
      };
  return (
    <section
      className="wb-stack"
      data-testid="import-preview"
      aria-label={zh ? "配置导入预览" : "Configuration import preview"}
    >
      <ul>
        {preview.files.map((file) => (
          <li key={file.name}>
            <code>{file.name}</code> · {states[file.status]}
          </li>
        ))}
      </ul>
      {preview.excluded > 0 && (
        <p>
          {preview.excluded} {zh ? "个字段需要另行处理。" : "fields require separate handling."}
        </p>
      )}
      {preview.fields.map((row) => (
        <Checkbox
          key={row.key}
          label={[row.key, row.existing === null ? row.incoming : row.existing + " → " + row.incoming].join(
            "  ",
          )}
          checked={selection.includes(row.key)}
          onChange={({ target }) => {
            setSelection((selection) =>
              target.checked ? [...selection, row.key] : selection.filter((key) => key !== row.key),
            );
          }}
        />
      ))}
      <div className="wb-row">
        <Button kind="text" data-testid="cancel-import" onClick={close}>
          {zh ? "取消" : "Cancel"}
        </Button>
        <Button
          kind="primary"
          data-testid="commit-import"
          disabledReason={lock || (!selection.length ? (zh ? "请选择字段" : "Select fields") : undefined)}
          onClick={async () => {
            if (await invoke({ action: "commitPiImport", previewId: preview.id, fields: selection })) close();
          }}
        >
          {zh ? "导入所选安全项" : "Import selected safe settings"}
        </Button>
      </div>
    </section>
  );
}
