# Pi 配置与 Hadis GUI 映射

**基线**　Pi `v1.8.0` · `@earendil-works/pi-coding-agent@1.8.0` · commit `867444aa64f64a5dd69efe74a620530fa5fd37ea` · 2026-12-06。控件与应用时机是 Hadis 规格。Pi 字段、类型、显式默认、运行时默认、作用域和兼容依据分别来自固定版本的 schema、源码及文档。对应 [PRD](PRD.md)、[架构](ARCHITECTURE.md)、[功能矩阵](FEATURE_MATRIX.md)。

## 1. 来源、作用域与编辑规则

下列 SHA-256 对固定 commit 的原始文件计算。CI 使用对应发布包内的 schema 和锁定快照，核对两者内容与包版本。Monaco、AJV 2020-12 与动态控件从该快照加载，`$schema` URL 用于外部编辑器兼容。

| Schema | 固定文件 SHA-256 |
|---|---|
| [settings.schema.json](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/schemas/settings.schema.json) | `febfb4246c9adfb60795b32a0645c15aae1bf5a26bc5340c80c468e4a7057089` |
| [models.schema.json](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/schemas/models.schema.json) | `efc75d98adbcf641219b90dc63940b9e793b6432d13a043302eeb85d5a875032` |
| [mcp.schema.json](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/schemas/mcp.schema.json) | `c6f662f5d81c251fcd6d34ded709f6ee723325c5f06df27eb0d41c814966f2e2` |
| [keybindings.schema.json](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/schemas/keybindings.schema.json) | `46d494b2493cd9fcf957d352aac653fe6f04121254f34033a5664e7c8f9928aa` |
| [theme.schema.json](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/schemas/theme.schema.json) | `f526a690b63c6303296f683c9df6077ddc290ee9acb1bc27eedef169c0caad59` |

| 文件或来源 | Pi 位置及优先级 | Hadis 入口 |
|---|---|---|
| `settings.json` | 用户 `<agent-dir>/settings.json` 与 `<cwd>/.pi/settings.json`。受信项目覆盖用户，同名普通对象递归合并，通常以项目数组替换。资源、`defaultTools` 与全局限定项遵循专门规则 | P08 作用域选择、显示原值与有效值。P14 提供实际的一次性启动覆盖 |
| `models.json` | `<agent-dir>/models.json`。支持 provider、model 级自定义与覆盖。Pi 的模型设置和 session 选择有独立优先级 | P07 模型提供方、模型表、连接与高级兼容选项 |
| `mcp.json` | 用户 `<agent-dir>/mcp.json`、已受信项目 `<cwd>/.pi/mcp.json`，项目可定义整个服务或使用仅覆盖启用及暴露的条目 | P10 服务器管理、关联有效作用域 |
| `keybindings.json` | `<agent-dir>/keybindings.json`，每项覆盖 Pi 默认；动态扩展动作可以登记 | P12「终端快捷键」，Hadis 键位独立 |
| 主题、指令、资源 | 用户与项目 `.pi` 的约定目录及包来源；主题、上下文和包细则见本文件 | P05 检查上下文，P09 管理资源，P12 编辑主题 |
| 凭据与 trust | 原生 `auth.json`、`mcp-auth.json`、`trust.json` 均在 agent 目录。模型目录缓存 `models-store.json` 由运行时维护 | P07/P10 授权和撤销，P11 信任审核，P07 刷新目录。Hadis 托管的凭据进系统安全存储 |
| 环境和 CLI | 原生默认 `~/.pi/agent`，`PI_CODING_AGENT_DIR` 或 `--agent-dir` 可换。各变量规则见后文 | P14 运行配置，P08 只读显示生效来源。主工作台默认用 Hadis 管理的 agent profile |

表内 `用户/项目` 表示两层都能表达，项目实际使用须获信任。`R` 表示空闲时重载或下次请求应用，`N` 表示新建或重启对应运行，`T` 表示 Pi TUI 与兼容运行，`V` 表示 GUI 立即更新。多种代码用于不同入口。每个有缺省值的控件支持「继承」选择，继承通过删除该层属性表达。布尔 `false`、空数组 `[]`、空字符串、`null`（支持处）与缺值保留其各自语义。动态字典用新增/删除行，`*` 表示动态键，`[]` 表示数组元素。配置文档中的时间和数值单位应显示在控件上。

保存按 `scope + file + baseRevision` 进行差异合并，校验后原子替换。未知条目保留，显示「当前版本未识别」并在详情标明引擎版本与上下文。若 schema 对该对象封闭，AJV 按原规则报错，用户可保留原文件或在预览后修复。运行时须再做路径、provider、OAuth、命令与权限验证。所有文件支持在权限约束下用 Monaco 查看，能编辑的字段有结构化控件或带字段定位的高级 JSON 控件。外部或导入文件先扫描机密、命令型值和可执行资源，保存与启用分开。受控模式先决定信任，再批准 session 路径，源码对照中的 trust 前预读仅在兼容运行保留。[配置说明](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/configuration.md) · [解析与迁移](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/settings-manager.ts)

## 2. settings.json

除明确写为「用户」或「自动」外，下表字段按用户/项目两层读。组对象显示为小节，可预览空对象、原值及继承。表中的默认是 Pi 默认。Hadis 管理 profile 首次创建使用自身的费用与权限初始策略，例如等待用户选择是否启用缓存保温，保留用户选择的原生配置值并显示有效策略。

### 模型、工具和交互 · P02/P07/P08

| 字段 | 类型与 Pi 默认 | GUI / 时机 |
|---|---|---|
| `defaultProvider` | 字符串；自动 | 启动提供方下拉，联动模型 / N |
| `defaultModel` | 字符串；自动 | 启动模型搜索下拉 / N |
| `defaultThinkingLevel` | `off`、`minimal`、`low`、`medium`、`high`、`xhigh`、`max`；`medium` | 启动思考级别。显示运行时按模型约束后的值 / N |
| `modelThinkingLevels`、`modelThinkingLevels.*` | 精确 `provider/modelId` → 思考等级；无 | 逐模型表。保存逐模型值或回到全局 / N |
| `thinkingBudgets` | 对象；按 Pi API 内置预算 | 高级思考预算组，适用能力提示 / N |
| `thinkingBudgets.minimal`、`thinkingBudgets.low`、`thinkingBudgets.medium`、`thinkingBudgets.high` | number，各级 token；通用预算分别为 1024/2048/8192/16384 | 四个独立输入。显示适用的提供方预算规则和上游回退 / N |
| `enabledModels`、`enabledModels[]` | 字符串列表；所有可用模型 | 可拖动的范围规则、模糊匹配/通配/思考级后缀，显示实际匹配 / R |
| `hideThinkingBlock` | 布尔；`false` | 折叠思考内容，已有消息即时重绘 / V、T |
| `notices` | 对象 | 模型成本与上下文提示组 / R |
| `notices.cacheMisses` | 布尔；`false` | 缓存未命中提示 / R |
| `notices.cacheWarming` | 布尔；`false` | 保温请求用量提示 / R |
| `notices.compactionCosts` | 布尔；`false` | 压缩及分支摘要用量提示 / R |
| `notices.reasoningDrops` | 布尔；`false` | 提供方丢弃 reasoning 的提示 / R |
| `cacheWarming` | `off`、`streaming`、`idle`；`idle`，**用户** | 保温策略下拉，预览额外请求与适用模型 / N |
| `defaultTools`、`defaultTools[]` | 字符串列表；`read,bash,edit,write` | 支持普通名称集合和 `+name/-name` 修改项。预览用户层、项目层合并后的原生选中工具及宿主实际授权。项目空列表按下文处理 / R；受控撤权立即生效，必要时重建 Pi 会话 |
| `codemode` | 对象 | Codemode 高级面板 |
| `codemode.mode` | `on/only`；`on` | 工具显式公开或通过脚本提供 / R |
| `codemode.inlineBudget` | number ≥ 0；3000 | 内联声明估算 token 预算，0 仅列命名空间 / R |
| `steeringMode` | `all/one-at-a-time`；`one-at-a-time` | 插入当前轮的派发策略 / R |
| `followUpMode` | `all/one-at-a-time`；`one-at-a-time` | 追问队列的派发策略 / R |
| `doubleEscapeAction` | `tree/fork/none`；`tree` | 编辑器空闲双 Esc 行为 / V、T |
| `treeFilterMode` | `default/no-tools/user-only/labeled-only/all`；`default` | 分支树初始筛选 / V、T |
| `defaultProjectTrust` | `ask/always/never`；`ask`，**用户** | 项目信任默认策略下拉。受控路径仍显示 Hadis 需确认的资源与操作 / N |

`defaultTools` 与 CLI/SDK 的 `tools` 是两套输入。Settings 允许普通名与修改项共存，先取普通名为基础集合，再按顺序应用修改项。CLI/SDK `tools` 只能是普通名或通配名单，或全为精确名修改项。Pi `/reload` 会激活配置中新加入的工具。刚删除的工具或已关闭的工具要按实际会话状态调整或重建。GUI 显示当前活跃、间接可调用、隐藏和被宿主禁止的状态。默认思考预算使用 provider 实现的回退。[设置参考](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/settings.md) · [Pi AI 预算](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/ai/src/api/simple-options.ts)

