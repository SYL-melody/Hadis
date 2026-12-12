// A 1.0 · offline storyboard. No native bridge, storage, network or file picker.

const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const q = new URLSearchParams(location.search),
  root = $("#root"),
  modal = $("#modal");
const clean = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const scene = q.get("scene") || "chat";
let en = q.get("lang") === "en",
  dark = q.get("theme") === "dark",
  narrow = () => innerWidth <= 850;
let reduced = false,
  scale = 1,
  panel = false,
  hidden = false,
  connected = !["start", "offline", "model"].includes(scene),
  workspace = "Luma Studio",
  model = "Sonnet 4.6",
  layout = "regular";
let page = ["offline", "model", "review"].includes(scene) ? "chat" : scene,
  previous = "chat",
  session = connected ? 0 : -1,
  dialog = "",
  toastTimer,
  timer,
  selectedFile = "Welcome.tsx",
  attach = "",
  tool = "review",
  lines = [],
  progress = "",
  moreHistory = false,
  follow = true;
let userText = {},
  filter = "",
  group = "general",
  scope = "user",
  nav = false,
  current = {},
  draft = {},
  conflict = false,
  later,
  editing,
  status = {},
  fileChanges = {},
  savedFile = {},
  originalFocus,
  selectedResource = 0,
  selectedServer = 0;
let stopped = "",
  terminalOutput = [],
  runMode = "Print",
  terminalOpen = false;
const t = (a, b) => (en ? b : a),
  title = () => t("改进首次启动体验", "Improve first launch");
const key = () => workspace + ":" + session,
  first = () => page === "start";
const B = (act, text, icon = "", cl = "", tail = "", dis = false) =>
  `<button type="button" data-act="${act}" class="${cl}" ${dis ? "disabled" : ""}>${icon ? ic(icon) : ""}<span>${text}</span>${tail}</button>`;
const I = (act, icon, label, cl = "") =>
  `<button type="button" aria-label="${clean(label)}" title="${clean(label)}" class="icon ${cl}" data-act="${act}">${ic(icon, 18)}</button>`;
const row = (a, s, k, last = "") => B(a, s, k, "row", last);
const go = (a, s, k) => row(a, s, k, ic("next", 14));
const H = (label, desc = "") => `<div class="lead"><h2>${label}</h2>${desc ? `<p>${desc}</p>` : ""}</div>`;
const callout = (s, k = "shield") => `<div class="callout">${ic(k)}<span>${s}</span></div>`;
const primary = (a, s, i = "", d = false) => B(a, s, i, "primary", "", d),
  minor = (a, s) => B(a, s, "", "minor");
const dismiss = (label = t("取消", "Cancel")) => minor("dismiss", label);
const footer = (...s) => `<footer>${s.join("")}</footer>`;
const txt = (label, id, v = "", placeholder = "", attrs = "") =>
  `<label class="field">${label}<input id="${id}" value="${clean(v)}" placeholder="${clean(placeholder)}" ${attrs}></label>`;
const opts = (values, value) =>
  values
    .map((v) => `<option value="${clean(v)}" ${value === v ? "selected" : ""}>${clean(v)}</option>`)
    .join("");

