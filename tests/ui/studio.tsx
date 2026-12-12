import { useState, useEffect, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Theme,
  Mark,
  Icon,
  glyphs,
  Button,
  IconButton,
  Checkbox,
  Radio,
  Switch,
  Select,
  Input,
  Search,
  TextArea,
  Menu,
  ContextMenu,
  Dropdown,
  Popover,
  Shortcut,
  Tabs,
  Segmented,
  Dialog,
  Drawer,
  Confirm,
  List,
  NavItem,
  SessionItem,
  Panel,
  Setting,
  Card,
  Notice,
  ErrorNotice,
  Toast,
  Badge,
  Status,
  Spinner,
  Progress,
  Skeleton,
  EmptyState,
  FileReview,
  ToolCall,
  type Locale,
  type ChangeLine,
} from "../../apps/desktop/src/renderer/ui/index.js";
import "../../apps/desktop/src/renderer/ui/ui.css";
import "./studio.css";

type Copy = (cn: string, en: string) => string;
type Demo = { t: Copy; notify: (message: string) => void };
const sections = [
  [
    "review",
    "shield",
    "工具与审批",
    "Tools & approvals",
    "展开读取记录，核对文件差异，试试拒绝或允许一次。",
    "Inspect the tool result and file changes before making a decision.",
  ],
  [
    "controls",
    "sliders",
    "按钮与输入",
    "Buttons & inputs",
    "试用键盘操作，检查禁用原因和输入恢复。",
    "Try keyboard controls, disabled actions and draft recovery.",
  ],
  [
    "overlays",
    "split",
    "菜单与弹层",
    "Menus & overlays",
    "使用方向键选择，按 Esc 关闭并返回触发位置。",
    "Use the arrow keys to navigate. Escape returns focus.",
  ],
  [
    "settings",
    "gear",
    "导航与设置",
    "Navigation & settings",
    "切换列表、作用域与显示偏好。所有操作仅作用于此预览。",
    "Try list navigation, scope and preferences locally.",
  ],
  [
    "feedback",
    "clock",
    "反馈与状态",
    "Feedback & states",
    "查看任务进度、错误提示与恢复方式。",
    "Explore progress, status messages and recovery.",
  ],
  [
    "tokens",
    "spark",
    "视觉规范",
    "Foundations",
    "纸白与松绿，搭配系统字体、轻量图标与克制的动效。",
    "Paper and pine, system type, line icons and restrained motion.",
  ],
] as const;
type Page = (typeof sections)[number][0];
function Example({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="sample">
      <h3>{title}</h3>
      {children}
    </section>
  );
}
function ReviewDemo({ t }: Demo) {
  const [stage, setStage] = useState<"pending" | "approved" | "rejected" | "expired" | "error" | "busy">(
    "pending",
  );
  const [revision, bump] = useState(1),
    [long, setLong] = useState(false);
  const [choice, setChoice] = useState(""),
    [count, setCount] = useState(0);
  const [mode, setMode] = useState("ready");
  const [draft, edit] = useState("");
  const lines: ChangeLine[] = [
    { id: "a", kind: "unchanged", number: 18, text: '<section className="welcome">' },
    {
      id: "b",
      kind: "removed",
      number: 19,
      text: t("  <h1>请选择工作区。</h1>", "  <h1>Please select a workspace.</h1>"),
    },
    { id: "c", kind: "added", number: 19, text: t("  <h1>欢迎使用 Luma</h1>", "  <h1>Welcome to Luma</h1>") },
    {
      id: "d",
      kind: "added",
      number: 20,
      text: long
        ? `  <OpenFolderButton path="${"samples/design-systems/".repeat(8)}luma" />`
        : "  <OpenFolderButton />",
    },
    { id: "e", kind: "unchanged", number: 21, text: "</section>" },
  ];
  function reset() {
    bump((n) => n + 1);
    setStage("pending");
    setMode("ready");
    setChoice("");
    setCount(0);
  }
  const props = {
    requestId: String(revision),
    mode: t("受控编辑", "Controlled edit"),
    impact: t("写入 1 个文件", "Write 1 file"),
    lines,
    file: "Welcome.tsx",
    target:
      "Luma Studio / src / " +
      (long ? `${"a-very-long-directory-name-without-breaks".repeat(3)} / ` : "") +
      "Welcome.tsx",
  };
  const next = mode === "fail" ? "error" : choice === "approve" ? "approved" : "rejected";
  useEffect(() => {
    if (stage !== "busy" || mode === "busy") return;
    const timer = setTimeout(() => setStage(next), 420);
    return () => clearTimeout(timer);
  }, [stage, next, mode]);
  return (
    <>
      <div className="specimen">
        <div className="signature">
          <Mark size={21} />
          Hadis
        </div>
        <p>
          {t(
            "我看了启动页。可以复用现有的文件夹选择器，只改欢迎区域。",
            "We can reuse the folder picker and just update the welcome area.",
          )}
        </p>
        <ToolCall summary={t("已读取", "Read")} target="src/Welcome.tsx" state="done">
          <code>{t("第 18–21 行 · 工作区内只读", "Lines 18–21 · Read only within the workspace")}</code>
        </ToolCall>
        {stage === "pending" ? (
          <FileReview
            {...props}
            state="pending"
            onDecide={(id, c) => {
              if (id === props.requestId) {
                setChoice(c);
                setCount((n) => n + 1);
                setStage("busy");
              }
            }}
          />
        ) : (
          <FileReview {...props} state={stage} />
        )}
        {stage === "error" || stage === "expired" ? (
          <ErrorNotice action={<Button onClick={reset}>{t("重新预览", "Review again")}</Button>}>
            {stage === "error"
              ? t(
                  "响应失败，保留草稿。请重新获取审批。",
                  "Response failed. Draft kept. Request a new review.",
                )
              : t("目标已变化，原审批失效。", "The target changed. Review expired.")}
          </ErrorNotice>
        ) : null}
        {stage === "approved" || stage === "rejected" ? (
          <Status tone={stage === "approved" ? "success" : "neutral"}>
            {stage === "approved"
              ? t("仅记录示例选择，没有写入文件。", "Example choice only. No files written.")
              : t("已拒绝，文件保持原样。", "Denied. File unchanged.")}
          </Status>
        ) : null}
      </div>
      <div className="try-row">
        <span>{t("模拟状态", "Scenario")}</span>
        <Segmented
          label={t("模拟状态", "Scenario")}
          value={mode}
          items={[
            { value: "ready", label: t("正常", "Normal") },
            { value: "busy", label: t("处理中", "Busy") },
            { value: "expired", label: t("目标变化", "Expired") },
            { value: "fail", label: t("提交失败", "Fail on submit") },
          ]}
          onChange={(s) => {
            reset();
            setMode(s);
            if (s === "expired") setStage("expired");
            if (s === "busy") setStage("busy");
          }}
        />
        <Button kind="text" icon="refresh" onClick={reset}>
          {t("重置", "Reset")}
        </Button>
      </div>
      <div className="try-row">
        <Checkbox
          checked={long}
          label={t("长路径与代码", "Long lines")}
          onChange={(e) => {
            reset();
            setLong(e.target.checked);
          }}
        />
        <small className="hd-muted">
          {t("本次决定次数", "Decisions")} · {count}
        </small>
      </div>
      <div className="sample-compose">
        <TextArea
          hiddenLabel
          label={t("草稿", "Draft")}
          value={draft}
          onChange={(e) => edit(e.target.value)}
          placeholder={t("给 Hadis 发消息，用 @ 引用文件…", "Message Hadis, use @ for files…")}
        />
        <div className="try-row">
          <Icon name="shield" size={15} />
          {t("仅预览，输入不会发送", "Preview only. Nothing is sent.")}
          <IconButton
            label={t("发送", "Send")}
            kind="primary"
            icon="arrow"
            disabledReason={t("组件预览未连接模型", "The preview is offline")}
          />
        </div>
      </div>
    </>
  );
}
function Controls({ t, notify }: Demo) {
  const [text, edit] = useState("Luma"),
    [draft, setDraft] = useState(""),
    [error, fail] = useState(false);
  const [pressed, toggle] = useState(false);
  const [query, search] = useState("");
  const [clicked, increment] = useState(0);
  const submit = () => {
    if (draft.trim()) {
      increment((n) => n + 1);
      notify(t("已记录输入，保留草稿", "Input recorded. Draft kept."));
    }
  };
  return (
    <>
      <Example title={t("操作层级", "Action hierarchy")}>
        <div className="row">
          <Button icon="plus" kind="primary" onClick={() => notify(t("已创建示例", "Example created"))}>
            {t("新建", "New")}
          </Button>
          <Button onClick={() => notify(t("已取消", "Cancelled"))}>{t("取消", "Cancel")}</Button>
          <Button kind="text" onClick={() => toggle(!pressed)} aria-pressed={pressed} icon="pin">
            {t("置顶", "Pin")}
          </Button>
          <IconButton
            label={t("复制内容", "Copy text")}
            icon="copy"
            onClick={() => notify(t("复制操作示例", "Copy example"))}
          />
          <Button kind="danger" onClick={() => notify(t("未移除任何文件", "No files removed"))}>
            {t("移除", "Remove")}
          </Button>
        </div>
        <div className="row">
          <Button disabledReason={t("请先选择工作区", "Choose a workspace first")}>
            {t("打开终端", "Open terminal")}
          </Button>
          <Button busy>{t("连接中", "Connecting")}</Button>
          <Button
            failure={t("连接失败，请重试", "Connection failed. Try again.")}
            onClick={() => notify(t("已重试", "Retried"))}
          >
            {t("重试", "Retry")}
          </Button>
        </div>
      </Example>
      <Example title={t("表单与校验", "Input validation")}>
        <div className="pair">
          <Input
            label={t("工作区名称", "Workspace name")}
            value={text}
            onChange={(e) => edit(e.target.value)}
            error={error ? t("保存失败。可继续编辑后重试。", "Save failed. Edit and retry.") : undefined}
          />
          <Search
            label={t("搜索文件", "Find a file")}
            value={query}
            placeholder="Welcome.tsx"
            onChange={(e) => search(e.target.value)}
            hint={
              query
                ? ["Welcome.tsx", "README.md"]
                    .filter((n) => n.toLowerCase().includes(query.toLowerCase()))
                    .join(" · ") || t("没有匹配项", "No matches")
                : undefined
            }
          />
        </div>
        <div className="row">
          <Button onClick={() => fail(true)}>{t("模拟保存失败", "Simulate failure")}</Button>
          {error ? <Button onClick={() => fail(false)}>{t("恢复编辑", "Keep editing")}</Button> : null}
        </div>
        <TextArea
          label={t("多行消息", "Multiline message")}
          placeholder={t("输入两行文字…", "Write two lines…")}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onSubmitLine={submit}
          hint={
            t(
              "Enter 记录，Shift + Enter 换行。次数",
              "Enter to record, Shift + Enter for a new line. Count",
            ) +
            " · " +
            clicked
          }
        />
      </Example>
      <Example title={t("选择", "Choices")}>
        <div className="row">
          <Select label={t("主题", "Theme")} defaultValue="forest">
            <option value="forest">{t("松绿", "Pine")}</option>
            <option value="paper">{t("纸白", "Paper")}</option>
          </Select>
          <Checkbox label={t("保留草稿", "Keep draft")} defaultChecked />
          <Switch label={t("自动保存", "Autosave")} />
        </div>
        <div className="row">
          <Radio name="scope" label={t("当前会话", "Current session")} defaultChecked />
          <Radio name="scope" label={t("当前工作区", "Current workspace")} />
        </div>
        <Input
          label={t("配置路径", "Configuration path")}
          defaultValue=".pi/settings.json"
          disabledReason={t("路径由工作区决定", "Set by the workspace")}
        />
      </Example>
    </>
  );
}
function Overlays({ t, notify }: Demo) {
  const [modal, open] = useState(""),
    [text, edit] = useState("");
  const close = () => open("");
  const menu = [
    { label: t("重命名", "Rename"), icon: "edit" as const, shortcut: "⌘ R", action: () => open("dialog") },
    {
      label: t("复制名称", "Copy name"),
      icon: "copy" as const,
      action: () => notify(t("已选择复制", "Copy selected")),
    },
    {
      label: t("导出", "Export"),
      disabledReason: t("临时会话不可导出", "Temporary session"),
      action: () => {},
    },
    { label: t("移除", "Remove"), danger: true, action: () => open("confirm") },
  ];
  return (
    <>
      <Example title={t("操作菜单", "Action menus")}>
        <div className="row">
          <Dropdown label={t("会话操作", "Session actions")} items={menu} />
          <Menu label={t("更多操作", "More actions")} icon="more" iconOnly items={menu} />
          <ContextMenu label={t("右键点这里", "Right-click here")} icon="chat" items={menu} />
          <Popover label={t("快捷键", "Shortcuts")} icon="key">
            <strong>{t("键盘导航", "Keyboard navigation")}</strong>
            <p>
              {t("选择", "Select")} <Shortcut>↑ ↓</Shortcut>　{t("关闭", "Close")} <Shortcut>Esc</Shortcut>
            </p>
          </Popover>
        </div>
        <p>
          {t(
            "支持右键、Shift + F10、方向键、Home 与 End。",
            "Try right-click, Shift + F10, arrow keys, Home and End.",
          )}
        </p>
      </Example>
      <Example title={t("对话框与抽屉", "Dialog and drawer")}>
        <div className="row">
          <Button onClick={() => open("dialog")}>{t("打开对话框", "Show dialog")}</Button>
          <Button onClick={() => open("confirm")}>{t("危险操作确认", "Confirm removal")}</Button>
          <Button onClick={() => open("drawer")} icon="side">
            {t("打开抽屉", "Open drawer")}
          </Button>
        </div>
      </Example>
      <Dialog
        title={t("重命名会话", "Rename session")}
        open={modal === "dialog"}
        onClose={close}
        footer={
          <Button
            kind="primary"
            disabledReason={!text.trim() ? t("请先填写名称", "Enter a name") : undefined}
            onClick={() => {
              close();
              notify(t("已保存示例", "Example saved"));
            }}
          >
            {t("保存", "Save")}
          </Button>
        }
      >
        <Input label={t("会话名称", "Session name")} value={text} onChange={(e) => edit(e.target.value)} />
      </Dialog>
      <Confirm
        title={t("移除最近记录？", "Remove from recents?")}
        open={modal === "confirm"}
        onClose={close}
        danger
        accept={t("移除", "Remove")}
        onConfirm={() => {
          close();
          notify(t("已确认示例", "Confirmed"));
        }}
      >
        {t(
          "从列表中移除 Luma Studio，磁盘上的文件不受影响。",
          "Remove Luma Studio from the list. Files on disk are unaffected.",
        )}
      </Confirm>
      <Drawer title={t("工作区工具", "Workspace tools")} open={modal === "drawer"} onClose={close}>
        <List label={t("工具", "Tools")}>
          {(["files", "term", "shield"] as const).map((icon, i) => (
            <NavItem
              key={icon}
              icon={icon}
              label={[t("文件", "Files"), t("终端", "Terminal"), t("权限", "Permissions")][i]}
              onSelect={close}
            />
          ))}
        </List>
      </Drawer>
    </>
  );
}
function Settings({ t, notify }: Demo) {
  const [id, select] = useState("0"),
    [scope, change] = useState("user"),
    [tab, show] = useState("general");
  type Values = { theme: string; motion: boolean };
  const [drafts, edit] = useState<Record<string, Partial<Values>>>({});
  const [saved, save] = useState<Record<string, Partial<Values>>>({});
  const inherited = { theme: "system", motion: false, ...(scope === "project" ? saved.user : {}) };
  const current = { ...inherited, ...saved[scope], ...drafts[scope] };
  function set(patch: Partial<Values>) {
    edit((previous) => ({ ...previous, [scope]: { ...previous[scope], ...patch } }));
  }
  const clear = () => edit((previous) => ({ ...previous, [scope]: {} }));
  const changed = (key: keyof Values) => current[key] !== (saved[scope]?.[key] ?? inherited[key]);
  const dirty = changed("theme") || changed("motion");
  const source = (key: keyof Values) =>
    changed(key)
      ? t("未保存", "Unsaved")
      : saved[scope]?.[key] !== undefined
        ? t("本层设置", "Local override")
        : scope === "project"
          ? t("继承自用户", "Inherited from user")
          : t("默认值", "Default");
  function commit() {
    const update = { ...saved[scope] };
    if (changed("theme")) update.theme = current.theme;
    if (changed("motion")) update.motion = current.motion;
    save({ ...saved, [scope]: update });
    clear();
    notify(t("仅保存到此预览", "Saved in this preview only"));
  }
  return (
    <>
      <Segmented
        label={t("作用域", "Scope")}
        items={[
          { label: t("用户", "User"), value: "user" },
          { label: t("项目", "Project"), value: "project" },
        ]}
        value={scope}
        onChange={change}
      />
      <Tabs
        label={t("分类", "Category")}
        items={[
          { label: t("通用", "General"), value: "general" },
          { label: t("会话", "Sessions"), value: "session" },
        ]}
        value={tab}
        onChange={show}
      >
        {tab === "general" ? (
          <>
            <Panel title={t("显示偏好", "Display preferences")}>
              <Setting
                title={t("界面主题", "Interface theme")}
                description={t(
                  "仅保存示例值，预览主题请用顶栏切换",
                  "Demo value only. Use the top bar for the preview theme.",
                )}
                source={source("theme")}
              >
                <Select
                  label={t("界面主题", "Interface theme")}
                  hiddenLabel
                  value={current.theme}
                  onChange={(e) => set({ theme: e.target.value })}
                >
                  <option value="system">{t("跟随系统", "System")}</option>
                  <option value="light">{t("浅色", "Light")}</option>
                  <option value="dark">{t("深色", "Dark")}</option>
                </Select>
              </Setting>
              <Setting
                title={t("减少动画效果", "Reduce motion")}
                description={t("简化面板的过渡动画", "Simplify transitions")}
                source={source("motion")}
              >
                <Switch
                  hiddenLabel
                  label={t("减少动画效果", "Reduce motion")}
                  checked={current.motion}
                  onChange={(e) => set({ motion: e.target.checked })}
                />
              </Setting>
            </Panel>
            <div className="row end">
              <Button kind="text" onClick={clear}>
                {t("放弃", "Discard")}
              </Button>
              <Button
                kind="primary"
                onClick={commit}
                disabledReason={!dirty ? t("没有待保存的更改", "No pending changes") : undefined}
              >
                {t("保存", "Save")}
              </Button>
            </div>
          </>
        ) : (
          <List label={t("最近会话", "Recent sessions")}>
            {[
              t("改进首次启动体验", "Improve onboarding"),
              t("统一设置页图标", "Unify icons"),
              t("梳理组件使用规范", "Document the components"),
            ].map((v, i) => (
              <SessionItem key={v} label={v} current={String(i) === id} onSelect={() => select(String(i))} />
            ))}
          </List>
        )}
      </Tabs>
    </>
  );
}
function Feedback({ t, notify }: Demo) {
  const [error, fail] = useState(true),
    [value, change] = useState(64),
    [empty, fill] = useState(true);
  return (
    <>
      <Example title={t("状态与通知", "Status and notices")}>
        <div className="row">
          <Badge>{t("未连接", "Offline")}</Badge>
          <Badge tone="success">{t("已连接", "Online")}</Badge>
          <Badge tone="warning">{t("待审批", "Pending")}</Badge>
          <Badge tone="error">{t("已失效", "Expired")}</Badge>
          <Button icon="play" kind="text" onClick={() => notify(t("已保存偏好设置", "Preferences saved"))}>
            {t("显示通知", "Show toast")}
          </Button>
        </div>
        <Notice tone="warning">
          {t("兼容模式 · 本机账户权限", "Compatibility mode · Local account permissions")}
        </Notice>
        {error ? (
          <ErrorNotice action={<Button onClick={() => fail(false)}>{t("重试", "Retry")}</Button>}>
            {t("连接失败。已保留输入。", "Connection failed. Draft retained.")}
          </ErrorNotice>
        ) : (
          <Notice tone="success" onClose={() => fail(true)}>
            {t("连接已恢复", "Back online")}
          </Notice>
        )}
      </Example>
      <Example title={t("进度与加载", "Progress and loading")}>
        <Progress label={t("正在导入", "Importing")} value={value} />
        <div className="row">
          <Spinner />
          <Button onClick={() => change(value === 100 ? 0 : Math.min(100, value + 18))}>
            {t("更新进度", "Advance")}
          </Button>
        </div>
        <Skeleton />
      </Example>
      <Card>
        {empty ? (
          <EmptyState
            icon="folder"
            title={t("还没有工作区", "No workspace")}
            detail={t("选择一个目录开始。", "Choose a folder to start.")}
            action={
              <Button kind="primary" onClick={() => fill(false)}>
                {t("打开示例", "Open example")}
              </Button>
            }
          />
        ) : (
          <Notice onClose={() => fill(true)}>Luma Studio</Notice>
        )}
      </Card>
    </>
  );
}
function Tokens({ t }: { t: Copy }) {
  return (
    <>
      <Example title={t("语义色", "Semantic colors")}>
        <div className="swatches">
          {[
            "bg",
            "paper",
            "side",
            "soft",
            "ink",
            "green",
            "primary",
            "plus",
            "alert",
            "danger",
            "ins",
            "del",
          ].map((key) => (
            <div key={key}>
              <span style={{ background: `var(--hd-${key})` }} />
              <code>{key}</code>
            </div>
          ))}
        </div>
      </Example>
      <Example title={t("字阶与间距", "Type and spacing")}>
        <h2>Hadis · {t("纸白与松绿", "Paper & pine")}</h2>
        <p>{t("清晰的层级，让操作保持简单。", "Clear hierarchy, straightforward actions.")}</p>
        <small>
          {t("辅助文字", "Helper text")}　<code>src/Welcome.tsx</code>
        </small>
        <div className="row">
          {[4, 8, 12, 16, 24, 32].map((n) => (
            <div key={n} className="measure">
              <i style={{ width: n }} />
              <code>{n}</code>
            </div>
          ))}
        </div>
      </Example>
      <Example title={t("几何标志与图标", "Mark and icons")}>
        <div className="row">
          <Mark size={32} />
          {glyphs.map((name) => (
            <span title={name} key={name}>
              <Icon name={name} size={18} />
            </span>
          ))}
        </div>
      </Example>
    </>
  );
}
const demos = {
  controls: Controls,
  overlays: Overlays,
  review: ReviewDemo,
  settings: Settings,
  feedback: Feedback,
  tokens: Tokens,
};
function Studio() {
  const [lang, locale] = useState<Locale>("zh-CN");
  const t: Copy = (cn, en) => (lang === "zh-CN" ? cn : en);
  const [theme, setTheme] = useState<"system" | "dark" | "light">("light"),
    [scale, resize] = useState(1);
  const [page, select] = useState<Page>("review"),
    [narrow, toggle] = useState(false),
    [reduced, reduce] = useState(false);
  const [message, notify] = useState("");
  const viewport = useRef<HTMLElement>(null);
  const current = sections.find((row) => row[0] === page) ?? sections[0];
  const name = t(current[2], current[3]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === "zh-CN" ? "Hadis · 组件预览" : "Hadis · Components";
  }, [lang]);
  function change(id: Page) {
    select(id);
    notify("");
    viewport.current?.scrollTo(0, 0);
  }
  const group = (rows: readonly (typeof sections)[number][], title: string) => (
    <div>
      <small>{title}</small>
      <List label={title}>
        {rows.map(([id, icon, cn, en]) => (
          <NavItem key={id} label={t(cn, en)} icon={icon} current={id === page} onSelect={() => change(id)} />
        ))}
      </List>
    </div>
  );
  return (
    <Theme locale={lang} theme={theme} fontScale={scale} reduceMotion={reduced}>
      <div className={narrow ? "stage compact" : "stage"}>
        <div className="frame">
          <nav className="rail">
            <header>
              <Mark size={24} />
              Hadis
            </header>
            {group(sections.slice(0, 5), t("基础组件", "Components"))}
            {group(sections.slice(5), t("设计系统", "Design system"))}
            <footer>
              <Status tone="success">{t("本地预览", "Local preview")}</Status>
              <code>A 1.0</code>
            </footer>
          </nav>
          <div className="desk">
            <div className="bar">
              <div className="breadcrumb">
                {t("组件预览", "Preview")}
                <Icon name="next" size={13} />
                <strong>{name}</strong>
              </div>
              <div className="jump">
                <Dropdown
                  label={name}
                  icon="side"
                  items={sections.map(([id, icon, cn, en]) => ({
                    icon,
                    label: t(cn, en),
                    action: () => change(id),
                  }))}
                />
              </div>
              <Segmented
                label={t("预览主题", "Preview theme")}
                items={[
                  { value: "light", label: t("浅色", "Light"), icon: "sun" },
                  { value: "dark", label: t("深色", "Dark"), icon: "moon" },
                  { value: "system", label: t("系统", "System"), icon: "monitor" },
                ]}
                value={theme}
                onChange={(s) => setTheme(s as typeof theme)}
              />
              <Button
                kind="text"
                icon="globe"
                onClick={() => {
                  locale(lang === "en" ? "zh-CN" : "en");
                  notify("");
                }}
              >
                {t("EN", "中文")}
              </Button>
              <Popover label={t("显示选项", "Display options")} icon="sliders" iconOnly>
                <div className="stack">
                  <Select
                    label={t("字号", "Font size")}
                    value={scale}
                    onChange={(e) => resize(Number(e.target.value))}
                  >
                    {[0.85, 1, 1.15, 1.3, 1.5].map((n) => (
                      <option value={n} key={n}>
                        {Math.round(n * 100)}%
                      </option>
                    ))}
                  </Select>
                  <Switch
                    label={t("减少动画", "Reduce motion")}
                    checked={reduced}
                    onChange={(e) => reduce(e.target.checked)}
                  />
                </div>
              </Popover>
              <IconButton
                label={narrow ? t("恢复宽度", "Full width") : t("窄窗预览", "Narrow preview")}
                icon="split"
                aria-pressed={narrow}
                onClick={() => toggle(!narrow)}
              />
            </div>
            <main ref={viewport}>
              <div className="content">
                <header>
                  <h1>{name}</h1>
                  <p>{t(current[4], current[5])}</p>
                </header>
                {sections.map(([id]) => {
                  const Demo = demos[id];
                  return (
                    <div key={id} hidden={id !== page}>
                      <Demo t={t} notify={notify} />
                    </div>
                  );
                })}
              </div>
            </main>
          </div>
        </div>
      </div>
      {message ? (
        <Toast tone="success" onClose={() => notify("")}>
          {message}
        </Toast>
      ) : null}
    </Theme>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<Studio />);
