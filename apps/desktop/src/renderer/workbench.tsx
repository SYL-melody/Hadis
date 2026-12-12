import { useEffect, useState, type ReactNode } from "react";
import type { DesktopState } from "../../../../packages/contracts/desktop.js";
import type { AppearanceProfile } from "../../../../packages/contracts/appearance.js";
import type {
  PiImportPreview,
  WorkspaceLibrary as Library,
} from "../../../../packages/contracts/workspace.js";
import type { SavedSession, WorkspaceSession } from "../../../../packages/contracts/session-history.js";
import {
  Button,
  Dialog,
  Drawer,
  ErrorNotice,
  Icon,
  IconButton,
  Input,
  List,
  Mark,
  NavItem,
  Select,
  Spinner,
  Theme,
  transferFocus,
} from "./ui/index.js";
import { History, SessionDetails, SessionLibrary } from "./session-library.js";
import { ModelSettings } from "./model-settings.js";
import { basename, ImportEntry, ImportReview, type Invoke, WorkspaceLibrary } from "./workspace-library.js";

type Panel =
  | "workspace"
  | "import"
  | "access"
  | "settings"
  | "model"
  | "tools"
  | "search"
  | "new"
  | "session"
  | "terminal"
  | "item";
type Destination =
  | "files"
  | "permissions"
  | "settings"
  | "appearance"
  | "commands"
  | "tree"
  | "context"
  | "resources"
  | "mcp"
  | "automation"
  | "share"
  | "report"
  | "export";
type Props = {
  state: DesktopState;
  zh: boolean;
  appearance?: AppearanceProfile;
  library?: Library;
  other?: WorkspaceSession[];
  busy: boolean;
  idle: boolean;
  canOpenTerminal: boolean;
  error: string;
  clearError: () => void;
  preview?: PiImportPreview;
  cancelPreview: () => void;
  invoke: Invoke;
  navigate: (destination: Destination) => void;
  terminalActions: ReactNode;
  status: ReactNode;
  home: boolean;
  draft: ReactNode;
  pickFiles: () => void;
  dropFiles: (files: FileList) => Promise<void>;
  terminal?: string;
};

function useSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [narrow, setNarrow] = useState(() => matchMedia("(max-width: 850px)").matches);
  useEffect(() => {
    const query = matchMedia("(max-width: 850px)");
    const update = () => {
      setNarrow(query.matches);
      setDrawer(false);
    };
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  function toggle() {
    if (narrow) setDrawer(!drawer);
    else {
      setCollapsed(!collapsed);
      requestAnimationFrame(() =>
        transferFocus(() => document.querySelector<HTMLButtonElement>(".wb-toggle")?.focus()),
      );
    }
  }
  return { visible: !narrow && !collapsed, drawer, toggle, hideDrawer: () => setDrawer(false) };
}

export function Workbench(props: Props) {
  const {
    state,
    zh,
    idle,
    busy,
    appearance,
    library,
    other,
    invoke,
    navigate,
    preview,
    cancelPreview,
    error,
    clearError,
  } = props;
  const { workspace, session, modelConfigured, activeModel, modelProfiles } = state;
  const { visible, drawer, toggle, hideDrawer } = useSidebar();
  const [panel, setPanel] = useState<Panel>();
  useEffect(() => {
    if (props.terminal) setPanel(undefined);
  }, [props.terminal]);
  const [selected, setSelected] = useState<SavedSession>();
  const t = (cn: string, en: string) => (zh ? cn : en);
  const mac = navigator.platform.startsWith("Mac");
  const current = state.savedSessions.find((row) => row.id === session?.id);
  const locked = idle
    ? undefined
    : busy
      ? t("请稍候", "Please wait")
      : t("请先结束当前任务或终端", "Finish the current run or terminal first");
  const runLock = locked || (!modelConfigured ? t("请先连接模型", "Connect a model first") : undefined);
  const names = {
    workspace: t("切换工作区", "Switch workspace"),
    import: t("导入配置", "Import configuration"),
    access: t("工作区权限", "Workspace permissions"),
    settings: t("设置", "Settings"),
    model: t("模型连接", "Model connections"),
    tools: t("工作区工具", "Workspace tools"),
    search: t("搜索会话", "Search sessions"),
    new: t("新建对话", "New chat"),
    session: t("对话操作", "Chat actions"),
    terminal: t("终端", "Terminal"),
    item: t("会话详情", "Session details"),
  };
  const title = session?.temporary
    ? t("临时会话", "Temporary session")
    : (current?.label ?? t("新对话", "New chat"));
  const close = () => {
    hideDrawer();
    setPanel(undefined);
    setSelected(undefined);
    if (preview) cancelPreview();
  };
  function show(next: Panel) {
    hideDrawer();
    clearError();
    setPanel(next);
  }
  function go(destination: Destination) {
    close();
    clearError();
    navigate(destination);
  }
  const act: Invoke = async (action) => {
    const ok = await invoke(action);
    if (
      ok &&
      [
        "pickWorkspace",
        "openRecentWorkspace",
        "relocateWorkspace",
        "restoreSessionAt",
        "newSession",
        "previewSessionImport",
        "nameSession",
        "reloadResources",
      ].includes(action.action)
    ) {
      // Never dismiss a newer panel opened while a previous request was in flight.
      setPanel((open) => (open === panel ? undefined : open));
      hideDrawer();
    }
    return ok;
  };
  function pick() {
    return (
      <Button
        data-testid="pick"
        icon="folder"
        kind="primary"
        disabledReason={locked}
        onClick={() => void act({ action: "pickWorkspace" })}
      >
        {t("打开工作区", "Open workspace")}
      </Button>
    );
  }
  const importButton = (
    <Button data-testid="import-open" disabledReason={locked} onClick={() => show("import")}>
      {names.import}
    </Button>
  );
  const recent = <WorkspaceLibrary library={library} zh={zh} lock={locked} invoke={act} />;
  const ui = appearance?.settings.ui;
  function change(patch: Partial<NonNullable<typeof ui>>) {
    if (appearance && ui)
      void invoke({
        action: "saveAppearance",
        revision: appearance.revision,
        settings: { ...appearance.settings, ui: { ...ui, ...patch } },
      });
  }
  const [systemDark, setSystemDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setSystemDark(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const dark = ui?.theme === "dark" || (ui?.theme === "system" && systemDark);
  const themeControls = (
    <>
      <IconButton
        icon={dark ? "sun" : "moon"}
        data-testid="quick-theme"
        label={dark ? t("切换到浅色", "Switch to light") : t("切换到深色", "Switch to dark")}
        disabledReason={locked}
        onClick={() => change({ theme: dark ? "light" : "dark" })}
      />
      <Button
        kind="text"
        className="wb-locale"
        data-testid="quick-locale"
        aria-label={zh ? "Switch to English" : "切换为中文"}
        disabledReason={locked}
        onClick={() => change({ locale: zh ? "en" : "zh-CN" })}
      >
        {zh ? "EN" : "中"}
      </Button>
    </>
  );
  const settings = (
    <IconButton
      icon="gear"
      data-testid="settings-menu"
      label={names.settings}
      onClick={() => show("settings")}
    />
  );
  const sideToggle = (
    <IconButton
      icon="side"
      data-testid="sidebar-toggle"
      className="wb-toggle"
      aria-expanded={visible || drawer}
      label={visible ? t("折叠侧栏", "Collapse sidebar") : t("展开侧栏", "Expand sidebar")}
      onClick={toggle}
    />
  );
  function start(mode: "normal" | "temp" | "edit") {
    if (workspace && !runLock)
      void act({
        action: "newSession",
        workspaceId: workspace.id,
        ...(mode === "temp" ? { temporary: true } : mode === "edit" ? { fileEdits: true } : {}),
      });
  }
  const sidebar = workspace && (
    <aside className="wb-side" aria-label={t("工作区", "Workspace")}>
      {!drawer && <div className="wb-drag wb-cap">{sideToggle}</div>}
      <Button
        data-testid="workspace-menu"
        className="wb-picker"
        icon="folder"
        disabledReason={busy ? locked : undefined}
        onClick={() => show("workspace")}
      >
        <span className="hd-truncate" title={workspace.root}>
          {basename(workspace.root)}
        </span>
        <Icon name="down" size={13} />
      </Button>
      <div className="wb-new">
        <Button
          data-testid="new"
          icon="edit"
          kind="text"
          disabledReason={runLock}
          onClick={() => start("normal")}
        >
          {t("新对话", "New chat")}
        </Button>
        <IconButton
          icon="down"
          label={t("其他会话类型", "More session types")}
          data-testid="new-menu"
          onClick={() => show("new")}
        />
      </div>
      <Button
        data-testid="search-menu"
        icon="search"
        className="wb-search"
        kind="text"
        onClick={() => show("search")}
      >
        {names.search}
      </Button>
      <History
        key={workspace.id}
        state={state}
        zh={zh}
        runLock={locked}
        select={(row) => {
          if (!modelConfigured) {
            setSelected(row);
            show("item");
            return;
          }
          if (row.id === session?.id) {
            close();
            return;
          }
          void act({ action: "restoreSessionAt", workspaceId: workspace.id, locator: row.path });
        }}
        details={(item) => {
          setSelected(item);
          show("item");
        }}
      />
      <footer>
        <Button
          kind="text"
          icon="tools"
          data-testid="tools-footer"
          disabledReason={busy ? locked : undefined}
          onClick={() => show("tools")}
        >
          {names.tools}
          <Icon name="next" size={13} />
        </Button>
        <div>
          <Button kind="text" icon="gear" data-testid="settings-menu" onClick={() => show("settings")}>
            {names.settings}
          </Button>
          {themeControls}
        </div>
      </footer>
    </aside>
  );
  const connect = t("连接模型", "Connect model");
  const offline = !modelConfigured;
  const scope =
    workspace && session
      ? { workspaceId: workspace.id, sessionId: session.id, generation: session.generation }
      : undefined;
  const detail = panel === "item" ? selected : current;
  const files = t("文件", "Files");
  const access = (
    <Button kind="text" icon="shield" data-testid="access-menu" onClick={() => show("access")}>
      {names.access}
    </Button>
  );
  const model = (
    <Button
      kind="text"
      icon="plug"
      data-testid="models-menu"
      disabledReason={locked}
      onClick={() => show("model")}
    >
      {names.model}
    </Button>
  );
  const commands = (
    <Button
      disabledReason={props.terminal ? locked : undefined}
      kind="text"
      icon="search"
      onClick={() => go("commands")}
    >
      {t("命令", "Commands")}
    </Button>
  );
  const alert = error && <ErrorNotice onClose={clearError}>{error}</ErrorNotice>;
  return (
    <Theme
      locale={zh ? "zh-CN" : "en"}
      theme={ui?.theme}
      fontScale={ui?.fontScale}
      reduceMotion={ui?.reduceMotion}
    >
      {workspace ? (
        <>
          {visible && sidebar}
          {drawer && (
            <Drawer open title="Hadis" onClose={hideDrawer}>
              {sidebar}
            </Drawer>
          )}
          <header className="wb-bar wb-drag" data-inset={mac && !visible}>
            {!visible && sideToggle}
            <span className="hd-sr" data-testid="workspace">
              {workspace.root}
            </span>
            <Button
              data-testid="session-menu"
              className="wb-title"
              kind="text"
              disabledReason={busy ? locked : undefined}
              onClick={() => show("session")}
            >
              <span className="hd-truncate" title={title}>
                {title}
              </span>
              <Icon name="down" size={13} />
            </Button>
            {props.status}
            <div className="wb-spacer" />
            {busy && <Spinner />}
            <IconButton label={files} icon="files" disabledReason={locked} onClick={() => go("files")} />
            {mac && (
              <IconButton
                label={names.terminal}
                data-testid="terminal-menu"
                icon="term"
                onClick={() => show("terminal")}
              />
            )}
            <span className="wb-divider" />
            <IconButton
              icon="tools"
              data-testid="tools-menu"
              label={names.tools}
              disabledReason={busy ? locked : undefined}
              onClick={() => show("tools")}
            />
            <IconButton
              icon="more"
              label={t("更多操作", "More actions")}
              data-testid="more-menu"
              disabledReason={busy ? locked : undefined}
              onClick={() => show("session")}
            />
          </header>
          {session && !activeModel && !panel && !props.terminal && (
            <div className="wb-disconnected">
              <Button icon="plug" kind="primary" onClick={() => show("model")} disabledReason={locked}>
                {connect}
              </Button>
            </div>
          )}
          {!props.home && !panel && error && <div className="wb-alert">{alert}</div>}
          {props.home && (
            <section className="wb-start" data-testid="workspace-home">
              <div className="wb-guide">
                <Mark size={40} />
                <h1>
                  {offline
                    ? t("连接模型，开始对话", "Connect a model to begin")
                    : t("今天想做什么？", "What would you like to do?")}
                </h1>
                <p>
                  {offline
                    ? t(
                        "工作区已打开。你可以先起草消息，或浏览文件。",
                        "Your workspace is open. Draft a message or browse files.",
                      )
                    : t(
                        "模型已配置。新建对话或从侧栏继续已有会话。",
                        "Model configured. Start a chat or continue one from the sidebar.",
                      )}
                </p>
                <div className="wb-row">
                  {offline ? (
                    <Button
                      data-testid="connect-open"
                      icon="plug"
                      kind="primary"
                      disabledReason={locked}
                      onClick={() => show("model")}
                    >
                      {connect}
                    </Button>
                  ) : (
                    <Button
                      icon="edit"
                      kind="primary"
                      disabledReason={runLock}
                      onClick={() => start("normal")}
                    >
                      {names.new}
                    </Button>
                  )}
                  <Button disabledReason={locked} onClick={() => go("files")}>
                    {t("浏览文件", "Browse files")}
                  </Button>
                </div>
              </div>
              {!panel && alert}
              <form
                onSubmit={(event) => event.preventDefault()}
                className="wb-stage"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void props.dropFiles(e.dataTransfer.files);
                }}
              >
                {props.draft}
                <div className="wb-line">
                  <IconButton
                    icon="plus"
                    label={t("添加附件", "Attach file")}
                    disabledReason={locked}
                    onClick={props.pickFiles}
                  />
                  <span className="wb-divider" />
                  <Button icon="plug" kind="text" disabledReason={locked} onClick={() => show("model")}>
                    {offline ? connect : names.model}
                    <Icon name="down" size={12} />
                  </Button>
                  <div className="wb-spacer" />
                  <Button icon="shield" kind="text" data-testid="home-access" onClick={() => show("access")}>
                    {names.access}
                  </Button>
                  <IconButton
                    icon="arrow"
                    kind="primary"
                    data-testid="send"
                    label={t("发送", "Send")}
                    disabledReason={runLock || t("请先新建对话", "Start a chat first")}
                  />
                </div>
              </form>
              <small className="wb-caption">
                {offline
                  ? t(
                      "草稿保留在当前工作区 · 连接模型后新建对话",
                      "Draft kept in this workspace · Connect a model to start",
                    )
                  : t("新建普通对话后可继续编辑草稿", "Start a new chat to continue your draft")}
              </small>
            </section>
          )}
        </>
      ) : (
        <main className="wb-welcome">
          <header className="wb-cap wb-drag">
            {themeControls}
            {settings}
          </header>
          <div className="wb-welcome-body">
            <Mark size={52} />
            <h1>{t("欢迎使用 Hadis", "Welcome to Hadis")}</h1>
            <p>
              {t(
                "从一个文件夹开始，把对话、文件和工具放在一起。",
                "Start with a folder. Bring chats, files and tools together.",
              )}
            </p>
            <div className="wb-row">
              {pick()}
              {importButton}
            </div>
            {busy && <Spinner />}
            {!panel && alert}
            {recent}
          </div>
        </main>
      )}
      {panel && (
        <Dialog open title={names[panel]} onClose={close}>
          <div className="wb-stack">
            {panel === "model" && error && (
              <p className="hd-error">
                {t(
                  "本次连接或配置操作未完成。请检查地址和模型，重试时会保留草稿。",
                  "This change did not complete. Check the address and model, then retry. Your draft is safe.",
                )}
              </p>
            )}
            {alert}
            {panel === "workspace" && (
              <>
                <code>{workspace?.root}</code>
                <div className="wb-row">
                  {pick()}
                  {importButton}
                </div>
                {access}
                {recent}
              </>
            )}
            {panel === "import" && (
              <>
                <ImportEntry zh={zh} lock={locked} invoke={act} />
                {preview && (
                  <ImportReview
                    key={preview.id}
                    preview={preview}
                    zh={zh}
                    lock={locked}
                    invoke={act}
                    close={close}
                  />
                )}
              </>
            )}
            {panel === "settings" && (
              <>
                <Button icon="gear" kind="text" disabledReason={locked} onClick={() => go("settings")}>
                  {t("Hadis 设置", "Hadis settings")}
                </Button>
                {model}
                <Button icon="sliders" kind="text" disabledReason={locked} onClick={() => go("appearance")}>
                  {t("外观与快捷键", "Appearance and shortcuts")}
                </Button>
                {workspace && access}
                {importButton}
                {commands}
                <Select
                  label={t("主题", "Theme")}
                  disabledReason={locked}
                  value={ui?.theme}
                  onChange={(e) => change({ theme: e.target.value as "system" | "light" | "dark" })}
                >
                  <option value="system">{t("跟随系统", "System")}</option>
                  <option value="light">{t("浅色", "Light")}</option>
                  <option value="dark">{t("深色", "Dark")}</option>
                </Select>
              </>
            )}
            {panel === "model" && (
              <ModelSettings
                profiles={modelProfiles}
                patterns={library?.preferences.enabledModels ?? []}
                zh={zh}
                idle={idle}
                invoke={act}
                active={activeModel}
              />
            )}
            {(panel === "terminal" || (panel === "tools" && !mac)) && props.terminalActions}
            {workspace && (
              <>
                {panel === "access" && (
                  <section className="workspace-access wb-stack">
                    <code>{workspace.root}</code>
                    <p>
                      {workspace.readFiles ? t("允许读取", "Read allowed") : t("已禁止读取", "Read denied")} ·{" "}
                      {workspace.discloseInstructions
                        ? t("允许发送指令", "Instruction disclosure allowed")
                        : t("已禁止发送指令", "Instruction disclosure denied")}
                    </p>
                    <small>{t("写入需逐次审批", "Each write requires approval")}</small>
                    <h3>{t("检测到的项目资源", "Detected project resources")}</h3>
                    {library?.resources.length ? (
                      <ul>
                        {library.resources.map((path) => (
                          <li key={path}>
                            <code>{path}</code>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>{t("未发现资源", "No resources detected")}</p>
                    )}
                    <Button disabledReason={locked} onClick={() => go("permissions")}>
                      {t("管理权限与审计", "Manage permissions and audit")}
                    </Button>
                  </section>
                )}
                {panel === "search" && (
                  <SessionLibrary
                    key={workspace.id}
                    current={workspace}
                    saved={state.savedSessions}
                    other={other}
                    lock={locked}
                    runLock={runLock}
                    zh={zh}
                    invoke={act}
                  />
                )}
                {panel === "tools" && (
                  <>
                    <List label={names.tools}>
                      <NavItem
                        icon="files"
                        label={files}
                        disabledReason={locked}
                        onSelect={() => go("files")}
                      />
                      {mac && (
                        <NavItem icon="term" label={names.terminal} onSelect={() => show("terminal")} />
                      )}
                      <NavItem
                        icon="box"
                        label={t("资源与包", "Resources and packages")}
                        disabledReason={props.canOpenTerminal ? undefined : locked}
                        onSelect={() => go("resources")}
                      />
                    </List>
                    <Button
                      kind="text"
                      icon="plug"
                      data-testid="mcp-servers"
                      disabledReason={props.canOpenTerminal ? undefined : locked}
                      onClick={() => go("mcp")}
                    >
                      {t("MCP 服务器", "MCP servers")}
                    </Button>
                    {mac && (
                      <Button
                        kind="text"
                        icon="play"
                        data-testid="automation"
                        disabledReason={locked}
                        onClick={() => go("automation")}
                      >
                        {t("高级运行", "Advanced runs")}
                      </Button>
                    )}
                    {access}
                    {model}
                    {!scope && (
                      <Button
                        kind="text"
                        icon="warn"
                        data-testid="report-open"
                        disabledReason={locked}
                        onClick={() => go("report")}
                      >
                        {t("准备问题报告", "Prepare issue report")}
                      </Button>
                    )}
                    {commands}
                  </>
                )}
                {panel === "new" && (
                  <>
                    <Button icon="chat" disabledReason={runLock} onClick={() => start("normal")}>
                      {names.new}
                    </Button>
                    <Button
                      icon="clock"
                      data-testid="new-temporary"
                      disabledReason={runLock}
                      onClick={() => start("temp")}
                    >
                      {t("临时会话", "Temporary session")}
                    </Button>
                    <Button
                      icon="edit"
                      data-testid="new-edit"
                      disabledReason={
                        runLock ||
                        (!workspace.readFiles ? t("未授权读取", "Read permission required") : undefined)
                      }
                      onClick={() => start("edit")}
                    >
                      {t("新建受控编辑会话", "New controlled-edit session")}
                    </Button>
                    <Button
                      icon="file"
                      disabledReason={runLock}
                      data-testid="session-import-open"
                      onClick={() => void act({ action: "previewSessionImport", workspaceId: workspace.id })}
                    >
                      {t("导入会话 JSONL", "Import session JSONL")}
                    </Button>
                  </>
                )}
                {(panel === "session" || panel === "item") && (
                  <>
                    {detail && (
                      <>
                        <h3>{detail.label}</h3>
                        {scope && detail.id === scope.sessionId ? (
                          <form
                            className="wb-stack"
                            onSubmit={(event) => {
                              event.preventDefault();
                              const name = new FormData(event.currentTarget).get("session-name");
                              if (!locked && typeof name === "string")
                                void act({ ...scope, action: "nameSession", name });
                            }}
                          >
                            <Input
                              label={t("会话名称", "Session name")}
                              name="session-name"
                              data-testid="session-name"
                              defaultValue={detail.named ? detail.label : ""}
                              maxLength={120}
                              disabledReason={locked}
                            />
                            <Button type="submit" data-testid="name-session" disabledReason={locked}>
                              {t("保存名称", "Save name")}
                            </Button>
                          </form>
                        ) : (
                          <Button
                            disabledReason={runLock}
                            kind="primary"
                            onClick={() =>
                              void act({
                                action: "restoreSessionAt",
                                workspaceId: workspace.id,
                                locator: detail.path,
                              })
                            }
                          >
                            {t("恢复", "Restore")}
                          </Button>
                        )}
                        {panel === "item" && offline && model}
                        {panel === "item" && <SessionDetails item={detail} zh={zh} />}
                      </>
                    )}
                    {panel === "session" && (
                      <>
                        <Button icon="edit" kind="text" onClick={() => show("new")}>
                          {names.new}
                        </Button>
                        <Button icon="search" kind="text" onClick={() => show("search")}>
                          {names.search}
                        </Button>
                        {scope && (
                          <>
                            <Button
                              icon="branch"
                              kind="text"
                              disabledReason={locked}
                              onClick={() => go("tree")}
                            >
                              {t("会话树", "Session tree")}
                            </Button>
                            <Button
                              icon="book"
                              kind="text"
                              disabledReason={locked}
                              onClick={() => go("context")}
                            >
                              {t("查看上下文", "View context")}
                            </Button>
                            <Button
                              icon="globe"
                              kind="text"
                              data-testid="share-open"
                              disabledReason={locked}
                              onClick={() => go("share")}
                            >
                              {t("分享与报告", "Share & report")}
                            </Button>
                            <Button
                              icon="copy"
                              kind="text"
                              disabledReason={
                                locked ||
                                (!session?.messages.length ? t("对话为空", "Empty chat") : undefined)
                              }
                              onClick={() => go("export")}
                            >
                              {t("会话导出", "Export session")}
                            </Button>
                            <Button
                              icon="refresh"
                              kind="text"
                              data-testid="reload"
                              disabledReason={runLock}
                              onClick={() => void act({ ...scope, action: "reloadResources" })}
                            >
                              {t("重载资源", "Reload resources")}
                            </Button>
                          </>
                        )}
                        {commands}
                      </>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </Dialog>
      )}
    </Theme>
  );
}