const note = (s) => {
  clearTimeout(toastTimer);
  const n = $("#note");
  n.textContent = s;
  n.className = "open";
  toastTimer = setTimeout(() => (n.className = ""), 2800);
};
const end = () => {
  if (modal.open) modal.close();
  dialog = "";
  if (originalFocus) $(originalFocus)?.focus({ preventScroll: true });
};
function show(name, label, body, w = "") {
  $("#note").className = "";
  if (!modal.open) {
    const id = document.activeElement?.dataset.act;
    originalFocus = id ? '[data-act="' + id + '"]' : null;
  }
  dialog = name;
  modal.className = w;
  modal.setAttribute("aria-labelledby", "dlgTitle");
  modal.innerHTML = `<div class="dialog-title"><h2 id="dlgTitle">${label}</h2>${I("dismiss", "close", t("关闭", "Close"))}</div><section>${body}</section>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  (modal.querySelector("[autofocus]") || modal.querySelector("button"))?.focus({ preventScroll: true });
}
modal.addEventListener("cancel", (e) => {
  e.preventDefault();
  later = null;
  end();
});
modal.addEventListener("click", (e) => {
  if (e.target === modal && !dialog.match(/unsaved|confirm/)) {
    later = null;
    end();
  }
});
const languages = () =>
  I("theme", dark ? "sun" : "moon", dark ? t("浅色模式", "Light mode") : t("深色模式", "Dark mode")) +
  B("language", en ? "中" : "EN", "", "language");
const historyNames = () => [
  title(),
  t("统一设置页图标", "Unify settings icons"),
  t("梳理组件使用规范", "Document component usage"),
  t("重构侧栏导航", "Rework sidebar navigation"),
  t("整理发布说明", "Draft release notes"),
  t("登录页的键盘交互", "Sign-in keyboard controls"),
  t("深色主题对比度", "Dark mode contrast"),
  t("本周设计走查", "Design review notes"),
  t("检查布局断点", "Check layout breakpoints"),
  t("图标导出流程", "Icon export flow"),
  t("更新开发文档", "Update developer guide"),
  t("调整空状态文案", "Polish empty states"),
];
const sessionName = () => historyNames()[session] || t("新对话", "New chat");
const tools = () => [
  ["files", t("文件与编辑器", "Files & editor"), "files"],
  ["terminal", t("终端", "Terminal"), "term"],
  ["extensions", t("扩展与资源", "Extensions & resources"), "box"],
  ["mcp", t("MCP 服务器", "MCP servers"), "plug"],
  ["automation", t("高级运行", "Automation"), "code"],
  ["permissions", t("权限与记录", "Permissions & audit"), "shield"],
];
const lights = () => '<div class="lights" aria-hidden="true"><i></i><i></i><i></i></div>';
function aside() {
  return `<aside class="sidebar ${panel ? "peek" : ""}"><div class="side-top">${lights()}${I("side", "side", t("收起侧栏", "Hide sidebar"))}</div>
 <div class="rail-head">${B("workspace", "<b>" + clean(workspace) + "</b>", "folder", "workspace", ic("down", 14))}
 ${B("new", t("新对话", "New chat"), "edit", "new")}
 ${B("search", t("搜索会话", "Search chats"), "search", "search", "<kbd>⌘ K</kbd>")}</div>
 <div class="hist">${historyNames()
   .map(
     (
       s,
       i,
     ) => `${[0, 3, 6].includes(i) ? `<div class="eyebrow">${i === 0 ? t("今天", "Today") : i === 3 ? t("昨天", "Yesterday") : t("过去 7 天", "Previous 7 days")}</div>` : ""}
 ${B("history:" + i, s, "", "history " + (i === session && page === "chat" ? "active" : ""), i === 0 && tool === "review" ? `<i class="dot" title="${t("待审批", "Pending")}"></i>` : "")}`,
   )
   .join("")}</div>
 <div class="dock">${row("tools", t("工作区工具", "Workspace tools"), "tools", ic("next", 14))}
 <div class="footline">${row("settings", t("设置", "Settings"), "gear")}${languages()}</div></div></aside>${panel ? '<button class="shade" data-act="side" aria-label="' + t("返回", "Back") + '"></button>' : ""}`;
}
function head() {
  const info = tools().find((r) => r[0] === page);
  return `<header class="top"><div class="truncate">${hidden || narrow() ? I("side", "side", t("显示侧栏", "Show sidebar")) : ""}
 ${page === "chat" ? B("session", sessionName(), "", "subject", ic("down", 14)) : I("chat", "back", t("返回对话", "Back to chat")) + "<strong>" + info?.[1] + "</strong>"}</div>
 <div class="actions">${I("files", "files", t("打开文件", "Open files"), page === "files" ? "active" : "")}${I("terminal", "term", t("终端", "Terminal"), page === "terminal" ? "active" : "")}<i class="divider"></i>${I("tools", "tools", t("全部工具", "All tools"))}${I("more", "more", t("更多选项", "More options"))}</div></header>`;
}
function start() {
  const recent = [
    ["Luma Studio", t("刚刚", "Just now")],
    ["Field Notes", t("昨天", "Yesterday")],
    ["Orbit", t("需要重新定位", "Locate folder")],
  ];
  return `<section class="start"><div class="top">${lights()}<div class="actions">${languages()}${I("settings", "gear", t("设置", "Settings"))}</div></div><div class="hero">
 <div class="intro">${logo(54)}<h1>${t("欢迎使用 Hadis", "Welcome to Hadis")}</h1><p>${t("从一个文件夹开始，把对话、文件和工具放在一起。", "Start with a folder. Keep conversations, files and tools together.")}</p></div>
 <div class="center">${primary("workspace", t("打开工作区", "Open workspace"), "folder")}${B("import", t("导入配置", "Import configuration"), "", "soft")}</div>
 <div class="recent"><div class="eyebrow">${t("最近的工作区", "Recent workspaces")}</div>
 ${recent.map(([s, when], i) => B(i === 2 ? "relocate" : "open:" + s, s, "folder", "row", `<small class="${i === 2 ? "warn" : ""}">${when}</small>`)).join("")}</div>
 </div><div class="start-bottom">${B("guide", t("查看原型场景", "Prototype scenes"), "tools", "quiet")}</div></section>`;
}
const brandLine = () => `<div class="author">${logo(21)}<b>Hadis</b></div>`;
const bubble = (m) => `<div class="user">${clean(m)}</div>`;
const codeLine = (num, sign, txt) =>
  `<div class="diff-line ${sign === "+" ? "ins" : sign === "−" ? "del" : ""}"><span>${num}</span><em>${sign}</em><code>${txt}</code></div>`;
const patch = () =>
  codeLine(18, "", '&lt;section className="welcome"&gt;') +
  codeLine(19, "−", "  &lt;h1&gt;" + t("请选择工作区。", "Please select a workspace.") + "&lt;/h1&gt;") +
  codeLine(19, "+", "  &lt;h1&gt;" + t("欢迎使用 Luma", "Welcome to Luma") + "&lt;/h1&gt;") +
  codeLine(20, "+", "  &lt;OpenFolderButton /&gt;") +
  codeLine(21, "", "&lt;/section&gt;");
function review() {
  const pending = tool === "review",
    ok = tool === "ok",
    declined = tool === "deny";
  const state = pending
    ? t("等待审批", "Review required")
    : ok
      ? t("已应用", "Applied")
      : declined
        ? t("已拒绝，文件未更改", "Declined · File unchanged")
        : t("已失效，文件有更新", "Expired · File changed");
  return `<section class="review"><div class="filehead">${ic("code", 17)}<strong>Welcome.tsx</strong><span class="plus">+2</span><span class="minus">−1</span><span class="tag ${ok ? "good" : declined ? "bad" : ""}">${state}</span></div>
 <div class="patch">${patch()}</div><div class="decision"><div class="impact">${ic("shield", 16)}<div><b>${t("受控编辑", "Controlled edit")}</b> · ${t("写入 1 个文件", "Write 1 file")}<small>${clean(workspace)} / src / Welcome.tsx</small></div></div>
 <div class="actions">${pending ? minor("deny", t("拒绝", "Decline")) + primary("approve", t("允许一次", "Allow once"), "check") : ok ? minor("files", t("查看文件", "View file")) : minor("again", t("重新预览", "Review again"))}</div></div></section>`;
}
function composer() {
  const val = userText[key()] || "";
  return `<div class="compose-wrap"><div class="composer">
 ${attach ? B("removeFile", clean(attach), "file", "chip", ic("close", 14)) : ""}
 <textarea id="draft" aria-label="${t("消息", "Message")}" rows="1" placeholder="${t("给 Hadis 发消息，用 @ 引用文件…", "Message Hadis, use @ to add files…")}">${clean(val)}</textarea>
 <div class="bar">${I("attach", "plus", t("添加附件", "Attach"))}<i class="divider"></i>
 ${B("model", connected ? model : t("连接模型", "Connect model"), "", "model", ic("down", 13))}
 <div class="spacer"></div>${B("mode", t("受控编辑", "Controlled edit"), "shield", "mode", ic("down", 13))}
 <button type="button" data-act="${progress ? "stop" : "send"}" aria-label="${progress ? t("停止", "Stop") : t("发送", "Send")}" title="${!connected ? t("连接模型后可发送", "Connect a model to send") : progress ? t("停止", "Stop") : t("发送", "Send")}" class="send" ${!progress && (!connected || !val.trim()) ? "disabled" : ""}>${ic(progress ? "stop" : "arrow", 19)}</button></div></div>
 <div class="hint">${!connected ? t("草稿已保留 · 连接模型后即可发送", "Draft kept · Connect a model to send") : t("请核对文件改动，再决定是否允许写入。", "Review changes before allowing file writes.")}</div></div>`;
}
function chat() {
  const offline = !connected,
    empty = session < 0 && !lines.length && !progress;
  const thread =
    offline || empty
      ? `<div class="welcome">${logo(42)}<h1>${offline ? t("连接模型，开始对话", "Connect a model to begin") : t("今天想做点什么？", "What shall we work on?")}</h1><p>${offline ? t("工作区已打开。你可以先起草消息，或浏览文件。", "Your workspace is open. Draft a message or browse files.") : clean(workspace)}</p>
 <div class="center">${offline ? primary("connect", t("连接模型", "Connect model"), "plug") + minor("files", t("浏览文件", "Browse files")) : minor("history:0", t("试试文件审批", "Try file review")) + minor("attach", t("引用文件", "Add context"))}</div></div>`
      : `<div class="conversation">
 ${session >= 0 ? `<div class="older">${moreHistory ? bubble(t("先看一下工作区结构。", "Check the workspace first.")) + brandLine() + "<p>" + t("入口在 src 目录。当前分支没有待处理的变更。", "The entry is in src. No changes are pending.") + "</p>" : B("older", t("查看之前的消息", "Earlier messages"), "clock", "quiet")}</div>` : ""}
 ${
   session === 0
     ? `${bubble(t("首次打开有点空，帮我加个欢迎标题和打开文件夹的入口。", "The first screen feels empty. Add a welcome heading and an open-folder action."))}
 ${brandLine()}<p>${t("我看了启动页。可以复用现有的文件夹选择器，只改欢迎区域。", "I checked the start page. We can reuse the folder picker and only change the welcome section.")}</p>
 ${B("read", t("已读取", "Read") + " <b>src/Welcome.tsx</b>", "check", "read", ic("next", 13))}
 ${review()}`
     : session > 0
       ? bubble(sessionName()) +
         brandLine() +
         "<p>" +
         t(
           "这是保存在工作区的历史对话。你可以继续提问。",
           "This conversation belongs to the current workspace. Continue below.",
         ) +
         "</p>"
       : ""
 }
 ${lines.map((r) => (r.user ? bubble(r.user) : brandLine() + "<p>" + clean(r.answer) + "</p>")).join("")}
 ${progress ? brandLine() + '<p aria-live="polite" class="stream">' + progress + "</p>" : ""}
 ${stopped ? callout(t("已停止。草稿可以重新发送。", "Stopped. You can resend the draft."), "stop") : ""}
 </div>`;
  return `<div id="feed" class="feed ${empty || offline ? "centered" : ""}">${thread}</div>${composer()}`;
}

const groups = [
  ["general", "sliders", "通用", "General"],
  ["look", "sun", "外观", "Appearance"],
  ["model", "spark", "模型与思考", "Models & thinking"],
  ["sessions", "chat", "会话与压缩", "Sessions & compaction"],
  ["access", "shield", "权限与记录", "Permissions & audit"],
  ["tool", "term", "工具与 Shell", "Tools & Shell"],
  ["display", "monitor", "显示与终端", "Display & terminal"],
  ["keys", "key", "快捷键", "Shortcuts"],
  ["net", "globe", "网络与重试", "Network & retry"],
  ["resources", "box", "资源与包", "Resources"],
  ["mcp", "plug", "MCP 服务器", "MCP servers"],
  ["advanced", "code", "高级", "Advanced"],
];
const groupName = (id) => groups.find((r) => r[0] === id)?.[en ? 3 : 2];
const F = (g, key, cn, english, kind, defaultValue, desc = "", edesc = "") => ({
  g,
  key,
  cn,
  english,
  kind,
  defaultValue,
  desc,
  edesc,
});
const common = [
  F(
    "general",
    "ui.locale",
    "语言",
    "Language",
    ["zh-CN", "en"],
    "zh-CN",
    "界面及菜单使用的语言",
    "Interface and menu language",
  ),
  F(
    "general",
    "ui.appearance",
    "界面主题",
    "Interface theme",
    ["system", "light", "dark"],
    "light",
    "终端主题可在「显示与终端」单独设置",
    "Terminal theme is configured separately",
  ),
  F("general", "ui.fontScale", "文字大小", "Text size", ["85%", "100%", "115%", "125%", "150%"], "100%"),
  F(
    "general",
    "ui.reduceMotion",
    "减少动态效果",
    "Reduce motion",
    "bool",
    false,
    "简化窗口和面板的过渡动画",
    "Limit transitions between panels",
  ),
  F("model", "defaultProvider", "默认提供方", "Default provider", ["Studio", "Local"], "Studio"),
  F(
    "model",
    "defaultModel",
    "默认模型",
    "Default model",
    ["Sonnet 4.6", "GPT-5.4", "Lumen Local"],
    "Sonnet 4.6",
  ),
  F(
    "model",
    "defaultThinkingLevel",
    "思考级别",
    "Thinking level",
    ["off", "minimal", "low", "medium", "high", "xhigh", "max"],
    "medium",
  ),
  F("model", "enabledModels", "循环模型范围", "Model cycle scope", "json", []),
  F("model", "modelThinkingLevels", "逐模型思考", "Model overrides", "json", {}),
  F("sessions", "compaction.enabled", "自动压缩", "Auto compaction", "bool", true),
  F("sessions", "compaction", "压缩策略", "Compaction policy", "json", {}),
  F("sessions", "branchSummary", "分支摘要", "Branch summaries", "json", {}),
  F("sessions", "steeringMode", "插入消息模式", "Steering mode", ["one-at-a-time", "all"], "one-at-a-time"),
  F("sessions", "followUpMode", "追问模式", "Follow-up mode", ["one-at-a-time", "all"], "one-at-a-time"),
  F("sessions", "sessionDir", "会话存储目录", "Session directory", "text", "sessions/"),
  F(
    "tool",
    "defaultTools",
    "已配置工具",
    "Configured tools",
    "json",
    ["read", "edit", "write"],
    "会话活跃工具、空数组和强制禁用单独显示",
    "Active tools and forced shutdown are separate",
  ),
  F("tool", "hadis", "受控工具策略", "Controlled tool policy", "json", {}),
  F("tool", "hadis.disableAllTools", "强制禁用全部工具", "Disable all tools", "bool", false),
  F("tool", "codemode", "Codemode", "Codemode", "json", {}),
  F("display", "theme", "终端主题", "Terminal theme", ["light", "dark"], "dark"),
  F("display", "tuiMode", "终端启动布局", "Terminal startup layout", ["regular", "fullscreen"], "regular"),
  F("display", "terminal", "终端选项", "Terminal options", "json", {}),
  F("net", "retry", "重试设置", "Retry settings", "json", {}),
  F("net", "transport", "传输方式", "Transport", ["auto", "sse", "websocket"], "auto"),
  F("net", "cacheWarming", "缓存保温", "Cache warming", ["off", "streaming", "idle"], "off"),
  F(
    "net",
    "httpProxy",
    "HTTP 代理",
    "HTTP proxy",
    "locked",
    "—",
    "仅显示来源，不回显地址或凭据",
    "Source only. No addresses or secrets",
  ),
  F("resources", "packages", "包", "Packages", "json", []),
  F("resources", "skills", "技能", "Skills", "json", []),
  F("resources", "extensions", "扩展", "Extensions", "json", []),
  F("resources", "prompts", "提示模板", "Prompt templates", "json", []),
  F("resources", "themes", "主题路径", "Theme paths", "json", []),
  F(
    "resources",
    "sessionShareDestination",
    "分享目的地",
    "Share destination",
    ["auto", "radius", "gist"],
    "auto",
  ),
  F("keys", "ui.keybindings", "应用快捷键", "App shortcuts", "json", {
    palette: "Mod+K",
    send: "Enter",
    focusComposer: "Mod+Shift+L",
  }),
  F("mcp", "autoEnableCodemode", "自动启用 Codemode", "Auto-enable Codemode", "bool", true),
];
const bindings = {
  language: "ui.locale",
  theme: "ui.appearance",
  size: "ui.fontScale",
  motion: "ui.reduceMotion",
};
function mapGroup(source, k) {
  if (source === "models") return "model";
  if (source === "theme") return "display";
  if (source === "keybindings") return "keys";
  if (source === "mcp") return "mcp";
  if (source === "extra6" && /workspace|privacy|credentials/.test(k)) return "access";
  if (source.startsWith("extra")) return "advanced";
  const found = common.find((i) => k.split(/[.[]/)[0] === i.key);
  if (found) return found.g;
  if (/shell|codemode|tools|externalEditor/i.test(k)) return "tool";
  if (/http|retry|websocket|cache|transport/i.test(k)) return "net";
  if (/thinking|model|images/i.test(k)) return "model";
  if (/session|tree|compaction|summary/i.test(k)) return "sessions";
  if (/cursor|editor|markdown|tui|terminal|scroll|fullscreen|output|padding/i.test(k)) return "display";
  return "advanced";
}
const aliasText = {
  "CFG-1499": "Themes, instructions and resources",
  "CFG-1500": "Credentials and trust",
  "CFG-1501": "Environment & CLI",
  "CFG-1506": "User, parent & project instructions",
  "CFG-1516": "Initial message, @path, stdin, --",
  "CFG-1601": "Shared key mapping",
  "CFG-1602": "Built-in providers",
  "CFG-1603": "Other compatible providers",
  "CFG-1610": "Extensions & OAuth subscriptions",
  "CFG-1627": "Extension action ID",
};
const refKey = (f) => (en && aliasText[f.id] ? aliasText[f.id] : f.key);
const sourceName = (f) =>
  ({
    extra1: t("来源", "Sources"),
    extra4: t("资源文件", "Resource files"),
    extra5: "CLI",
    extra6: t("应用偏好", "Preferences"),
  })[f.source] || f.source;
const refs = catalog
  .concat([
    ["models", "providers.*.modelOverrides.*.id", "unsupported", null, "CFG-1624"],
    ["models", "providers.*.modelOverrides.*.api", "unsupported", null, "CFG-1625"],
    ["models", "providers.*.modelOverrides.*.baseUrl", "unsupported", null, "CFG-1626"],
    ["keybindings", "扩展注册 action ID", "reference", null, "CFG-1627"],
  ])
  .map(([source, key, type, choices, id, rule]) => ({
    source,
    key,
    type,
    choices,
    id,
    rule,
    g: mapGroup(source, key),
  }));
const defaults = Object.fromEntries(common.map((v) => [v.key, v.defaultValue]));
current = {
  user: {
    defaultModel: "Sonnet 4.6",
    "ui.locale": en ? "en" : "zh-CN",
    "ui.appearance": dark ? "dark" : "light",
  },
  project: {},
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const dirty = () => !same(draft, current[scope]);
const belongs = (k) => common.find((x) => x.key === k);
const restricted = (k) =>
  belongs(k)?.kind === "locked" ||
  (scope === "project" &&
    /^(ui\.|cacheWarming$|httpProxy$|defaultProjectTrust$|selfUpdateCommand$|deviceId$)/.test(k));
const effective = (k) => draft[k] ?? (scope === "project" ? current.user[k] : undefined) ?? defaults[k];
const display = (v) => (typeof v === "string" ? v : JSON.stringify(v));
const human = (v) =>
  ({
    system: t("跟随系统", "System"),
    light: t("浅色", "Light"),
    dark: t("深色", "Dark"),
    "zh-CN": "简体中文",
    en: "English",
    auto: t("自动", "Auto"),
    regular: t("常规", "Regular"),
    fullscreen: t("全屏", "Fullscreen"),
    off: t("关闭", "Off"),
  })[v] || v;
const sourceText = (k) =>
  Object.hasOwn(draft, k)
    ? t("本层设置", "Set here")
    : scope === "project" && Object.hasOwn(current.user, k)
      ? t("继承用户", "From user")
      : t("默认值", "Default");
const diffKeys = () =>
  [...new Set([...Object.keys(current[scope]), ...Object.keys(draft)])].filter(
    (k) => !same(current[scope][k], draft[k]),
  );
const match = (...s) => s.join(" ").toLowerCase().includes(filter.trim().toLowerCase());
function preference(f) {
  const k = f.key,
    v = effective(k),
    inactive = restricted(k),
    id = clean(k),
    name = clean(t(f.cn, f.english)),
    summary = t(f.desc, f.edesc);
  const control = inactive
    ? `<small>${t("只读", "Read only")}</small>`
    : Array.isArray(f.kind)
      ? `<select data-pref="${id}" aria-label="${name}">${f.kind.map((o) => `<option value="${o}" ${v === o ? "selected" : ""}>${human(o)}</option>`).join("")}</select>`
      : f.kind === "bool"
        ? `<button class="switch" role="switch" aria-label="${name}" aria-checked="${v}" data-act="toggle:${id}"></button>`
        : B("edit:" + id, clean(display(v)), "", "value", ic("next", 12));
  return `<div class="prefrow"><div class="ptext"><strong>${name}</strong>${summary ? `<small>${summary}</small>` : ""}<small class="origin">${sourceText(k)}${scope === "project" && k.startsWith("ui.") ? t(" · 仅用户", " · User only") : ""}${group === "general" && !filter ? "" : " · " + id}</small></div>
 <div class="setcontrol">${control}${I("details:" + id, "more", t("来源和继承", "Source & inheritance") + " · " + id)}</div></div>`;
}
function results() {
  const list = common.filter((f) => (filter ? match(f.key, f.cn, f.english, groupName(f.g)) : group === f.g));
  const indexed = refs.filter((f) =>
    filter
      ? match(
          f.key,
          f.source,
          refKey(f),
          sourceName(f),
          f.id,
          ...(branchIds[f.id] || []),
          groupName(f.g),
          ...groups.find((g) => g[0] === f.g).slice(2),
        )
      : f.g === group,
  );
  const jump = {
    general: [
      ["import", t("导入配置", "Import configuration"), "folder"],
      ["simulate", t("模拟外部修改", "Simulate conflict"), "refresh"],
    ],
    look: [
      ["general", t("界面主题、语言与文字", "Theme, language & text"), "sun"],
      ["display", t("终端主题", "Terminal theme"), "term"],
    ],
    model: [["model", t("模型连接与选择", "Connect or select models"), "plug"]],
    sessions: [
      ["tree", t("查看会话树", "View session tree"), "branch"],
      ["sharing", t("导出、分享与报告", "Export, share & report"), "files"],
    ],
    access: [
      ["permissions", t("管理工作区权限与审计", "Workspace permissions & audit"), "shield"],
      ["context", t("查看上下文来源", "Context sources"), "book"],
    ],
    tool: [
      ["mode", t("会话工具与权限", "Session tools & permissions"), "shield"],
      ["terminal", t("打开兼容终端", "Open compatibility terminal"), "term"],
    ],
    display: [["paletteEdit", t("终端色板与变量", "Terminal palette & variables"), "sun"]],
    keys: [["keyEdit", t("终端快捷键与冲突", "Terminal shortcuts & conflicts"), "key"]],
    net: [["model", t("连接诊断", "Connection diagnostics"), "plug"]],
    resources: [["extensions", t("扩展、技能与包管理", "Extensions, skills & packages"), "box"]],
    mcp: [["mcp", t("连接、工具与资源", "Connections, tools & resources"), "plug"]],
    advanced: [
      ["json", t("高级 JSON 编辑", "Advanced JSON editor"), "code"],
      ["automation", t("CLI 与环境变量引用", "CLI & environment references"), "term"],
      ["simulate", t("模拟外部修改", "Simulate conflict"), "refresh"],
      ["reload", t("重新加载", "Reload"), "refresh"],
    ],
  };
  const links = Object.entries(jump).flatMap(([g, items]) =>
    items.filter(([, label]) => (filter ? match(g, label, groupName(g)) : group === g)),
  );
  let html = H(
    filter
      ? t("搜索结果", "Results") + " · " + (list.length + indexed.length + links.length)
      : groupName(group),
    filter
      ? t("按名称、原生键或追踪编号匹配", "Matches names, native keys or trace IDs")
      : group === "general"
        ? t("管理工作台语言、界面和动态效果。", "Choose a language and adjust the interface.")
        : t(
            "可查看来源与生效范围。保存前可预览差异。",
            "Check sources and scope. Review changes before saving.",
          ),
  );
  if (group === "tool" && !filter)
    html += callout(
      t(
        "活跃工具  read、edit、write · 强制禁用策略独立于已配置列表。受控 Shell 已关闭。",
        "Active tools  read, edit, write. Forced shutdown is separate. Controlled Shell is off.",
      ),
    );
  if (list.length) html += '<div class="block">' + list.map(preference).join("") + "</div>";
  if (links.length)
    html += '<div class="block links">' + links.map(([a, s, i]) => go("jump:" + a, s, i)).join("") + "</div>";
  if (indexed.length)
    html += `<details class="advanced" ${filter ? "open" : ""}><summary>${t("字段与来源", "Fields & sources")} · ${indexed.length}</summary>
 ${indexed.map((f) => `<button class="reference" aria-label="${clean(refKey(f))} · ${f.id}" data-act="ref:${f.id}"><span>${clean(refKey(f))}</span><small>${clean(sourceName(f))} · ${f.id}</small>${ic("next", 13)}</button>`).join("")}</details>`;
  if (!list.length && !indexed.length && !links.length)
    html += callout(
      t("没有匹配的设置。试试“主题”或 defaultModel。", "No results. Try “theme” or defaultModel."),
      "search",
    );
  return html;
}
const titleScope = () => (scope === "user" ? t("用户", "User") : t("项目", "Project"));
function preferences() {
  const inner = `<div class="pane"><div class="top"><div class="truncate">${I("groups", "back", t("分类", "Categories"), "mobile") || ""}<div class="segment">${B("scope:user", t("用户", "User"), "", "" + (scope === "user" ? "on" : ""))}${B("scope:project", t("项目", "Project"), "", "" + (scope === "project" ? "on" : ""), "", previous === "start")}</div><small class="owner">${scope === "project" ? clean(workspace) : t("所有工作区", "All workspaces")}</small></div>
 <div class="actions">${B("json", "JSON", "code", "json")}${I("reload", "refresh", t("重新加载", "Reload"))}${I("exitSettings", "close", t("关闭设置", "Close settings"))}</div></div>
 <div class="prefscontent" id="results">${results()}</div>
 <footer class="saving"><small>${dirty() ? diffKeys().length + t(" 项未保存", " unsaved") : t("已保存", "Saved")}</small><div class="spacer"></div>${dirty() ? B("discard", t("放弃", "Discard")) : ""}${minor("diff", t("预览差异", "Review changes"))}${primary("save", t("保存", "Save"), "", !dirty())}</footer></div>`;
  return `<div class="settings ${nav ? "navshow" : ""}"><nav class="prefsnav">
 <div class="side-top">${lights()}${languages()}</div><h2>${t("Hadis 设置", "Hadis Settings")}</h2>
 <label class="searchbox">${ic("search", 16)}<input id="filter" value="${clean(filter)}" type="search" placeholder="${t("搜索设置", "Search settings")}" aria-label="${t("搜索设置", "Search settings")}"></label><button class="mobile filterjump" data-act="results" ${filter ? "" : "hidden"}>${t("查看搜索结果", "Show results")} ${ic("enter")}</button>
 <div class="scroll">${groups.map(([id, ico, c, e], i) => (i === 0 || i === 3 || i === 8 ? '<div class="eyebrow">' + [t("偏好", "Preferences"), t("工作台", "Workbench"), t("连接与资源", "Connections")][i === 0 ? 0 : i === 3 ? 1 : 2] + "</div>" : "") + B("group:" + id, t(c, e), ico, "prefbtn " + (id === group && !filter ? "active" : ""))).join("")}</div>
 <div class="dock">${row("exitSettings", t("返回工作台", "Back to workbench"), "back")}</div></nav>${inner}</div>`;
}
function changeScope(next) {
  scope = next;
  draft = structuredClone(current[scope]);
  conflict = false;
  filter = "";
  nav = false;
}
function prefOpen() {
  previous = page;
  page = "settings";
  panel = false;
  changeScope("user");
  group = "general";
  render();
}
function guard(fn) {
  if (page === "settings" && dirty()) {
    later = fn;
    show(
      "unsaved",
      t("还有未保存的设置", "Unsaved settings"),
      callout(t("切换前先保存，或放弃本次编辑。", "Save or discard your edits before leaving."), "warn") +
        footer(
          dismiss(t("继续编辑", "Keep editing")),
          minor("leave", t("放弃", "Discard")),
          primary("save", t("检查并保存", "Review & save")),
        ),
    );
  } else fn();
}
function change(k, v) {
  if (restricted(k)) return;
  if (v === undefined) delete draft[k];
  else draft[k] = v;
  refreshPrefs();
}
function differences() {
  const keys = diffKeys();
  show(
    "diff",
    t("预览设置差异", "Review settings"),
    `<p>${titleScope()} · ${scope === "project" ? clean(workspace) + "/.pi/" : "&lt;profile&gt;/"}settings.json</p>${keys.length ? keys.map((k) => `<div class="diffpref"><b>${clean(k)}</b><code class="del">− ${clean(display(current[scope][k]) ?? t("继承", "Inherited"))}</code><code class="ins">+ ${clean(display(draft[k]) ?? t("继承", "Inherited"))}</code></div>`).join("") : callout(t("没有待保存的修改", "No changes to save"), "check")}
 ${callout(t("仅更改当前层的模拟配置，保留未知字段。新会话读取模型偏好。", "Only this mock scope changes. Unknown keys remain. Model preferences apply to new chats."))}
 ${footer(dismiss(t("返回", "Back")), primary("commit", t("保存此层设置", "Save this scope"), "", !keys.length))}`,
  );
}
function conflictBox() {
  show(
    "conflict",
    t("配置已在外部更改", "Settings changed elsewhere"),
    `<p>${t("当前草稿尚未覆盖磁盘版本。请选择要继续编辑的版本。", "The draft has not overwritten the newer version. Choose how to continue.")}</p><div class="diffpref"><b>defaultModel</b><code class="del">${t("外部", "External")} · Lumen Local</code><code class="ins">${t("草稿", "Draft")} · ${clean(effective("defaultModel"))}</code></div>${footer(dismiss(t("返回", "Back")), minor("takeDisk", t("采用外部", "Use external")), primary("keepMine", t("保留草稿", "Keep draft")))}`,
  );
}
function savePrefs() {
  if (conflict) return conflictBox();
  current[scope] = structuredClone(draft);
  const ui = { ...defaults, ...current.user };
  en = ui["ui.locale"] === "en";
  dark =
    ui["ui.appearance"] === "dark" ||
    (ui["ui.appearance"] === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  scale = parseInt(ui["ui.fontScale"], 10) / 100;
  reduced = ui["ui.reduceMotion"];
  end();
  render();
  note(t("模拟设置已保存", "Mock settings saved"));
  if (later) {
    const fn = later;
    later = null;
    fn();
  }
}
function editField(k) {
  editing = k;
  const f = belongs(k);
  show(
    "field",
    t(f.cn, f.english),
    `<small>${clean(k)} · ${titleScope()}</small><textarea id="value" spellcheck="false" aria-label="JSON" autofocus>${clean(JSON.stringify(effective(k), null, 2))}</textarea><p class="validation" role="alert"></p>${footer(dismiss(), primary("apply", t("更新草稿", "Update draft")))}`,
  );
}
function jsonEdit() {
  editing = null;
  show(
    "json",
    t("高级 JSON 编辑", "Advanced JSON"),
    `<p>${t("只编辑本层模拟数据，不要输入凭据。", "Edit mock values in this scope only. Do not enter credentials.")}</p><textarea id="value" class="jsonedit" aria-label="JSON" spellcheck="false">${clean(JSON.stringify(draft, null, 2))}</textarea><p class="validation" role="alert"></p>${footer(dismiss(), primary("apply", t("更新草稿", "Update draft")))}`,
  );
}
function applyJSON() {
  try {
    const v = JSON.parse($("#value").value);
    if (!editing && (!v || Array.isArray(v) || typeof v !== "object")) throw Error();
    const next = editing ? { ...draft, [editing]: v } : v;
    for (const k of new Set([...Object.keys(draft), ...Object.keys(next)])) {
      if (same(next[k], draft[k])) continue;
      const f = belongs(k);
      if (restricted(k) || /token|password|secret|apikey|\.env/i.test(k)) throw Error();
      if (!(k in next)) continue;
      if (
        f &&
        (Array.isArray(f.kind)
          ? !f.kind.includes(next[k])
          : typeof defaults[k] !== typeof next[k] ||
            Array.isArray(defaults[k]) !== Array.isArray(next[k]) ||
            next[k] === null)
      )
        throw Error();
    }
    draft = next;
    end();
    refreshPrefs();
  } catch {
    $(".validation").textContent = t(
      "请检查 JSON、字段类型、敏感值和当前层权限。",
      "Check JSON, field types, secrets and scope restrictions.",
    );
  }
}
function refreshPrefs() {
  const y = $("#results")?.scrollTop || 0;
  const id = document.activeElement?.dataset.pref;
  const a = document.activeElement?.dataset.act;
  render();
  $("#results").scrollTop = y;
  if (id) $('[data-pref="' + id + '"]')?.focus({ preventScroll: true });
  if (a) $('[data-act="' + a + '"]')?.focus({ preventScroll: true });
}

const assets = ["Welcome.tsx", "App.tsx", "theme.css", "README.md"];
function contents(file) {
  if (Object.hasOwn(fileChanges, file)) return fileChanges[file];
  if (Object.hasOwn(savedFile, file)) return savedFile[file];
  return file === "Welcome.tsx"
    ? `import { OpenFolderButton } from './actions'

export function Welcome() {
  return (
    <section className="welcome">
      <h1>${tool === "ok" ? t("欢迎使用 Luma", "Welcome to Luma") : t("请选择工作区。", "Please select a workspace.")}</h1>
${tool === "ok" ? "      <OpenFolderButton />\n" : ""}    </section>
  )
}`
    : file === "App.tsx"
      ? "import { Welcome } from './Welcome'\n\nexport default function App() {\n  return <Welcome />\n}"
      : file === "theme.css"
        ? ":root {\n  --accent: #176552;\n  --space: 8px;\n}"
        : "# Luma Studio\n\nA workspace for small ideas.";
}
function consoleView() {
  return `<div class="console"><div class="filehead">${ic("term")}<b>zsh</b><span>· ${t("模拟终端", "Mock terminal")}</span><div class="spacer"></div>
 ${I("clear", "refresh", t("清屏", "Clear"))}${I("stopTerm", "stop", t("中断", "Interrupt"))}${I("closeTerm", "close", t("关闭终端", "Close terminal"))}</div>
 <pre id="out">${
   terminalOutput.length
     ? terminalOutput.map(clean).join("\n")
     : `<b>➜</b>  luma-studio  git status --short
 M src/Welcome.tsx
<b>➜</b>  luma-studio  npm run check
<b>✓</b>  12 checks passed · 0 errors`
 }</pre>
 <label class="cmd">➜ <input aria-label="${t("模拟命令", "Simulated command")}" id="cmd" placeholder="${t("输入 ls 或 pwd，回车模拟", "Type ls or pwd, then press Enter")}"></label></div>`;
}
function colorize() {
  const el = $("#editor");
  if (!el) return;
  $("#syntax").innerHTML =
    clean(el.value).replace(
      /(^\s*#[^\n]*|'[^'\n]*'|&quot;[^\n]*?&quot;|\b(?:import|from|export|function|return|const|default)\b|\b[A-Z]\w+\b|&lt;\/?\w+)/gm,
      (match) => {
        const cl =
          match[0] === "'" || match.startsWith("&quot;")
            ? "string"
            : /^[A-Z]|^&lt;/.test(match)
              ? "component"
              : "word";
        return '<span class="' + cl + '">' + match + "</span>";
      },
    ) + "\n";
  $("#numbers").textContent = el.value
    .split("\n")
    .map((_, i) => i + 1)
    .join("\n");
  syncScroll();
}
function syncScroll() {
  const el = $("#editor");
  $("#syntax").style.transform = "translate(" + -el.scrollLeft + "px," + -el.scrollTop + "px)";
  $("#numbers").style.transform = "translateY(" + -el.scrollTop + "px)";
}
function files() {
  return `<div class="explorer"><nav class="tree"><div class="eyebrow">${clean(workspace)}</div>${row("browse", "src", "folder")}
 ${assets.map((f) => B("file:" + f, f, f.includes("tsx") ? "code" : "file", "row " + (selectedFile === f ? "active" : ""))).join("")}</nav>
 <div class="editor"><div class="filehead">${ic("code")}<strong>${selectedFile}</strong><small id="star">${selectedFile in fileChanges ? "●" : ""}</small><div class="spacer"></div>${I("toggleTerm", "term", t("切换终端", "Toggle terminal"))}${B("reviewFile", t("预览修改", "Review changes"), "", "soft")}</div>
 <div class="codewrap"><pre aria-hidden="true" id="numbers"></pre><pre aria-hidden="true" id="syntax"></pre><textarea id="editor" autocorrect="off" autocapitalize="none" spellcheck="false" aria-label="${t("编辑文件", "Edit file")}" wrap="off">${clean(contents(selectedFile))}</textarea></div>
 ${terminalOpen ? consoleView() : B("toggleTerm", t("显示模拟终端", "Show mock terminal"), "term", "row")}</div></div>`;
}
const resources = () => [
  [
    t("扩展", "Extensions"),
    "Layout Inspector",
    t("检查界面断点与间距", "Inspect spacing and breakpoints"),
    "1.4.0",
    "tools",
  ],
  [t("技能", "Skills"), "Code Review", t("检查本次变更", "Review pending changes"), "2.1.0", "spark"],
  [
    t("提示模板", "Templates"),
    "Release notes",
    t("从提交整理发布摘要", "Prepare a release summary"),
    "1.0.0",
    "book",
  ],
  [t("包", "Packages"), "@luma/docs", t("文档辅助工具", "Documentation helpers"), "0.9.2", "box"],
  [t("主题", "Themes"), "Pine Night", t("适用于兼容终端", "For compatibility terminals"), "1.2.0", "moon"],
];
let resourceTab = -1,
  installed = [true, true, true, false, true],
  enabled = [true, true, false, false, false],
  serverOn = [true, false],
  serverNames = ["Design Library", "Workspace Index"],
  exposure = ["deferred", "direct"];
function card(i, s, d, right) {
  return `<div class="group-row"><div class="cardname"><span class="applet">${ic(i, 20)}</span><div><b>${clean(s)}</b><small>${clean(d)}</small></div></div>${right}</div>`;
}
function extensions() {
  return `<div class="sectionTitle"><h2>${t("扩展与资源", "Extensions & resources")}</h2>${primary("addResource", t("添加来源", "Add source"), "plus")}</div>
 <div class="tabs">${[t("全部", "All"), ...resources().map((r) => r[0])].map((s, i) => B("category:" + (i - 1), s, "", resourceTab === i - 1 ? "on" : "")).join("")}</div>
 <div class="block">${resources()
   .map(([kind, name, text, ver, icon], i) =>
     resourceTab === -1 || resourceTab === i
       ? card(
           icon,
           name,
           kind + " · " + ver + " · " + text,
           B(
             "resource:" + i,
             enabled[i]
               ? t("已启用", "Enabled")
               : installed[i]
                 ? t("待激活", "Inactive")
                 : t("预览", "Review"),
             "",
             "soft",
             ic("next", 14),
           ),
         )
       : "",
   )
   .join("")}</div>
 ${callout(t("下载和激活分开确认。项目来源变更后，需要重新审批。", "Download and activation are separate. Review changed project sources again."))}
 ${minor("reloadResources", t("重新加载资源", "Reload resources"))}`;
}
function resource(i) {
  selectedResource = i;
  const [kind, name, txt, ver, icon] = resources()[i];
  show(
    "resource",
    name,
    `<p>${txt}</p>${card(icon, kind, ver + " · " + (i === 3 ? "npm" : "./.pi/") + " · " + workspace, "")}
 ${callout(i === 0 || i === 3 ? t("兼容模式 · 本机账户权限。激活后可能执行代码，访问文件、网络与子进程。", "Compatibility mode · Local account permissions. Activation may run code and access files, network and subprocesses.") : t("复核当前版本。使用时会读取已批准的资源内容。", "Check this revision. Only approved resources can be read."))}
 ${footer(dismiss(), primary("resourceAction", !installed[i] ? t("下载到暂存区", "Download to staging") : enabled[i] ? t("停用", "Disable") : t("批准激活", "Approve activation")))}`,
  );
}
function mcp() {
  return `<div class="sectionTitle"><h2>${t("MCP 服务器", "MCP servers")}</h2>${primary("addServer", t("添加服务器", "Add server"), "plus")}</div>
 <div class="block">${serverNames.map((v, i) => card("plug", v, (i ? "stdio" : "Streamable HTTP") + " · " + (serverOn[i] ? t("已连接 · 3 个工具", "Connected · 3 tools") : t("已断开", "Offline")), minor("server:" + i, t("管理", "Manage")))).join("")}</div>
 ${H(t("工具与资源", "Tools & resources"), t("仅展示已连接且获准的工具。", "Only connected and approved tools appear here."))}
 <div class="block links">${serverOn.map((on, i) => (!on || exposure[i] === "hidden" ? "" : (i ? ["search_files", "get_symbols", "open_reference"] : ["find_component", "read_tokens", "list_icons"]).map((k) => row("toolInfo:" + k, k, "code", `<small>${exposure[i]}</small>`)).join(""))).join("") || callout(t("没有可用工具", "No tools available"))}</div>`;
}
function server(i) {
  selectedServer = i;
  show(
    "server",
    clean(serverNames[i]),
    `<p>${i ? "stdio · @luma/workspace" : "HTTP · https://studio.invalid/mcp"}</p>
 <label class="field">${t("工具暴露方式", "Tool exposure")}<select id="exposure">${opts(["codemode", "deferred", "direct", "hidden"], exposure[i])}</select></label>
 ${callout(t("仅此模拟项目。连接前复核服务、命令、网络及权限。凭据不显示。", "Mock project only. Review the server, command and network permissions. Secrets stay hidden."))}
 ${row("auth", status.auth ? t("退出模拟授权", "Sign out") : t("模拟 OAuth 授权", "Simulate OAuth"), "key")}
 ${row("diagnostic", t("连接诊断", "Diagnostics"), "sliders")}
 ${footer(minor("setExposure", t("保存设置", "Save settings")), primary("connection", serverOn[i] ? t("断开", "Disconnect") : t("批准连接", "Approve connection")))}`,
  );
}
function special() {
  if (page === "extensions") return extensions();
  if (page === "mcp") return mcp();
  if (page === "permissions")
    return (
      H(t("权限与记录", "Permissions & audit"), clean(workspace)) +
      '<div class="block">' +
      [
        t("披露工作区指令", "Workspace instructions"),
        t("读取文件", "Read files"),
        t("项目资源", "Project resources"),
      ]
        .map((v, i) =>
          card(
            "shield",
            v,
            i === 0 ? "AGENTS.md · .pi/APPEND_SYSTEM.md" : workspace,
            minor("rule:" + i, status["rule" + i] ? t("批准", "Allow") : t("撤销", "Revoke")),
          ),
        )
        .join("") +
      "</div>" +
      callout(
        t("受控 Shell 已关闭。每次写入都需确认。", "Controlled Shell is off. Each write requires review."),
      ) +
      go("audit", t("查看审计记录", "View audit trail"), "clock")
    );
  if (page === "automation")
    return (
      H(
        t("高级运行", "Automation"),
        t(
          "兼容模式 · 本机账户权限。此处仅预览，不运行命令。",
          "Compatibility mode · Local account permissions. Preview only.",
        ),
      ) +
      '<div class="tabs">' +
      ["Print", "JSON", "RPC", "TUI"]
        .map((s) => B("runMode:" + s, s, "", runMode === s ? "on" : ""))
        .join("") +
      "</div>" +
      txt(t("工作目录", "Working directory"), "cwd", workspace) +
      txt(t("输入消息", "Message"), "stdin", t("检查欢迎页", "Review welcome page")) +
      `<pre>pi ${runMode === "TUI" ? "--tui-mode regular" : "--mode " + (runMode === "Print" ? "text" : runMode.toLowerCase())} --no-mcp</pre>` +
      footer(
        minor("cli", t("管理命令", "CLI commands")),
        primary("previewRun", t("预览运行", "Preview run"), "play"),
      )
    );
  return "";
}
function render() {
  document.documentElement.lang = en ? "en" : "zh-CN";
  document.documentElement.className = (dark ? "dark " : "") + (reduced ? "reduced" : "");
  document.documentElement.style.fontSize = 14 * scale + "px";
  if (first()) {
    root.innerHTML = start();
    return;
  }
  if (page === "settings") {
    root.innerHTML = preferences();
    return;
  }
  root.innerHTML = `<div class="frame ${hidden ? "fold" : ""}">${aside()}<main>${head()}${page === "chat" ? chat() : page === "files" ? files() : page === "terminal" ? `<div class="termwrap">${callout(t("模拟终端 · 不执行本机命令。兼容模式使用本机账户权限。", "Mock terminal · No commands execute. Compatibility mode uses local account permissions."))}${consoleView()}</div>` : `<div class="work"><div class="slab">${special()}</div></div>`}</main></div>`;
  if ($("#feed") && follow && lines.length) $("#feed").scrollTop = $("#feed").scrollHeight;
  if ($("#out")) $("#out").scrollTop = $("#out").scrollHeight;
  colorize();
  if (panel) $("main").inert = true;
}
function switchPage(to) {
  end();
  panel = false;
  page = to;
  render();
}
function info(title, detail) {
  show("info", title, callout(detail, "book") + footer(dismiss(t("返回", "Back"))));
}
function connect(failed = false) {
  show(
    "connect",
    t("连接模型", "Connect a model"),
    `<p>${t("选择一个模拟服务。无需账户或密钥。", "Choose a simulated provider. No account or key needed.")}</p>
 <div class="block">${card("spark", "Studio", t("示例服务 · 2 个模型", "Sample provider · 2 models"), B("selectCloud", t("选择", "Choose"), "", "soft"))}${card("monitor", "Lumen Local", t("本地模型 · 仅演示", "Local model · Demo"), minor("selectLocal", t("选择", "Choose")))}</div>
 ${failed ? '<p role="alert" class="validation">' + t("模拟连接失败。草稿已保留，请重试。", "Connection failed. Your draft is safe. Retry.") + "</p>" : ""}
 ${callout(t("原型不发出请求，也不会读取凭据。", "The prototype sends no requests and reads no credentials."))}
 ${footer(B("fail", t("演示失败", "Try failure")), primary("selectCloud", t("连接示例模型", "Connect demo model")))}`,
  );
}
function modelSelect() {
  if (!connected) return connect();
  show(
    "model",
    t("选择模型", "Select model"),
    `<div class="eyebrow">${t("当前会话", "Current chat")}</div>${["Sonnet 4.6", "GPT-5.4", "Lumen Local"].map((s) => B("pickModel:" + s, s, "spark", "row " + (s === model ? "active" : ""), s === model ? ic("check") : "")).join("")}
 <div class="eyebrow">${t("管理", "Manage")}</div>${go("connect", t("添加连接", "Add connection"), "plus")}${row("disconnect", t("断开模拟连接", "Disconnect demo"), "plug")}`,
  );
}
function startRun() {
  const v = userText[key()]?.trim();
  if (!connected || progress || !v) return;
  lines.push({ user: v });
  stopped = "";
  userText[key()] = "";
  attach = "";
  follow = true;
  const copy = t(
    "已检查示例工作区。欢迎页只需要调整标题和入口，其他文件保持原样。",
    "I reviewed the sample workspace. Only the welcome heading and folder action need attention.",
  );
  progress = t("正在读取 src/Welcome.tsx…", "Reading src/Welcome.tsx…");
  render();
  let step = -10;
  timer = setInterval(() => {
    step++;
    if (step < 1) return;
    const text = copy.slice(0, step * 2);
    if (text === copy) {
      clearInterval(timer);
      lines.push({ answer: copy });
      progress = "";
    } else progress = clean(text);
    if ($("#feed")) {
      let f = $("#feed"),
        pos = f.scrollTop,
        typing = $("#draft") === document.activeElement;
      if (progress && $(".stream")) $(".stream").textContent = text;
      else render();
      f = $("#feed");
      f.scrollTop = follow ? f.scrollHeight : pos;
      if (typing) $("#draft")?.focus({ preventScroll: true });
    }
  }, 55);
}
function stopRun() {
  clearInterval(timer);
  progress = "";
  stopped = lines.at(-1)?.user || "";
  userText[key()] = stopped;
  render();
}
const historyState = {};
function jumpSession(i, w = workspace) {
  if (progress) stopRun();
  historyState[key()] = { lines, stopped, attach, moreHistory };
  workspace = w;
  session = i;
  const d = historyState[key()] || {};
  lines = d.lines || [];
  stopped = d.stopped || "";
  attach = d.attach || "";
  moreHistory = d.moreHistory || false;
  follow = true;
  switchPage("chat");
}
function mainmenu() {
  show(
    "more",
    t("更多选项", "More options"),
    go("guide", t("原型场景与设计对照", "Scenes & design comparison"), "tools") +
      go("settings", t("设置", "Settings"), "gear") +
      go("context", t("上下文来源", "Context sources"), "book") +
      go("sharing", t("分享与报告", "Share & report"), "files") +
      row("language", en ? "简体中文" : "English", "globe") +
      row("theme", dark ? t("浅色主题", "Light theme") : t("深色主题", "Dark theme"), dark ? "sun" : "moon"),
  );
}
function sceneMenu() {
  show(
    "guide",
    t("原型场景 · A 1.0", "Prototype scenes · A 1.0"),
    `<p>${t("全部使用模拟数据。切换场景将重置当前体验。", "Synthetic data. Jumping to a scene resets this demo.")}</p>${[["start", t("首次启动", "First launch")], ["offline", t("模型未连接", "Offline")], ["chat", t("对话与审批", "Chat & review")], ["settings", t("设置中心", "Settings")], ...tools()].map(([k, s]) => go("scene:" + k, s, "spark")).join("")}<a class="textlink" href="review.html">${t("返回两套设计方向", "Compare both designs")}</a>`,
  );
}

function perform(action) {
  const [a, x] = action.split(":");
  if (a === "dismiss") {
    later = null;
    end();
    return;
  }
  if (a === "scene") {
    location.href =
      "index.html?scene=" + x + "&theme=" + (dark ? "dark" : "light") + "&lang=" + (en ? "en" : "zh-CN");
    return;
  }
  if (a === "guide") return sceneMenu();
  if (a === "language" || a === "theme") {
    if (page === "settings" && dirty()) return guard(() => perform(a));
    const attr = a === "theme" ? bindings.theme : bindings.language;
    if (a === "theme") dark = !dark;
    else en = !en;
    const val = a === "theme" ? (dark ? "dark" : "light") : en ? "en" : "zh-CN";
    current.user[attr] = val;
    if (page === "settings" && scope === "user") draft[attr] = val;
    end();
    render();
    return;
  }
  if (a === "side") {
    if (narrow()) panel = !panel;
    else hidden = !hidden;
    render();
    if (panel) $('[data-act="workspace"]').focus();
    return;
  }
  if (a === "workspace")
    return show(
      "workspace",
      t("打开工作区", "Open workspace"),
      `<p>${t("选择示例目录。不会访问本机文件。", "Choose a sample folder. No real files are accessed.")}</p>${go("open:Luma Studio", "Luma Studio", "folder")}${go("open:Field Notes", "Field Notes", "folder")}${go("relocate", "Orbit · " + t("重新定位", "Locate"), "warn")}${footer(dismiss())}`,
    );
  if (a === "relocate")
    return show(
      "relocate",
      t("找不到原目录", "Folder unavailable"),
      callout(
        t(
          "Orbit 已移动。选择替代目录后需要重新检查权限。",
          "Orbit has moved. Review permissions again for the new location.",
        ),
        "warn",
      ) + footer(dismiss(), primary("open:Orbit", t("使用示例新位置", "Use demo location"))),
    );
  if (a === "open") {
    if (x !== workspace || first()) {
      tool = "review";
      draft = {};
      fileChanges = {};
      savedFile = {};
      connected = false;
      status = {};
      terminalOutput = [];
      terminalOpen = false;
    }
    jumpSession(-1, x);
    return;
  }
  if (a === "import")
    return show(
      "import",
      t("导入配置", "Import configuration"),
      callout(
        t(
          "仅预览示例目录中的 settings.json。跳过凭据，扩展需另行批准。",
          "Preview sample settings.json only. Credentials are excluded. Extensions require separate review.",
        ),
      ) +
        "<pre>defaultModel   →   Sonnet 4.6\ntransport      →   auto</pre>" +
        footer(dismiss(), primary("imported", t("确认预览", "Confirm preview"))),
    );
  if (a === "imported") {
    end();
    note(t("已完成模拟导入预览", "Import preview complete"));
    return;
  }
  if (a === "new") {
    jumpSession(-1);
    $("#draft")?.focus();
    return;
  }
  if (a === "history") return jumpSession(+x);
  if (a === "search") {
    return show(
      "search",
      t("搜索会话与命令", "Search chats and commands"),
      `<label class="searchbox">${ic("search")}<input autofocus type="search" id="search" aria-label="${t("搜索", "Search")}" placeholder="${t("输入会话名或命令…", "Search…")}"></label><div id="hits">${row("new", t("新对话", "New chat"), "edit")}${row("settings", t("设置", "Settings"), "gear")}${tools()
        .map(([k, s, i]) => row(k, s, i))
        .join("")}${historyNames()
        .map((s, i) => row("history:" + i, s, "chat"))
        .join("")}</div>`,
    );
  }
  if (a === "more") return mainmenu();
  if (a === "tools")
    return show(
      "tools",
      t("工作区工具", "Workspace tools"),
      tools()
        .map(([k, s, i]) => go(k, s, i))
        .join("") +
        go("sharing", t("分享与报告", "Share & report"), "files") +
        go("settings", t("设置", "Settings"), "gear"),
    );
  if (a === "session")
    return show(
      "session",
      sessionName(),
      go("tree", t("会话树与分支", "Tree & branches"), "branch") +
        go("context", t("查看上下文", "View context"), "book") +
        go("sharing", t("导出与分享", "Export & share"), "files") +
        row("search", t("查找其他会话", "Find a chat"), "search"),
    );
  if (a === "tree")
    return show(
      "tree",
      t("会话树", "Conversation tree"),
      historyNames()
        .slice(0, 4)
        .map((s, i) => row("history:" + i, (i ? "└  " : "") + s, "branch"))
        .join("") + footer(dismiss()),
    );
  if (a === "context")
    return info(
      t("上下文来源", "Context sources"),
      t(
        "Hadis 助手身份 · 宿主只读\n工作区指令 · AGENTS.md\n追加说明 · .pi/APPEND_SYSTEM.md\n仅为示例，不代表模型实际收到请求。",
        "Hadis identity · Read only\nAGENTS.md · Workspace\n.pi/APPEND_SYSTEM.md · Appendix\nMock data only. No request has been sent.",
      ),
    );
  if (a === "sharing")
    return show(
      "sharing",
      t("分享与问题报告", "Share & report"),
      callout(
        t("模拟预览中不含密钥。不会上传或写入。", "Redacted preview. Nothing is uploaded or written."),
      ) +
        ["JSONL", "HTML", "Radius", "GitHub Gist", t("问题报告 ZIP", "Issue report ZIP")]
          .map((s) => go("sharePreview:" + s, s, "file"))
          .join(""),
    );
  if (a === "sharePreview")
    return info(
      x,
      t(
        "仅示例预览。真实操作需复核内容、分支及接收者，变化后重新批准。",
        "Preview only. Content, branch and recipient changes require fresh approval.",
      ),
    );
  if (a === "settings") {
    end();
    prefOpen();
    return;
  }
  if (a === "exitSettings") return guard(() => switchPage(previous));
  if (a === "groups") {
    nav = true;
    render();
    $("#filter")?.focus();
    return;
  }
  if (a === "results") {
    nav = false;
    render();
    return;
  }
  if (a === "scope") {
    if (x !== scope)
      guard(() => {
        end();
        changeScope(x);
        render();
      });
    return;
  }
  if (a === "group") {
    group = x;
    nav = false;
    filter = "";
    render();
    return;
  }
  if (a === "jump") {
    if (groups.some((g) => g[0] === x) && !["model", "mcp"].includes(x)) return perform("group:" + x);
    if (tools().some((r) => r[0] === x) || x === "tree") return guard(() => perform(x));
    return perform(x);
  }
  if (a === "details") {
    const f = belongs(x);
    show(
      "details",
      t(f.cn, f.english),
      `<p>${clean(x)}</p><pre>${sourceText(x)}\n${clean(display(effective(x)))}</pre>${callout(restricted(x) ? t("此层只读。请检查用户作用域与受控来源。", "Read only. Check the user scope and source.") : t("继承将移除本层显式值。模型默认值在新会话应用。", "Inherit removes the override. Model defaults apply to new chats."))}
   ${footer(dismiss(t("返回", "Back")), primary("inherit:" + x, t("使用继承值", "Use inherited value"), "", restricted(x) || !Object.hasOwn(draft, x)))}`,
    );
    return;
  }
  if (a === "ref") {
    const o = refs.find((r) => r.id === x),
      f = belongs(o.key);
    return show(
      "ref",
      o.id,
      `<p>${groupName(o.g)}</p><pre>${clean(refKey(o))}\n${clean(sourceName(o))} · ${clean(o.type)}\n${[o.id, ...(branchIds[o.id] || [])].join(" · ")}</pre>${o.type === "unsupported" ? callout(t("仅限模型声明，不能作为覆盖值。", "Model declaration only. Overrides unsupported."), "warn") : ""}
  ${callout(t("这是原生字段的定位与来源示意。敏感值、原生文件和受限来源保持只读，不能从原型授权。", "Field location and source only. Native data, secrets and restricted sources are read only. No permission can be granted."))}
  ${footer(dismiss(t("返回", "Back")), f ? primary("details:" + o.key, t("查看设置", "Show preference")) : minor("locate:" + x, t("查看所属页面", "Locate page")))}`,
    );
  }
  if (a === "locate") {
    const o = refs.find((r) => r.id === x);
    end();
    if (o.source === "extra5") return guard(() => perform("automation"));
    return perform("group:" + o.g);
  }
  if (a === "inherit") {
    end();
    change(x, undefined);
    return;
  }
  if (a === "toggle") return change(x, !effective(x));
  if (a === "edit") return editField(x);
  if (a === "json") return jsonEdit();
  if (a === "apply") return applyJSON();
  if (a === "diff" || a === "save") return differences();
  if (a === "simulate") {
    if (!dirty()) draft.defaultModel = "GPT-5.4";
    conflict = true;
    refreshPrefs();
    return conflictBox();
  }
  if (a === "takeDisk" || a === "keepMine") {
    current[scope].defaultModel = "Lumen Local";
    if (a === "takeDisk") draft.defaultModel = "Lumen Local";
    conflict = false;
    end();
    refreshPrefs();
    note(t("已更新草稿，请检查差异", "Draft updated. Review the changes."));
    return;
  }
  if (a === "commit") return savePrefs();
  if (a === "discard")
    return show(
      "discard",
      t("放弃未保存的修改？", "Discard unsaved changes?"),
      footer(dismiss(), primary("leave", t("放弃", "Discard"))),
    );
  if (a === "leave") {
    draft = structuredClone(current[scope]);
    conflict = false;
    end();
    const cb = later;
    later = null;
    if (cb) cb();
    else render();
    return;
  }
  if (a === "reload")
    return guard(() => {
      changeScope(scope);
      render();
      note(t("已重新读取模拟配置", "Mock settings reloaded"));
    });
  if (a === "paletteEdit")
    return show(
      "paletteEditor",
      t("终端色板与变量", "Terminal palette & variables"),
      `<p>${t("示例配色 · 不改变工作台主题", "Sample colors · Independent of the workbench theme")}</p>
 <pre class="sample"><b>❯</b> git status\n<span>+ src/Welcome.tsx</span>\n<i>− old-title</i></pre>
 ${["accent", "success", "error"].map((v, i) => `<label class="swatch">colors.${v}<input type="color" data-swatch="${i}" value="${["#95baff", "#98dfbe", "#ffa399"][i]}"></label>`).join("")}
 ${footer(dismiss(t("关闭预览", "Close preview")), minor("findColors", t("浏览所有颜色", "All colors")))}`,
    );
  if (a === "findColors" || a === "findKeys") {
    end();
    filter = a === "findKeys" ? "keybindings" : "colors.";
    nav = false;
    render();
    return;
  }
  if (a === "keyEdit")
    return show(
      "recorder",
      t("终端快捷键", "Terminal shortcuts"),
      `<p>${t("模拟录制 · 终端内的按键独立于应用快捷键。", "Mock recording · Terminal bindings are separate from app shortcuts.")}</p><pre>tui.editor.cursorUp   ↑\ntui.editor.cursorDown ↓</pre>
 <label class="field">${t("为向上移动光标试按一个键", "Try a key for cursor up")}<input id="record" readonly autofocus placeholder="${t("按 ↓ 演示冲突", "Try ↓ for a conflict")}"></label>
 <p class="validation" aria-live="polite"></p>${footer(dismiss(t("返回", "Back")), minor("findKeys", t("全部终端动作", "All terminal actions")))}`,
    );
  if (a === "model") return modelSelect();
  if (a === "connect" || a === "fail") return connect(a === "fail");
  if (a === "selectCloud" || a === "selectLocal" || a === "pickModel" || a === "disconnect") {
    connected = a !== "disconnect";
    model = x || (a === "selectLocal" ? "Lumen Local" : "Sonnet 4.6");
    end();
    render();
    note(connected ? t("已连接模拟模型", "Demo connected") : t("已断开连接", "Disconnected"));
    return;
  }
  if (a === "send") return startRun();
  if (a === "stop") return stopRun();
  if (a === "older") {
    moreHistory = true;
    follow = false;
    render();
    return;
  }
  if (a === "read")
    return show(
      "read",
      "src/Welcome.tsx",
      callout(t("仅查看示例内容", "Sample content"), "file") +
        "<pre>" +
        clean(contents("Welcome.tsx")) +
        "</pre>" +
        footer(
          dismiss(t("返回", "Back")),
          minor("expire", t("模拟目标变更", "Simulate stale target")),
          primary("files", t("在编辑器查看", "View in editor")),
        ),
    );
  if (a === "mode")
    return show(
      "mode",
      t("受控编辑", "Controlled edit"),
      callout(
        t(
          "仅限当前工作区。写入逐次审批，受控 Shell 未通过隔离自检，保持关闭。",
          "Workspace only. Review each write. Controlled Shell is unavailable without verified isolation.",
        ),
      ) +
        go("permissions", t("权限管理", "Manage permissions"), "shield") +
        go("compat", t("兼容模式 · 本机账户权限", "Compatibility mode · Local account permissions"), "term"),
    );
  if (a === "compat")
    return show(
      "compat",
      t("兼容模式 · 本机账户权限", "Compatibility mode · Local account permissions"),
      callout(
        t(
          "真实终端可访问本机文件、执行命令并联网。本预览仅演示风险提示。",
          "A real terminal can access files, run commands and connect to the network. Simulation only.",
        ),
        "warn",
      ) +
        "<pre>pi --tui-mode " +
        layout +
        " · " +
        clean(workspace) +
        "</pre>" +
        footer(dismiss(), primary("terminal", t("查看模拟终端", "View mock terminal"))),
    );
  if (a === "attach" || a === "browse")
    return show(
      "attach",
      t("示例文件", "Sample files"),
      assets.map((f) => row((a === "browse" ? "file:" : "attachFile:") + f, f, "file")).join(""),
    );
  if (a === "attachFile" || a === "removeFile") {
    attach = x || "";
    end();
    render();
    $("#draft").focus();
    return;
  }
  if (["approve", "deny", "again", "expire"].includes(a)) {
    if ((a === "approve" || a === "deny") && tool !== "review") return;
    end();
    tool = a === "approve" ? "ok" : a === "deny" ? "deny" : a === "expire" ? "expired" : "review";
    render();
    $(".review")?.scrollIntoView({ block: "nearest" });
    $(".decision button")?.focus({ preventScroll: true });
    return;
  }
  if (["chat", "files", "extensions", "automation", "mcp", "permissions", "terminal"].includes(a)) {
    if (a === "files") terminalOpen = true;
    if (a === "terminal") terminalOpen = true;
    if (page === "settings" && dirty()) return guard(() => switchPage(a));
    return switchPage(a);
  }
  if (a === "file") {
    end();
    selectedFile = x;
    render();
    return;
  }
  if (a === "reviewFile") {
    return show(
      "confirmFile",
      selectedFile,
      callout(
        t("受控编辑 · 预览此工作区的模拟写入", "Controlled edit · Mock write preview") + " · " + workspace,
      ) +
        "<pre>" +
        clean(contents(selectedFile)) +
        "</pre>" +
        footer(
          dismiss(t("拒绝", "Decline")),
          primary("fileOK", t("允许一次", "Allow once"), "", !(selectedFile in fileChanges)),
        ),
    );
  }
  if (a === "fileOK") {
    end();
    savedFile[selectedFile] = fileChanges[selectedFile];
    delete fileChanges[selectedFile];
    if (selectedFile === "Welcome.tsx") tool = "expired";
    render();
    note(t("仅更新了模拟副本", "Mock copy updated"));
    return;
  }
  if (a === "toggleTerm") {
    terminalOpen = !terminalOpen;
    render();
    return;
  }
  if (a === "closeTerm")
    return show(
      "closeTerm",
      t("关闭模拟终端？", "Close mock terminal?"),
      callout(t("关闭会结束此标签中的模拟进程。", "Closing ends the simulated process."), "warn") +
        footer(dismiss(), primary("closeYes", t("关闭", "Close"))),
    );
  if (a === "closeYes") {
    terminalOpen = false;
    terminalOutput = [];
    return switchPage(page === "terminal" ? "chat" : page);
  }
  if (a === "clear" || a === "stopTerm") {
    terminalOutput = a === "clear" ? [""] : [...terminalOutput, "^C"];
    render();
    return;
  }
  if (a === "category") {
    resourceTab = +x;
    render();
    return;
  }
  if (a === "resource") return resource(+x);
  if (a === "addResource")
    return show(
      "addResource",
      t("添加来源", "Add source"),
      callout(
        t("可预览示例来源、版本与权限。不会下载。", "Preview source, version and permissions. No downloads."),
      ) +
        go("resource:3", "npm · @luma/docs", "box") +
        go("resource:1", "Git · code-review", "branch") +
        go("resource:0", t("本地扩展", "Local extension"), "folder"),
    );
  if (a === "resourceAction") {
    const i = selectedResource;
    if (!installed[i]) {
      installed[i] = true;
      render();
      resource(i);
      return;
    }
    enabled[i] = !enabled[i];
    end();
    render();
    note(t("已更新模拟激活状态", "Demo activation updated"));
    return;
  }
  if (a === "reloadResources") return note(t("已重新加载模拟资源", "Mock resources reloaded"));
  if (a === "server") return server(+x);
  if (a === "addServer")
    return show(
      "addServer",
      t("添加服务器", "Add server"),
      txt(t("名称", "Name"), "serverName", "Local Tools") +
        "<pre>stdio · node ./sample.mjs</pre>" +
        callout(
          t("示例声明。添加后仍须单独批准连接。", "Sample only. Connecting requires separate consent."),
        ) +
        footer(dismiss(), primary("saveServer", t("添加", "Add"))),
    );
  if (a === "saveServer") {
    const v = $("#serverName").value.trim();
    if (!v || serverNames.includes(v)) {
      $("#serverName").value = "";
      $("#serverName").placeholder = t("请填写唯一名称", "Use a unique name");
      return;
    }
    serverNames.push(v);
    exposure.push("hidden");
    serverOn.push(false);
    end();
    render();
    return;
  }
  if (a === "setExposure" || a === "connection") {
    exposure[selectedServer] = $("#exposure").value;
    if (a === "connection") serverOn[selectedServer] = !serverOn[selectedServer];
    end();
    render();
    return;
  }
  if (a === "auth") {
    status.auth = !status.auth;
    return server(selectedServer);
  }
  if (a === "diagnostic")
    return info(
      t("诊断", "Diagnostics"),
      t("示例服务 · 24 ms · 3 个工具。未进行真实连接。", "Sample · 24 ms · 3 tools. No real connection."),
    );
  if (a === "toolInfo")
    return info(
      x,
      t(
        "只读工具示例。实际调用前需复核参数和授权。",
        "Read-only demo. Real calls require parameter and permission review.",
      ),
    );
  if (a === "rule")
    return show(
      "rule",
      t("更改项目授权？", "Change project permissions?"),
      callout(clean(workspace) + " · " + t("仅演示此工作区的规则。", "Demo rule for this workspace only.")) +
        footer(dismiss(), primary("ruleYes:" + x, t("确认", "Confirm"))),
    );
  if (a === "ruleYes") {
    status["rule" + x] = !status["rule" + x];
    end();
    render();
    return;
  }
  if (a === "audit")
    return info(
      t("权限记录", "Audit log"),
      t("只显示模拟决策。写入状态", "Mock decisions only. Write status") + " · " + tool,
    );
  if (a === "runMode") {
    runMode = x;
    render();
    return;
  }
  if (a === "cli")
    return info(
      t("命令与独立 CLI", "Commands & standalone CLI"),
      t(
        "查看版本、包、MCP 和认证命令。独立 CLI 可单独安装、更新和重装。",
        "Version, package, MCP and authentication commands. Separate install, update and reinstall.",
      ),
    );
  if (a === "previewRun")
    return info(
      runMode,
      $("#cwd").value +
        " · " +
        $("#stdin").value +
        "\n" +
        t("仅预览，不启动进程。", "Preview only. No process started."),
    );
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]");
  if (b && !b.disabled) perform(b.dataset.act);
});
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.hasAttribute("data-swatch")) $$(".sample > *")[+el.dataset.swatch].style.color = el.value;
  if (el.id === "draft") {
    userText[key()] = el.value;
    if (!progress) $(".send").disabled = !connected || !el.value.trim();
    el.style.height = "auto";
    el.style.height = Math.min(100, el.scrollHeight) + "px";
  }
  if (el.id === "search")
    $$("#hits button").forEach((b) => {
      b.hidden = !b.textContent.toLowerCase().includes(el.value.toLowerCase());
    });
  if (el.id === "editor") {
    colorize();
    fileChanges[selectedFile] = el.value;
    $("#star").textContent = "●";
  }
  if (el.id === "filter") {
    filter = el.value;
    $(".filterjump").hidden = !filter;
    $("#results").innerHTML = results();
    $("#results").scrollTop = 0;
  }
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.pref) change(e.target.dataset.pref, e.target.value);
});
document.addEventListener(
  "scroll",
  (e) => {
    if (e.target.id === "editor") syncScroll();
    if (e.target.id === "feed")
      follow = e.target.scrollHeight - e.target.scrollTop - e.target.clientHeight < 48;
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key === "Enter" && e.target.id === "filter" && narrow()) {
    nav = false;
    render();
    $("#results button, #results select")?.focus();
    return;
  }
  if (e.target.id === "record" && !["Escape", "Tab"].includes(e.key)) {
    e.preventDefault();
    e.target.value = e.key;
    $(".validation").textContent =
      e.key === "ArrowDown"
        ? t("按键冲突 · 已用于向下移动", "Conflict · Already used for cursor down")
        : t("按键可用 · 未保存", "Available · Not saved");
    return;
  }
  if (modal.open) {
    if (e.key === "Escape") {
      e.preventDefault();
      later = null;
      end();
    }
    return;
  }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && page === "chat") {
    e.preventDefault();
    perform("search");
  }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "l" && e.shiftKey && $("#draft")) {
    e.preventDefault();
    $("#draft").focus();
  }
  if (e.key === "Escape") {
    if (panel) perform("side");
    else if (page === "settings") perform("exitSettings");
    else if (!first()) switchPage("chat");
  }
  if (e.target.id === "draft" && !e.target.value && ["@", "/"].includes(e.key)) {
    e.preventDefault();
    perform(e.key === "@" ? "attach" : "search");
  }
  if (e.key === "Enter" && e.target.id === "draft" && !e.shiftKey) {
    e.preventDefault();
    startRun();
  }
  if (e.key === "Enter" && e.target.id === "cmd") {
    const value = e.target.value.trim();
    if (!value) return;
    terminalOutput.push(
      "➜ " + value,
      value === "pwd"
        ? "/Demo/" + workspace
        : value === "ls"
          ? assets.join("  ")
          : t("模拟终端，未执行命令。", "Simulation. No command executed."),
    );
    render();
    $("#cmd").focus();
  }
});
window.addEventListener("resize", () => {
  if (panel && !narrow()) {
    panel = false;
    render();
  }
});
if (page === "settings") {
  page = "chat";
  prefOpen();
} else render();
if (scene === "model") connect();
if (scene === "files") {
  terminalOpen = true;
  render();
}
if (scene === "review") sceneMenu();