下表以 v1.8.0 的合并源码为准。项目空列表在用户层已有数组时被合并为追加零项。项目「禁用全部工具」因此用 Hadis 运行策略及 SDK `noTools:"all"` 单独表达。项目工具偏好与权限均在保存前预览。[合并与解析源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/settings-manager.ts#L129)

| 用户层 | 项目层 | Pi 解析后的默认内置工具选择 |
|---|---|---|
| 未设置 | `[]` | 空 |
| `["read","bash"]` | `[]` | `read,bash` |
| `[]` | `["+grep"]` | `read,bash,edit,write,grep` |
| `["read","bash"]` | `["grep","+ls"]` | `grep,ls` |

### 会话、压缩、网络 · P08/P13

| 字段 | 类型与 Pi 默认 | GUI / 时机 |
|---|---|---|
| `sessionDir` | 路径；默认 agent sessions 按 cwd 分目录 | 目录选择和解析路径预览。相对 cwd，CLI > 环境 > settings，受控需授权 / N |
| `sessionShareDestination` | `auto/gist/radius`；`auto` | 原生按 Radius 凭据可用性选目标。Hadis 在预览时明确实际目标、访问范围及载荷，再确认上传 / R、T |
| `compaction` | 对象 | 压缩组 |
| `compaction.enabled` | 布尔；`true` | 自动压缩 / R |
| `compaction.reserveTokens` | 非负安全整数；16384 | 压缩预留 token / R |
| `compaction.keepRecentTokens` | 非负安全整数；20000 | 原文保留 token / R |
| `compaction.modelOverrides`、`compaction.modelOverrides.*` | 精确 `provider/modelId` → 对象；无 | 逐模型覆盖表，有效值逐子字段回退 / R |
| `compaction.modelOverrides.*.reserveTokens`、`compaction.modelOverrides.*.keepRecentTokens` | 各为非负安全整数；继承普通压缩值 | 每行两个可继承输入 / R |
| `branchSummary` | 对象 | 分支摘要组 |
| `branchSummary.reserveTokens` | number；16384 | 摘要预留 token / R |
| `branchSummary.skipPrompt` | 布尔；`false` | 无需摘要询问，按 Pi 跳过摘要 / R |
| `transport` | `auto/sse/websocket/websocket-cached`；`auto` | 模型传输候选，按实际提供方能力显示 / N |
| `httpProxy` | 字符串；未设，**用户** | 分别作为未设的 `HTTP_PROXY`、`HTTPS_PROXY` 的回退。显示实际来源并遮蔽机密；SDK 进程同样在启动时建立相应网络配置 / N |
| `httpIdleTimeoutMs` | number ≥ 0 或 `disabled`；300000 | 毫秒输入、禁用选项，`0` 与 `disabled` 对应停用 / N |
| `websocketConnectTimeoutMs` | number ≥ 0 或 `disabled`；15000 | 毫秒输入、禁用选项，`0` 同为停用 / N |
| `retry` | 对象 | 重试组 |
| `retry.enabled` | 布尔；`true` | 自动 Agent 级恢复 / R |
| `retry.maxRetries` | number；3 | Agent 重试次数 / R |
| `retry.baseDelayMs` | number；2000 | 退避基准毫秒 / R |
| `retry.maxAgentDelayMs` | number；60000 | Agent 重试最大延迟 / R |
| `retry.provider` | 对象 | 提供方重试子组 / N |
| `retry.provider.timeoutMs` | number；继承 HTTP idle timeout 的运行时默认 | 请求超时毫秒 / N |
| `retry.provider.maxRetries` | number；0 | 同传输内的提供方重试次数 / N |
| `retry.provider.maxRetryDelayMs` | number；60000，0 表示无上限 | 服务端请求延迟上限 / N |
| `warnings`、`warnings.anthropicExtraUsage` | 对象及布尔；`true` | Anthropic 订阅额外用量提醒 / R |

### 外观、终端和文件 · P06/P08/P12

| 字段 | 类型与 Pi 默认 | GUI / 时机 |
|---|---|---|
| `theme` | 字符串；`system` | 终端主题预览及浅色/深色配对，作用于原生 TUI 和可映射预览 / T |
| `quietStartup` | 布尔或 `header`；`false` | 完整／仅标题／简化的启动信息 / T、N |
| `tuiMode` | `regular/fullscreen`；`fullscreen` | 终端启动布局 / T、N |
| `fullscreenExitOutput` | `transcript/resume-hint`；`transcript` | 退出时输出内容 / T |
| `fullscreenScrollbar` | `auto/always/hidden`；`auto` | 全屏滚动条 / T |
| `fullscreenCopyOnSelect` | 布尔；`true` | 全屏划选复制 / T，显示宿主剪贴板策略 |
| `fullscreenWheelScrollLines` | number 或 `auto`；`auto` | 兼容 TUI 数值 1–100（行/事件）或自动 / T |
| `editorPaddingX` | number；0 | TUI 行内间距，0–3 个字符单元 / T |
| `outputPad` | `0/1`；1 | TUI 输出侧边距 / T |
| `autocompleteMaxVisible` | number；5 | 补全可见数，运行约束 3–20 / V、T |
| `showHardwareCursor` | 布尔；缺值按 `PI_HARDWARE_CURSOR`，无信号为 false | TUI 硬件光标 / T |
| `terminal` | 对象 | TUI 兼容选项组 |
| `terminal.showImages` | 布尔；`true` | 兼容终端图像预览 / T |
| `terminal.imageWidthCells` | number；60 | 字符单元宽度。Pi 将有效数值向下取整并限制最小值为 1 / T |
| `terminal.clearOnShrink` | 布尔；`false`；字段缺省时读 `PI_CLEAR_ON_SHRINK=1` | 内容缩短时清理 / T |
| `terminal.showTerminalProgress` | 布尔；`false` | 终端进度通知 OSC 9;4 / T |
| `terminal.hyperlinks` | 布尔或 `auto`；自动探测 | OSC 8 超链接，预览显示宿主打开策略 / T |
| `terminal.images` | `kitty/iterm2/auto/false`；自动探测 | 图片协议或禁用 / T |
| `terminal.trueColor` | 布尔或 `auto`；自动探测 | 真彩色 / T |
| `images` | 对象 | 模型附件与图片 |
| `images.autoResize` | 布尔；`true` | 上传前缩放到最多 2000×2000，仍遵循模型输入限制 / R |
| `images.blockImages` | 布尔；`false` | 禁止图片进入模型请求。编辑器和终端展示独立 / R |
| `markdown` | 对象 | Markdown 输出 |
| `markdown.codeBlockIndent` | 字符串；两个空格 | TUI 代码块缩进，保留空白字面值 / T |
| `markdown.mermaid` | `off/final/streaming`；`streaming` | 图表生成时机，受控渲染可回落为代码 / V、T |
| `externalEditor` | 命令字符串；`VISUAL` → `EDITOR` → 平台默认 | 高级编辑器，启动前显示命令并取得批准 / R、T |
| `shellPath` | 路径字符串；平台探测，支持 `~` | Shell 执行文件选择，显示实际执行环境 / N |
| `shellCommandPrefix` | Shell 片段；无 | Pi Bash 工具和 `!`／`!!` 手动命令的前置文本。预览展示拼接后的执行内容，`powershell` 内置工具使用其独立执行配置 / N、T |

### 资源、安装、元数据与兼容 · P08/P09/P15

| 字段 | 类型与 Pi 默认 | GUI / 时机 |
|---|---|---|
| `npmCommand`、`npmCommand[]` | argv 字符串数组；`npm` | 安装管理器参数，`[]` 回退为 `npm`，非空数组首项须为非空程序。原生识别 npm、pnpm 和 Bun 及包装器，显示最终命令和可用性 / N |
| `selfUpdateCommand`、`selfUpdateCommand[]` | argv 字符串数组至少 1 项；未设，**用户** | 外部 Pi 自更新模板，`{packageName}`、`{version}`、`{installSpec}` 预览；`PI_SELF_UPDATE_COMMAND` 优先。内置 Pi 的更新走 Hadis / T |
| `packages`、`packages[]` | 空数组。元素为 source 字符串或对象 | 来源卡片，scope 和 identity、安装或缓存状态 / R |
| `packages[].source` | 对象形式必填字符串 | npm/Git/本地或 URL，预览解析版本及指定作用域 / R |
| `packages[].autoload` | 布尔；省略按自动加载解释 | 包是否默认装载；false 按显式过滤或项目对用户包的增量规则 / R |
| `packages[].extensions`、`packages[].extensions[]` | 字符串列表 | Extension 过滤规则，`[]` 禁用该类 / R |
| `packages[].skills`、`packages[].skills[]` | 字符串列表 | Skill 过滤规则，`[]` 禁用该类 / R |
| `packages[].prompts`、`packages[].prompts[]` | 字符串列表 | 模板过滤规则，`[]` 禁用该类 / R |
| `packages[].themes`、`packages[].themes[]` | 字符串列表 | 主题过滤规则，`[]` 禁用该类 / R |
| `extensions`、`extensions[]` | 字符串列表；`[]` | 路径、glob、`+/-`，显示 `builtin:mcp`、`builtin:llama.cpp`、`builtin:codemode`、`builtin:tool-search` 的启用与覆盖 / R |
| `skills`、`skills[]` | 字符串列表；`[]`，另收旧版对象 | 路径和筛选，显示项目与用户组合 / R |
| `prompts`、`prompts[]` | 字符串列表；`[]` | 模板路径与筛选 / R |
| `themes`、`themes[]` | 字符串列表；`[]` | 主题路径与筛选，与 `theme` 当前选中值联动 / R |
| `enableSkillCommands` | 布尔；`true` | 控制交互式命令发现显示。手动输入 `/skill:<name>` 保留 Pi 的显式调用语义 / R |
| `collapseChangelog` | 布尔；`false` | 缩略变更日志 / V、T |
| `enableAnalytics` | 布尔；`false` | Pi 实验性首设指标参与选项，与 Hadis 偏好独立 / N、T |
| `lastChangelogVersion`、`extensionChangelogVersions`、`extensionChangelogVersions.*` | 版本字符串／作用域内的版本字典；运行时生成 | 高级详情只读，按文件保留原值，可通过受保护 JSON 修复 / T |
| `trackingId`、`deviceId` | 字符串，由 Pi 生成；偏好页遮蔽，`deviceId` 为用户级 | 隐私详情及受保护导入，保留运行时值。默认导出诊断时去除 / N |
| `$schema` | 字符串；通常未设 | 文件格式选项，可设官方 URI。应用仍校验固定快照 |
| `queueMode` | `all/one-at-a-time`，弃用 | 展示迁移成 `steeringMode` 的预览，已有新键按上游处理 |
| `websockets` | boolean，弃用 | 缺少 `transport` 时映射到 `websocket` 或 `sse` |
| `showCacheMissNotices` | boolean，弃用 | 迁移到 `notices.*`，显式新值优先 |
| `skills.enableSkillCommands`、`skills.customDirectories`、`skills.customDirectories[]` | 旧对象的 boolean 和字符串数组 | 预览迁移到 `enableSkillCommands` 与 `skills` 数组 |
| `retry.maxDelayMs` | number，弃用 | 迁移到 `retry.provider.maxRetryDelayMs`，新值优先 |

用户资源相对 agent 目录，项目资源相对项目 `.pi`，同时保留绝对路径与 `~`。资源数组用 Pi 的 glob 与精确筛选。按 npm 包名、Git URL 不含 ref、本地真实地址统一身份。普通项目同名包替换用户包，`autoload:false` 可作为其过滤增量并由 Pi 计算。[Settings TypeBox 定义](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/settings-schema.ts) · [Package 作用域](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/packages.md#understand-scope-and-identity)

## 3. mcp.json · P10

规范 JSON 采用用户和受信项目文件。项目服务条目包含 `command`、`url` 或 `type` 时按完整声明校验。三者均无时可覆盖同名用户服务的 `enabled`、`exposure`、`toolExposure`，继承其端点和认证。服务器名限字母、数字、下划线、连字符，`-` 与 `_` 的冲突按 Pi 归一。屏幕显示配置来源、连接状态和批准后的生效值。保存与连接可分别执行。

| 字段 | 类型 / 默认 | 控件和约束 |
|---|---|---|
| `$schema` | 字符串；未设 | 文件格式，链接固定版本 schema |
| `mcpServers`、`mcpServers.*` | 字典；按 stdio、HTTP 或项目覆盖分支 | 服务表、合并预览和新增向导，拒绝名称碰撞 |
| `autoEnableCodemode` | 布尔；`true` | 允许原生 MCP 自动激活 Codemode，项目覆盖用户 |
| `mcpServers.*.type` | `stdio/http/streamable-http`；可由字段识别 | 传输选择。原生 SSE 服务器类型在该版本无支持 |
| `mcpServers.*.command` | 字符串，stdio 必需 | 可执行文件，不含混在同一字符串中的参数，启动需批准 |
| `mcpServers.*.args`、`mcpServers.*.args[]` | 字符串数组 | argv 表格，保持空格及转义后的字面值 |
| `mcpServers.*.env`、`mcpServers.*.env.*` | 字符串字典 | 限定环境变量表，值可用变量引用。命令求值单独批准 |
| `mcpServers.*.cwd` | 路径字符串；缺省为会话 cwd | 工作目录选择，确认实际路径与授权 |
| `mcpServers.*.url` | HTTP(S) 字符串，HTTP 服务必需 | URL 输入、可信连接预览和测试 |
| `mcpServers.*.headers`、`mcpServers.*.headers.*` | 字符串字典 | 请求头表，遮蔽敏感值，禁止 token 意外导出 |
| `mcpServers.*.description` | 字符串 | 用于显示和模型说明，连接后展示来源 |
| `mcpServers.*.enabled` | 布尔；`true` | 启用／禁用，独立显示受控模式是否已有授权 |
| `mcpServers.*.timeout` | 正数；60 | 单个请求的超时秒数，服务器进度通知重置计时。登录总超时另行配置 |
| `mcpServers.*.protocol` | `auto/2026-07-28`；`auto` | 协商或指定 stateless 修订，展示协商结果 |
| `mcpServers.*.exposure` | `codemode/deferred/direct/hidden`；`codemode` | 服务器默认暴露；读旧别名 `codemode-deferred` 并显示迁移结果 |
| `mcpServers.*.toolExposure`、`mcpServers.*.toolExposure.*` | 工具名／通配 → 同组枚举 | 按工具设置覆盖，确切名优先，多个通配取首个命中 |
| `mcpServers.*.oauth` | 对象，可选 | OAuth 组，HTTP 且未配置 `Authorization` 或 `auth` 时启用 |
| `mcpServers.*.oauth.clientId` | 字符串 | 预注册客户端 ID |
| `mcpServers.*.oauth.clientSecret` | 字符串 | 密码输入或环境引用，实际值进安全存储 |
| `mcpServers.*.oauth.callbackPort` | 整数 1–65535 | 回调端口选择，校验可用性 |
| `mcpServers.*.oauth.callbackUrl` | 本机 loopback HTTP URL | 回调 URI，预览 hosts/path/port 条件 |
| `mcpServers.*.oauth.scope` | 字符串 | scope 标签列表序列化为空格分隔 |
| `mcpServers.*.oauth.clientName` | 非空白字符串 | 动态注册时的客户端名称，Pi 原生默认 `pi` |
| `mcpServers.*.oauth.clientRegistration` | `auto/dcr/cimd`；运行默认 `auto` | 自动、动态注册、Client ID Metadata Document。`cimd` 的自选回调使用 `localhost` 或 `127.0.0.1` 上的 `/callback`，禁止同时指定 `clientId/clientName` |
| `mcpServers.*.oauth.authServerMetadataUrl` | HTTPS，或 loopback HTTP URL | 高级元数据地址，按目标单独确认 |
| `mcpServers.*.auth`、`mcpServers.*.auth.provider` | 对象含非空 provider ID | 仅用户级 HTTP 配置，目标为 HTTPS 或 localhost HTTP。标明会发送提供方凭据的目的地 |

字段生效时按连接 revision 触发重新连接或热切换。已建立的连接与待保存草稿可同时查看。`auto` 在服务器支持且满足回调条件时可用 Pi 的 CIMD，有自定义客户端名称或不符合 CIMD 的回调时走动态注册。配置 `auth.provider`、显式 Authorization 或 OAuth 时，根据 Pi 的校验展示有效分支和冲突。stdio/HTTP 共享 `protocol`，环境引用或 `!command` 按各字段语义及权限求值。[MCP 文件与权限](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/mcp.md) · [配置跨字段规则](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/mcp-config-schema.ts)

## 4. 其它持久化配置与资源

| 表面 | 官方形状或规则 | Hadis 入口 |
|---|---|---|
| `auth.json` | 按 provider ID。API key `type:"api_key"`，`key?` 与 `env?`，`env` 为提供方专属值。OAuth `type:"oauth"`，`access`、`refresh`、`expires` 及提供方附加数据 | P07 导入／登录／注销。机密字段只写与状态显示。支持已授权的 `!command`；原生 auth 中首次解析的命令结果在进程内缓存 |
| `mcp-auth.json` | 本地 OAuth 状态，按归一服务器名与 URL，包含 client metadata、tokens、PKCE 状态等 | P10 登录、状态、退出和导入。加密存放。可识别 legacy URL-only 条目，避免跨服务器名误归属 |
| `trust.json` | 当前目录与祖先的已保存决定，最接近项目的决定生效 | P01/P11 审查、更改和撤销。Hadis 的动作级规则有独立存储 |
| `models-store.json` | Pi 的动态模型缓存 | P07 更新/清理缓存入口，目录来源、时间和缓存状态可查 |
| 用户、祖先、项目指令 | 同目录依次考虑 `AGENTS.override.md`、`AGENTS.md`、`AGENTS.MD`、`CLAUDE.md`、`CLAUDE.MD`。Pi 先加载 agent 目录，再由最高祖先到 cwd。嵌套 Git worktree 已有对应指令时按上游规则去重 | P05 来源列表、预览、打开编辑；P14 `--no-context-files` |
| `SYSTEM.md`、`APPEND_SYSTEM.md` | 替换原生前言或追加系统提示。受信项目同名文件优先 | P05 在 M2 查看来源及差异，Hadis 身份段与文件内容各自显示来源。P14 可一次性指定文本或文件。M0 验证真实请求中的内容组合 |
| `extensions/` | TS/JS、文件或目录入口、动态注册与自定义 flags | P09 扩展详情、来源、兼容性、用户／项目启用；P14 注册 flags |
| `skills/` 和 `.agents/skills` | Agent Skills；`SKILL.md` 的 `name`、`description`、`license`、`compatibility`、`metadata`、`allowed-tools`、`disable-model-invocation` 按基线解析。Pi 将 `allowed-tools` 作为元数据保留，执行权限仍由宿主决定 | P09 列表/启用/编辑，目录及碰撞诊断，P02 命令入口 |
| `prompts/` | Markdown、`description`、`argument-hint` 与位置参数；默认目录与显式/包路径发现有差异 | P09 模板编辑、参数预览；P02 命令面板 |
| Package `package.json` | `pi.extensions`、`pi.skills`、`pi.prompts`、`pi.themes`、`pi.changelogPath`、`pi.image`、`pi.video`；`pi-package` keyword、`dependencies`、身份/版本 | P09 包报告、显式授权的清单编辑。媒体是预览元数据，来源与下载动作可见 |
| `themes/*.json` | 主题形状单独见后面的 schema 逐项映射 | P12 主题编辑器与预览；P09 导入及启用资源 |

源文件切换支持导入扫描、对照预览和只读元数据。运行时生成的凭据、状态或缓存项通过相应操作更新，保留未知键与备份供迁移。[Credential 类型](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/ai/src/auth/types.ts) · [上下文发现与目录](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/configuration.md) · [Skills](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/skills.md) · [Prompt Templates](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/prompt-templates.md)

<a id="runtime-config"></a>

## 5. CLI、环境与进程级配置 · P14

启动配置只应用于当前进程。输入控件可用于主工作台具备的能力，也可按生命周期明确转交原生 CLI。使用 argv 数组，输入与输出类型、一次性凭据和执行权限分别管理。

| CLI 字段 | GUI 选择／校验 |
|---|---|
| 初始消息、`@path`、stdin、`--` | 文本、文件选择、stdin 文件或文本。RPC 拒绝 CLI `@file`，使用协议定义的附件入口 |
| `-p/--print`、`--mode text/json/rpc`、`--export <input> [output]` | 运行模式、导出文件与目标。JSON/RPC 按行显示 stdout，stderr 单独查看 |
| `--model`、`--provider`、`--models`、`--thinking`、`--list-models` | 模型、提供方、范围模式、思考、可选搜索。`--provider` 需 `--model`，单独 `--thinking` 优先生效于模型后缀 |
| `--api-key <key>` | 非持久覆盖，指定模型或范围。Hadis GUI 通过临时凭据通道传递，避免密码进入 argv 日志；需原生 CLI 字面量的操作由用户在终端明确选择 |
| `-c/--continue`、`-r/--resume`、`--session`、`--session-id`、`--fork`、`--session-dir`、`--agent-dir`、`--no-session`、`-n/--name` | 会话启动选项、路径、名字和临时会话。按原生互斥、ID 首尾和目录优先级校验。只读预览是 Hadis 的独立入口 |
| `-t/--tools`、`-xt/--exclude-tools`、`-nt/--no-tools`、`-nbt/--no-builtin-tools` | 匹配模式、增减、排除名单与开关。原生 `--tools` 的纯修饰项与普通名单语义互斥。MCP 匹配按 `mcp__` 规则 |
| `-e/--extension`、`-ne/--no-extensions`、`--no-mcp` | 扩展路径或包/内置名称可重复；显示原生 MCP 与替代扩展、显式加载项。关闭扩展加载与拦截包安装分别控制 |
| `--skill`、`-ns/--no-skills`、`--prompt-template`、`-np/--no-prompt-templates` | 资源追加列表或禁止发现，显式路径与发现开关分别显示 |
| `--theme`、`--use-theme`、`--no-themes` | 主题文件列表、初始主题、发现开关 |
| `--system-prompt`、`--append-system-prompt`、`-nc/--no-context-files` | 系统提示文本/文件、可重复追加、上下文发现开关 |
| `-a/--approve`、`-na/--no-approve`、`--offline` | 单次 Pi 项目资源信任、关闭启动时自动网络请求。实际受控网络策略独立显示 |
| `--tui-mode`、`--verbose`、`-h/--help`、`-v/--version` | TUI、详细启动、帮助、实际版本。动态标志读取已启用扩展，未知长参数由原生 CLI 返回诊断 |
| `pi install/remove/uninstall/list/config/update` | P09 作用域、来源、`-l/--local`（安装、删除、配置）、`-a/--approve`、`-na/--no-approve`（适用的项目信任覆盖）。更新目标包含 `--self/--extensions/--extension/--models/--all` 与原生别名，`--force` 为外部 Pi 重新安装选项，仅用于含自更新的目标 |
| `pi auth` 子命令 | P07 选择 provider、`--api-key`（交互读取）或 `--no-browser`，P14 检查输入 `--provider`、`--model`、`--json`、`--credentials`、`--no-refresh`、`--min-expiry` 仅在对应命令可用；机密输出专用兼容终端 |
| `pi mcp` 子命令 | P10 作用域 `-l/--local`，`--url`、`--env`、`--cwd`、`--header`、`--bearer-token-env-var`、`--oauth-client-id`、`--oauth-client-secret`、`--oauth-callback-port`、`--oauth-client-name`、`--oauth-client-registration`、`--exposure`、`--description`、`list --json`、`login --timeout`；登录总超时默认 300 秒 |

[CLI 文档](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/cli.md) · [CLI 参数解析](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/cli/args.ts) · [包管理 CLI 的帮助与参数](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/package-manager-cli.ts)

### Pi 过程变量

| 变量 | GUI 映射与作用 |
|---|---|
| `PI_CODING_AGENT_DIR`、`PI_CODING_AGENT_SESSION_DIR`、`PI_PACKAGE_DIR` | 高级路径。前两项分别可被 `--agent-dir`、`--session-dir` 覆盖；包目录支持独立部署路径 |
| `PI_OFFLINE`、`PI_SKIP_VERSION_CHECK` | 禁启动自动请求或仅禁版本检查。离线开关主要控制 pi.dev 自动请求；网络管控另行定义 |
| `PI_SELF_UPDATE_COMMAND` | 外部 Pi 启动环境，按空白分割，优先于设置中的 argv 数组 |
| `PI_CODEMODE_MAX_WORKERS`、`PI_CACHE_RETENTION` | Codemode 最多 worker，默认 2；缓存保留 `long` 仅提供方支持时生效 |
| `PI_SHARE_VIEWER_URL`、`PI_RADIUS_GATEWAY` | 前者覆盖 Gist 的查看器 URL，后者是 `/bug` 的报告网关覆盖。v1.8.0 原生 Radius 分享使用其默认网关，Hadis 预览显示实际上传地址 |
| `PI_CLEAR_ON_SHRINK`、`PI_HARDWARE_CURSOR`、`PI_TUI_ESC_TIMEOUT` | TUI 布尔回退、单独 ESC 超时毫秒；典型本地 10、SSH 100 |
| `PI_CLIPBOARD_OSC52`、`PI_HYPERLINKS`、`PI_PROGRAM_STATUS`、`PI_IMAGE_PROTOCOL`、`PI_TRUE_COLOR` | 兼容终端布尔／自动与图片协议下拉。按 Pi 发现逻辑和宿主能力显示有效值 |
| `OSC7577_TOKEN` | 只读诊断，终端生成，Pi 在启动其它进程时移除 |
| `VISUAL`、`EDITOR`、`HTTP_PROXY`、`HTTPS_PROXY` | 外部编辑器回退和网络代理，账号密码遮蔽 |
| `AI_AGENT`、`PI_CODING_AGENT` | CLI/RPC 进程标识，SDK 不自动设置。运行详情可查看 |
| `PI_SESSION_ID`、`PI_SESSION_FILE`、`PI_PROVIDER`、`PI_MODEL`、`PI_REASONING_LEVEL` | LLM Shell 工具每次启动时的只读会话信息。配置保留、限制或关闭注入，用户自己输入的 `!` / `!!` 按原生契约处理 |
| `LLAMA_BASE_URL`、`LLAMA_API_KEY` | P07 llama.cpp 原生兼容 profile 的端点与可选凭据 |
| `HF_TOKEN`、`HF_TOKEN_PATH`、`HF_HOME`、`XDG_CACHE_HOME` | llama.cpp 的 Hugging Face 搜索凭据和文件位置回退，路径经授权。下载由 llama.cpp 服务处理，受限仓库需服务自身具备凭据 |
| `COLORFGBG` | 终端主题回退，终端诊断显示探测来源 |

每个配置可用 `继承 / 设置 / 清除`，仅在相关子进程使用。对于用户 shell、Git、npm、SSH、终端自动检测与 SDK 的额外内部诊断环境，原生选择按环境生效；高级页提供白名单变量编辑与只读来源诊断。 [环境变量参考](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/environment-variables.md) · [llama.cpp 配置](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/llama-cpp.md)

### 提供方环境与凭据

| 配置组 | 字段及 GUI |
|---|---|
| 通用 key 环境映射 | P07「从环境读取」允许选择下列基线文档变量，并动态读取固定 SDK 提供方声明。显示变量名与可用状态，写入密钥使用安全存储 |
| 常用内置 | `ANTHROPIC_API_KEY`、`ANT_LING_API_KEY`、`OPENAI_API_KEY`、`DEEPSEEK_API_KEY`、`NVIDIA_API_KEY`、`GEMINI_API_KEY`、`COPILOT_GITHUB_TOKEN`、`MISTRAL_API_KEY`、`GROQ_API_KEY`、`CEREBRAS_API_KEY`、`XAI_API_KEY`、`OPENROUTER_API_KEY`、`AI_GATEWAY_API_KEY` |
| 其它内置与兼容服务 | `ZAI_API_KEY`、`ZAI_CODING_CN_API_KEY`、`OPENCODE_API_KEY`、`RADIUS_API_KEY`、`TYPESAFE_API_KEY`、`HF_TOKEN`、`FIREWORKS_API_KEY`、`TOGETHER_API_KEY`、`BASETEN_API_KEY`、`KIMI_API_KEY`、`META_API_KEY`、`MINIMAX_API_KEY`、`MINIMAX_CN_API_KEY`、`MOONSHOT_API_KEY` |
| Qwen、Xiaomi | `QWEN_TOKEN_PLAN_TEAM_API_KEY`、`QWEN_TOKEN_PLAN_TEAM_CN_API_KEY`、`QWEN_TOKEN_PLAN_INDIVIDUAL_API_KEY`、`QWEN_TOKEN_PLAN_INDIVIDUAL_CN_API_KEY`、`XIAOMI_API_KEY`、`XIAOMI_TOKEN_PLAN_CN_API_KEY`、`XIAOMI_TOKEN_PLAN_AMS_API_KEY`、`XIAOMI_TOKEN_PLAN_SGP_API_KEY` |
| Anthropic | `ANTHROPIC_OAUTH_TOKEN`、`ANTHROPIC_AUTH_TOKEN` 和联邦身份 `ANTHROPIC_FEDERATION_RULE_ID`、`ANTHROPIC_ORGANIZATION_ID`、`ANTHROPIC_IDENTITY_TOKEN_FILE`、`ANTHROPIC_SERVICE_ACCOUNT_ID`、`ANTHROPIC_WORKSPACE_ID`。路径字段通过权限检查 |
| Azure | `AZURE_OPENAI_API_KEY`、`AZURE_OPENAI_BASE_URL`、`AZURE_OPENAI_RESOURCE_NAME`、`AZURE_OPENAI_DEPLOYMENT_NAME_MAP`、`AZURE_OPENAI_API_VERSION`；独立输入和部署名映射表 |
| AWS Bedrock | `AWS_PROFILE`、`AWS_ACCESS_KEY_ID`、`AWS_SECRET_ACCESS_KEY`、`AWS_SESSION_TOKEN`、`AWS_BEARER_TOKEN_BEDROCK`、`AWS_REGION`、`AWS_DEFAULT_REGION`、`AWS_CONTAINER_CREDENTIALS_*`、`AWS_WEB_IDENTITY_TOKEN_FILE`；显示环境授权、角色来源及 region |
| Cloudflare | `CLOUDFLARE_API_KEY`、`CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_GATEWAY_ID`；Gateway 需要三个字段，Workers AI 只需要 key 与 account ID。可用提供方凭据作用域 |
| Google Vertex AI | `GOOGLE_CLOUD_API_KEY`、`GOOGLE_CLOUD_PROJECT` 或 `GCLOUD_PROJECT`、`GOOGLE_CLOUD_LOCATION`、`GOOGLE_APPLICATION_CREDENTIALS`。支持 ADC 连接状态及账号文件路径 |
| 动态扩展及 OAuth/订阅 | 字段与操作由固定 SDK 与被批准的 provider 声明提供。模型能用的连接方式以目录、地区、实际授权为准，注册未知字段留在允许作用域的高级编辑 |

Pi 的通用凭据顺序为运行时 key → 已存凭据 → `models.json` 的 `apiKey` → 提供方环境变量或云环境身份。扩展可提供自己的解析规则。`/logout` 清除本地已存凭据后，其它来源仍可能有效，GUI 重新探测并说明结果。认证测试区分本地解析与实际服务请求。 [凭据优先级](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/models.md) · [官方提供方配置](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/providers.md) · [支持的订阅方式](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/subscriptions.md)

## 6. Hadis 自有配置与验收

| Hadis 字段建议 | GUI / 范围 |
|---|---|
| `ui.locale`、`ui.appearance`、`ui.fontScale`、`ui.reduceMotion`、`ui.keybindings` | P12 Hadis 外观、中文/英文、快捷键选择，Hadis 用户偏好 |
| `workspace.profileId`、`workspace.activeMode`、`workspace.permissions`、`workspace.networkRules` | P01/P11 工作区信任和授权本机存储 |
| `privacy.indexContent`、`privacy.diagnosticRetentionDays`、`updates.channel` | P08/P15 本地偏好、索引和更新设置 |
| `credentials.ref` | P07/P10 受控引用，接口只返回类型和状态 |

**H08 的配置归属。** Hadis 身份是工作台宿主追加的固定规则，在 M2 的 P05 以只读来源展示。`.pi/SYSTEM.md` 沿用前言替换语义。`APPEND_SYSTEM.md` 优先使用受信项目文件，其次使用用户文件。工作区 `AGENTS.md` 按工作区指令发现规则与披露授权加载。M0 的配置检查以锁定的五份 schema 及配置对照为基线。P-A11 另外检查生效请求中的配置结果。[M0 退出条件](PRD.md#m0-exit)

P-A11.1 至 P-A11.3 在新建、JSONL v3 恢复及修改资源后重载时，核对初始和回传请求均含一次 Hadis 身份、`AGENTS.md` 与 `.pi/APPEND_SYSTEM.md` 各自的当前标记。重载后新标记替换旧标记。每个场景由 Pi `read` 读取授权目录的真实测试文件，接收端用调用 ID 匹配回传内容。P-A11.4 至 P-A11.7 分别验证旧会话、自定义 `.pi/SYSTEM.md`、披露授权和文件读取授权。提供方的请求头归属作为连接诊断记录。[P-A11 必跑场景](ARCHITECTURE.md#p-a11-cases)

实现时为每个 schema 叶、数组与并集替代注册 `file + pointerPattern + scope + control + renderGroup + defaultSource + activation + testId`。使用上游运行时核对约束，严格区分 schema 允许、Pi v1.8.0 运行有效、Hadis 可授权三种状态。CI 比对 pinned schema 以及公开 CLI/环境清单。检查缺列、孤立控件、枚举变化、历史迁移、作用域冲突、空值和未知值保留。每次升级至少做一次用户/项目双层生效对照、一个旧值迁移、一组敏感字段导出验收和完整 schema round-trip。设置页被禁用的操作仍提供原因、当前适用范围及恢复后路径。

M0-1 将固定 schema 与上游配置差异纳入基线证据。M0-2 将 H08 的实际请求验证关联 `P-A11`。M0-6 追踪这些证据到工作项、受影响字段或资源来源、用例和候选版本。接手配置任务时按字段路径读取本文件的对应章节，在对应里程碑的验收记录中关联字段、工作项、验收 ID 和待确认的配置行为，M0 记录保留在 `docs/M0_VALIDATION.md`。[接续流程](ARCHITECTURE.md#codex-resume) · [GitHub 合并检查](ARCHITECTURE.md#merge-gates)

<a id="m35-labels"></a>

### M3.5 品牌文案与配置入口

应用自有标题使用 Hadis，普通操作优先用简短动词。以下是目标文案，不表示产品已经改名。保持键名、作用域、优先级、生效时间及保存格式。全量核对见 [UI-05 与 UI-07](FEATURE_MATRIX.md#m35-coverage) 和[配置追踪](M3_5_UI_TRACE.md#settings)。

| 现有显示或语义 | 中文目标 | English | 必须保留的语义 |
|---|---|---|---|
| Pi 设置 | 设置（入口）／Hadis 设置（标题） | Settings / Hadis Settings | 用户／项目、来源、生效值、冲突、备份和高级编辑 |
| 打开文件夹 | 打开工作区 | Open workspace | 目录选择、最近记录、可访问性与授权流程不变 |
| 导入 Pi 配置 | 导入配置 | Import configuration | 选取真实来源，预览目标、危险条目和冲突，保留源文件 |
| Pi 选择 | 已配置工具 | Configured tools | 缺省显示「使用默认值」，显式空数组单独标为「配置为空」。分别呈现会话活跃工具与强制禁用状态 |
| Pi 主题 | 终端主题 | Terminal theme | `theme` 及原生主题文件。与 Hadis 界面主题分别保存 |
| Pi TUI 快捷键 | 终端快捷键 | Terminal shortcuts | `keybindings.json`、冲突检测和焦点范围。与应用快捷键独立 |
| Pi TUI 启动布局 | 终端启动布局 | Terminal startup layout | 保留 regular／fullscreen 的本次启动选择，区分持久配置 `tuiMode` 与单次启动参数 |
| 打开 Pi 兼容终端 | 打开兼容终端 | Open compatibility terminal | 启动前展示真实命令、工作目录、独立配置和资源权限，单独确认 |
| Pi 兼容模式 | 兼容模式 · 本机账户权限 | Compatibility mode · Local account permissions | 持续显示当前模式和权限，同时可查看实际运行目标及命令 |
| 当前 Pi 未识别 | 当前版本未识别 | Unrecognized by this version | 技术详情说明引擎和原字段，保留未知值及校验错误 |
| 保存此层 Pi 设置？ | 保存此层设置？ | Save settings for this scope? | 对话框保留目标层、文件位置、差异和写入影响 |
| 引擎信息 | 内置引擎 | Built-in engine | 在技术详情查看真实来源、版本和许可。P15 由 M4 交付 |

- 检查 `zh-CN` 与 `en` 的窗口、按钮、菜单、命令面板、对话框、占位符、提示、状态、错误和恢复操作、权限审批、无障碍名称与说明。Hadis 提供的错误摘要使用本地化文案，必要的脱敏原文放在技术详情。禁止在代码库或渲染时全局替换 Pi。
- Pi SDK 和 CLI 的真实名称、`.pi`、`pi-agent`、`PI_*` 环境变量、包名、可执行文件、文件路径、JSON 键、JSONL、协议、技术版本、第三方许可与声明、原始日志、用户或扩展内容和原生终端输出保留原文。一般设置页用「配置文件」收起长路径，详情和复制仍为真实值。涉及授权时直接显示所需目标和范围，凭据继续脱敏。
- 兼容模式的确认和持续状态须明示本机账户权限。审批直接展示操作、目录或网络目的地、执行资源、变更预览、影响和拒绝入口。技术详情不得隐藏决策所需信息，也不得将敏感值暴露给未获准的界面、剪贴板或日志。
- 逐字段记录原配置键、旧入口、新入口、作用域、用例及结果。保留搜索旧技术键的能力。迁移界面不重命名磁盘目录、模型工具或 CLI，也不改变 H08 的身份规则、工作区指令来源或披露授权。

## 7. models.json 逐项映射 · P07

`providers.*` 新建提供方需要端点和有效 API（可从模型层获得 API）。`models[]` 新建或替换同 ID 模型，`modelOverrides.*` 按 ID 对既有模型改元数据，未知 ID 由 Pi 忽略。模型覆盖可包含部分价格与能力字段，是否合并以及何时生效由 `ModelRuntime` 处理。打开模型选择器或请求刷新时重新加载配置，已在飞行的请求使用启动时快照。`apiKey` 与头值可用字面量、环境插值或授权命令。敏感值存储、用途和导出规则见架构文档。运行时可能按 provider、API 或 URL 推断默认。`schema 默认` 标注的是生成文件中的显式注解，未设项由 Pi 解析。

[Pi 模型配置参考](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/models-configuration.md) · [ModelConfig 实现](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/model-config.ts)

### 提供方与模型入口

| 路径 | Schema 与默认 | 控件 |
|---|---|---|
| `$schema` | `string` | 文件格式项 |
| `providers` | `object` | 提供方字典 |
| `providers.*` | `object` | 提供方卡片，键为 provider ID |
| `providers.*.name` | `string`；长度 ≥ 1 | 文本输入 |
| `providers.*.baseUrl` | `string`；长度 ≥ 1 | 端点 URL 输入与预览 |
| `providers.*.apiKey` | `string`；长度 ≥ 1 | 敏感值或环境引用的受限编辑器 |
| `providers.*.api` | `string`；长度 ≥ 1 | API 类型下拉及扩展协议输入 |
| `providers.*.oauth` | `"radius"` | 选项选择，保留继承 |
| `providers.*.headers` | `object` | 请求头表 |
| `providers.*.headers.*` | `string` | 敏感值或环境引用的受限编辑器 |
| `providers.*.compat` | `object` | 子表单，保留继承 |
| `providers.*.authHeader` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `providers.*.models` | `array` | 模型列表，可新增与替换 |
| `providers.*.models[]` | `object`；必填 `id` | 单一模型表单 |
| `providers.*.modelOverrides` | `object` | 已有模型覆盖字典 |
| `providers.*.modelOverrides.*` | `object` | 按已知模型 ID 编辑 |

### 模型与已有模型覆盖字段

下表相对路径的「模型」前缀为 `providers.*.models[]`，「覆盖」前缀为 `providers.*.modelOverrides.*`。有两列对应的类型时各用独立校验。空值语义由 Pi 保留。每个思考等级的请求参数在合适的 OpenAI-compatible API 上应用。价格和图像限制只在支持的 API 生效。

| 相对路径 | 模型 | 覆盖 | 控件 |
|---|---|---|---|
| `id` | `string`；长度 ≥ 1 | — | API 模型 ID 输入 |
| `name` | `string`；长度 ≥ 1 | `string`；长度 ≥ 1 | 文本输入 |
| `api` | `string`；长度 ≥ 1 | — | API 类型下拉及扩展协议输入 |
| `baseUrl` | `string`；长度 ≥ 1 | — | 端点 URL 输入与预览 |
| `reasoning` | `boolean`；schema 默认 `false` | `boolean` | 开启／关闭／继承 |
| `thinkingLevelMap` | `object` | `object` | 子表单，保留继承 |
| `thinkingLevelMap.off` | `string` / `null` | `string` / `null` | 提供方等级值／隐藏此级别／继承 |
| `thinkingLevelMap.minimal` | `string` / `null` | `string` / `null` | 提供方等级值／隐藏此级别／继承 |
| `thinkingLevelMap.low` | `string` / `null` | `string` / `null` | 提供方等级值／隐藏此级别／继承 |
| `thinkingLevelMap.medium` | `string` / `null` | `string` / `null` | 提供方等级值／隐藏此级别／继承 |
| `thinkingLevelMap.high` | `string` / `null` | `string` / `null` | 提供方等级值／隐藏此级别／继承 |
| `thinkingLevelMap.xhigh` | `string` / `null` | `string` / `null` | 提供方等级值／隐藏此级别／继承 |
| `thinkingLevelMap.max` | `string` / `null` | `string` / `null` | 提供方等级值／隐藏此级别／继承 |
| `input` | `array`；schema 默认 `["text"]` | `array` | 文字／图片输入能力多选 |
| `input[]` | `"text"` / `"image"` | `"text"` / `"image"` | 选项选择，保留继承 |
| `inputLimits` | `object` | `object` | 子表单，保留继承 |
| `inputLimits.maxRequestBytes` | `integer`；≥ 1 | `integer`；≥ 1 | 大小输入（字节） |
| `inputLimits.images` | `object` | `object` | 子表单，保留继承 |
| `inputLimits.images.resize` | `object` | `object` | 子表单，保留继承 |
| `inputLimits.images.resize.maxWidth` | `integer`；≥ 1 | `integer`；≥ 1 | 尺寸输入（像素） |
| `inputLimits.images.resize.maxHeight` | `integer`；≥ 1 | `integer`；≥ 1 | 尺寸输入（像素） |
| `inputLimits.images.resize.maxBytes` | `integer`；≥ 1 | `integer`；≥ 1 | 大小输入（字节） |
| `inputLimits.images.resize.jpegQuality` | `integer`；≥ 1，≤ 100 | `integer`；≥ 1，≤ 100 | 数值输入及继承 |
| `inputLimits.images.maxPerMessage` | `integer`；≥ 1 | `integer`；≥ 1 | 数值输入及继承 |
| `inputLimits.images.maxPerRequest` | `integer`；≥ 1 | `integer`；≥ 1 | 数值输入及继承 |
| `cost` | `object`；必填 `input`、`output`、`cacheRead`、`cacheWrite` | `object` | 子表单，保留继承 |
| `cost.input` | `number` | `number` | 价格输入（USD / 百万 token） |
| `cost.output` | `number` | `number` | 价格输入（USD / 百万 token） |
| `cost.cacheRead` | `number` | `number` | 价格输入（USD / 百万 token） |
| `cost.cacheWrite` | `number` | `number` | 价格输入（USD / 百万 token） |
| `cost.imageOutput` | `number` | `number` | 价格输入（USD / 百万 token） |
| `cost.tiers` | `array` | `array` | 可增删及排序列表 |
| `cost.tiers[]` | `object`；必填 `inputTokensAbove`、`input`、`output`、`cacheRead`、`cacheWrite` | `object`；必填 `inputTokensAbove`、`input`、`output`、`cacheRead`、`cacheWrite` | 子表单，保留继承 |
| `cost.tiers[].inputTokensAbove` | `number` | `number` | 数值输入及继承 |
| `cost.tiers[].input` | `number` | `number` | 价格输入（USD / 百万 token） |
| `cost.tiers[].output` | `number` | `number` | 价格输入（USD / 百万 token） |
| `cost.tiers[].cacheRead` | `number` | `number` | 价格输入（USD / 百万 token） |
| `cost.tiers[].cacheWrite` | `number` | `number` | 价格输入（USD / 百万 token） |
| `promptCache` | `object` | `object` | 子表单，保留继承 |
| `promptCache.short` | `number` | `number` | 缓存时长输入（秒） |
| `promptCache.long` | `number` | `number` | 缓存时长输入（秒） |
| `contextWindow` | `number`；schema 默认 `128000` | `number` | 数值输入及继承 |
| `maxTokens` | `number`；schema 默认 `16384` | `number` | 数值输入及继承 |
| `samplingParams` | `object` | `object` | 子表单，保留继承 |
| `samplingParams.*` | JSON 值 | JSON 值 | 请求参数的 JSON 值编辑器 |
| `samplingParamsByThinkingLevel` | `object` | `object` | 子表单，保留继承 |
| `samplingParamsByThinkingLevel.off` | `object` | `object` | 子表单，保留继承 |
| `samplingParamsByThinkingLevel.off.*` | JSON 值 | JSON 值 | 请求参数的 JSON 值编辑器 |
| `samplingParamsByThinkingLevel.minimal` | `object` | `object` | 子表单，保留继承 |
| `samplingParamsByThinkingLevel.minimal.*` | JSON 值 | JSON 值 | 请求参数的 JSON 值编辑器 |
| `samplingParamsByThinkingLevel.low` | `object` | `object` | 子表单，保留继承 |
| `samplingParamsByThinkingLevel.low.*` | JSON 值 | JSON 值 | 请求参数的 JSON 值编辑器 |
| `samplingParamsByThinkingLevel.medium` | `object` | `object` | 子表单，保留继承 |
| `samplingParamsByThinkingLevel.medium.*` | JSON 值 | JSON 值 | 请求参数的 JSON 值编辑器 |
| `samplingParamsByThinkingLevel.high` | `object` | `object` | 子表单，保留继承 |
| `samplingParamsByThinkingLevel.high.*` | JSON 值 | JSON 值 | 请求参数的 JSON 值编辑器 |
| `samplingParamsByThinkingLevel.xhigh` | `object` | `object` | 子表单，保留继承 |
| `samplingParamsByThinkingLevel.xhigh.*` | JSON 值 | JSON 值 | 请求参数的 JSON 值编辑器 |
| `samplingParamsByThinkingLevel.max` | `object` | `object` | 子表单，保留继承 |
| `samplingParamsByThinkingLevel.max.*` | JSON 值 | JSON 值 | 请求参数的 JSON 值编辑器 |
| `headers` | `object` | `object` | 敏感值或环境引用的受限编辑器 |
| `headers.*` | `string` | `string` | 敏感值或环境引用的受限编辑器 |
| `compat` | `object` | `object` | 子表单，保留继承 |

### 各 API 的 compat 字段

下表每行适用三个位置 `providers.*.compat`、`providers.*.models[].compat`、`providers.*.modelOverrides.*.compat`。提供方为默认，模型的显式选项继承或覆盖相同字段。P07 的高级选项先按实际 API 筛选，保留「显示全部」和 JSON 视图。默认值是 schema 注解，若该字段供多个 API 使用，实际运行时默认随 API。启用请求行为前由 SDK 解析对应字段。额外 compat 键保留在高级编辑器。

| 相对路径 | Schema 与默认 | 控件 |
|---|---|---|
| `supportsStore` | `boolean` | 开启／关闭／继承 |
| `supportsDeveloperRole` | `boolean` | 开启／关闭／继承 |
| `supportsReasoningEffort` | `boolean` | 开启／关闭／继承 |
| `supportsUsageInStreaming` | `boolean`；schema 默认 `true` | 开启／关闭／继承 |
| `supportsFinishReason` | `boolean`；schema 默认 `true` | 开启／关闭／继承 |
| `maxTokensField` | `"max_completion_tokens"` / `"max_tokens"` | 选项选择，保留继承 |
| `requiresToolResultName` | `boolean` | 开启／关闭／继承 |
| `requiresAssistantAfterToolResult` | `boolean` | 开启／关闭／继承 |
| `requiresNonNullAssistantContent` | `boolean` | 开启／关闭／继承 |
| `requiresToolsWithToolHistory` | `boolean` | 开启／关闭／继承 |
| `requiresThinkingAsText` | `boolean` | 开启／关闭／继承 |
| `requiresReasoningContentOnAssistantMessages` | `boolean` | 开启／关闭／继承 |
| `thinkingFormat` | `"openai"` / `"openrouter"` / `"deepseek"` / `"ant-ling"` / `"together"` / `"baseten"` / `"zai"` / `"qwen"` / `"chat-template"` / `"qwen-chat-template"` / `"string-thinking"` | 选项选择，保留继承 |
| `chatTemplateKwargs` | `object` | 子表单，保留继承 |
| `chatTemplateKwargs.*` | `string` / `number` / `boolean` / `null` / `object`；必填 `$var` | 按联合类型选择输入方式 |
| `chatTemplateKwargs.*.$var` | `"thinking.enabled"` / `"thinking.effort"` / `"thinking.budget"` | 选项选择，保留继承 |
| `chatTemplateKwargs.*.omitWhenOff` | `boolean` | 开启／关闭／继承 |
| `chatTemplateArgs` | `object` | 子表单，保留继承 |
| `chatTemplateArgs.*` | `string` / `number` / `boolean` / `null` / `object`；必填 `$var` | 按联合类型选择输入方式 |
| `chatTemplateArgs.*.$var` | `"thinking.enabled"` / `"thinking.effort"` / `"thinking.budget"` | 选项选择，保留继承 |
| `chatTemplateArgs.*.omitWhenOff` | `boolean` | 开启／关闭／继承 |
| `openRouterRouting` | `object` | 子表单，保留继承 |
| `openRouterRouting.allow_fallbacks` | `boolean`；schema 默认 `true` | 开启／关闭／继承 |
| `openRouterRouting.require_parameters` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `openRouterRouting.data_collection` | `"deny"` / `"allow"`；schema 默认 `"allow"` | 选项选择，保留继承 |
| `openRouterRouting.zdr` | `boolean` | 开启／关闭／继承 |
| `openRouterRouting.enforce_distillable_text` | `boolean` | 开启／关闭／继承 |
| `openRouterRouting.order` | `array` | 可增删及排序列表 |
| `openRouterRouting.order[]` | `string` | 文本输入 |
| `openRouterRouting.only` | `array` | 可增删及排序列表 |
| `openRouterRouting.only[]` | `string` | 文本输入 |
| `openRouterRouting.ignore` | `array` | 可增删及排序列表 |
| `openRouterRouting.ignore[]` | `string` | 文本输入 |
| `openRouterRouting.quantizations` | `array` | 可增删及排序列表 |
| `openRouterRouting.quantizations[]` | `string` | 文本输入 |
| `openRouterRouting.sort` | `string` / `object` | 按联合类型选择输入方式 |
| `openRouterRouting.sort.by` | `string` | 文本输入 |
| `openRouterRouting.sort.partition` | `string` / `null`；schema 默认 `"model"` | 按联合类型选择输入方式 |
| `openRouterRouting.max_price` | `object` | 子表单，保留继承 |
| `openRouterRouting.max_price.prompt` | `number` / `string` | 按联合类型选择输入方式 |
| `openRouterRouting.max_price.completion` | `number` / `string` | 按联合类型选择输入方式 |
| `openRouterRouting.max_price.image` | `number` / `string` | 按联合类型选择输入方式 |
| `openRouterRouting.max_price.audio` | `number` / `string` | 按联合类型选择输入方式 |
| `openRouterRouting.max_price.request` | `number` / `string` | 按联合类型选择输入方式 |
| `openRouterRouting.preferred_min_throughput` | `number` / `object` | 按联合类型选择输入方式 |
| `openRouterRouting.preferred_min_throughput.p50` | `number` | 数值输入及继承 |
| `openRouterRouting.preferred_min_throughput.p75` | `number` | 数值输入及继承 |
| `openRouterRouting.preferred_min_throughput.p90` | `number` | 数值输入及继承 |
| `openRouterRouting.preferred_min_throughput.p99` | `number` | 数值输入及继承 |
| `openRouterRouting.preferred_max_latency` | `number` / `object` | 按联合类型选择输入方式 |
| `openRouterRouting.preferred_max_latency.p50` | `number` | 数值输入及继承 |
| `openRouterRouting.preferred_max_latency.p75` | `number` | 数值输入及继承 |
| `openRouterRouting.preferred_max_latency.p90` | `number` | 数值输入及继承 |
| `openRouterRouting.preferred_max_latency.p99` | `number` | 数值输入及继承 |
| `vercelGatewayRouting` | `object` | 子表单，保留继承 |
| `vercelGatewayRouting.only` | `array` | 可增删及排序列表 |
| `vercelGatewayRouting.only[]` | `string` | 文本输入 |
| `vercelGatewayRouting.order` | `array` | 可增删及排序列表 |
| `vercelGatewayRouting.order[]` | `string` | 文本输入 |
| `zaiToolStream` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `thinkingTokenBudgetField` | `"thinking_token_budget"` / `"thinking_budget"` / `"thinking_budget_tokens"` | 选项选择，保留继承 |
| `supportsThinkingTokenBudget` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `supportsOpenAIGrammarTools` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `supportsMidConvoSystemMessages` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `supportsMidConvoToolAdditions` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `supportsStrictMode` | `boolean` | 开启／关闭／继承 |
| `cacheControlFormat` | `"anthropic"` | 选项选择，保留继承 |
| `sendSessionAffinityHeaders` | `boolean` | 开启／关闭／继承 |
| `sessionAffinityFormat` | `"openai"` / `"openai-nosession"` / `"openrouter"` | 选项选择，保留继承 |
| `promptCacheKeyMode` | `"auto"` / `"enabled"` / `"disabled"` | 选项选择，保留继承 |
| `supportsLongCacheRetention` | `boolean` | 开启／关闭／继承 |
| `vllmPriority` | `number` | 数值输入及继承 |
| `supportsAdditionalTools` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `supportsToolSearch` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `supportsExplicitPromptCacheMode` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `supportsMidConvoEffort` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `supportsMaxOutputTokens` | `boolean`；schema 默认 `true` | 开启／关闭／继承 |
| `supportsEagerToolInputStreaming` | `boolean`；schema 默认 `true` | 开启／关闭／继承 |
| `supportsCacheControlOnTools` | `boolean`；schema 默认 `true` | 开启／关闭／继承 |
| `supportsTemperature` | `boolean`；schema 默认 `true` | 开启／关闭／继承 |
| `forceAdaptiveThinking` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `allowEmptySignature` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `supportsStrictTools` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `supportsMidConvoToolChanges` | `boolean`；schema 默认 `false` | 开启／关闭／继承 |
| `supportsMessageThreads` | `boolean` | 开启／关闭／继承 |
| `allowedFallbackModels` | `array` | 备选模型与价格表 |
| `allowedFallbackModels[]` | `object`；必填 `provider`、`model`、`cost` | 子表单，保留继承 |
| `allowedFallbackModels[].provider` | `string`；长度 ≥ 1 | 文本输入 |
| `allowedFallbackModels[].model` | `string`；长度 ≥ 1 | 文本输入 |
| `allowedFallbackModels[].cost` | `object`；必填 `input`、`output`、`cacheRead`、`cacheWrite` | 备选模型价格与 token 阈值输入 |
| `allowedFallbackModels[].cost.input` | `number` | 备选模型价格与 token 阈值输入 |
| `allowedFallbackModels[].cost.output` | `number` | 备选模型价格与 token 阈值输入 |
| `allowedFallbackModels[].cost.cacheRead` | `number` | 备选模型价格与 token 阈值输入 |
| `allowedFallbackModels[].cost.cacheWrite` | `number` | 备选模型价格与 token 阈值输入 |
| `allowedFallbackModels[].cost.imageOutput` | `number` | 备选模型价格与 token 阈值输入 |
| `allowedFallbackModels[].cost.tiers` | `array` | 可增删及排序列表 |
| `allowedFallbackModels[].cost.tiers[]` | `object`；必填 `inputTokensAbove`、`input`、`output`、`cacheRead`、`cacheWrite` | 子表单，保留继承 |
| `allowedFallbackModels[].cost.tiers[].inputTokensAbove` | `number` | 备选模型价格与 token 阈值输入 |
| `allowedFallbackModels[].cost.tiers[].input` | `number` | 备选模型价格与 token 阈值输入 |
| `allowedFallbackModels[].cost.tiers[].output` | `number` | 备选模型价格与 token 阈值输入 |
| `allowedFallbackModels[].cost.tiers[].cacheRead` | `number` | 备选模型价格与 token 阈值输入 |
| `allowedFallbackModels[].cost.tiers[].cacheWrite` | `number` | 备选模型价格与 token 阈值输入 |
| `supportsReasoningReplay` | `boolean`；schema 默认 `true` | 开启／关闭／继承 |
| `imageInput` | `"assets"` / `"images"` / `"state-image-urls"` | 选项选择，保留继承 |
| `sendImageOptInHeader` | `boolean` | 开启／关闭／继承 |

本节通过 schema 展开覆盖 454 个去重路径（含组容器、数组项及动态键）。

## 8. keybindings.json 逐项映射 · P12

下表全部原生动作在「终端快捷键」中各占一行，均用按键录制、备用键列表、冲突提示及恢复默认控件。配置键是文件中的字面名称。保存接受一个键字符串或数组，`[]` 显式关闭，省略回到 Pi 平台默认。Pi 允许 `ctrl`、`shift`、`alt`、`super` 与支持的键名，键序和键符按上游校验。TUI 用 `/reload` 重读。终端捕获结果、Windows/WSL 行为和 GUI 键位通过独立测试。

| 字段 | 控件 |
|---|---|
| `$schema` | Schema 引用 |
| 扩展注册 action ID | 新增映射行，按 Pi 允许的字符串或数组存储，显示扩展来源及运行时状态 |

| Pi action | 文档默认键，实际以运行平台为准 |
|---|---|
| `tui.editor.cursorUp` | `up` |
| `tui.editor.cursorDown` | `down` |
| `tui.editor.historyPrevious` | 未分配 |
| `tui.editor.historyNext` | 未分配 |
| `tui.editor.cursorLeft` | `left`, `ctrl+b` |
| `tui.editor.cursorRight` | `right`, `ctrl+f` |
| `tui.editor.cursorWordLeft` | `alt+left`, `ctrl+left`, `alt+b` |
| `tui.editor.cursorWordRight` | `alt+right`, `ctrl+right`, `alt+f` |
| `tui.editor.cursorLineStart` | `home`, `ctrl+a` |
| `tui.editor.cursorLineEnd` | `end`, `ctrl+e` |
| `tui.editor.jumpForward` | `ctrl+]` |
| `tui.editor.jumpBackward` | `ctrl+alt+]` |
| `tui.editor.pageUp` | `pageUp`, `ctrl+pageUp` |
| `tui.editor.pageDown` | `pageDown`, `ctrl+pageDown` |
| `tui.editor.deleteCharBackward` | `backspace`, `shift+backspace` |
| `tui.editor.deleteCharForward` | `delete`, `shift+delete`, `ctrl+d` |
| `tui.editor.deleteWordBackward` | `ctrl+w`, `alt+backspace` |
| `tui.editor.deleteWordForward` | `alt+d`, `alt+delete` |
| `tui.editor.deleteToLineStart` | `ctrl+u` |
| `tui.editor.deleteToLineEnd` | `ctrl+k` |
| `tui.editor.yank` | `ctrl+y` |
| `tui.editor.yankPop` | `alt+y` |
| `tui.editor.undo` | `ctrl+-` (`ctrl+z` 在 Windows; `alt+z` on WSL) |
| `tui.input.newLine` | `shift+enter`, `ctrl+j` |
| `tui.input.submit` | `enter` |
| `tui.input.tab` | `tab` |
| `tui.input.copy` | `ctrl+c` |
| `tui.select.up` | `up` |
| `tui.select.down` | `down` |
| `tui.select.pageUp` | `pageUp` |
| `tui.select.pageDown` | `pageDown` |
| `tui.select.confirm` | `enter` |
| `tui.select.cancel` | `escape`, `ctrl+c` |
| `tui.altScreen.pageUp` | `pageUp` |
| `tui.altScreen.pageDown` | `pageDown` |
| `tui.altScreen.halfPageUp` | 未分配 |
| `tui.altScreen.halfPageDown` | 未分配 |
| `tui.altScreen.lineUp` | 未分配 |
| `tui.altScreen.lineDown` | 未分配 |
| `tui.altScreen.previousPrompt` | `ctrl+shift+up`, `ctrl+up` (`ctrl+up` only 在 Windows/WSL) |
| `tui.altScreen.nextPrompt` | `ctrl+shift+down`, `ctrl+down` (`ctrl+down` only 在 Windows/WSL) |
| `tui.altScreen.search` | `ctrl+shift+f` (`ctrl+f` 在 Windows/WSL) |
| `tui.altScreen.searchNext` | `enter`, `ctrl+g` |
| `tui.altScreen.searchPrevious` | `shift+enter`, `ctrl+shift+g` |
| `tui.altScreen.searchClose` | `escape` |
| `tui.altScreen.top` | `ctrl+home` |
| `tui.altScreen.bottom` | `ctrl+end` |
| `app.interrupt` | `escape` |
| `app.clear` | `ctrl+c` |
| `app.exit` | `ctrl+d` |
| `app.suspend` | `ctrl+z` (None 在 Windows) |
| `app.thinking.cycle` | `shift+tab` |
| `app.thinking.save` | `ctrl+s` |
| `app.model.cycleForward` | `ctrl+p` |
| `app.model.cycleBackward` | `shift+ctrl+p` (`alt+p` 在 Windows/WSL) |
| `app.model.select` | `ctrl+l` |
| `app.tools.expand` | `ctrl+o` |
| `app.thinking.toggle` | `ctrl+t` |
| `app.session.toggleNamedFilter` | `ctrl+n` |
| `app.editor.external` | `ctrl+g` |
| `app.message.copy` | `ctrl+x` |
| `app.message.followUp` | `alt+enter` (`ctrl+q` 在 Windows/WSL) |
| `app.message.dequeue` | `alt+up` (`alt+q` 在 Windows/WSL) |
| `app.clipboard.pasteImage` | `ctrl+v` (`alt+v`, `ctrl+v` 在 Windows/WSL) |
| `app.session.new` | 未分配 |
| `app.session.tree` | 未分配 |
| `app.session.fork` | 未分配 |
| `app.session.resume` | 未分配 |
| `app.tree.foldOrUp` | `ctrl+left`, `alt+left` |
| `app.tree.unfoldOrDown` | `ctrl+right`, `alt+right` |
| `app.tree.editLabel` | `shift+l` |
| `app.tree.toggleLabelTimestamp` | `shift+t` |
| `app.session.togglePath` | `ctrl+p` |
| `app.session.toggleSort` | `ctrl+s` |
| `app.session.rename` | `ctrl+r` |
| `app.session.delete` | `ctrl+d` |
| `app.session.deleteNoninvasive` | `ctrl+backspace` |
| `app.models.save` | `ctrl+s` |
| `app.models.enableAll` | `ctrl+a` |
| `app.models.clearAll` | `ctrl+x` |
| `app.models.toggleProvider` | `ctrl+p` |
| `app.models.reorderUp` | `alt+up` |
| `app.models.reorderDown` | `alt+down` |
| `app.tree.filter.default` | `ctrl+d` |
| `app.tree.filter.noTools` | `ctrl+t` |
| `app.tree.filter.userOnly` | `ctrl+u` |
| `app.tree.filter.labeledOnly` | `ctrl+l` |
| `app.tree.filter.all` | `ctrl+a` |
| `app.tree.filter.cycleForward` | `ctrl+o` |
| `app.tree.filter.cycleBackward` | `shift+ctrl+o` |

基线包含 90 个具名动作。这些动作使用同一种绑定形状，另允许扩展动态键。
[键位文档](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/keybindings.md) · [键位 schema 生成定义](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/keybindings-schema.ts)

## 9. 主题 JSON 逐项映射 · P12

每个颜色槽有色板、取色输入、变量选择、ANSI 数值和终端默认选项。`ColorValue` 允许 #RGB/#RRGGBB、OKLCH、OKHSL、变量名、整数 0–255 或空字符串。校验未定义变量与引用循环，显示终端颜色与导出预览。保存后可重载原生主题。浅色与深色配对在 `settings.json` 的 `theme` 字段设置。

| 路径 | 要求与控件 |
|---|---|
| `$schema` | Schema 引用 |
| `name` | 必填名称；唯一，排除含 `/` 与保留名 `system` |
| `appearance` | `light/dark` 或自动识别 |
| `vars`、`vars.*` | 可增删的变量字典，每项为颜色值 |
| `colors` | 必填颜色组，控件按下表顺序 |
| `export` | HTML 导出配色组，可选 |
| `export.pageBg` | HTML 页面背景颜色 |
| `export.cardBg` | HTML 卡片背景颜色 |
| `export.infoBg` | HTML 信息区背景颜色 |

| 颜色路径 | 控件约束 |
|---|---|
| `colors.accent` | 必填颜色 |
| `colors.border` | 必填颜色 |
| `colors.borderAccent` | 必填颜色 |
| `colors.borderMuted` | 必填颜色 |
| `colors.success` | 必填颜色 |
| `colors.error` | 必填颜色 |
| `colors.warning` | 必填颜色 |
| `colors.muted` | 必填颜色 |
| `colors.dim` | 必填颜色 |
| `colors.text` | 必填颜色 |
| `colors.thinkingText` | 必填颜色 |
| `colors.scrollbarTrack` | 可选，继承 `muted` |
| `colors.scrollbarThumb` | 可选，继承 `text` |
| `colors.selectedBg` | 必填颜色 |
| `colors.searchMatchBg` | 可选，继承 `selectedBg` |
| `colors.searchMatchText` | 可选，继承 `text` |
| `colors.userMessageBg` | 必填颜色 |
| `colors.userMessageText` | 必填颜色 |
| `colors.customMessageBg` | 必填颜色 |
| `colors.customMessageText` | 必填颜色 |
| `colors.customMessageLabel` | 必填颜色 |
| `colors.toolPendingBg` | 必填颜色 |
| `colors.toolSuccessBg` | 必填颜色 |
| `colors.toolErrorBg` | 必填颜色 |
| `colors.toolTitle` | 必填颜色 |
| `colors.toolOutput` | 必填颜色 |
| `colors.mdHeading` | 必填颜色 |
| `colors.mdLink` | 必填颜色 |
| `colors.mdLinkUrl` | 必填颜色 |
| `colors.mdCode` | 必填颜色 |
| `colors.mdCodeBlock` | 必填颜色 |
| `colors.mdCodeBlockBorder` | 必填颜色 |
| `colors.mdQuote` | 必填颜色 |
| `colors.mdQuoteBorder` | 必填颜色 |
| `colors.mdHr` | 必填颜色 |
| `colors.mdListBullet` | 必填颜色 |
| `colors.toolDiffAdded` | 必填颜色 |
| `colors.toolDiffRemoved` | 必填颜色 |
| `colors.toolDiffContext` | 必填颜色 |
| `colors.syntaxComment` | 必填颜色 |
| `colors.syntaxKeyword` | 必填颜色 |
| `colors.syntaxFunction` | 必填颜色 |
| `colors.syntaxVariable` | 必填颜色 |
| `colors.syntaxString` | 必填颜色 |
| `colors.syntaxNumber` | 必填颜色 |
| `colors.syntaxType` | 必填颜色 |
| `colors.syntaxOperator` | 必填颜色 |
| `colors.syntaxPunctuation` | 必填颜色 |
| `colors.thinkingOff` | 必填颜色 |
| `colors.thinkingMinimal` | 必填颜色 |
| `colors.thinkingLow` | 必填颜色 |
| `colors.thinkingMedium` | 必填颜色 |
| `colors.thinkingHigh` | 必填颜色 |
| `colors.thinkingXhigh` | 必填颜色 |
| `colors.thinkingMax` | 可选，继承 `thinkingXhigh` |
| `colors.bashMode` | 必填颜色 |

共 56 个内置颜色槽，其中 51 个必填。主题支持独立命名和预览。Hadis 界面主题与原生 Pi 主题各自写入所属配置。
[Pi 主题规则](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/themes.md)
