# Hadis 配置映射

> 实施及测试规格。依据 Pi Coding Agent `v1.8.0`（`867444aa64f64a5dd69efe74a620530fa5fd37ea`）生成并核对；产品侧全部待实现、待测试。

与[设置和凭据需求](PRD.md#req-cfg-01)、[配置事务](ARCHITECTURE.md#config-transaction)及[配置功能验收](FEATURE_MATRIX.md#features-config)配套。JSON 路径中 `{*}` 代表 map 中每个动态键，`[]` 代表数组每项。主题和快捷键的显示名以当前语言本地化，字段标识保留原名。对动态 map 用一个定义行和多个 key fixture，属性出现于多个合法父层时按路径分别验证。

M1 使用固定字段登记并验收 [REQ-CFG-01 的常用项](PRD.md#req-cfg-01)。全部公开可写项的图形化读写及实际应用属于 [REQ-CFG-03 的 M2 退出条件](PRD.md#req-cfg-03)，以本表的逐字段测试记录验收。

[固定 Schema](#schema-baseline) · [作用域](#scope-application) · [Settings](#settings-fields) · [Models](#models-fields) · [MCP](#mcp-fields) · [快捷键](#keyboard-fields) · [主题](#theme-fields) · [凭据和资源](#resource-fields) · [运行期接口](#runtime-fields) · [CLI](#cli-fields) · [环境变量](#env-fields) · [Provider 令牌](#provider-env)

<a name="schema-baseline"></a>

## 基线与来源

以下五个是固定提交发布目录里的官方 JSON Schema（draft 2020-12）。编辑器可写上游 URL 注解。Hadis 在运行时使用本地固定副本。

| 配置 | 固定提交文件 | SHA-256 |
| --- | --- | --- |
| `settings.json` | [settings.schema.json](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/schemas/settings.schema.json) | `febfb4246c9adfb60795b32a0645c15aae1bf5a26bc5340c80c468e4a7057089` |
| `models.json` | [models.schema.json](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/schemas/models.schema.json) | `efc75d98adbcf641219b90dc63940b9e793b6432d13a043302eeb85d5a875032` |
| `mcp.json` | [mcp.schema.json](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/schemas/mcp.schema.json) | `c6f662f5d81c251fcd6d34ded709f6ee723325c5f06df27eb0d41c814966f2e2` |
| `keybindings.json` | [keybindings.schema.json](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/schemas/keybindings.schema.json) | `46d494b2493cd9fcf957d352aac653fe6f04121254f34033a5664e7c8f9928aa` |
| 主题 `*.json` | [theme.schema.json](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/schemas/theme.schema.json) | `f526a690b63c6303296f683c9df6077ddc290ee9acb1bc27eedef169c0caad59` |

其他固定来源包括 [Settings 参考](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/settings.md)、[实际默认](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/settings-defaults.ts)、[设置读写和迁移](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/settings-manager.ts)、[模型字段参考](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/models-configuration.md)、[MCP 加载器](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/extensions/mcp/config.ts)、[环境变量](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/environment-variables.md)、[Providers](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/providers.md)和[项目配置/资源](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/configuration.md)。

<a name="scope-application"></a>

## 作用域、应用时点和回归规则

| 记号 | 含义 |
| --- | --- |
| G / P / S / L | G = Pi agentDir（用户或指定配置档）；P = 当前工作目录 `.pi` 的项目文件，经信任；S = 会话状态或本次运行覆写；L = 启动参数/子进程环境。不同工作目录和配置档单独求值 |
| H / W | H = Hadis 独有配置档/应用偏好；W = 资源文件其所在作用域（用户、项目、包装或显式资源）；包内资源的修改权限取决于实际安装来源 |
| I / N / R / B | I = 可立即反映到界面或明确的原生 API；N = 下次请求/操作；R = 空闲重载或重建所用服务，需获取应用回执；B = 新会话或重启运行进程，具体见单元格 |
| T / E / O / M | T = 直接影响 Pi TUI；E = 影响嵌入式或外部 CLI 运行；O = 只读、自动管理或仅诊断；M = 迁移兼容。可与 I/N/R/B 组合 |
| 缺省列 | `—` = 无已核实的固定默认，可能为空、由上下文推导或由上游能力决定，保存时保留省略状态。标为“schema”的值用于编辑器解释；实际 API/目录/环境可能另行决定 |
| 校验列 | 给出的 schema 数值约束和枚举按固定 schema 执行。执行相关字段同时按 Pi runtime 检查可达性、来源和相互约束。收紧安全输入或 UI 控件时标出 Hadis 侧处理，并可原样保存已知旧配置或查看诊断 |

- 基础设置是 G → P 对象递归合并。普通数组被后级替换，资源的有效值还由资源管理器按照用户/项目两套来源扫描和合并，项目来源优先依赖包身份和资源类型。`defaultTools` 独有继承/修饰规则。`httpProxy`、`cacheWarming`、`defaultProjectTrust`、`selfUpdateCommand` 分别检查 G 的语义。项目 `sessionDir` 有上游启动阶段的例外。用户与项目都存在 `SYSTEM.md` 或 `APPEND_SYSTEM.md` 时，受信项目文件分别覆盖用户同名文件。普通上下文文件按发现顺序加载，项目上下文可能在拒绝信任后仍加载。`models.json`、`auth.json`、`keybindings.json` 在锁版的官方约定中属于 G。
- 生效优先级按字段显示，保留 Startup 与 Session 的差别。`--agent-dir` > `PI_CODING_AGENT_DIR` > 默认；`--session-dir` > `PI_CODING_AGENT_SESSION_DIR` > `sessionDir` > 默认会话分组；`--approve/--no-approve` 仅该进程。恢复 session 的模型和 thinking 来自上游分支及能力，并可由显式运行参数覆盖。每次只清除所选层级的覆盖。字段表描述的应用时点是 Hadis 预计执行路径，开发须对照 SDK/CLI 完成测试。
- 每行测试 `T-CFG-*` 至少验证合法值、缺省/移除、有意义的错误值、实际写入和独立方式读取、生效条件以及范围。枚举逐值测试；联合类型逐分支测试；通用列表/容器测试添加、删除、重排和父对象约束；密钥与命令以假数据验证预览、安全存储、未授权不会求值及日志去敏。测试跨父层和作用域时可用用例参数分支，同一个 ID 统一汇总。
- 写入采用[配置事务](ARCHITECTURE.md#config-transaction)，键入代码、命令或 URL 不触发执行。字段缺失、值被其他层覆盖、等待重载、权限不足和外部冲突必须是可区分的界面状态。源文件允许的未知键保留，拒绝明确被 schema 禁止的字段或非法安全输入进入运行，未知项不能替代锁版公开字段的映射。

<a name="settings-fields"></a>

## settings.json 字段

表内含自动管理及弃用键。默认值用固定 Settings 文档和运行默认交叉确认；`thinkingBudgets` 的数值来自上游的适用 API。 [预算源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/ai/src/api/simple-options.ts)

| 映射 ID | 字段 | GUI 控件 | 作用域 | 类型 | 缺省 | 校验和运行语义 | 应用 | 兼容性测试 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CFG-S-DOLLAR-SCHEMA | `$schema` | 高级/Schema 注解 · 文本输入 | G / P | 字符串 | — | 符合字段类型；字符串 URI 注解；应用验证仍固定在本版 | I O | T-CFG-S-DOLLAR-SCHEMA |
| CFG-S-LAST-CHANGELOG-VERSION | `lastChangelogVersion` | 诊断/已读更新日志位置（查看状态） | G（原生写）/ P（管理器读取） | 字符串 | — | 符合字段类型；由 Pi 管理的版本记录 | O | T-CFG-S-LAST-CHANGELOG-VERSION |
| CFG-S-EXTENSION-CHANGELOG-VERSIONS | `extensionChangelogVersions` | 诊断/扩展已读版本（查看状态） | G（原生写）/ P（管理器读取） | 对象 | — | 按子项结构校验；Pi 管理，按包身份；保留未知键 | O | T-CFG-S-EXTENSION-CHANGELOG-VERSIONS |
| CFG-S-EXTENSION-CHANGELOG-VERSIONS-KEY | `extensionChangelogVersions.{*}` | 诊断/扩展已读版本 › {*}（查看状态） | G（原生写）/ P（管理器读取） | 字符串 | — | 符合字段类型；Pi 管理，按包身份；保留未知键 | O | T-CFG-S-EXTENSION-CHANGELOG-VERSIONS-KEY |
| CFG-S-DEFAULT-PROVIDER | `defaultProvider` | 模型/默认服务商 · 文本输入 | G / P | 字符串 | Pi 自动选择 | 符合字段类型；与 defaultModel 联合验算、检测凭据 | B | T-CFG-S-DEFAULT-PROVIDER |
| CFG-S-DEFAULT-MODEL | `defaultModel` | 模型/启动默认模型 · 文本输入 | G / P | 字符串 | Pi 自动选择 | 符合字段类型；ID 或上游选择；新会话与恢复路径分别验证 | B | T-CFG-S-DEFAULT-MODEL |
| CFG-S-DEFAULT-THINKING-LEVEL | `defaultThinkingLevel` | 模型/默认推理等级 · 选择器 | G / P | `"off"` 或 `"minimal"` 或 `"low"` 或 `"medium"` 或 `"high"` 或 `"xhigh"` 或 `"max"` | `medium` | 选值或分支须符合类型列；启用等级受当前模型限制 | B | T-CFG-S-DEFAULT-THINKING-LEVEL |
| CFG-S-MODEL-THINKING-LEVELS | `modelThinkingLevels` | 模型/每模型推理等级 · 分组/键值编辑 | G / P | 对象 | 无覆写 | 按子项结构校验；键为精确 provider/modelId；按模型能力限制 | B | T-CFG-S-MODEL-THINKING-LEVELS |
| CFG-S-MODEL-THINKING-LEVELS-KEY | `modelThinkingLevels.{*}` | 模型/每模型推理等级 › {*} · 选择器 | G / P | `"off"` 或 `"minimal"` 或 `"low"` 或 `"medium"` 或 `"high"` 或 `"xhigh"` 或 `"max"` | — | 选值或分支须符合类型列；键为精确 provider/modelId；按模型能力限制 | B | T-CFG-S-MODEL-THINKING-LEVELS-KEY |
| CFG-S-TRANSPORT | `transport` | 网络/传输 · 分支选择与对应控件 | G / P | `"auto"` 或 `"sse"` 或 `"websocket"` 或 `"websocket-cached"` | `"auto"` | 选值或分支须符合类型列；选择不代表每个 Provider 均支持 WebSocket | R N | T-CFG-S-TRANSPORT |
| CFG-S-SESSION-SHARE-DESTINATION | `sessionShareDestination` | 会话/分享目的地 · 分支选择与对应控件 | G / P | `"auto"` 或 `"gist"` 或 `"radius"` | `"auto"` | 选值或分支须符合类型列；auto 优先已认证的 Radius，否则 gist；会话分享前确认目的地 | R N | T-CFG-S-SESSION-SHARE-DESTINATION |
| CFG-S-STEERING-MODE | `steeringMode` | Agent/Steering 投递 · 分支选择与对应控件 | G / P | `"all"` 或 `"one-at-a-time"` | `"one-at-a-time"` | 选值或分支须符合类型列；会话运行期与保存到对应层分开 | I 或 R | T-CFG-S-STEERING-MODE |
| CFG-S-FOLLOW-UP-MODE | `followUpMode` | Agent/Follow-up 投递 · 分支选择与对应控件 | G / P | `"all"` 或 `"one-at-a-time"` | `"one-at-a-time"` | 选值或分支须符合类型列；会话运行期与保存到对应层分开 | I 或 R | T-CFG-S-FOLLOW-UP-MODE |
| CFG-S-THEME | `theme` | 外观/Pi 主题 · 文本输入 | G / P | 字符串 | `system` | 符合字段类型；支持系统、已加载名称和明暗组合，终端主题与 Hadis 外观独立 | R T | T-CFG-S-THEME |
| CFG-S-COMPACTION | `compaction` | 上下文/压缩 · 分组/键值编辑 | G / P | 对象 | 按子项 | 按子项结构校验；每模型各字段独立回退；安全整数以 schema 限定 | R N | T-CFG-S-COMPACTION |
| CFG-S-COMPACTION-ENABLED | `compaction.enabled` | 上下文/压缩 › 自动压缩开关 · 继承/开/关 | G / P | 布尔 | `true` | 符合字段类型；每模型各字段独立回退；安全整数以 schema 限定 | I 或 R N | T-CFG-S-COMPACTION-ENABLED |
| CFG-S-COMPACTION-RESERVE-TOKENS | `compaction.reserveTokens` | 上下文/压缩 › 预留 Token 数 · 数值输入 | G / P | 整数 | `16384` | ≥ 0；≤ 9007199254740991；每模型各字段独立回退；安全整数以 schema 限定 | R N | T-CFG-S-COMPACTION-RESERVE-TOKENS |
| CFG-S-COMPACTION-KEEP-RECENT-TOKENS | `compaction.keepRecentTokens` | 上下文/压缩 › 保留最近 Token 数 · 数值输入 | G / P | 整数 | `20000` | ≥ 0；≤ 9007199254740991；每模型各字段独立回退；安全整数以 schema 限定 | R N | T-CFG-S-COMPACTION-KEEP-RECENT-TOKENS |
| CFG-S-COMPACTION-MODEL-OVERRIDES | `compaction.modelOverrides` | 上下文/压缩 › 按模型覆写表 · 分组/键值编辑 | G / P | 对象 | 无覆写 | 按子项结构校验；精确 provider/modelId | R N | T-CFG-S-COMPACTION-MODEL-OVERRIDES |
| CFG-S-COMPACTION-MODEL-OVERRIDES-KEY | `compaction.modelOverrides.{*}` | 上下文/压缩 › 模型覆写条目 · 分组/键值编辑 | G / P | 对象 | 继承常规压缩值 | 按子项结构校验；只写已选择的覆写键 | R N | T-CFG-S-COMPACTION-MODEL-OVERRIDES-KEY |
| CFG-S-COMPACTION-MODEL-OVERRIDES-KEY-RESERVE-TOKENS | `compaction.modelOverrides.{*}.reserveTokens` | 上下文/压缩 › 模型预留 Token 数 · 数值输入 | G / P | 整数 | 继承 compaction.reserveTokens | ≥ 0；≤ 9007199254740991；按字段继承 | R N | T-CFG-S-COMPACTION-MODEL-OVERRIDES-KEY-RESERVE-TOKENS |
| CFG-S-COMPACTION-MODEL-OVERRIDES-KEY-KEEP-RECENT-TOKENS | `compaction.modelOverrides.{*}.keepRecentTokens` | 上下文/压缩 › 模型近期 Token 数 · 数值输入 | G / P | 整数 | 继承 compaction.keepRecentTokens | ≥ 0；≤ 9007199254740991；按字段继承 | R N | T-CFG-S-COMPACTION-MODEL-OVERRIDES-KEY-KEEP-RECENT-TOKENS |
| CFG-S-BRANCH-SUMMARY | `branchSummary` | 上下文/分支摘要 · 分组/键值编辑 | G / P | 对象 | 按子项 | 按子项结构校验；skipPrompt=true 时默认跳过摘要，手动选项按原生语义 | R N | T-CFG-S-BRANCH-SUMMARY |
| CFG-S-BRANCH-SUMMARY-RESERVE-TOKENS | `branchSummary.reserveTokens` | 上下文/分支摘要 › 摘要 Token 预留 · 数值输入 | G / P | 数值 | `16384` | 有限数值；单位为 Token | R N | T-CFG-S-BRANCH-SUMMARY-RESERVE-TOKENS |
| CFG-S-BRANCH-SUMMARY-SKIP-PROMPT | `branchSummary.skipPrompt` | 上下文/分支摘要 › 默认跳过询问 · 继承/开/关 | G / P | 布尔 | `false` | 符合字段类型；skipPrompt=true 时默认跳过摘要，手动选项按原生语义 | R N | T-CFG-S-BRANCH-SUMMARY-SKIP-PROMPT |
| CFG-S-RETRY | `retry` | 网络/重试 · 分组/键值编辑 | G / P | 对象 | 按子项 | 按子项结构校验；计数与时长显示单位；供应商层重试与 Agent 层独立 | R N | T-CFG-S-RETRY |
| CFG-S-RETRY-ENABLED | `retry.enabled` | 网络/重试 › 自动重试开关 · 继承/开/关 | G / P | 布尔 | `true` | 符合字段类型；计数与时长显示单位；供应商层重试与 Agent 层独立 | I 或 R N | T-CFG-S-RETRY-ENABLED |
| CFG-S-RETRY-MAX-RETRIES | `retry.maxRetries` | 网络/重试 › Agent 最大重试次数 · 数值输入 | G / P | 数值 | `3` | 有限数值；Hadis 计数控件提示非负整数 | R N | T-CFG-S-RETRY-MAX-RETRIES |
| CFG-S-RETRY-BASE-DELAY-MS | `retry.baseDelayMs` | 网络/重试 › Agent 初始延时 · 数值输入 | G / P | 数值 | `2000` | 有限数值；ms；展示退避计划 | R N | T-CFG-S-RETRY-BASE-DELAY-MS |
| CFG-S-RETRY-MAX-AGENT-DELAY-MS | `retry.maxAgentDelayMs` | 网络/重试 › Agent 延时上限 · 数值输入 | G / P | 数值 | `60000` | 有限数值；ms | R N | T-CFG-S-RETRY-MAX-AGENT-DELAY-MS |
| CFG-S-RETRY-PROVIDER | `retry.provider` | 网络/重试 › 服务商级重试 · 分组/键值编辑 | G / P | 对象 | 按子项 | 按子项结构校验；测独立于 Agent 重试的请求次数 | R N | T-CFG-S-RETRY-PROVIDER |
| CFG-S-RETRY-PROVIDER-TIMEOUT-MS | `retry.provider.timeoutMs` | 网络/重试 › 服务商请求超时 · 数值输入 | G / P | 数值 | 继承 httpIdleTimeoutMs | 有限数值；ms；测禁用后的有效超时 | R N | T-CFG-S-RETRY-PROVIDER-TIMEOUT-MS |
| CFG-S-RETRY-PROVIDER-MAX-RETRIES | `retry.provider.maxRetries` | 网络/重试 › 服务商最大重试次数 · 数值输入 | G / P | 数值 | `0`（文档有效默认） | 有限数值；Hadis 计数控件提示非负整数 | R N | T-CFG-S-RETRY-PROVIDER-MAX-RETRIES |
| CFG-S-RETRY-PROVIDER-MAX-RETRY-DELAY-MS | `retry.provider.maxRetryDelayMs` | 网络/重试 › 服务商建议延时上限 · 数值输入 | G / P | 数值 | `60000` | 有限数值；ms；0 关闭限制 | R N | T-CFG-S-RETRY-PROVIDER-MAX-RETRY-DELAY-MS |
| CFG-S-RETRY-MAX-DELAY-MS | `retry.maxDelayMs` | 网络/重试 › 旧服务商延时上限（差异预览） | G / P | 数值 | — | 有限数值；迁至 retry.provider.maxRetryDelayMs，已有非空新值优先 | M | T-CFG-S-RETRY-MAX-DELAY-MS |
| CFG-S-HIDE-THINKING-BLOCK | `hideThinkingBlock` | 对话/折叠推理 · 继承/开/关 | G / P | 布尔 | `false` | 符合字段类型；仅展示选项，保留模型推理级别 | I 或 R | T-CFG-S-HIDE-THINKING-BLOCK |
| CFG-S-EXTERNAL-EDITOR | `externalEditor` | 终端/外部编辑器 · 文本输入 | G / P | 字符串 | VISUAL → EDITOR → Windows Notepad / 其余 nano | 符合字段类型；命令配置，使用上游解释并验证启动授权 | R N T | T-CFG-S-EXTERNAL-EDITOR |
| CFG-S-SHELL-PATH | `shellPath` | 终端/Shell 可执行文件 · 文本输入 | G / P | 字符串 | 按平台查找 | 符合字段类型；支持 ~；测试 Bash/PowerShell 实际适用范围与路径 | R N | T-CFG-S-SHELL-PATH |
| CFG-S-QUIET-STARTUP | `quietStartup` | 终端/启动信息 · 分支选择与对应控件 | G / P | 布尔 或 `"header"` | `false` | 选值或分支须符合类型列；另验证 --verbose 优先 | B T | T-CFG-S-QUIET-STARTUP |
| CFG-S-DEFAULT-PROJECT-TRUST | `defaultProjectTrust` | 安全/上游缺省信任 · 分支选择与对应控件 | G | `"ask"` 或 `"always"` 或 `"never"` | `"ask"` | 选值或分支须符合类型列；仅全局，已有更具体的信任决定可覆盖；Hadis 执行许可另判 | B | T-CFG-S-DEFAULT-PROJECT-TRUST |
| CFG-S-SHELL-COMMAND-PREFIX | `shellCommandPrefix` | 终端/Bash 命令前缀 · 文本输入 | G / P | 字符串 | — | 符合字段类型；执行路径需授权，保留原生拼接语义 | R N | T-CFG-S-SHELL-COMMAND-PREFIX |
| CFG-S-NPM-COMMAND | `npmCommand` | 包管理/npm 命令 argv · 列表编辑 | G / P | 数组[字符串] | `npm` | 按子项结构校验；可执行文件和参数分开；启动诊断 | R N | T-CFG-S-NPM-COMMAND |
| CFG-S-NPM-COMMAND-ITEM | `npmCommand[]` | 包管理/npm 命令 argv › 条目 · 文本输入 | G / P | 字符串 | — | 符合字段类型；可执行文件和参数分开；启动诊断 | R N | T-CFG-S-NPM-COMMAND-ITEM |
| CFG-S-SELF-UPDATE-COMMAND | `selfUpdateCommand` | 包管理/外部 Pi 自更新 argv · 列表编辑 | G | 数组[字符串] | — | 最少项数 1；支持 {packageName}、{version}、{installSpec}；环境变量优先，随包 Pi 由应用发布更新 | B E | T-CFG-S-SELF-UPDATE-COMMAND |
| CFG-S-SELF-UPDATE-COMMAND-ITEM | `selfUpdateCommand[]` | 包管理/外部 Pi 自更新 argv › 条目 · 文本输入 | G | 字符串 | — | 符合字段类型；支持 {packageName}、{version}、{installSpec}；环境变量优先，随包 Pi 由应用发布更新 | B E | T-CFG-S-SELF-UPDATE-COMMAND-ITEM |
| CFG-S-COLLAPSE-CHANGELOG | `collapseChangelog` | 外观/折叠更新日志 · 继承/开/关 | G / P | 布尔 | `false` | 符合字段类型；Pi 与包的更新摘要按各自原版逻辑 | R T | T-CFG-S-COLLAPSE-CHANGELOG |
| CFG-S-ENABLE-ANALYTICS | `enableAnalytics` | 隐私/Pi 实验性首启统计 · 继承/开/关 | G（原生写）/ P（管理器读取） | 布尔 | `false` | 符合字段类型；显式用户选择；与 Hadis 遥测独立 | B E | T-CFG-S-ENABLE-ANALYTICS |
| CFG-S-TRACKING-ID | `trackingId` | 隐私/跟踪标识状态（查看状态） | G（原生写）/ P（管理器读取） | 字符串 | 启用统计时生成 | 符合字段类型；自动管理；界面仅显示状态 | O | T-CFG-S-TRACKING-ID |
| CFG-S-PACKAGES | `packages` | 资源/包来源及过滤 · 列表编辑 | G / P | 数组[字符串 或 对象] | [] | 按子项结构校验；npm、Git、本地路径；按包身份和范围合并，保留顺序 | R | T-CFG-S-PACKAGES |
| CFG-S-PACKAGES-ITEM | `packages[]` | 资源/包来源及过滤 › 条目 · 分支选择与对应控件 | G / P | 字符串 或 对象 | — | 选值或分支须符合类型列；npm、Git、本地路径；按包身份和范围合并，保留顺序 | R | T-CFG-S-PACKAGES-ITEM |
| CFG-S-PACKAGES-ITEM-SOURCE | `packages[].source` | 资源/包来源及过滤 › 包地址及版本 · 文本输入 | G / P | 字符串 | — | 该层必填；保持上游原始来源格式 | R | T-CFG-S-PACKAGES-ITEM-SOURCE |
| CFG-S-PACKAGES-ITEM-AUTOLOAD | `packages[].autoload` | 资源/包来源及过滤 › 自动加载包资源 · 继承/开/关 | G / P | 布尔 | 启用（省略走扫描） | 符合字段类型；false 仅按显式规则选资源，项目 autoload=false 特殊覆盖 | R | T-CFG-S-PACKAGES-ITEM-AUTOLOAD |
| CFG-S-PACKAGES-ITEM-EXTENSIONS | `packages[].extensions` | 资源/包来源及过滤 › 条目 extensions · 列表编辑 | G / P | 数组[字符串] | — | 按子项结构校验；npm、Git、本地路径；按包身份和范围合并，保留顺序 | R | T-CFG-S-PACKAGES-ITEM-EXTENSIONS |
| CFG-S-PACKAGES-ITEM-EXTENSIONS-ITEM | `packages[].extensions[]` | 资源/包来源及过滤 › 条目 extensions[] · 文本输入 | G / P | 字符串 | — | 符合字段类型；npm、Git、本地路径；按包身份和范围合并，保留顺序 | R | T-CFG-S-PACKAGES-ITEM-EXTENSIONS-ITEM |
| CFG-S-PACKAGES-ITEM-SKILLS | `packages[].skills` | 资源/包来源及过滤 › 条目 skills · 列表编辑 | G / P | 数组[字符串] | — | 按子项结构校验；npm、Git、本地路径；按包身份和范围合并，保留顺序 | R | T-CFG-S-PACKAGES-ITEM-SKILLS |
| CFG-S-PACKAGES-ITEM-SKILLS-ITEM | `packages[].skills[]` | 资源/包来源及过滤 › 条目 skills[] · 文本输入 | G / P | 字符串 | — | 符合字段类型；npm、Git、本地路径；按包身份和范围合并，保留顺序 | R | T-CFG-S-PACKAGES-ITEM-SKILLS-ITEM |
| CFG-S-PACKAGES-ITEM-PROMPTS | `packages[].prompts` | 资源/包来源及过滤 › 条目 prompts · 列表编辑 | G / P | 数组[字符串] | — | 按子项结构校验；npm、Git、本地路径；按包身份和范围合并，保留顺序 | R | T-CFG-S-PACKAGES-ITEM-PROMPTS |
| CFG-S-PACKAGES-ITEM-PROMPTS-ITEM | `packages[].prompts[]` | 资源/包来源及过滤 › 条目 prompts[] · 文本输入 | G / P | 字符串 | — | 符合字段类型；npm、Git、本地路径；按包身份和范围合并，保留顺序 | R | T-CFG-S-PACKAGES-ITEM-PROMPTS-ITEM |
| CFG-S-PACKAGES-ITEM-THEMES | `packages[].themes` | 资源/包来源及过滤 › 条目 themes · 列表编辑 | G / P | 数组[字符串] | — | 按子项结构校验；npm、Git、本地路径；按包身份和范围合并，保留顺序 | R | T-CFG-S-PACKAGES-ITEM-THEMES |
| CFG-S-PACKAGES-ITEM-THEMES-ITEM | `packages[].themes[]` | 资源/包来源及过滤 › 条目 themes[] · 文本输入 | G / P | 字符串 | — | 符合字段类型；npm、Git、本地路径；按包身份和范围合并，保留顺序 | R | T-CFG-S-PACKAGES-ITEM-THEMES-ITEM |
| CFG-S-EXTENSIONS | `extensions` | 资源/扩展来源与内建扩展 · 列表编辑 | G / P | 数组[字符串] | [] | 按子项结构校验；内建 ID 及 +/- 对应覆盖；文件和包根据 Pi 加载规则 | R | T-CFG-S-EXTENSIONS |
| CFG-S-EXTENSIONS-ITEM | `extensions[]` | 资源/扩展来源与内建扩展 › 条目 · 文本输入 | G / P | 字符串 | — | 符合字段类型；内建 ID 及 +/- 对应覆盖；文件和包根据 Pi 加载规则 | R | T-CFG-S-EXTENSIONS-ITEM |
| CFG-S-DEVICE-ID | `deviceId` | 模型/设备标识状态（查看状态） | G | 字符串 | 认证需要时生成 | 符合字段类型；仅 G；不在诊断或导出中展示值 | O | T-CFG-S-DEVICE-ID |
| CFG-S-SKILLS | `skills` | 资源/技能来源 · 分支选择与对应控件 | G / P | 数组[字符串] 或 对象 | [] | 选值或分支须符合类型列；当前类型为路径数组，旧对象独立迁移 | R | T-CFG-S-SKILLS |
| CFG-S-SKILLS-ITEM | `skills[]` | 资源/技能来源 › 条目 · 文本输入 | G / P | 字符串 | — | 符合字段类型；当前类型为路径数组，旧对象独立迁移 | R | T-CFG-S-SKILLS-ITEM |
| CFG-S-SKILLS-ENABLE-SKILL-COMMANDS | `skills.enableSkillCommands` | 资源/技能来源 › 旧对象/命令开关（差异预览） | G / P | 布尔 | — | 符合字段类型；缺新键时迁至 enableSkillCommands | M | T-CFG-S-SKILLS-ENABLE-SKILL-COMMANDS |
| CFG-S-SKILLS-CUSTOM-DIRECTORIES | `skills.customDirectories` | 资源/技能来源 › 旧对象/自定义目录（差异预览） | G / P | 数组[字符串] | — | 按子项结构校验；非空数组迁至 skills；其他情况按 Pi 删除旧对象 | M | T-CFG-S-SKILLS-CUSTOM-DIRECTORIES |
| CFG-S-SKILLS-CUSTOM-DIRECTORIES-ITEM | `skills.customDirectories[]` | 资源/技能来源 › 旧对象/目录条目（差异预览） | G / P | 字符串 | — | 符合字段类型；仅迁移预览 | M | T-CFG-S-SKILLS-CUSTOM-DIRECTORIES-ITEM |
| CFG-S-PROMPTS | `prompts` | 资源/模板来源 · 列表编辑 | G / P | 数组[字符串] | [] | 按子项结构校验；支持按原版路径及匹配规则 | R | T-CFG-S-PROMPTS |
| CFG-S-PROMPTS-ITEM | `prompts[]` | 资源/模板来源 › 条目 · 文本输入 | G / P | 字符串 | — | 符合字段类型；支持按原版路径及匹配规则 | R | T-CFG-S-PROMPTS-ITEM |
| CFG-S-THEMES | `themes` | 资源/主题来源 · 列表编辑 | G / P | 数组[字符串] | [] | 按子项结构校验；支持按原版路径及匹配规则 | R | T-CFG-S-THEMES |
| CFG-S-THEMES-ITEM | `themes[]` | 资源/主题来源 › 条目 · 文本输入 | G / P | 字符串 | — | 符合字段类型；支持按原版路径及匹配规则 | R | T-CFG-S-THEMES-ITEM |
| CFG-S-ENABLE-SKILL-COMMANDS | `enableSkillCommands` | 资源/技能命令发现 · 继承/开/关 | G / P | 布尔 | `true` | 符合字段类型；改变命令发现；手工输入有效 skill 命令按 Pi 语义 | R | T-CFG-S-ENABLE-SKILL-COMMANDS |
| CFG-S-TERMINAL | `terminal` | 终端/能力与外观 · 分组/键值编辑 | G / P | 对象 | 按子项 | 按子项结构校验；先显示宿主与最终探测值再预览 | R/B T | T-CFG-S-TERMINAL |
| CFG-S-TERMINAL-SHOW-IMAGES | `terminal.showImages` | 终端/能力与外观 › 启用内联图片 · 继承/开/关 | G / P | 布尔 | `true` | 符合字段类型；与终端能力同时求值 | R/B T | T-CFG-S-TERMINAL-SHOW-IMAGES |
| CFG-S-TERMINAL-IMAGE-WIDTH-CELLS | `terminal.imageWidthCells` | 终端/能力与外观 › 内联图片宽度 · 数值输入 | G / P | 数值 | `60` | 有限数值；单元格，运行时取整且至少 1 | R/B T | T-CFG-S-TERMINAL-IMAGE-WIDTH-CELLS |
| CFG-S-TERMINAL-CLEAR-ON-SHRINK | `terminal.clearOnShrink` | 终端/能力与外观 › 内容缩小时清行 · 继承/开/关 | G / P | 布尔 | false；缺省时 PI_CLEAR_ON_SHRINK=1 可启用 | 符合字段类型；显式布尔覆盖环境 | R/B T | T-CFG-S-TERMINAL-CLEAR-ON-SHRINK |
| CFG-S-TERMINAL-SHOW-TERMINAL-PROGRESS | `terminal.showTerminalProgress` | 终端/能力与外观 › 终端进度 · 继承/开/关 | G / P | 布尔 | `false` | 符合字段类型；OSC 9;4 能力测试 | R/B T | T-CFG-S-TERMINAL-SHOW-TERMINAL-PROGRESS |
| CFG-S-TERMINAL-HYPERLINKS | `terminal.hyperlinks` | 终端/能力与外观 › OSC 8 链接 · 分支选择与对应控件 | G / P | 布尔 或 `"auto"` | `auto` | 选值或分支须符合类型列；验证环境与显式终端覆写 | R/B T | T-CFG-S-TERMINAL-HYPERLINKS |
| CFG-S-TERMINAL-IMAGES | `terminal.images` | 终端/能力与外观 › 内联图片协议 · 分支选择与对应控件 | G / P | `"kitty"` 或 `"iterm2"` 或 `"auto"` 或 `false` | `auto` | 选值或分支须符合类型列；验证 kitty/iterm2/禁用等分支 | R/B T | T-CFG-S-TERMINAL-IMAGES |
| CFG-S-TERMINAL-TRUE-COLOR | `terminal.trueColor` | 终端/能力与外观 › 24 位色 · 分支选择与对应控件 | G / P | 布尔 或 `"auto"` | `auto` | 选值或分支须符合类型列；验证终端能力与可用色彩 | R/B T | T-CFG-S-TERMINAL-TRUE-COLOR |
| CFG-S-IMAGES | `images` | 对话/图片发送 · 分组/键值编辑 | G / P | 对象 | 按子项 | 按子项结构校验；像素与体积校验；按模型能力拒绝 | R N | T-CFG-S-IMAGES |
| CFG-S-IMAGES-AUTO-RESIZE | `images.autoResize` | 对话/图片发送 › 自动缩放 · 继承/开/关 | G / P | 布尔 | `true` | 符合字段类型；常规图片最大 2000×2000，另验证模型限制 | R N | T-CFG-S-IMAGES-AUTO-RESIZE |
| CFG-S-IMAGES-BLOCK-IMAGES | `images.blockImages` | 对话/图片发送 › 阻止向模型发送图片 · 继承/开/关 | G / P | 布尔 | `false` | 符合字段类型；验证粘贴、路径读取、模型消息工具路径 | R N | T-CFG-S-IMAGES-BLOCK-IMAGES |
| CFG-S-ENABLED-MODELS | `enabledModels` | 模型/轮换范围与排序 · 列表编辑 | G / P | 数组[字符串] | 所有可用模型 | 按子项结构校验；支持 ID、模糊/通配及等级后缀；用 Pi 匹配并保序 | R B | T-CFG-S-ENABLED-MODELS |
| CFG-S-ENABLED-MODELS-ITEM | `enabledModels[]` | 模型/轮换范围与排序 › 条目 · 文本输入 | G / P | 字符串 | — | 符合字段类型；支持 ID、模糊/通配及等级后缀；用 Pi 匹配并保序 | R B | T-CFG-S-ENABLED-MODELS-ITEM |
| CFG-S-DEFAULT-TOOLS | `defaultTools` | 工具/启动工具选择 · 列表编辑 | G / P | 数组[字符串] | read、bash、edit、write | 按子项结构校验；settings 可混合裸名与修饰项；仅 +/- 继承，当前激活集单独显示 | R 或 B | T-CFG-S-DEFAULT-TOOLS |
| CFG-S-DEFAULT-TOOLS-ITEM | `defaultTools[]` | 工具/启动工具选择 › 条目 · 文本输入 | G / P | 字符串 | — | 符合字段类型；settings 可混合裸名与修饰项；仅 +/- 继承，当前激活集单独显示 | R 或 B | T-CFG-S-DEFAULT-TOOLS-ITEM |
| CFG-S-DOUBLE-ESCAPE-ACTION | `doubleEscapeAction` | 交互/双 Escape · 分支选择与对应控件 | G / P | `"fork"` 或 `"tree"` 或 `"none"` | `"tree"` | 选值或分支须符合类型列；编辑器为空时触发 | I/R T | T-CFG-S-DOUBLE-ESCAPE-ACTION |
| CFG-S-TREE-FILTER-MODE | `treeFilterMode` | 会话/树筛选缺省 · 分支选择与对应控件 | G / P | `"default"` 或 `"no-tools"` 或 `"user-only"` 或 `"labeled-only"` 或 `"all"` | `"default"` | 选值或分支须符合类型列；应用于下一次打开树 | R N | T-CFG-S-TREE-FILTER-MODE |
| CFG-S-THINKING-BUDGETS | `thinkingBudgets` | 模型/推理预算 · 分组/键值编辑 | G / P | 对象 | — | 按子项结构校验；按供应商适用；token 数按 Pi 解释，表单数值诊断 | R N | T-CFG-S-THINKING-BUDGETS |
| CFG-S-THINKING-BUDGETS-MINIMAL | `thinkingBudgets.minimal` | 模型/推理预算 › minimal 预算 · 数值输入 | G / P | 数值 | 1024（支持该预算策略的 API） | 有限数值；单位为 Token | R N | T-CFG-S-THINKING-BUDGETS-MINIMAL |
| CFG-S-THINKING-BUDGETS-LOW | `thinkingBudgets.low` | 模型/推理预算 › low 预算 · 数值输入 | G / P | 数值 | 2048（支持该预算策略的 API） | 有限数值；单位为 Token | R N | T-CFG-S-THINKING-BUDGETS-LOW |
| CFG-S-THINKING-BUDGETS-MEDIUM | `thinkingBudgets.medium` | 模型/推理预算 › medium 预算 · 数值输入 | G / P | 数值 | 8192（支持该预算策略的 API） | 有限数值；单位为 Token | R N | T-CFG-S-THINKING-BUDGETS-MEDIUM |
| CFG-S-THINKING-BUDGETS-HIGH | `thinkingBudgets.high` | 模型/推理预算 › high 预算 · 数值输入 | G / P | 数值 | 16384（支持该预算策略的 API） | 有限数值；单位为 Token | R N | T-CFG-S-THINKING-BUDGETS-HIGH |
| CFG-S-EDITOR-PADDING-X | `editorPaddingX` | 终端/输入区水平空白 · 数值输入 | G / P | 数值 | `0` | 有限数值；TUI 范围 0–3 单元格；范围外旧值显示诊断 | R T | T-CFG-S-EDITOR-PADDING-X |
| CFG-S-OUTPUT-PAD | `outputPad` | 终端/输出水平空白 · 分支选择与对应控件 | G / P | `0` 或 `1` | `1` | 选值或分支须符合类型列；0 或 1 单元格 | R T | T-CFG-S-OUTPUT-PAD |
| CFG-S-AUTOCOMPLETE-MAX-VISIBLE | `autocompleteMaxVisible` | 终端/补全显示行数 · 数值输入 | G / P | 数值 | `5` | 有限数值；TUI 范围 3–20；用原生显示验证 | R T | T-CFG-S-AUTOCOMPLETE-MAX-VISIBLE |
| CFG-S-SHOW-HARDWARE-CURSOR | `showHardwareCursor` | 终端/硬件光标 · 继承/开/关 | G / P | 布尔 | 显式设置优先；PI_HARDWARE_CURSOR=1；其余 false | 符合字段类型；测试实际终端与 IME | R/B T | T-CFG-S-SHOW-HARDWARE-CURSOR |
| CFG-S-MARKDOWN | `markdown` | 外观/Markdown · 分组/键值编辑 | G / P | 对象 | 按子项 | 按子项结构校验；预览与应用分离，安全渲染 | R N | T-CFG-S-MARKDOWN |
| CFG-S-MARKDOWN-CODE-BLOCK-INDENT | `markdown.codeBlockIndent` | 外观/Markdown › 代码块缩进 · 文本输入 | G / P | 字符串 | `"  "` | 符合字段类型；保留空格，预览原始缩进 | R N | T-CFG-S-MARKDOWN-CODE-BLOCK-INDENT |
| CFG-S-MARKDOWN-MERMAID | `markdown.mermaid` | 外观/Markdown › Mermaid 渲染时机 · 分支选择与对应控件 | G / P | `"off"` 或 `"final"` 或 `"streaming"` | `"streaming"` | 选值或分支须符合类型列；关闭、仅最终或实时；安全渲染 | R N | T-CFG-S-MARKDOWN-MERMAID |
| CFG-S-WARNINGS | `warnings` | 诊断/用量提醒 · 分组/键值编辑 | G / P | 对象 | 按子项 | 按子项结构校验；按认证及供应商状态触发 | R N | T-CFG-S-WARNINGS |
| CFG-S-WARNINGS-ANTHROPIC-EXTRA-USAGE | `warnings.anthropicExtraUsage` | 诊断/用量提醒 › anthropicExtraUsage · 继承/开/关 | G / P | 布尔 | `true` | 符合字段类型；按认证及供应商状态触发 | R N | T-CFG-S-WARNINGS-ANTHROPIC-EXTRA-USAGE |
| CFG-S-NOTICES | `notices` | 上下文/缓存和成本提示 · 分组/键值编辑 | G / P | 对象 | 按子项 | 按子项结构校验；操作发生且有用量数据时可见 | R N | T-CFG-S-NOTICES |
| CFG-S-NOTICES-CACHE-MISSES | `notices.cacheMisses` | 上下文/缓存和成本提示 › cacheMisses · 继承/开/关 | G / P | 布尔 | `false` | 符合字段类型；操作发生且有用量数据时可见 | R N | T-CFG-S-NOTICES-CACHE-MISSES |
| CFG-S-NOTICES-CACHE-WARMING | `notices.cacheWarming` | 上下文/缓存和成本提示 › cacheWarming · 继承/开/关 | G / P | 布尔 | `false` | 符合字段类型；操作发生且有用量数据时可见 | R N | T-CFG-S-NOTICES-CACHE-WARMING |
| CFG-S-NOTICES-COMPACTION-COSTS | `notices.compactionCosts` | 上下文/缓存和成本提示 › compactionCosts · 继承/开/关 | G / P | 布尔 | `false` | 符合字段类型；操作发生且有用量数据时可见 | R N | T-CFG-S-NOTICES-COMPACTION-COSTS |
| CFG-S-NOTICES-REASONING-DROPS | `notices.reasoningDrops` | 上下文/缓存和成本提示 › reasoningDrops · 继承/开/关 | G / P | 布尔 | `false` | 符合字段类型；操作发生且有用量数据时可见 | R N | T-CFG-S-NOTICES-REASONING-DROPS |
| CFG-S-CODEMODE | `codemode` | 工具/Codemode 声明设置 · 分组/键值编辑 | G / P | 对象 | 按子项 | 按子项结构校验；先验证扩展已注册与工具集可访问 | R N | T-CFG-S-CODEMODE |
| CFG-S-CODEMODE-MODE | `codemode.mode` | 工具/Codemode 声明设置 › 工具暴露呈现模式 · 分支选择与对应控件 | G / P | `"on"` 或 `"only"` | `"on"` | 选值或分支须符合类型列；on/only 应用到实际可调用工具 | R N | T-CFG-S-CODEMODE-MODE |
| CFG-S-CODEMODE-INLINE-BUDGET | `codemode.inlineBudget` | 工具/Codemode 声明设置 › 内联说明 Token 预算 · 数值输入 | G / P | 数值 | `3000` | ≥ 0；0 为仅命名空间；超出工具通过搜索查找 | R N | T-CFG-S-CODEMODE-INLINE-BUDGET |
| CFG-S-SESSION-DIR | `sessionDir` | 会话/存储根目录 · 文本输入 | G / P | 字符串 | agentDir/sessions 下按 cwd 分组 | 符合字段类型；相对 cwd；CLI/环境覆盖；保护信任前访问，现有会话不搬运 | B | T-CFG-S-SESSION-DIR |
| CFG-S-HTTP-PROXY | `httpProxy` | 网络/全局 HTTP 代理 · 文本输入 | G | 字符串 | 无设置代理 | 符合字段类型；仅 G；URL 格式及去敏；Pi 仅在对应 HTTP_PROXY / HTTPS_PROXY 未设置时注入 | B | T-CFG-S-HTTP-PROXY |
| CFG-S-HTTP-IDLE-TIMEOUT-MS | `httpIdleTimeoutMs` | 网络/HTTP 空闲超时 · 分支选择与对应控件 | G / P | 数值 或 `"disabled"` | `300000` ms | 选值或分支须符合类型列；有限非负毫秒数，0/disabled 关闭 | B | T-CFG-S-HTTP-IDLE-TIMEOUT-MS |
| CFG-S-CACHE-WARMING | `cacheWarming` | 模型/缓存保温模式 · 分支选择与对应控件 | G | `"off"` 或 `"streaming"` 或 `"idle"` | `"idle"` | 选值或分支须符合类型列；仅 G；模型支持和 Pi 成本阈值（预计节省至少 0.05 USD） | R N | T-CFG-S-CACHE-WARMING |
| CFG-S-WEBSOCKET-CONNECT-TIMEOUT-MS | `websocketConnectTimeoutMs` | 网络/WebSocket 建连超时 · 分支选择与对应控件 | G / P | 数值 或 `"disabled"` | `15000` ms | 选值或分支须符合类型列；有限非负毫秒数，0/disabled 关闭；可用 API 才生效 | R N | T-CFG-S-WEBSOCKET-CONNECT-TIMEOUT-MS |
| CFG-S-TUI-MODE | `tuiMode` | 终端/Pi TUI 模式 · 分支选择与对应控件 | G / P | `"regular"` 或 `"fullscreen"` | `"fullscreen"` | 选值或分支须符合类型列；启动参数 --tui-mode 可覆盖 | B T | T-CFG-S-TUI-MODE |
| CFG-S-FULLSCREEN-EXIT-OUTPUT | `fullscreenExitOutput` | 终端/全屏退出策略 · 分支选择与对应控件 | G / P | `"transcript"` 或 `"resume-hint"` | `"transcript"` | 选值或分支须符合类型列；regular 时不激活 | R/B T | T-CFG-S-FULLSCREEN-EXIT-OUTPUT |
| CFG-S-FULLSCREEN-SCROLLBAR | `fullscreenScrollbar` | 终端/全屏滚动条 · 分支选择与对应控件 | G / P | `"auto"` 或 `"always"` 或 `"hidden"` | `"auto"` | 选值或分支须符合类型列；regular 时不激活 | R/B T | T-CFG-S-FULLSCREEN-SCROLLBAR |
| CFG-S-FULLSCREEN-COPY-ON-SELECT | `fullscreenCopyOnSelect` | 终端/全屏选择即复制 · 继承/开/关 | G / P | 布尔 | `true` | 符合字段类型；按终端剪贴板权限生效 | R/B T | T-CFG-S-FULLSCREEN-COPY-ON-SELECT |
| CFG-S-FULLSCREEN-WHEEL-SCROLL-LINES | `fullscreenWheelScrollLines` | 终端/全屏滚轮行数 · 分支选择与对应控件 | G / P | 数值 或 `"auto"` | `"auto"` | 选值或分支须符合类型列；限制 1–100；auto 按平台/SSH 探测，原值保留 | R/B T | T-CFG-S-FULLSCREEN-WHEEL-SCROLL-LINES |
| CFG-S-QUEUE-MODE | `queueMode` | 迁移/旧 Steering 投递（差异预览） | G / P | `"all"` 或 `"one-at-a-time"` | — | 选值或分支须符合类型列；仅在缺 steeringMode 时迁移并删除旧键 | M | T-CFG-S-QUEUE-MODE |
| CFG-S-WEBSOCKETS | `websockets` | 迁移/旧传输布尔（差异预览） | G / P | 布尔 | — | 符合字段类型；缺 transport 时布尔 true/false 迁为 websocket/sse，移除旧键 | M | T-CFG-S-WEBSOCKETS |
| CFG-S-SHOW-CACHE-MISS-NOTICES | `showCacheMissNotices` | 迁移/旧缓存通知（差异预览） | G / P | 布尔 | — | 符合字段类型；迁移至四个 notices 字段，已明确设置的值优先 | M | T-CFG-S-SHOW-CACHE-MISS-NOTICES |

<a name="models-fields"></a>

## models.json 字段

全局文件要求 providers 对象。新增项和目录模型覆写复用相同子结构时按两条路径展开为用例参数。覆盖依模型 ID，个别对象做字段合并。兼容配置的 Provider / 新模型 / 模型覆写三套父层均验证；供应商网络行为用合成请求对照。 [模型配置运行校验](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/model-config.ts)

### 服务商与模型入口

| 映射 ID | 字段 | GUI 控件 | 作用域 | 类型 | 缺省 | 校验和运行语义 | 应用 | 兼容性测试 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CFG-MP-DOLLAR-SCHEMA | `$schema` | 模型 › 服务商 › 高级 › Schema 注解 · 文本输入 | G | 字符串 | — | 符合字段类型 | I O | T-CFG-MP-DOLLAR-SCHEMA |
| CFG-MP-PROVIDERS | `providers` | 模型 › 服务商 › 服务商列表 · 分组/键值编辑 | G | 对象 | — | 该层必填 | R/N | T-CFG-MP-PROVIDERS |
| CFG-MP-PROVIDERS-KEY | `providers.{*}` | 模型 › 服务商 › 服务商列表 › 自定义键/条目 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验 | R/N | T-CFG-MP-PROVIDERS-KEY |
| CFG-MP-PROVIDERS-KEY-NAME | `providers.{*}.name` | 模型 › 服务商 › 显示名称 · 文本输入 | G | 字符串 | — | 最小字符数 1 | R/N | T-CFG-MP-PROVIDERS-KEY-NAME |
| CFG-MP-PROVIDERS-KEY-BASE-URL | `providers.{*}.baseUrl` | 模型 › 服务商 › 端点 Base URL · 文本输入 | G | 字符串 | — | 最小字符数 1；端点和来源预览；自定义条目按 Pi 运行校验 | R/N | T-CFG-MP-PROVIDERS-KEY-BASE-URL |
| CFG-MP-PROVIDERS-KEY-API-KEY | `providers.{*}.apiKey` | 模型 › 服务商 › 密钥/引用 · 掩码输入 | G | 字符串 | — | 最小字符数 1；保留字面值引用或 $NAME/!command，密钥掩码，受控求值 | R/N | T-CFG-MP-PROVIDERS-KEY-API-KEY |
| CFG-MP-PROVIDERS-KEY-API | `providers.{*}.api` | 模型 › 服务商 › 请求 API 适配 · 文本输入 | G | 字符串 | — | 最小字符数 1；从已注册 API 取候选；扩展提供的未知项按运行时判断 | R/N | T-CFG-MP-PROVIDERS-KEY-API |
| CFG-MP-PROVIDERS-KEY-OAUTH | `providers.{*}.oauth` | 模型 › 服务商 › Radius OAuth · 选择器 | G | `"radius"` | — | 选值或分支须符合类型列；官方 Radius 方式，要求 baseUrl | R/N | T-CFG-MP-PROVIDERS-KEY-OAUTH |
| CFG-MP-PROVIDERS-KEY-HEADERS | `providers.{*}.headers` | 模型 › 服务商 › HTTP 请求头 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；复用与 apiKey 一致的解析规则；不输出敏感头 | R/N | T-CFG-MP-PROVIDERS-KEY-HEADERS |
| CFG-MP-PROVIDERS-KEY-HEADERS-KEY | `providers.{*}.headers.{*}` | 模型 › 服务商 › 自定义请求头 · 名称＋掩码值 | G | 字符串 | — | 符合字段类型；头名称及值检查，模式按上游解析 | R/N | T-CFG-MP-PROVIDERS-KEY-HEADERS-KEY |
| CFG-MP-PROVIDERS-KEY-AUTH-HEADER | `providers.{*}.authHeader` | 模型 › 服务商 › 自动 Bearer 请求头 · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；解析后作为 Bearer；冲突时显示实用头来源但遮盖秘密 | R/N | T-CFG-MP-PROVIDERS-KEY-AUTH-HEADER |
| CFG-MP-PROVIDERS-KEY-MODELS | `providers.{*}.models` | 模型 › 服务商 › 新增或替换模型 · 列表编辑 | G | 数组[对象] | — | 按子项结构校验 | R/N | T-CFG-MP-PROVIDERS-KEY-MODELS |
| CFG-MP-PROVIDERS-KEY-MODEL-OVERRIDES | `providers.{*}.modelOverrides` | 模型 › 服务商 › 覆盖目录模型 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；仅已有内建/扩展模型，未知 ID 被忽略并显示诊断 | R/N | T-CFG-MP-PROVIDERS-KEY-MODEL-OVERRIDES |


### 新增模型与目录模型覆写

| 映射 ID | 字段 | GUI 控件 | 作用域 | 类型 | 缺省 | 校验和运行语义 | 应用 | 兼容性测试 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CFG-MI-ROOT | `providers.{*}.models[]` / `providers.{*}.modelOverrides.{*}` | 模型 › 新增/模型覆写 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；覆写键精确匹配 model ID | R/N | T-CFG-MI-ROOT |
| CFG-MI-ID | `providers.{*}.models[].id` | 模型 › 新增/模型覆写 › 模型 ID · 文本输入 | G | 字符串 | — | 该层必填；最小字符数 1；同服务商的已知 ID 可按原规则替换；记录目录匹配 | R/N | T-CFG-MI-ID |
| CFG-MI-NAME | `providers.{*}.models[].name` / `providers.{*}.modelOverrides.{*}.name` | 模型 › 新增/模型覆写 › 显示名称 · 文本输入 | G | 字符串 | — | 最小字符数 1 | R/N | T-CFG-MI-NAME |
| CFG-MI-API | `providers.{*}.models[].api` | 模型 › 新增/模型覆写 › 请求 API 适配 · 文本输入 | G | 字符串 | — | 最小字符数 1；从已注册 API 取候选；扩展提供的未知项按运行时判断 | R/N | T-CFG-MI-API |
| CFG-MI-BASE-URL | `providers.{*}.models[].baseUrl` | 模型 › 新增/模型覆写 › 端点 Base URL · 文本输入 | G | 字符串 | — | 最小字符数 1；端点和来源预览；自定义条目按 Pi 运行校验 | R/N | T-CFG-MI-BASE-URL |
| CFG-MI-REASONING | `providers.{*}.models[].reasoning` / `providers.{*}.modelOverrides.{*}.reasoning` | 模型 › 新增/模型覆写 › 推理能力 · 继承/开/关 | G | 布尔 | 新增 `false`；覆写 — | 符合字段类型；从运行模型查可用等级 | R/N | T-CFG-MI-REASONING |
| CFG-MI-THINKING-LEVEL-MAP | `providers.{*}.models[].thinkingLevelMap` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap` | 模型 › 新增/模型覆写 › 推理等级映射 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；null 隐藏等级；普通等级省略沿用规则，xhigh/max 要映射字符串 | R/N | T-CFG-MI-THINKING-LEVEL-MAP |
| CFG-MI-THINKING-LEVEL-MAP-OFF | `providers.{*}.models[].thinkingLevelMap.off` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.off` | 模型 › 新增/模型覆写 › 推理等级映射 › off · 分支选择与对应控件 | G | 字符串 或 `null` | — | 选值或分支须符合类型列 | R/N | T-CFG-MI-THINKING-LEVEL-MAP-OFF |
| CFG-MI-THINKING-LEVEL-MAP-MINIMAL | `providers.{*}.models[].thinkingLevelMap.minimal` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.minimal` | 模型 › 新增/模型覆写 › 推理等级映射 › minimal · 分支选择与对应控件 | G | 字符串 或 `null` | — | 选值或分支须符合类型列 | R/N | T-CFG-MI-THINKING-LEVEL-MAP-MINIMAL |
| CFG-MI-THINKING-LEVEL-MAP-LOW | `providers.{*}.models[].thinkingLevelMap.low` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.low` | 模型 › 新增/模型覆写 › 推理等级映射 › low · 分支选择与对应控件 | G | 字符串 或 `null` | — | 选值或分支须符合类型列 | R/N | T-CFG-MI-THINKING-LEVEL-MAP-LOW |
| CFG-MI-THINKING-LEVEL-MAP-MEDIUM | `providers.{*}.models[].thinkingLevelMap.medium` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.medium` | 模型 › 新增/模型覆写 › 推理等级映射 › medium · 分支选择与对应控件 | G | 字符串 或 `null` | — | 选值或分支须符合类型列 | R/N | T-CFG-MI-THINKING-LEVEL-MAP-MEDIUM |
| CFG-MI-THINKING-LEVEL-MAP-HIGH | `providers.{*}.models[].thinkingLevelMap.high` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.high` | 模型 › 新增/模型覆写 › 推理等级映射 › high · 分支选择与对应控件 | G | 字符串 或 `null` | — | 选值或分支须符合类型列 | R/N | T-CFG-MI-THINKING-LEVEL-MAP-HIGH |
| CFG-MI-THINKING-LEVEL-MAP-XHIGH | `providers.{*}.models[].thinkingLevelMap.xhigh` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.xhigh` | 模型 › 新增/模型覆写 › 推理等级映射 › xhigh · 分支选择与对应控件 | G | 字符串 或 `null` | — | 选值或分支须符合类型列 | R/N | T-CFG-MI-THINKING-LEVEL-MAP-XHIGH |
| CFG-MI-THINKING-LEVEL-MAP-MAX | `providers.{*}.models[].thinkingLevelMap.max` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.max` | 模型 › 新增/模型覆写 › 推理等级映射 › max · 分支选择与对应控件 | G | 字符串 或 `null` | — | 选值或分支须符合类型列 | R/N | T-CFG-MI-THINKING-LEVEL-MAP-MAX |
| CFG-MI-INPUT | `providers.{*}.models[].input` / `providers.{*}.modelOverrides.{*}.input` | 模型 › 新增/模型覆写 › 输入模态 · 列表编辑 | G | 数组[`"text"` 或 `"image"`] | 新增 `["text"]`；覆写 — | 按子项结构校验 | R/N | T-CFG-MI-INPUT |
| CFG-MI-INPUT-ITEM | `providers.{*}.models[].input[]` / `providers.{*}.modelOverrides.{*}.input[]` | 模型 › 新增/模型覆写 › 输入模态条目 · 选择器 | G | `"text"` 或 `"image"` | — | 选值或分支须符合类型列 | R/N | T-CFG-MI-INPUT-ITEM |
| CFG-MI-INPUT-LIMITS | `providers.{*}.models[].inputLimits` / `providers.{*}.modelOverrides.{*}.inputLimits` | 模型 › 新增/模型覆写 › 输入限制 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；测试模型请求体与图片路径 | R/N | T-CFG-MI-INPUT-LIMITS |
| CFG-MI-INPUT-LIMITS-MAX-REQUEST-BYTES | `providers.{*}.models[].inputLimits.maxRequestBytes` / `providers.{*}.modelOverrides.{*}.inputLimits.maxRequestBytes` | 模型 › 新增/模型覆写 › 输入限制 › 请求最大字节数 · 数值输入 | G | 整数 | — | ≥ 1 | R/N | T-CFG-MI-INPUT-LIMITS-MAX-REQUEST-BYTES |
| CFG-MI-INPUT-LIMITS-IMAGES | `providers.{*}.models[].inputLimits.images` / `providers.{*}.modelOverrides.{*}.inputLimits.images` | 模型 › 新增/模型覆写 › 输入限制 › 图片限制 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验 | R/N | T-CFG-MI-INPUT-LIMITS-IMAGES |
| CFG-MI-INPUT-LIMITS-IMAGES-RESIZE | `providers.{*}.models[].inputLimits.images.resize` / `providers.{*}.modelOverrides.{*}.inputLimits.images.resize` | 模型 › 新增/模型覆写 › 输入限制 › 图片限制 › 预处理缩放 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验 | R/N | T-CFG-MI-INPUT-LIMITS-IMAGES-RESIZE |
| CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-WIDTH | `providers.{*}.models[].inputLimits.images.resize.maxWidth` / `providers.{*}.modelOverrides.{*}.inputLimits.images.resize.maxWidth` | 模型 › 新增/模型覆写 › 输入限制 › 图片限制 › 预处理缩放 › 最大宽度 · 数值输入 | G | 整数 | — | ≥ 1 | R/N | T-CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-WIDTH |
| CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-HEIGHT | `providers.{*}.models[].inputLimits.images.resize.maxHeight` / `providers.{*}.modelOverrides.{*}.inputLimits.images.resize.maxHeight` | 模型 › 新增/模型覆写 › 输入限制 › 图片限制 › 预处理缩放 › 最大高度 · 数值输入 | G | 整数 | — | ≥ 1 | R/N | T-CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-HEIGHT |
| CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-BYTES | `providers.{*}.models[].inputLimits.images.resize.maxBytes` / `providers.{*}.modelOverrides.{*}.inputLimits.images.resize.maxBytes` | 模型 › 新增/模型覆写 › 输入限制 › 图片限制 › 预处理缩放 › 最大编码体积 · 数值输入 | G | 整数 | — | ≥ 1；base64 字节数 | R/N | T-CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-BYTES |
| CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-JPEG-QUALITY | `providers.{*}.models[].inputLimits.images.resize.jpegQuality` / `providers.{*}.modelOverrides.{*}.inputLimits.images.resize.jpegQuality` | 模型 › 新增/模型覆写 › 输入限制 › 图片限制 › 预处理缩放 › JPEG 品质 · 数值输入 | G | 整数 | — | ≥ 1；≤ 100 | R/N | T-CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-JPEG-QUALITY |
| CFG-MI-INPUT-LIMITS-IMAGES-MAX-PER-MESSAGE | `providers.{*}.models[].inputLimits.images.maxPerMessage` / `providers.{*}.modelOverrides.{*}.inputLimits.images.maxPerMessage` | 模型 › 新增/模型覆写 › 输入限制 › 图片限制 › 单条消息最多图片 · 数值输入 | G | 整数 | — | ≥ 1 | R/N | T-CFG-MI-INPUT-LIMITS-IMAGES-MAX-PER-MESSAGE |
| CFG-MI-INPUT-LIMITS-IMAGES-MAX-PER-REQUEST | `providers.{*}.models[].inputLimits.images.maxPerRequest` / `providers.{*}.modelOverrides.{*}.inputLimits.images.maxPerRequest` | 模型 › 新增/模型覆写 › 输入限制 › 图片限制 › 单次请求最多图片 · 数值输入 | G | 整数 | — | ≥ 1 | R/N | T-CFG-MI-INPUT-LIMITS-IMAGES-MAX-PER-REQUEST |
| CFG-MI-COST | `providers.{*}.models[].cost` / `providers.{*}.modelOverrides.{*}.cost` | 模型 › 新增/模型覆写 › 价格 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；USD/百万 Token；按父层的必填字段校验 | R/N | T-CFG-MI-COST |
| CFG-MI-COST-INPUT | `providers.{*}.models[].cost.input` / `providers.{*}.modelOverrides.{*}.cost.input` | 模型 › 新增/模型覆写 › 价格 › 输入模态 · 数值输入 | G | 数值 | — | 新增 该层必填；覆写 有限数值 | R/N | T-CFG-MI-COST-INPUT |
| CFG-MI-COST-OUTPUT | `providers.{*}.models[].cost.output` / `providers.{*}.modelOverrides.{*}.cost.output` | 模型 › 新增/模型覆写 › 价格 › 输出 · 数值输入 | G | 数值 | — | 新增 该层必填；覆写 有限数值 | R/N | T-CFG-MI-COST-OUTPUT |
| CFG-MI-COST-CACHE-READ | `providers.{*}.models[].cost.cacheRead` / `providers.{*}.modelOverrides.{*}.cost.cacheRead` | 模型 › 新增/模型覆写 › 价格 › 缓存读取 · 数值输入 | G | 数值 | — | 新增 该层必填；覆写 有限数值 | R/N | T-CFG-MI-COST-CACHE-READ |
| CFG-MI-COST-CACHE-WRITE | `providers.{*}.models[].cost.cacheWrite` / `providers.{*}.modelOverrides.{*}.cost.cacheWrite` | 模型 › 新增/模型覆写 › 价格 › 缓存写入 · 数值输入 | G | 数值 | — | 新增 该层必填；覆写 有限数值 | R/N | T-CFG-MI-COST-CACHE-WRITE |
| CFG-MI-COST-IMAGE-OUTPUT | `providers.{*}.models[].cost.imageOutput` / `providers.{*}.modelOverrides.{*}.cost.imageOutput` | 模型 › 新增/模型覆写 › 价格 › 图片输出 · 数值输入 | G | 数值 | — | 有限数值；省略时用 output 费率 | R/N | T-CFG-MI-COST-IMAGE-OUTPUT |
| CFG-MI-COST-TIERS | `providers.{*}.models[].cost.tiers` / `providers.{*}.modelOverrides.{*}.cost.tiers` | 模型 › 新增/模型覆写 › 价格 › 分层价格 · 列表编辑 | G | 数组[对象] | — | 按子项结构校验；按请求命中最高输入阈值整次计价，排序和不重复提示 | R/N | T-CFG-MI-COST-TIERS |
| CFG-MI-COST-TIERS-ITEM | `providers.{*}.models[].cost.tiers[]` / `providers.{*}.modelOverrides.{*}.cost.tiers[]` | 模型 › 新增/模型覆写 › 价格 › 分层价格条目 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验 | R/N | T-CFG-MI-COST-TIERS-ITEM |
| CFG-MI-COST-TIERS-ITEM-INPUT-TOKENS-ABOVE | `providers.{*}.models[].cost.tiers[].inputTokensAbove` / `providers.{*}.modelOverrides.{*}.cost.tiers[].inputTokensAbove` | 模型 › 新增/模型覆写 › 价格 › 分层价格条目 › 计价阈值 Token · 数值输入 | G | 数值 | — | 该层必填 | R/N | T-CFG-MI-COST-TIERS-ITEM-INPUT-TOKENS-ABOVE |
| CFG-MI-COST-TIERS-ITEM-INPUT | `providers.{*}.models[].cost.tiers[].input` / `providers.{*}.modelOverrides.{*}.cost.tiers[].input` | 模型 › 新增/模型覆写 › 价格 › 分层价格条目 › 输入模态 · 数值输入 | G | 数值 | — | 该层必填 | R/N | T-CFG-MI-COST-TIERS-ITEM-INPUT |
| CFG-MI-COST-TIERS-ITEM-OUTPUT | `providers.{*}.models[].cost.tiers[].output` / `providers.{*}.modelOverrides.{*}.cost.tiers[].output` | 模型 › 新增/模型覆写 › 价格 › 分层价格条目 › 输出 · 数值输入 | G | 数值 | — | 该层必填 | R/N | T-CFG-MI-COST-TIERS-ITEM-OUTPUT |
| CFG-MI-COST-TIERS-ITEM-CACHE-READ | `providers.{*}.models[].cost.tiers[].cacheRead` / `providers.{*}.modelOverrides.{*}.cost.tiers[].cacheRead` | 模型 › 新增/模型覆写 › 价格 › 分层价格条目 › 缓存读取 · 数值输入 | G | 数值 | — | 该层必填 | R/N | T-CFG-MI-COST-TIERS-ITEM-CACHE-READ |
| CFG-MI-COST-TIERS-ITEM-CACHE-WRITE | `providers.{*}.models[].cost.tiers[].cacheWrite` / `providers.{*}.modelOverrides.{*}.cost.tiers[].cacheWrite` | 模型 › 新增/模型覆写 › 价格 › 分层价格条目 › 缓存写入 · 数值输入 | G | 数值 | — | 该层必填 | R/N | T-CFG-MI-COST-TIERS-ITEM-CACHE-WRITE |
| CFG-MI-PROMPT-CACHE | `providers.{*}.models[].promptCache` / `providers.{*}.modelOverrides.{*}.promptCache` | 模型 › 新增/模型覆写 › 保温时长 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；秒；无已知时长不触发该层保温 | R/N | T-CFG-MI-PROMPT-CACHE |
| CFG-MI-PROMPT-CACHE-SHORT | `providers.{*}.models[].promptCache.short` / `providers.{*}.modelOverrides.{*}.promptCache.short` | 模型 › 新增/模型覆写 › 保温时长 › short · 数值输入 | G | 数值 | — | > 0 | R/N | T-CFG-MI-PROMPT-CACHE-SHORT |
| CFG-MI-PROMPT-CACHE-LONG | `providers.{*}.models[].promptCache.long` / `providers.{*}.modelOverrides.{*}.promptCache.long` | 模型 › 新增/模型覆写 › 保温时长 › long · 数值输入 | G | 数值 | — | > 0 | R/N | T-CFG-MI-PROMPT-CACHE-LONG |
| CFG-MI-CONTEXT-WINDOW | `providers.{*}.models[].contextWindow` / `providers.{*}.modelOverrides.{*}.contextWindow` | 模型 › 新增/模型覆写 › 上下文 Token · 数值输入 | G | 数值 | 新增 `128000`；覆写 — | > 0 | R/N | T-CFG-MI-CONTEXT-WINDOW |
| CFG-MI-MAX-TOKENS | `providers.{*}.models[].maxTokens` / `providers.{*}.modelOverrides.{*}.maxTokens` | 模型 › 新增/模型覆写 › 最大输出 Token · 数值输入 | G | 数值 | 新增 `16384`；覆写 — | > 0 | R/N | T-CFG-MI-MAX-TOKENS |
| CFG-MI-SAMPLING-PARAMS | `providers.{*}.models[].samplingParams` / `providers.{*}.modelOverrides.{*}.samplingParams` | 模型 › 新增/模型覆写 › 源请求体采样 JSON · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；开放键保留类型，适用于相应兼容 API | R/N | T-CFG-MI-SAMPLING-PARAMS |
| CFG-MI-SAMPLING-PARAMS-KEY | `providers.{*}.models[].samplingParams.{*}` / `providers.{*}.modelOverrides.{*}.samplingParams.{*}` | 模型 › 新增/模型覆写 › 源请求体采样 JSON › 自定义键/条目 · 类型化 JSON 编辑 | G | 任意 JSON 值 | — | 符合字段类型 | R/N | T-CFG-MI-SAMPLING-PARAMS-KEY |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL | `providers.{*}.models[].samplingParamsByThinkingLevel` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel` | 模型 › 新增/模型覆写 › 各等级采样 JSON · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；与通用采样对象按 Pi 规则合并 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-OFF | `providers.{*}.models[].samplingParamsByThinkingLevel.off` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.off` | 模型 › 新增/模型覆写 › 各等级采样 JSON › off · 分组/键值编辑 | G | 对象 | — | 按子项结构校验 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-OFF |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-OFF-KEY | `providers.{*}.models[].samplingParamsByThinkingLevel.off.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.off.{*}` | 模型 › 新增/模型覆写 › 各等级采样 JSON › off › 自定义键/条目 · 类型化 JSON 编辑 | G | 任意 JSON 值 | — | 符合字段类型 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-OFF-KEY |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MINIMAL | `providers.{*}.models[].samplingParamsByThinkingLevel.minimal` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.minimal` | 模型 › 新增/模型覆写 › 各等级采样 JSON › minimal · 分组/键值编辑 | G | 对象 | — | 按子项结构校验 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MINIMAL |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MINIMAL-KEY | `providers.{*}.models[].samplingParamsByThinkingLevel.minimal.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.minimal.{*}` | 模型 › 新增/模型覆写 › 各等级采样 JSON › minimal › 自定义键/条目 · 类型化 JSON 编辑 | G | 任意 JSON 值 | — | 符合字段类型 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MINIMAL-KEY |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-LOW | `providers.{*}.models[].samplingParamsByThinkingLevel.low` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.low` | 模型 › 新增/模型覆写 › 各等级采样 JSON › low · 分组/键值编辑 | G | 对象 | — | 按子项结构校验 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-LOW |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-LOW-KEY | `providers.{*}.models[].samplingParamsByThinkingLevel.low.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.low.{*}` | 模型 › 新增/模型覆写 › 各等级采样 JSON › low › 自定义键/条目 · 类型化 JSON 编辑 | G | 任意 JSON 值 | — | 符合字段类型 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-LOW-KEY |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MEDIUM | `providers.{*}.models[].samplingParamsByThinkingLevel.medium` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.medium` | 模型 › 新增/模型覆写 › 各等级采样 JSON › medium · 分组/键值编辑 | G | 对象 | — | 按子项结构校验 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MEDIUM |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MEDIUM-KEY | `providers.{*}.models[].samplingParamsByThinkingLevel.medium.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.medium.{*}` | 模型 › 新增/模型覆写 › 各等级采样 JSON › medium › 自定义键/条目 · 类型化 JSON 编辑 | G | 任意 JSON 值 | — | 符合字段类型 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MEDIUM-KEY |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-HIGH | `providers.{*}.models[].samplingParamsByThinkingLevel.high` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.high` | 模型 › 新增/模型覆写 › 各等级采样 JSON › high · 分组/键值编辑 | G | 对象 | — | 按子项结构校验 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-HIGH |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-HIGH-KEY | `providers.{*}.models[].samplingParamsByThinkingLevel.high.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.high.{*}` | 模型 › 新增/模型覆写 › 各等级采样 JSON › high › 自定义键/条目 · 类型化 JSON 编辑 | G | 任意 JSON 值 | — | 符合字段类型 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-HIGH-KEY |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-XHIGH | `providers.{*}.models[].samplingParamsByThinkingLevel.xhigh` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.xhigh` | 模型 › 新增/模型覆写 › 各等级采样 JSON › xhigh · 分组/键值编辑 | G | 对象 | — | 按子项结构校验 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-XHIGH |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-XHIGH-KEY | `providers.{*}.models[].samplingParamsByThinkingLevel.xhigh.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.xhigh.{*}` | 模型 › 新增/模型覆写 › 各等级采样 JSON › xhigh › 自定义键/条目 · 类型化 JSON 编辑 | G | 任意 JSON 值 | — | 符合字段类型 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-XHIGH-KEY |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MAX | `providers.{*}.models[].samplingParamsByThinkingLevel.max` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.max` | 模型 › 新增/模型覆写 › 各等级采样 JSON › max · 分组/键值编辑 | G | 对象 | — | 按子项结构校验 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MAX |
| CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MAX-KEY | `providers.{*}.models[].samplingParamsByThinkingLevel.max.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.max.{*}` | 模型 › 新增/模型覆写 › 各等级采样 JSON › max › 自定义键/条目 · 类型化 JSON 编辑 | G | 任意 JSON 值 | — | 符合字段类型 | R/N | T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MAX-KEY |
| CFG-MI-HEADERS | `providers.{*}.models[].headers` / `providers.{*}.modelOverrides.{*}.headers` | 模型 › 新增/模型覆写 › HTTP 请求头 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；复用与 apiKey 一致的解析规则；不输出敏感头 | R/N | T-CFG-MI-HEADERS |
| CFG-MI-HEADERS-KEY | `providers.{*}.models[].headers.{*}` / `providers.{*}.modelOverrides.{*}.headers.{*}` | 模型 › 新增/模型覆写 › 自定义请求头 · 名称＋掩码值 | G | 字符串 | — | 符合字段类型；头名称及值检查，模式按上游解析 | R/N | T-CFG-MI-HEADERS-KEY |


### 兼容参数

| 映射 ID | 字段 | GUI 控件 | 作用域 | 类型 | 缺省 | 校验和运行语义 | 应用 | 兼容性测试 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CFG-MC-ROOT | `providers.{*}.compat` / `providers.{*}.models[].compat` / `providers.{*}.modelOverrides.{*}.compat` | 模型 › 高级兼容 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-ROOT |
| CFG-MC-SUPPORTS-STORE | `providers.{*}.compat.supportsStore` / `providers.{*}.models[].compat.supportsStore` / `providers.{*}.modelOverrides.{*}.compat.supportsStore` | 模型 › 高级兼容 › supportsStore · 继承/开/关 | G | 布尔 | 按 Provider URL 探测 | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-STORE |
| CFG-MC-SUPPORTS-DEVELOPER-ROLE | `providers.{*}.compat.supportsDeveloperRole` / `providers.{*}.models[].compat.supportsDeveloperRole` / `providers.{*}.modelOverrides.{*}.compat.supportsDeveloperRole` | 模型 › 高级兼容 › supportsDeveloperRole · 继承/开/关 | G | 布尔 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-DEVELOPER-ROLE |
| CFG-MC-SUPPORTS-REASONING-EFFORT | `providers.{*}.compat.supportsReasoningEffort` / `providers.{*}.models[].compat.supportsReasoningEffort` / `providers.{*}.modelOverrides.{*}.compat.supportsReasoningEffort` | 模型 › 高级兼容 › supportsReasoningEffort · 继承/开/关 | G | 布尔 | 按 Provider URL 探测 | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-REASONING-EFFORT |
| CFG-MC-SUPPORTS-USAGE-IN-STREAMING | `providers.{*}.compat.supportsUsageInStreaming` / `providers.{*}.models[].compat.supportsUsageInStreaming` / `providers.{*}.modelOverrides.{*}.compat.supportsUsageInStreaming` | 模型 › 高级兼容 › supportsUsageInStreaming · 继承/开/关 | G | 布尔 | `true` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-USAGE-IN-STREAMING |
| CFG-MC-SUPPORTS-FINISH-REASON | `providers.{*}.compat.supportsFinishReason` / `providers.{*}.models[].compat.supportsFinishReason` / `providers.{*}.modelOverrides.{*}.compat.supportsFinishReason` | 模型 › 高级兼容 › supportsFinishReason · 继承/开/关 | G | 布尔 | `true` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-FINISH-REASON |
| CFG-MC-MAX-TOKENS-FIELD | `providers.{*}.compat.maxTokensField` / `providers.{*}.models[].compat.maxTokensField` / `providers.{*}.modelOverrides.{*}.compat.maxTokensField` | 模型 › 高级兼容 › maxTokensField · 分支选择与对应控件 | G | `"max_completion_tokens"` 或 `"max_tokens"` | 按 Provider URL 探测 | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-MAX-TOKENS-FIELD |
| CFG-MC-REQUIRES-TOOL-RESULT-NAME | `providers.{*}.compat.requiresToolResultName` / `providers.{*}.models[].compat.requiresToolResultName` / `providers.{*}.modelOverrides.{*}.compat.requiresToolResultName` | 模型 › 高级兼容 › requiresToolResultName · 继承/开/关 | G | 布尔 | 按 Provider URL 探测 | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-REQUIRES-TOOL-RESULT-NAME |
| CFG-MC-REQUIRES-ASSISTANT-AFTER-TOOL-RESULT | `providers.{*}.compat.requiresAssistantAfterToolResult` / `providers.{*}.models[].compat.requiresAssistantAfterToolResult` / `providers.{*}.modelOverrides.{*}.compat.requiresAssistantAfterToolResult` | 模型 › 高级兼容 › requiresAssistantAfterToolResult · 继承/开/关 | G | 布尔 | 按 Provider URL 探测 | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-REQUIRES-ASSISTANT-AFTER-TOOL-RESULT |
| CFG-MC-REQUIRES-NON-NULL-ASSISTANT-CONTENT | `providers.{*}.compat.requiresNonNullAssistantContent` / `providers.{*}.models[].compat.requiresNonNullAssistantContent` / `providers.{*}.modelOverrides.{*}.compat.requiresNonNullAssistantContent` | 模型 › 高级兼容 › requiresNonNullAssistantContent · 继承/开/关 | G | 布尔 | `false`（字段说明） | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-REQUIRES-NON-NULL-ASSISTANT-CONTENT |
| CFG-MC-REQUIRES-TOOLS-WITH-TOOL-HISTORY | `providers.{*}.compat.requiresToolsWithToolHistory` / `providers.{*}.models[].compat.requiresToolsWithToolHistory` / `providers.{*}.modelOverrides.{*}.compat.requiresToolsWithToolHistory` | 模型 › 高级兼容 › requiresToolsWithToolHistory · 继承/开/关 | G | 布尔 | `false`（字段说明） | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-REQUIRES-TOOLS-WITH-TOOL-HISTORY |
| CFG-MC-REQUIRES-THINKING-AS-TEXT | `providers.{*}.compat.requiresThinkingAsText` / `providers.{*}.models[].compat.requiresThinkingAsText` / `providers.{*}.modelOverrides.{*}.compat.requiresThinkingAsText` | 模型 › 高级兼容 › requiresThinkingAsText · 继承/开/关 | G | 布尔 | 按 Provider URL 探测 | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-REQUIRES-THINKING-AS-TEXT |
| CFG-MC-REQUIRES-REASONING-CONTENT-ON-ASSISTANT-MESSAGES | `providers.{*}.compat.requiresReasoningContentOnAssistantMessages` / `providers.{*}.models[].compat.requiresReasoningContentOnAssistantMessages` / `providers.{*}.modelOverrides.{*}.compat.requiresReasoningContentOnAssistantMessages` | 模型 › 高级兼容 › requiresReasoningContentOnAssistantMessages · 继承/开/关 | G | 布尔 | 按 Provider URL 探测 | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-REQUIRES-REASONING-CONTENT-ON-ASSISTANT-MESSAGES |
| CFG-MC-THINKING-FORMAT | `providers.{*}.compat.thinkingFormat` / `providers.{*}.models[].compat.thinkingFormat` / `providers.{*}.modelOverrides.{*}.compat.thinkingFormat` | 模型 › 高级兼容 › thinkingFormat · 分支选择与对应控件 | G | `"openai"` 或 `"openrouter"` 或 `"deepseek"` 或 `"ant-ling"` 或 `"together"` 或 `"baseten"` 或 `"zai"` 或 `"qwen"` 或 `"chat-template"` 或 `"qwen-chat-template"` 或 `"string-thinking"` | 按 Provider URL 探测 | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-THINKING-FORMAT |
| CFG-MC-CHAT-TEMPLATE-KWARGS | `providers.{*}.compat.chatTemplateKwargs` / `providers.{*}.models[].compat.chatTemplateKwargs` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateKwargs` | 模型 › 高级兼容 › 模板 kwargs · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；对应 chat-template 兼容方式；按实际 API 验证生成请求 | R/N | T-CFG-MC-CHAT-TEMPLATE-KWARGS |
| CFG-MC-CHAT-TEMPLATE-KWARGS-KEY | `providers.{*}.compat.chatTemplateKwargs.{*}` / `providers.{*}.models[].compat.chatTemplateKwargs.{*}` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateKwargs.{*}` | 模型 › 高级兼容 › 模板 kwargs › 自定义键/条目 · 分支选择与对应控件 | G | 字符串 或 数值 或 布尔 或 `null` 或 对象 | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-CHAT-TEMPLATE-KWARGS-KEY |
| CFG-MC-CHAT-TEMPLATE-KWARGS-KEY-DOLLAR-VAR | `providers.{*}.compat.chatTemplateKwargs.{*}.$var` / `providers.{*}.models[].compat.chatTemplateKwargs.{*}.$var` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateKwargs.{*}.$var` | 模型 › 高级兼容 › 模板 kwargs › 自定义键/条目 › 模板动态变量 · 分支选择与对应控件 | G | `"thinking.enabled"` 或 `"thinking.effort"` 或 `"thinking.budget"` | — | 该层必填；按实际 API 验证生成请求 | R/N | T-CFG-MC-CHAT-TEMPLATE-KWARGS-KEY-DOLLAR-VAR |
| CFG-MC-CHAT-TEMPLATE-KWARGS-KEY-OMIT-WHEN-OFF | `providers.{*}.compat.chatTemplateKwargs.{*}.omitWhenOff` / `providers.{*}.models[].compat.chatTemplateKwargs.{*}.omitWhenOff` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateKwargs.{*}.omitWhenOff` | 模型 › 高级兼容 › 模板 kwargs › 自定义键/条目 › 关闭推理时省略 · 继承/开/关 | G | 布尔 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-CHAT-TEMPLATE-KWARGS-KEY-OMIT-WHEN-OFF |
| CFG-MC-CHAT-TEMPLATE-ARGS | `providers.{*}.compat.chatTemplateArgs` / `providers.{*}.models[].compat.chatTemplateArgs` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateArgs` | 模型 › 高级兼容 › 模板 args · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；对应 baseten 兼容方式；按实际 API 验证生成请求 | R/N | T-CFG-MC-CHAT-TEMPLATE-ARGS |
| CFG-MC-CHAT-TEMPLATE-ARGS-KEY | `providers.{*}.compat.chatTemplateArgs.{*}` / `providers.{*}.models[].compat.chatTemplateArgs.{*}` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateArgs.{*}` | 模型 › 高级兼容 › 模板 args › 自定义键/条目 · 分支选择与对应控件 | G | 字符串 或 数值 或 布尔 或 `null` 或 对象 | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-CHAT-TEMPLATE-ARGS-KEY |
| CFG-MC-CHAT-TEMPLATE-ARGS-KEY-DOLLAR-VAR | `providers.{*}.compat.chatTemplateArgs.{*}.$var` / `providers.{*}.models[].compat.chatTemplateArgs.{*}.$var` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateArgs.{*}.$var` | 模型 › 高级兼容 › 模板 args › 自定义键/条目 › 模板动态变量 · 分支选择与对应控件 | G | `"thinking.enabled"` 或 `"thinking.effort"` 或 `"thinking.budget"` | — | 该层必填；按实际 API 验证生成请求 | R/N | T-CFG-MC-CHAT-TEMPLATE-ARGS-KEY-DOLLAR-VAR |
| CFG-MC-CHAT-TEMPLATE-ARGS-KEY-OMIT-WHEN-OFF | `providers.{*}.compat.chatTemplateArgs.{*}.omitWhenOff` / `providers.{*}.models[].compat.chatTemplateArgs.{*}.omitWhenOff` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateArgs.{*}.omitWhenOff` | 模型 › 高级兼容 › 模板 args › 自定义键/条目 › 关闭推理时省略 · 继承/开/关 | G | 布尔 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-CHAT-TEMPLATE-ARGS-KEY-OMIT-WHEN-OFF |
| CFG-MC-OPEN-ROUTER-ROUTING | `providers.{*}.compat.openRouterRouting` / `providers.{*}.models[].compat.openRouterRouting` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting` | 模型 › 高级兼容 › OpenRouter 路由 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING |
| CFG-MC-OPEN-ROUTER-ROUTING-ALLOW-FALLBACKS | `providers.{*}.compat.openRouterRouting.allow_fallbacks` / `providers.{*}.models[].compat.openRouterRouting.allow_fallbacks` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.allow_fallbacks` | 模型 › 高级兼容 › OpenRouter 路由 › allow_fallbacks · 继承/开/关 | G | 布尔 | `true` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-ALLOW-FALLBACKS |
| CFG-MC-OPEN-ROUTER-ROUTING-REQUIRE-PARAMETERS | `providers.{*}.compat.openRouterRouting.require_parameters` / `providers.{*}.models[].compat.openRouterRouting.require_parameters` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.require_parameters` | 模型 › 高级兼容 › OpenRouter 路由 › require_parameters · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-REQUIRE-PARAMETERS |
| CFG-MC-OPEN-ROUTER-ROUTING-DATA-COLLECTION | `providers.{*}.compat.openRouterRouting.data_collection` / `providers.{*}.models[].compat.openRouterRouting.data_collection` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.data_collection` | 模型 › 高级兼容 › OpenRouter 路由 › data_collection · 分支选择与对应控件 | G | `"deny"` 或 `"allow"` | `"allow"` | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-DATA-COLLECTION |
| CFG-MC-OPEN-ROUTER-ROUTING-ZDR | `providers.{*}.compat.openRouterRouting.zdr` / `providers.{*}.models[].compat.openRouterRouting.zdr` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.zdr` | 模型 › 高级兼容 › OpenRouter 路由 › zdr · 继承/开/关 | G | 布尔 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-ZDR |
| CFG-MC-OPEN-ROUTER-ROUTING-ENFORCE-DISTILLABLE-TEXT | `providers.{*}.compat.openRouterRouting.enforce_distillable_text` / `providers.{*}.models[].compat.openRouterRouting.enforce_distillable_text` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.enforce_distillable_text` | 模型 › 高级兼容 › OpenRouter 路由 › enforce_distillable_text · 继承/开/关 | G | 布尔 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-ENFORCE-DISTILLABLE-TEXT |
| CFG-MC-OPEN-ROUTER-ROUTING-ORDER | `providers.{*}.compat.openRouterRouting.order` / `providers.{*}.models[].compat.openRouterRouting.order` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.order` | 模型 › 高级兼容 › OpenRouter 路由 › order · 列表编辑 | G | 数组[字符串] | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-ORDER |
| CFG-MC-OPEN-ROUTER-ROUTING-ORDER-ITEM | `providers.{*}.compat.openRouterRouting.order[]` / `providers.{*}.models[].compat.openRouterRouting.order[]` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.order[]` | 模型 › 高级兼容 › OpenRouter 路由 › order条目 · 文本输入 | G | 字符串 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-ORDER-ITEM |
| CFG-MC-OPEN-ROUTER-ROUTING-ONLY | `providers.{*}.compat.openRouterRouting.only` / `providers.{*}.models[].compat.openRouterRouting.only` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.only` | 模型 › 高级兼容 › OpenRouter 路由 › only · 列表编辑 | G | 数组[字符串] | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-ONLY |
| CFG-MC-OPEN-ROUTER-ROUTING-ONLY-ITEM | `providers.{*}.compat.openRouterRouting.only[]` / `providers.{*}.models[].compat.openRouterRouting.only[]` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.only[]` | 模型 › 高级兼容 › OpenRouter 路由 › only条目 · 文本输入 | G | 字符串 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-ONLY-ITEM |
| CFG-MC-OPEN-ROUTER-ROUTING-IGNORE | `providers.{*}.compat.openRouterRouting.ignore` / `providers.{*}.models[].compat.openRouterRouting.ignore` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.ignore` | 模型 › 高级兼容 › OpenRouter 路由 › ignore · 列表编辑 | G | 数组[字符串] | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-IGNORE |
| CFG-MC-OPEN-ROUTER-ROUTING-IGNORE-ITEM | `providers.{*}.compat.openRouterRouting.ignore[]` / `providers.{*}.models[].compat.openRouterRouting.ignore[]` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.ignore[]` | 模型 › 高级兼容 › OpenRouter 路由 › ignore条目 · 文本输入 | G | 字符串 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-IGNORE-ITEM |
| CFG-MC-OPEN-ROUTER-ROUTING-QUANTIZATIONS | `providers.{*}.compat.openRouterRouting.quantizations` / `providers.{*}.models[].compat.openRouterRouting.quantizations` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.quantizations` | 模型 › 高级兼容 › OpenRouter 路由 › quantizations · 列表编辑 | G | 数组[字符串] | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-QUANTIZATIONS |
| CFG-MC-OPEN-ROUTER-ROUTING-QUANTIZATIONS-ITEM | `providers.{*}.compat.openRouterRouting.quantizations[]` / `providers.{*}.models[].compat.openRouterRouting.quantizations[]` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.quantizations[]` | 模型 › 高级兼容 › OpenRouter 路由 › quantizations条目 · 文本输入 | G | 字符串 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-QUANTIZATIONS-ITEM |
| CFG-MC-OPEN-ROUTER-ROUTING-SORT | `providers.{*}.compat.openRouterRouting.sort` / `providers.{*}.models[].compat.openRouterRouting.sort` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.sort` | 模型 › 高级兼容 › OpenRouter 路由 › 路由排序 · 分支选择与对应控件 | G | 字符串 或 对象 | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-SORT |
| CFG-MC-OPEN-ROUTER-ROUTING-SORT-BY | `providers.{*}.compat.openRouterRouting.sort.by` / `providers.{*}.models[].compat.openRouterRouting.sort.by` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.sort.by` | 模型 › 高级兼容 › OpenRouter 路由 › 路由排序 › by · 文本输入 | G | 字符串 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-SORT-BY |
| CFG-MC-OPEN-ROUTER-ROUTING-SORT-PARTITION | `providers.{*}.compat.openRouterRouting.sort.partition` / `providers.{*}.models[].compat.openRouterRouting.sort.partition` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.sort.partition` | 模型 › 高级兼容 › OpenRouter 路由 › 路由排序 › partition · 分支选择与对应控件 | G | 字符串 或 `null` | `"model"` | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-SORT-PARTITION |
| CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE | `providers.{*}.compat.openRouterRouting.max_price` / `providers.{*}.models[].compat.openRouterRouting.max_price` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price` | 模型 › 高级兼容 › OpenRouter 路由 › 最高使用价格 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE |
| CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-PROMPT | `providers.{*}.compat.openRouterRouting.max_price.prompt` / `providers.{*}.models[].compat.openRouterRouting.max_price.prompt` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price.prompt` | 模型 › 高级兼容 › OpenRouter 路由 › 最高使用价格 › prompt · 分支选择与对应控件 | G | 数值 或 字符串 | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-PROMPT |
| CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-COMPLETION | `providers.{*}.compat.openRouterRouting.max_price.completion` / `providers.{*}.models[].compat.openRouterRouting.max_price.completion` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price.completion` | 模型 › 高级兼容 › OpenRouter 路由 › 最高使用价格 › completion · 分支选择与对应控件 | G | 数值 或 字符串 | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-COMPLETION |
| CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-IMAGE | `providers.{*}.compat.openRouterRouting.max_price.image` / `providers.{*}.models[].compat.openRouterRouting.max_price.image` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price.image` | 模型 › 高级兼容 › OpenRouter 路由 › 最高使用价格 › image · 分支选择与对应控件 | G | 数值 或 字符串 | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-IMAGE |
| CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-AUDIO | `providers.{*}.compat.openRouterRouting.max_price.audio` / `providers.{*}.models[].compat.openRouterRouting.max_price.audio` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price.audio` | 模型 › 高级兼容 › OpenRouter 路由 › 最高使用价格 › audio · 分支选择与对应控件 | G | 数值 或 字符串 | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-AUDIO |
| CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-REQUEST | `providers.{*}.compat.openRouterRouting.max_price.request` / `providers.{*}.models[].compat.openRouterRouting.max_price.request` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price.request` | 模型 › 高级兼容 › OpenRouter 路由 › 最高使用价格 › request · 分支选择与对应控件 | G | 数值 或 字符串 | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-REQUEST |
| CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT | `providers.{*}.compat.openRouterRouting.preferred_min_throughput` / `providers.{*}.models[].compat.openRouterRouting.preferred_min_throughput` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_min_throughput` | 模型 › 高级兼容 › OpenRouter 路由 › 首选最低吞吐 · 分支选择与对应控件 | G | 数值 或 对象 | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT |
| CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P50 | `providers.{*}.compat.openRouterRouting.preferred_min_throughput.p50` / `providers.{*}.models[].compat.openRouterRouting.preferred_min_throughput.p50` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_min_throughput.p50` | 模型 › 高级兼容 › OpenRouter 路由 › 首选最低吞吐 › p50 · 数值输入 | G | 数值 | — | 有限数值；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P50 |
| CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P75 | `providers.{*}.compat.openRouterRouting.preferred_min_throughput.p75` / `providers.{*}.models[].compat.openRouterRouting.preferred_min_throughput.p75` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_min_throughput.p75` | 模型 › 高级兼容 › OpenRouter 路由 › 首选最低吞吐 › p75 · 数值输入 | G | 数值 | — | 有限数值；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P75 |
| CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P90 | `providers.{*}.compat.openRouterRouting.preferred_min_throughput.p90` / `providers.{*}.models[].compat.openRouterRouting.preferred_min_throughput.p90` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_min_throughput.p90` | 模型 › 高级兼容 › OpenRouter 路由 › 首选最低吞吐 › p90 · 数值输入 | G | 数值 | — | 有限数值；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P90 |
| CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P99 | `providers.{*}.compat.openRouterRouting.preferred_min_throughput.p99` / `providers.{*}.models[].compat.openRouterRouting.preferred_min_throughput.p99` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_min_throughput.p99` | 模型 › 高级兼容 › OpenRouter 路由 › 首选最低吞吐 › p99 · 数值输入 | G | 数值 | — | 有限数值；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P99 |
| CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY | `providers.{*}.compat.openRouterRouting.preferred_max_latency` / `providers.{*}.models[].compat.openRouterRouting.preferred_max_latency` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_max_latency` | 模型 › 高级兼容 › OpenRouter 路由 › 首选最高延迟 · 分支选择与对应控件 | G | 数值 或 对象 | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY |
| CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P50 | `providers.{*}.compat.openRouterRouting.preferred_max_latency.p50` / `providers.{*}.models[].compat.openRouterRouting.preferred_max_latency.p50` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_max_latency.p50` | 模型 › 高级兼容 › OpenRouter 路由 › 首选最高延迟 › p50 · 数值输入 | G | 数值 | — | 有限数值；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P50 |
| CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P75 | `providers.{*}.compat.openRouterRouting.preferred_max_latency.p75` / `providers.{*}.models[].compat.openRouterRouting.preferred_max_latency.p75` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_max_latency.p75` | 模型 › 高级兼容 › OpenRouter 路由 › 首选最高延迟 › p75 · 数值输入 | G | 数值 | — | 有限数值；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P75 |
| CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P90 | `providers.{*}.compat.openRouterRouting.preferred_max_latency.p90` / `providers.{*}.models[].compat.openRouterRouting.preferred_max_latency.p90` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_max_latency.p90` | 模型 › 高级兼容 › OpenRouter 路由 › 首选最高延迟 › p90 · 数值输入 | G | 数值 | — | 有限数值；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P90 |
| CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P99 | `providers.{*}.compat.openRouterRouting.preferred_max_latency.p99` / `providers.{*}.models[].compat.openRouterRouting.preferred_max_latency.p99` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_max_latency.p99` | 模型 › 高级兼容 › OpenRouter 路由 › 首选最高延迟 › p99 · 数值输入 | G | 数值 | — | 有限数值；按实际 API 验证生成请求 | R/N | T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P99 |
| CFG-MC-VERCEL-GATEWAY-ROUTING | `providers.{*}.compat.vercelGatewayRouting` / `providers.{*}.models[].compat.vercelGatewayRouting` / `providers.{*}.modelOverrides.{*}.compat.vercelGatewayRouting` | 模型 › 高级兼容 › Vercel Gateway 路由 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-VERCEL-GATEWAY-ROUTING |
| CFG-MC-VERCEL-GATEWAY-ROUTING-ONLY | `providers.{*}.compat.vercelGatewayRouting.only` / `providers.{*}.models[].compat.vercelGatewayRouting.only` / `providers.{*}.modelOverrides.{*}.compat.vercelGatewayRouting.only` | 模型 › 高级兼容 › Vercel Gateway 路由 › only · 列表编辑 | G | 数组[字符串] | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-VERCEL-GATEWAY-ROUTING-ONLY |
| CFG-MC-VERCEL-GATEWAY-ROUTING-ONLY-ITEM | `providers.{*}.compat.vercelGatewayRouting.only[]` / `providers.{*}.models[].compat.vercelGatewayRouting.only[]` / `providers.{*}.modelOverrides.{*}.compat.vercelGatewayRouting.only[]` | 模型 › 高级兼容 › Vercel Gateway 路由 › only条目 · 文本输入 | G | 字符串 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-VERCEL-GATEWAY-ROUTING-ONLY-ITEM |
| CFG-MC-VERCEL-GATEWAY-ROUTING-ORDER | `providers.{*}.compat.vercelGatewayRouting.order` / `providers.{*}.models[].compat.vercelGatewayRouting.order` / `providers.{*}.modelOverrides.{*}.compat.vercelGatewayRouting.order` | 模型 › 高级兼容 › Vercel Gateway 路由 › order · 列表编辑 | G | 数组[字符串] | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-VERCEL-GATEWAY-ROUTING-ORDER |
| CFG-MC-VERCEL-GATEWAY-ROUTING-ORDER-ITEM | `providers.{*}.compat.vercelGatewayRouting.order[]` / `providers.{*}.models[].compat.vercelGatewayRouting.order[]` / `providers.{*}.modelOverrides.{*}.compat.vercelGatewayRouting.order[]` | 模型 › 高级兼容 › Vercel Gateway 路由 › order条目 · 文本输入 | G | 字符串 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-VERCEL-GATEWAY-ROUTING-ORDER-ITEM |
| CFG-MC-ZAI-TOOL-STREAM | `providers.{*}.compat.zaiToolStream` / `providers.{*}.models[].compat.zaiToolStream` / `providers.{*}.modelOverrides.{*}.compat.zaiToolStream` | 模型 › 高级兼容 › zaiToolStream · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-ZAI-TOOL-STREAM |
| CFG-MC-THINKING-TOKEN-BUDGET-FIELD | `providers.{*}.compat.thinkingTokenBudgetField` / `providers.{*}.models[].compat.thinkingTokenBudgetField` / `providers.{*}.modelOverrides.{*}.compat.thinkingTokenBudgetField` | 模型 › 高级兼容 › thinkingTokenBudgetField · 分支选择与对应控件 | G | `"thinking_token_budget"` 或 `"thinking_budget"` 或 `"thinking_budget_tokens"` | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-THINKING-TOKEN-BUDGET-FIELD |
| CFG-MC-SUPPORTS-THINKING-TOKEN-BUDGET | `providers.{*}.compat.supportsThinkingTokenBudget` / `providers.{*}.models[].compat.supportsThinkingTokenBudget` / `providers.{*}.modelOverrides.{*}.compat.supportsThinkingTokenBudget` | 模型 › 高级兼容 › supportsThinkingTokenBudget · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；兼容旧别名，优先推荐 thinkingTokenBudgetField；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-THINKING-TOKEN-BUDGET |
| CFG-MC-SUPPORTS-OPEN-AIGRAMMAR-TOOLS | `providers.{*}.compat.supportsOpenAIGrammarTools` / `providers.{*}.models[].compat.supportsOpenAIGrammarTools` / `providers.{*}.modelOverrides.{*}.compat.supportsOpenAIGrammarTools` | 模型 › 高级兼容 › supportsOpenAIGrammarTools · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-OPEN-AIGRAMMAR-TOOLS |
| CFG-MC-SUPPORTS-MID-CONVO-SYSTEM-MESSAGES | `providers.{*}.compat.supportsMidConvoSystemMessages` / `providers.{*}.models[].compat.supportsMidConvoSystemMessages` / `providers.{*}.modelOverrides.{*}.compat.supportsMidConvoSystemMessages` | 模型 › 高级兼容 › supportsMidConvoSystemMessages · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-MID-CONVO-SYSTEM-MESSAGES |
| CFG-MC-SUPPORTS-MID-CONVO-TOOL-ADDITIONS | `providers.{*}.compat.supportsMidConvoToolAdditions` / `providers.{*}.models[].compat.supportsMidConvoToolAdditions` / `providers.{*}.modelOverrides.{*}.compat.supportsMidConvoToolAdditions` | 模型 › 高级兼容 › supportsMidConvoToolAdditions · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-MID-CONVO-TOOL-ADDITIONS |
| CFG-MC-SUPPORTS-STRICT-MODE | `providers.{*}.compat.supportsStrictMode` / `providers.{*}.models[].compat.supportsStrictMode` / `providers.{*}.modelOverrides.{*}.compat.supportsStrictMode` | 模型 › 高级兼容 › supportsStrictMode · 继承/开/关 | G | 布尔 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-STRICT-MODE |
| CFG-MC-CACHE-CONTROL-FORMAT | `providers.{*}.compat.cacheControlFormat` / `providers.{*}.models[].compat.cacheControlFormat` / `providers.{*}.modelOverrides.{*}.compat.cacheControlFormat` | 模型 › 高级兼容 › cacheControlFormat · 选择器 | G | `"anthropic"` | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-CACHE-CONTROL-FORMAT |
| CFG-MC-SEND-SESSION-AFFINITY-HEADERS | `providers.{*}.compat.sendSessionAffinityHeaders` / `providers.{*}.models[].compat.sendSessionAffinityHeaders` / `providers.{*}.modelOverrides.{*}.compat.sendSessionAffinityHeaders` | 模型 › 高级兼容 › sendSessionAffinityHeaders · 继承/开/关 | G | 布尔 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SEND-SESSION-AFFINITY-HEADERS |
| CFG-MC-SESSION-AFFINITY-FORMAT | `providers.{*}.compat.sessionAffinityFormat` / `providers.{*}.models[].compat.sessionAffinityFormat` / `providers.{*}.modelOverrides.{*}.compat.sessionAffinityFormat` | 模型 › 高级兼容 › sessionAffinityFormat · 分支选择与对应控件 | G | `"openai"` 或 `"openai-nosession"` 或 `"openrouter"` | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-SESSION-AFFINITY-FORMAT |
| CFG-MC-PROMPT-CACHE-KEY-MODE | `providers.{*}.compat.promptCacheKeyMode` / `providers.{*}.models[].compat.promptCacheKeyMode` / `providers.{*}.modelOverrides.{*}.compat.promptCacheKeyMode` | 模型 › 高级兼容 › promptCacheKeyMode · 分支选择与对应控件 | G | `"auto"` 或 `"enabled"` 或 `"disabled"` | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-PROMPT-CACHE-KEY-MODE |
| CFG-MC-SUPPORTS-LONG-CACHE-RETENTION | `providers.{*}.compat.supportsLongCacheRetention` / `providers.{*}.models[].compat.supportsLongCacheRetention` / `providers.{*}.modelOverrides.{*}.compat.supportsLongCacheRetention` | 模型 › 高级兼容 › supportsLongCacheRetention · 继承/开/关 | G | 布尔 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-LONG-CACHE-RETENTION |
| CFG-MC-VLLM-PRIORITY | `providers.{*}.compat.vllmPriority` / `providers.{*}.models[].compat.vllmPriority` / `providers.{*}.modelOverrides.{*}.compat.vllmPriority` | 模型 › 高级兼容 › vllmPriority · 数值输入 | G | 数值 | — | 有限数值；按实际 API 验证生成请求 | R/N | T-CFG-MC-VLLM-PRIORITY |
| CFG-MC-SUPPORTS-ADDITIONAL-TOOLS | `providers.{*}.compat.supportsAdditionalTools` / `providers.{*}.models[].compat.supportsAdditionalTools` / `providers.{*}.modelOverrides.{*}.compat.supportsAdditionalTools` | 模型 › 高级兼容 › supportsAdditionalTools · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-ADDITIONAL-TOOLS |
| CFG-MC-SUPPORTS-TOOL-SEARCH | `providers.{*}.compat.supportsToolSearch` / `providers.{*}.models[].compat.supportsToolSearch` / `providers.{*}.modelOverrides.{*}.compat.supportsToolSearch` | 模型 › 高级兼容 › supportsToolSearch · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-TOOL-SEARCH |
| CFG-MC-SUPPORTS-EXPLICIT-PROMPT-CACHE-MODE | `providers.{*}.compat.supportsExplicitPromptCacheMode` / `providers.{*}.models[].compat.supportsExplicitPromptCacheMode` / `providers.{*}.modelOverrides.{*}.compat.supportsExplicitPromptCacheMode` | 模型 › 高级兼容 › supportsExplicitPromptCacheMode · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-EXPLICIT-PROMPT-CACHE-MODE |
| CFG-MC-SUPPORTS-MID-CONVO-EFFORT | `providers.{*}.compat.supportsMidConvoEffort` / `providers.{*}.models[].compat.supportsMidConvoEffort` / `providers.{*}.modelOverrides.{*}.compat.supportsMidConvoEffort` | 模型 › 高级兼容 › supportsMidConvoEffort · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-MID-CONVO-EFFORT |
| CFG-MC-SUPPORTS-MAX-OUTPUT-TOKENS | `providers.{*}.compat.supportsMaxOutputTokens` / `providers.{*}.models[].compat.supportsMaxOutputTokens` / `providers.{*}.modelOverrides.{*}.compat.supportsMaxOutputTokens` | 模型 › 高级兼容 › supportsMaxOutputTokens · 继承/开/关 | G | 布尔 | `true` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-MAX-OUTPUT-TOKENS |
| CFG-MC-SUPPORTS-EAGER-TOOL-INPUT-STREAMING | `providers.{*}.compat.supportsEagerToolInputStreaming` / `providers.{*}.models[].compat.supportsEagerToolInputStreaming` / `providers.{*}.modelOverrides.{*}.compat.supportsEagerToolInputStreaming` | 模型 › 高级兼容 › supportsEagerToolInputStreaming · 继承/开/关 | G | 布尔 | `true` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-EAGER-TOOL-INPUT-STREAMING |
| CFG-MC-SUPPORTS-CACHE-CONTROL-ON-TOOLS | `providers.{*}.compat.supportsCacheControlOnTools` / `providers.{*}.models[].compat.supportsCacheControlOnTools` / `providers.{*}.modelOverrides.{*}.compat.supportsCacheControlOnTools` | 模型 › 高级兼容 › supportsCacheControlOnTools · 继承/开/关 | G | 布尔 | `true` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-CACHE-CONTROL-ON-TOOLS |
| CFG-MC-SUPPORTS-TEMPERATURE | `providers.{*}.compat.supportsTemperature` / `providers.{*}.models[].compat.supportsTemperature` / `providers.{*}.modelOverrides.{*}.compat.supportsTemperature` | 模型 › 高级兼容 › supportsTemperature · 继承/开/关 | G | 布尔 | `true` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-TEMPERATURE |
| CFG-MC-FORCE-ADAPTIVE-THINKING | `providers.{*}.compat.forceAdaptiveThinking` / `providers.{*}.models[].compat.forceAdaptiveThinking` / `providers.{*}.modelOverrides.{*}.compat.forceAdaptiveThinking` | 模型 › 高级兼容 › forceAdaptiveThinking · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-FORCE-ADAPTIVE-THINKING |
| CFG-MC-ALLOW-EMPTY-SIGNATURE | `providers.{*}.compat.allowEmptySignature` / `providers.{*}.models[].compat.allowEmptySignature` / `providers.{*}.modelOverrides.{*}.compat.allowEmptySignature` | 模型 › 高级兼容 › allowEmptySignature · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOW-EMPTY-SIGNATURE |
| CFG-MC-SUPPORTS-STRICT-TOOLS | `providers.{*}.compat.supportsStrictTools` / `providers.{*}.models[].compat.supportsStrictTools` / `providers.{*}.modelOverrides.{*}.compat.supportsStrictTools` | 模型 › 高级兼容 › supportsStrictTools · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-STRICT-TOOLS |
| CFG-MC-SUPPORTS-MID-CONVO-TOOL-CHANGES | `providers.{*}.compat.supportsMidConvoToolChanges` / `providers.{*}.models[].compat.supportsMidConvoToolChanges` / `providers.{*}.modelOverrides.{*}.compat.supportsMidConvoToolChanges` | 模型 › 高级兼容 › supportsMidConvoToolChanges · 继承/开/关 | G | 布尔 | `false` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-MID-CONVO-TOOL-CHANGES |
| CFG-MC-SUPPORTS-MESSAGE-THREADS | `providers.{*}.compat.supportsMessageThreads` / `providers.{*}.models[].compat.supportsMessageThreads` / `providers.{*}.modelOverrides.{*}.compat.supportsMessageThreads` | 模型 › 高级兼容 › supportsMessageThreads · 继承/开/关 | G | 布尔 | `true`（字段说明） | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-MESSAGE-THREADS |
| CFG-MC-ALLOWED-FALLBACK-MODELS | `providers.{*}.compat.allowedFallbackModels` / `providers.{*}.models[].compat.allowedFallbackModels` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型 · 列表编辑 | G | 数组[对象] | — | 最多项数 3；省略或空时不发送 fallbacks；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM | `providers.{*}.compat.allowedFallbackModels[]` / `providers.{*}.models[].compat.allowedFallbackModels[]` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[]` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-PROVIDER | `providers.{*}.compat.allowedFallbackModels[].provider` / `providers.{*}.models[].compat.allowedFallbackModels[].provider` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].provider` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › provider · 文本输入 | G | 字符串 | — | 该层必填；最小字符数 1；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-PROVIDER |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-MODEL | `providers.{*}.compat.allowedFallbackModels[].model` / `providers.{*}.models[].compat.allowedFallbackModels[].model` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].model` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › model · 文本输入 | G | 字符串 | — | 该层必填；最小字符数 1；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-MODEL |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST | `providers.{*}.compat.allowedFallbackModels[].cost` / `providers.{*}.models[].compat.allowedFallbackModels[].cost` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 · 分组/键值编辑 | G | 对象 | — | 该层必填；USD/百万 Token；按父层的必填字段校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-INPUT | `providers.{*}.compat.allowedFallbackModels[].cost.input` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.input` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.input` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 输入模态 · 数值输入 | G | 数值 | — | 该层必填；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-INPUT |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-OUTPUT | `providers.{*}.compat.allowedFallbackModels[].cost.output` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.output` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.output` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 输出 · 数值输入 | G | 数值 | — | 该层必填；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-OUTPUT |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-CACHE-READ | `providers.{*}.compat.allowedFallbackModels[].cost.cacheRead` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.cacheRead` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.cacheRead` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 缓存读取 · 数值输入 | G | 数值 | — | 该层必填；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-CACHE-READ |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-CACHE-WRITE | `providers.{*}.compat.allowedFallbackModels[].cost.cacheWrite` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.cacheWrite` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.cacheWrite` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 缓存写入 · 数值输入 | G | 数值 | — | 该层必填；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-CACHE-WRITE |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-IMAGE-OUTPUT | `providers.{*}.compat.allowedFallbackModels[].cost.imageOutput` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.imageOutput` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.imageOutput` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 图片输出 · 数值输入 | G | 数值 | — | 有限数值；省略时用 output 费率；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-IMAGE-OUTPUT |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS | `providers.{*}.compat.allowedFallbackModels[].cost.tiers` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 分层价格 · 列表编辑 | G | 数组[对象] | — | 按子项结构校验；按请求命中最高输入阈值整次计价，排序和不重复提示；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[]` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[]` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[]` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 分层价格条目 · 分组/键值编辑 | G | 对象 | — | 按子项结构校验；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-INPUT-TOKENS-ABOVE | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[].inputTokensAbove` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[].inputTokensAbove` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[].inputTokensAbove` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 分层价格条目 › 计价阈值 Token · 数值输入 | G | 数值 | — | 该层必填；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-INPUT-TOKENS-ABOVE |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-INPUT | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[].input` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[].input` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[].input` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 分层价格条目 › 输入模态 · 数值输入 | G | 数值 | — | 该层必填；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-INPUT |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-OUTPUT | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[].output` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[].output` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[].output` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 分层价格条目 › 输出 · 数值输入 | G | 数值 | — | 该层必填；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-OUTPUT |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-CACHE-READ | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[].cacheRead` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[].cacheRead` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[].cacheRead` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 分层价格条目 › 缓存读取 · 数值输入 | G | 数值 | — | 该层必填；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-CACHE-READ |
| CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-CACHE-WRITE | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[].cacheWrite` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[].cacheWrite` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[].cacheWrite` | 模型 › 高级兼容 › 允许的 Anthropic 服务端回退模型条目 › 价格 › 分层价格条目 › 缓存写入 · 数值输入 | G | 数值 | — | 该层必填；按实际 API 验证生成请求 | R/N | T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-CACHE-WRITE |
| CFG-MC-SUPPORTS-REASONING-REPLAY | `providers.{*}.compat.supportsReasoningReplay` / `providers.{*}.models[].compat.supportsReasoningReplay` / `providers.{*}.modelOverrides.{*}.compat.supportsReasoningReplay` | 模型 › 高级兼容 › supportsReasoningReplay · 继承/开/关 | G | 布尔 | `true` | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SUPPORTS-REASONING-REPLAY |
| CFG-MC-IMAGE-INPUT | `providers.{*}.compat.imageInput` / `providers.{*}.models[].compat.imageInput` / `providers.{*}.modelOverrides.{*}.compat.imageInput` | 模型 › 高级兼容 › 模型图像输入协商 · 分支选择与对应控件 | G | `"assets"` 或 `"images"` 或 `"state-image-urls"` | — | 选值或分支须符合类型列；按实际 API 验证生成请求 | R/N | T-CFG-MC-IMAGE-INPUT |
| CFG-MC-SEND-IMAGE-OPT-IN-HEADER | `providers.{*}.compat.sendImageOptInHeader` / `providers.{*}.models[].compat.sendImageOptInHeader` / `providers.{*}.modelOverrides.{*}.compat.sendImageOptInHeader` | 模型 › 高级兼容 › sendImageOptInHeader · 继承/开/关 | G | 布尔 | — | 符合字段类型；按实际 API 验证生成请求 | R/N | T-CFG-MC-SEND-IMAGE-OPT-IN-HEADER |

<a name="mcp-fields"></a>

## mcp.json 字段

项目可定义完整条目，或用无 command/url/type 的最小覆写。完整同名条目和最小覆写的传播分别测试。编辑器选择并校验合法分支，运行时继续报出无效条目；连接测试须显式触发。 [MCP 文档](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/mcp.md)

### 根配置

| 映射 ID | 字段 | GUI 控件 | 作用域 | 类型 | 缺省 | 校验和运行语义 | 应用 | 兼容性测试 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CFG-MCP-ROOT-DOLLAR-SCHEMA | `$schema` | 高级/Schema 注解 · 文本输入 | G / P | 字符串 | — | 符合字段类型；字符串注解 | I O | T-CFG-MCP-ROOT-DOLLAR-SCHEMA |
| CFG-MCP-ROOT-MCP-SERVERS | `mcpServers` | MCP/服务器列表 · 分组/键值编辑 | G / P | 对象 | — | 键匹配 `^[A-Za-z0-9_-]+$`；禁止额外键；同时显示文件位置、覆盖状态、规范化名称 | R | T-CFG-MCP-ROOT-MCP-SERVERS |
| CFG-MCP-ROOT-MCP-SERVERS-KEY | `mcpServers.{*}` | MCP/服务器条目 · 分支选择与对应控件 | G / P | 对象 | — | 选值或分支须符合类型列；名称字母数字下划线连字符；- 与 _ 的规范化冲突；三类 server 分支 | R | T-CFG-MCP-ROOT-MCP-SERVERS-KEY |
| CFG-MCP-ROOT-AUTO-ENABLE-CODEMODE | `autoEnableCodemode` | MCP/自动激活 Codemode · 继承/开/关 | G / P | 布尔 | `true` | 符合字段类型；P 覆盖 G，连接后的工具实际激活 | R/N | T-CFG-MCP-ROOT-AUTO-ENABLE-CODEMODE |


### 本地 stdio 服务器

| 映射 ID | 字段 | GUI 控件 | 作用域 | 类型 | 缺省 | 校验和运行语义 | 应用 | 兼容性测试 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CFG-MCP-STDIO-TYPE | `mcpServers.{*}.type` | MCP › 本地 stdio › 连接方式 · 选择器 | G / P | `"stdio"` | 由 command 或 url 推断 | 选值或分支须符合类型列；选择 transport 时清理或保留草稿中的不适用字段 | R B | T-CFG-MCP-STDIO-TYPE |
| CFG-MCP-STDIO-COMMAND | `mcpServers.{*}.command` | MCP › 本地 stdio › 可执行文件 · 文本输入 | G / P | 字符串 | — | 该层必填；单个可执行文件，支持 ~/；参数独立输入 | R B | T-CFG-MCP-STDIO-COMMAND |
| CFG-MCP-STDIO-ARGS | `mcpServers.{*}.args` | MCP › 本地 stdio › 参数 argv · 列表编辑 | G / P | 数组[字符串] | — | 按子项结构校验；顺序和空格逐项保留 | R B | T-CFG-MCP-STDIO-ARGS |
| CFG-MCP-STDIO-ARGS-ITEM | `mcpServers.{*}.args[]` | MCP › 本地 stdio › 参数条目 · 文本输入 | G / P | 字符串 | — | 符合字段类型；原样 argv，不做拼串 | R B | T-CFG-MCP-STDIO-ARGS-ITEM |
| CFG-MCP-STDIO-ENV | `mcpServers.{*}.env` | MCP › 本地 stdio › 子进程环境 · 分组/键值编辑 | G / P | 对象 | — | 按子项结构校验；遮盖敏感值；检查来源和授权 | R B | T-CFG-MCP-STDIO-ENV |
| CFG-MCP-STDIO-ENV-KEY | `mcpServers.{*}.env.{*}` | MCP › 本地 stdio › 变量名和秘密引用 · 掩码表单 | G / P | 字符串 | — | 符合字段类型；支持占整个值的 !command 或变量引用 ${NAME} | R B | T-CFG-MCP-STDIO-ENV-KEY |
| CFG-MCP-STDIO-CWD | `mcpServers.{*}.cwd` | MCP › 本地 stdio › 服务器工作目录 · 文本输入 | G / P | 字符串 | session cwd | 符合字段类型；相对路径以 session cwd 解析 | R B | T-CFG-MCP-STDIO-CWD |
| CFG-MCP-STDIO-DESCRIPTION | `mcpServers.{*}.description` | MCP › 本地 stdio › 服务器用途 · 文本输入 | G / P | 字符串 | 连接后取 server instructions 首行 | 符合字段类型；可影响提示词与搜索排序；不提升权限 | R N | T-CFG-MCP-STDIO-DESCRIPTION |
| CFG-MCP-STDIO-ENABLED | `mcpServers.{*}.enabled` | MCP › 本地 stdio › 启用连接 · 继承/开/关 | G / P | 布尔 | `true` | 符合字段类型；禁用断开，保留条目/凭据 | R/N | T-CFG-MCP-STDIO-ENABLED |
| CFG-MCP-STDIO-TIMEOUT | `mcpServers.{*}.timeout` | MCP › 本地 stdio › 每次请求超时秒数 · 数值输入 | G / P | 数值 | `60` | > 0；大于 0，进度通知重置超时 | R/N | T-CFG-MCP-STDIO-TIMEOUT |
| CFG-MCP-STDIO-PROTOCOL | `mcpServers.{*}.protocol` | MCP › 本地 stdio › 协议选择 · 选择器 | G / P | `"auto"` 或 `"2026-07-28"` | `"auto"` | 选值或分支须符合类型列；auto 先 initialize，按上游支持回退；或强制 2026-07-28 | R B | T-CFG-MCP-STDIO-PROTOCOL |
| CFG-MCP-STDIO-EXPOSURE | `mcpServers.{*}.exposure` | MCP › 本地 stdio › 服务器工具暴露 · 选择器 | G / P | `"codemode"` 或 `"deferred"` 或 `"direct"` 或 `"hidden"` 或 `"codemode-deferred"` | `"codemode"` | 选值或分支须符合类型列；codemode-deferred 是 codemode 的兼容别名 | R/N | T-CFG-MCP-STDIO-EXPOSURE |
| CFG-MCP-STDIO-TOOL-EXPOSURE | `mcpServers.{*}.toolExposure` | MCP › 本地 stdio › 工具名和通配覆盖规则 · 分组/键值编辑 | G / P | 对象 | — | 按子项结构校验；有序；精确名称优先，通配首条匹配有效 | R/N | T-CFG-MCP-STDIO-TOOL-EXPOSURE |
| CFG-MCP-STDIO-TOOL-EXPOSURE-KEY | `mcpServers.{*}.toolExposure.{*}` | MCP › 本地 stdio › 规则的暴露级别 · 选择器 | G / P | `"codemode"` 或 `"deferred"` 或 `"direct"` 或 `"hidden"` 或 `"codemode-deferred"` | — | 选值或分支须符合类型列；工具名按服务端原名；* 通配，隐藏从可达集合移除 | R/N | T-CFG-MCP-STDIO-TOOL-EXPOSURE-KEY |


### Streamable HTTP 服务器

| 映射 ID | 字段 | GUI 控件 | 作用域 | 类型 | 缺省 | 校验和运行语义 | 应用 | 兼容性测试 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CFG-MCP-HTTP-TYPE | `mcpServers.{*}.type` | MCP › 远程 HTTP › 连接方式 · 选择器 | G / P | `"http"` 或 `"streamable-http"` | 由 command 或 url 推断 | 选值或分支须符合类型列；选择 transport 时清理或保留草稿中的不适用字段 | R B | T-CFG-MCP-HTTP-TYPE |
| CFG-MCP-HTTP-URL | `mcpServers.{*}.url` | MCP › 远程 HTTP › Streamable HTTP 地址 · 文本输入 | G / P | 字符串 | — | 该层必填；匹配 `^https?://\S`；解析 HTTP(S)，拒绝旧 SSE transport；显示实际目标 | R B | T-CFG-MCP-HTTP-URL |
| CFG-MCP-HTTP-HEADERS | `mcpServers.{*}.headers` | MCP › 远程 HTTP › HTTP 请求头 · 分组/键值编辑 | G / P | 对象 | — | 按子项结构校验；键值表且掩码；只在连接时解析 | R B | T-CFG-MCP-HTTP-HEADERS |
| CFG-MCP-HTTP-HEADERS-KEY | `mcpServers.{*}.headers.{*}` | MCP › 远程 HTTP › 请求头及秘密引用 · 掩码表单 | G / P | 字符串 | — | 符合字段类型；头名与值校验；支持 ${NAME} 或 !command | R B | T-CFG-MCP-HTTP-HEADERS-KEY |
| CFG-MCP-HTTP-OAUTH | `mcpServers.{*}.oauth` | MCP › 远程 HTTP › OAuth 高级客户端 · 分组/键值编辑 | G / P | 对象 | — | 禁止额外键；检查认证策略互斥及可用性 | R N | T-CFG-MCP-HTTP-OAUTH |
| CFG-MCP-HTTP-OAUTH-CLIENT-ID | `mcpServers.{*}.oauth.clientId` | MCP › 远程 HTTP › 预注册 ID · 文本输入 | G / P | 字符串 | 未设时由流程选择注册机制 | 符合字段类型；与回调及 clientSecret 一致性检查 | R N | T-CFG-MCP-HTTP-OAUTH-CLIENT-ID |
| CFG-MCP-HTTP-OAUTH-CLIENT-SECRET | `mcpServers.{*}.oauth.clientSecret` | MCP › 远程 HTTP › 客户端秘密引用 · 掩码表单 | G / P | 字符串 | — | 符合字段类型；掩码；支持 ${NAME} 或 !command | R N | T-CFG-MCP-HTTP-OAUTH-CLIENT-SECRET |
| CFG-MCP-HTTP-OAUTH-CALLBACK-PORT | `mcpServers.{*}.oauth.callbackPort` | MCP › 远程 HTTP › 回调监听端口 · 数值输入 | G / P | 整数 | — | ≥ 1；≤ 65535；整数范围；已占用时提示 | R N | T-CFG-MCP-HTTP-OAUTH-CALLBACK-PORT |
| CFG-MCP-HTTP-OAUTH-CALLBACK-URL | `mcpServers.{*}.oauth.callbackUrl` | MCP › 远程 HTTP › 回调 URI · 文本输入 | G / P | 字符串 | 未填默认回调 /callback | 匹配 `^http://(localhost\|127\.0\.0\.1\|\[::1\])(:[0-9]+)?(/[^?#]*)?$`；只接受 loopback HTTP URI；与回调端口及注册值匹配 | R N | T-CFG-MCP-HTTP-OAUTH-CALLBACK-URL |
| CFG-MCP-HTTP-OAUTH-SCOPE | `mcpServers.{*}.oauth.scope` | MCP › 远程 HTTP › 授权 scope · 文本输入 | G / P | 字符串 | 服务商发布的 scope | 符合字段类型；空格分隔；变更时标记需重新授权 | R N | T-CFG-MCP-HTTP-OAUTH-SCOPE |
| CFG-MCP-HTTP-OAUTH-CLIENT-NAME | `mcpServers.{*}.oauth.clientName` | MCP › 远程 HTTP › 注册客户端名称 · 文本输入 | G / P | 字符串 | `pi` | 匹配 `\S`；动态注册用途 | R N | T-CFG-MCP-HTTP-OAUTH-CLIENT-NAME |
| CFG-MCP-HTTP-OAUTH-CLIENT-REGISTRATION | `mcpServers.{*}.oauth.clientRegistration` | MCP › 远程 HTTP › 自动/CIMD/DCR · 选择器 | G / P | `"auto"` 或 `"dcr"` 或 `"cimd"` | `auto` | 选值或分支须符合类型列；仅在没有 clientId 的注册流程中使用 | R N | T-CFG-MCP-HTTP-OAUTH-CLIENT-REGISTRATION |
| CFG-MCP-HTTP-OAUTH-AUTH-SERVER-METADATA-URL | `mcpServers.{*}.oauth.authServerMetadataUrl` | MCP › 远程 HTTP › 授权服务元数据地址 · 文本输入 | G / P | 字符串 | — | 匹配 `^(https://\S\|http://(localhost\|127\.0\.0\.1\|\[::1\])([:/]\|$))`；HTTPS 或 loopback HTTP；保留来源；禁止意外向新域发秘密 | R N | T-CFG-MCP-HTTP-OAUTH-AUTH-SERVER-METADATA-URL |
| CFG-MCP-HTTP-AUTH | `mcpServers.{*}.auth` | MCP › 远程 HTTP › 使用 Pi 服务商凭据 · 分组/键值编辑 | G | 对象 | — | 禁止额外键；仅 G；HTTPS 或 loopback HTTP；与 OAuth 路径分开 | R N | T-CFG-MCP-HTTP-AUTH |
| CFG-MCP-HTTP-AUTH-PROVIDER | `mcpServers.{*}.auth.provider` | MCP › 远程 HTTP › 服务商 ID · 文本输入 | G | 字符串 | — | 该层必填；最小字符数 1；仅 G；显示目标 host、检查可解析凭据、按请求刷新 | R N | T-CFG-MCP-HTTP-AUTH-PROVIDER |
| CFG-MCP-HTTP-DESCRIPTION | `mcpServers.{*}.description` | MCP › 远程 HTTP › 服务器用途 · 文本输入 | G / P | 字符串 | 连接后取 server instructions 首行 | 符合字段类型；可影响提示词与搜索排序；不提升权限 | R N | T-CFG-MCP-HTTP-DESCRIPTION |
| CFG-MCP-HTTP-ENABLED | `mcpServers.{*}.enabled` | MCP › 远程 HTTP › 启用连接 · 继承/开/关 | G / P | 布尔 | `true` | 符合字段类型；禁用断开，保留条目/凭据 | R/N | T-CFG-MCP-HTTP-ENABLED |
| CFG-MCP-HTTP-TIMEOUT | `mcpServers.{*}.timeout` | MCP › 远程 HTTP › 每次请求超时秒数 · 数值输入 | G / P | 数值 | `60` | > 0；大于 0，进度通知重置超时 | R/N | T-CFG-MCP-HTTP-TIMEOUT |
| CFG-MCP-HTTP-PROTOCOL | `mcpServers.{*}.protocol` | MCP › 远程 HTTP › 协议选择 · 选择器 | G / P | `"auto"` 或 `"2026-07-28"` | `"auto"` | 选值或分支须符合类型列；auto 先 initialize，按上游支持回退；或强制 2026-07-28 | R B | T-CFG-MCP-HTTP-PROTOCOL |
| CFG-MCP-HTTP-EXPOSURE | `mcpServers.{*}.exposure` | MCP › 远程 HTTP › 服务器工具暴露 · 选择器 | G / P | `"codemode"` 或 `"deferred"` 或 `"direct"` 或 `"hidden"` 或 `"codemode-deferred"` | `"codemode"` | 选值或分支须符合类型列；codemode-deferred 是 codemode 的兼容别名 | R/N | T-CFG-MCP-HTTP-EXPOSURE |
| CFG-MCP-HTTP-TOOL-EXPOSURE | `mcpServers.{*}.toolExposure` | MCP › 远程 HTTP › 工具名和通配覆盖规则 · 分组/键值编辑 | G / P | 对象 | — | 按子项结构校验；有序；精确名称优先，通配首条匹配有效 | R/N | T-CFG-MCP-HTTP-TOOL-EXPOSURE |
| CFG-MCP-HTTP-TOOL-EXPOSURE-KEY | `mcpServers.{*}.toolExposure.{*}` | MCP › 远程 HTTP › 规则的暴露级别 · 选择器 | G / P | `"codemode"` 或 `"deferred"` 或 `"direct"` 或 `"hidden"` 或 `"codemode-deferred"` | — | 选值或分支须符合类型列；工具名按服务端原名；* 通配，隐藏从可达集合移除 | R/N | T-CFG-MCP-HTTP-TOOL-EXPOSURE-KEY |


### 项目覆盖分支

| 映射 ID | 字段 | GUI 控件 | 作用域 | 类型 | 缺省 | 校验和运行语义 | 应用 | 兼容性测试 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CFG-MCP-OVERRIDE-ENABLED | `mcpServers.{*}.enabled` | MCP › 项目覆写 › 启用连接 · 继承/开/关 | P | 布尔 | 继承 G（若缺省） | 符合字段类型；禁用断开，保留条目/凭据；仅覆写同名全局服务器，保留其传输与认证；设置 toolExposure 时替换该整个映射 | R/N | T-CFG-MCP-OVERRIDE-ENABLED |
| CFG-MCP-OVERRIDE-EXPOSURE | `mcpServers.{*}.exposure` | MCP › 项目覆写 › 服务器工具暴露 · 选择器 | P | `"codemode"` 或 `"deferred"` 或 `"direct"` 或 `"hidden"` 或 `"codemode-deferred"` | 继承 G（若缺省） | 选值或分支须符合类型列；codemode-deferred 是 codemode 的兼容别名；仅覆写同名全局服务器，保留其传输与认证；设置 toolExposure 时替换该整个映射 | R/N | T-CFG-MCP-OVERRIDE-EXPOSURE |
| CFG-MCP-OVERRIDE-TOOL-EXPOSURE | `mcpServers.{*}.toolExposure` | MCP › 项目覆写 › 工具名和通配覆盖规则 · 分组/键值编辑 | P | 对象 | 继承 G（若缺省） | 按子项结构校验；有序；精确名称优先，通配首条匹配有效；仅覆写同名全局服务器，保留其传输与认证；设置 toolExposure 时替换该整个映射 | R/N | T-CFG-MCP-OVERRIDE-TOOL-EXPOSURE |
| CFG-MCP-OVERRIDE-TOOL-EXPOSURE-KEY | `mcpServers.{*}.toolExposure.{*}` | MCP › 项目覆写 › 规则的暴露级别 · 选择器 | P | `"codemode"` 或 `"deferred"` 或 `"direct"` 或 `"hidden"` 或 `"codemode-deferred"` | 由有效 toolExposure 或服务器 exposure 决定 | 选值或分支须符合类型列；工具名按服务端原名；* 通配，隐藏从可达集合移除；仅覆写同名全局服务器，保留其传输与认证；设置 toolExposure 时替换该整个映射 | R/N | T-CFG-MCP-OVERRIDE-TOOL-EXPOSURE-KEY |

<a name="keyboard-fields"></a>

## keybindings.json 各动作

一用户配置档一份文件。默认值来自固定 [Keybindings 参考](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/keybindings.md)。将上下文冲突作为可见提示并在真实 TUI 验证；Hadis 自有快捷键另存。数组子项采用同一 action 测试，同时测单值、数组以及禁用。

| 映射 ID | 字段 | GUI 控件 | 作用域 | 类型 | 缺省 | 校验和运行语义 | 应用 | 兼容性测试 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CFG-KEY-DOLLAR-SCHEMA | `$schema` | 快捷键 › Schema 注解 | G | 字符串 | — | URI 注解；验证器不联网 | I O | T-CFG-KEY-DOLLAR-SCHEMA |
| CFG-KEY-TUI-EDITOR-CURSOR-UP | `tui.editor.cursorUp` | 快捷键 › Pi TUI › tui.editor.cursorUp · 按键录制 | G | 按键字符串或按键列表 | `up` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-CURSOR-UP |
| CFG-KEY-TUI-EDITOR-CURSOR-DOWN | `tui.editor.cursorDown` | 快捷键 › Pi TUI › tui.editor.cursorDown · 按键录制 | G | 按键字符串或按键列表 | `down` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-CURSOR-DOWN |
| CFG-KEY-TUI-EDITOR-HISTORY-PREVIOUS | `tui.editor.historyPrevious` | 快捷键 › Pi TUI › tui.editor.historyPrevious · 按键录制 | G | 按键字符串或按键列表 | 未绑定 | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-HISTORY-PREVIOUS |
| CFG-KEY-TUI-EDITOR-HISTORY-NEXT | `tui.editor.historyNext` | 快捷键 › Pi TUI › tui.editor.historyNext · 按键录制 | G | 按键字符串或按键列表 | 未绑定 | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-HISTORY-NEXT |
| CFG-KEY-TUI-EDITOR-CURSOR-LEFT | `tui.editor.cursorLeft` | 快捷键 › Pi TUI › tui.editor.cursorLeft · 按键录制 | G | 按键字符串或按键列表 | `left`, `ctrl+b` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-CURSOR-LEFT |
| CFG-KEY-TUI-EDITOR-CURSOR-RIGHT | `tui.editor.cursorRight` | 快捷键 › Pi TUI › tui.editor.cursorRight · 按键录制 | G | 按键字符串或按键列表 | `right`, `ctrl+f` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-CURSOR-RIGHT |
| CFG-KEY-TUI-EDITOR-CURSOR-WORD-LEFT | `tui.editor.cursorWordLeft` | 快捷键 › Pi TUI › tui.editor.cursorWordLeft · 按键录制 | G | 按键字符串或按键列表 | `alt+left`, `ctrl+left`, `alt+b` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-CURSOR-WORD-LEFT |
| CFG-KEY-TUI-EDITOR-CURSOR-WORD-RIGHT | `tui.editor.cursorWordRight` | 快捷键 › Pi TUI › tui.editor.cursorWordRight · 按键录制 | G | 按键字符串或按键列表 | `alt+right`, `ctrl+right`, `alt+f` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-CURSOR-WORD-RIGHT |
| CFG-KEY-TUI-EDITOR-CURSOR-LINE-START | `tui.editor.cursorLineStart` | 快捷键 › Pi TUI › tui.editor.cursorLineStart · 按键录制 | G | 按键字符串或按键列表 | `home`, `ctrl+a` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-CURSOR-LINE-START |
| CFG-KEY-TUI-EDITOR-CURSOR-LINE-END | `tui.editor.cursorLineEnd` | 快捷键 › Pi TUI › tui.editor.cursorLineEnd · 按键录制 | G | 按键字符串或按键列表 | `end`, `ctrl+e` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-CURSOR-LINE-END |
| CFG-KEY-TUI-EDITOR-JUMP-FORWARD | `tui.editor.jumpForward` | 快捷键 › Pi TUI › tui.editor.jumpForward · 按键录制 | G | 按键字符串或按键列表 | `ctrl+]` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-JUMP-FORWARD |
| CFG-KEY-TUI-EDITOR-JUMP-BACKWARD | `tui.editor.jumpBackward` | 快捷键 › Pi TUI › tui.editor.jumpBackward · 按键录制 | G | 按键字符串或按键列表 | `ctrl+alt+]` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-JUMP-BACKWARD |
| CFG-KEY-TUI-EDITOR-PAGE-UP | `tui.editor.pageUp` | 快捷键 › Pi TUI › tui.editor.pageUp · 按键录制 | G | 按键字符串或按键列表 | `pageUp`, `ctrl+pageUp` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-PAGE-UP |
| CFG-KEY-TUI-EDITOR-PAGE-DOWN | `tui.editor.pageDown` | 快捷键 › Pi TUI › tui.editor.pageDown · 按键录制 | G | 按键字符串或按键列表 | `pageDown`, `ctrl+pageDown` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-PAGE-DOWN |
| CFG-KEY-TUI-EDITOR-DELETE-CHAR-BACKWARD | `tui.editor.deleteCharBackward` | 快捷键 › Pi TUI › tui.editor.deleteCharBackward · 按键录制 | G | 按键字符串或按键列表 | `backspace`, `shift+backspace` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-DELETE-CHAR-BACKWARD |
| CFG-KEY-TUI-EDITOR-DELETE-CHAR-FORWARD | `tui.editor.deleteCharForward` | 快捷键 › Pi TUI › tui.editor.deleteCharForward · 按键录制 | G | 按键字符串或按键列表 | `delete`, `shift+delete`, `ctrl+d` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-DELETE-CHAR-FORWARD |
| CFG-KEY-TUI-EDITOR-DELETE-WORD-BACKWARD | `tui.editor.deleteWordBackward` | 快捷键 › Pi TUI › tui.editor.deleteWordBackward · 按键录制 | G | 按键字符串或按键列表 | `ctrl+w`, `alt+backspace` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-DELETE-WORD-BACKWARD |
| CFG-KEY-TUI-EDITOR-DELETE-WORD-FORWARD | `tui.editor.deleteWordForward` | 快捷键 › Pi TUI › tui.editor.deleteWordForward · 按键录制 | G | 按键字符串或按键列表 | `alt+d`, `alt+delete` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-DELETE-WORD-FORWARD |
| CFG-KEY-TUI-EDITOR-DELETE-TO-LINE-START | `tui.editor.deleteToLineStart` | 快捷键 › Pi TUI › tui.editor.deleteToLineStart · 按键录制 | G | 按键字符串或按键列表 | `ctrl+u` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-DELETE-TO-LINE-START |
| CFG-KEY-TUI-EDITOR-DELETE-TO-LINE-END | `tui.editor.deleteToLineEnd` | 快捷键 › Pi TUI › tui.editor.deleteToLineEnd · 按键录制 | G | 按键字符串或按键列表 | `ctrl+k` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-DELETE-TO-LINE-END |
| CFG-KEY-TUI-EDITOR-YANK | `tui.editor.yank` | 快捷键 › Pi TUI › tui.editor.yank · 按键录制 | G | 按键字符串或按键列表 | `ctrl+y` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-YANK |
| CFG-KEY-TUI-EDITOR-YANK-POP | `tui.editor.yankPop` | 快捷键 › Pi TUI › tui.editor.yankPop · 按键录制 | G | 按键字符串或按键列表 | `alt+y` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-YANK-POP |
| CFG-KEY-TUI-EDITOR-UNDO | `tui.editor.undo` | 快捷键 › Pi TUI › tui.editor.undo · 按键录制 | G | 按键字符串或按键列表 | `ctrl+-` (`ctrl+z` on Windows; `alt+z` on WSL) | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-EDITOR-UNDO |
| CFG-KEY-TUI-INPUT-NEW-LINE | `tui.input.newLine` | 快捷键 › Pi TUI › tui.input.newLine · 按键录制 | G | 按键字符串或按键列表 | `shift+enter`, `ctrl+j` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-INPUT-NEW-LINE |
| CFG-KEY-TUI-INPUT-SUBMIT | `tui.input.submit` | 快捷键 › Pi TUI › tui.input.submit · 按键录制 | G | 按键字符串或按键列表 | `enter` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-INPUT-SUBMIT |
| CFG-KEY-TUI-INPUT-TAB | `tui.input.tab` | 快捷键 › Pi TUI › tui.input.tab · 按键录制 | G | 按键字符串或按键列表 | `tab` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-INPUT-TAB |
| CFG-KEY-TUI-INPUT-COPY | `tui.input.copy` | 快捷键 › Pi TUI › tui.input.copy · 按键录制 | G | 按键字符串或按键列表 | `ctrl+c` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-INPUT-COPY |
| CFG-KEY-TUI-SELECT-UP | `tui.select.up` | 快捷键 › Pi TUI › tui.select.up · 按键录制 | G | 按键字符串或按键列表 | `up` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-SELECT-UP |
| CFG-KEY-TUI-SELECT-DOWN | `tui.select.down` | 快捷键 › Pi TUI › tui.select.down · 按键录制 | G | 按键字符串或按键列表 | `down` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-SELECT-DOWN |
| CFG-KEY-TUI-SELECT-PAGE-UP | `tui.select.pageUp` | 快捷键 › Pi TUI › tui.select.pageUp · 按键录制 | G | 按键字符串或按键列表 | `pageUp` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-SELECT-PAGE-UP |
| CFG-KEY-TUI-SELECT-PAGE-DOWN | `tui.select.pageDown` | 快捷键 › Pi TUI › tui.select.pageDown · 按键录制 | G | 按键字符串或按键列表 | `pageDown` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-SELECT-PAGE-DOWN |
| CFG-KEY-TUI-SELECT-CONFIRM | `tui.select.confirm` | 快捷键 › Pi TUI › tui.select.confirm · 按键录制 | G | 按键字符串或按键列表 | `enter` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-SELECT-CONFIRM |
| CFG-KEY-TUI-SELECT-CANCEL | `tui.select.cancel` | 快捷键 › Pi TUI › tui.select.cancel · 按键录制 | G | 按键字符串或按键列表 | `escape`, `ctrl+c` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-SELECT-CANCEL |
| CFG-KEY-TUI-ALT-SCREEN-PAGE-UP | `tui.altScreen.pageUp` | 快捷键 › Pi TUI › tui.altScreen.pageUp · 按键录制 | G | 按键字符串或按键列表 | `pageUp` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-PAGE-UP |
| CFG-KEY-TUI-ALT-SCREEN-PAGE-DOWN | `tui.altScreen.pageDown` | 快捷键 › Pi TUI › tui.altScreen.pageDown · 按键录制 | G | 按键字符串或按键列表 | `pageDown` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-PAGE-DOWN |
| CFG-KEY-TUI-ALT-SCREEN-HALF-PAGE-UP | `tui.altScreen.halfPageUp` | 快捷键 › Pi TUI › tui.altScreen.halfPageUp · 按键录制 | G | 按键字符串或按键列表 | 未绑定 | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-HALF-PAGE-UP |
| CFG-KEY-TUI-ALT-SCREEN-HALF-PAGE-DOWN | `tui.altScreen.halfPageDown` | 快捷键 › Pi TUI › tui.altScreen.halfPageDown · 按键录制 | G | 按键字符串或按键列表 | 未绑定 | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-HALF-PAGE-DOWN |
| CFG-KEY-TUI-ALT-SCREEN-LINE-UP | `tui.altScreen.lineUp` | 快捷键 › Pi TUI › tui.altScreen.lineUp · 按键录制 | G | 按键字符串或按键列表 | 未绑定 | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-LINE-UP |
| CFG-KEY-TUI-ALT-SCREEN-LINE-DOWN | `tui.altScreen.lineDown` | 快捷键 › Pi TUI › tui.altScreen.lineDown · 按键录制 | G | 按键字符串或按键列表 | 未绑定 | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-LINE-DOWN |
| CFG-KEY-TUI-ALT-SCREEN-PREVIOUS-PROMPT | `tui.altScreen.previousPrompt` | 快捷键 › Pi TUI › tui.altScreen.previousPrompt · 按键录制 | G | 按键字符串或按键列表 | `ctrl+shift+up`, `ctrl+up` (`ctrl+up` only on Windows and WSL) | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-PREVIOUS-PROMPT |
| CFG-KEY-TUI-ALT-SCREEN-NEXT-PROMPT | `tui.altScreen.nextPrompt` | 快捷键 › Pi TUI › tui.altScreen.nextPrompt · 按键录制 | G | 按键字符串或按键列表 | `ctrl+shift+down`, `ctrl+down` (`ctrl+down` only on Windows and WSL) | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-NEXT-PROMPT |
| CFG-KEY-TUI-ALT-SCREEN-SEARCH | `tui.altScreen.search` | 快捷键 › Pi TUI › tui.altScreen.search · 按键录制 | G | 按键字符串或按键列表 | `ctrl+shift+f` (`ctrl+f` on Windows and WSL) | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-SEARCH |
| CFG-KEY-TUI-ALT-SCREEN-SEARCH-NEXT | `tui.altScreen.searchNext` | 快捷键 › Pi TUI › tui.altScreen.searchNext · 按键录制 | G | 按键字符串或按键列表 | `enter`, `ctrl+g` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-SEARCH-NEXT |
| CFG-KEY-TUI-ALT-SCREEN-SEARCH-PREVIOUS | `tui.altScreen.searchPrevious` | 快捷键 › Pi TUI › tui.altScreen.searchPrevious · 按键录制 | G | 按键字符串或按键列表 | `shift+enter`, `ctrl+shift+g` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-SEARCH-PREVIOUS |
| CFG-KEY-TUI-ALT-SCREEN-SEARCH-CLOSE | `tui.altScreen.searchClose` | 快捷键 › Pi TUI › tui.altScreen.searchClose · 按键录制 | G | 按键字符串或按键列表 | `escape` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-SEARCH-CLOSE |
| CFG-KEY-TUI-ALT-SCREEN-TOP | `tui.altScreen.top` | 快捷键 › Pi TUI › tui.altScreen.top · 按键录制 | G | 按键字符串或按键列表 | `ctrl+home` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-TOP |
| CFG-KEY-TUI-ALT-SCREEN-BOTTOM | `tui.altScreen.bottom` | 快捷键 › Pi TUI › tui.altScreen.bottom · 按键录制 | G | 按键字符串或按键列表 | `ctrl+end` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-TUI-ALT-SCREEN-BOTTOM |
| CFG-KEY-APP-INTERRUPT | `app.interrupt` | 快捷键 › Pi 应用及终端 › app.interrupt · 按键录制 | G | 按键字符串或按键列表 | `escape` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-INTERRUPT |
| CFG-KEY-APP-CLEAR | `app.clear` | 快捷键 › Pi 应用及终端 › app.clear · 按键录制 | G | 按键字符串或按键列表 | `ctrl+c` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-CLEAR |
| CFG-KEY-APP-EXIT | `app.exit` | 快捷键 › Pi 应用及终端 › app.exit · 按键录制 | G | 按键字符串或按键列表 | `ctrl+d` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-EXIT |
| CFG-KEY-APP-SUSPEND | `app.suspend` | 快捷键 › Pi 应用及终端 › app.suspend · 按键录制 | G | 按键字符串或按键列表 | `ctrl+z` (None on Windows) | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用；原生 Windows 不支持暂停 | R T | T-CFG-KEY-APP-SUSPEND |
| CFG-KEY-APP-THINKING-CYCLE | `app.thinking.cycle` | 快捷键 › Pi 应用及终端 › app.thinking.cycle · 按键录制 | G | 按键字符串或按键列表 | `shift+tab` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-THINKING-CYCLE |
| CFG-KEY-APP-THINKING-SAVE | `app.thinking.save` | 快捷键 › Pi 应用及终端 › app.thinking.save · 按键录制 | G | 按键字符串或按键列表 | `ctrl+s` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-THINKING-SAVE |
| CFG-KEY-APP-MODEL-CYCLE-FORWARD | `app.model.cycleForward` | 快捷键 › Pi 应用及终端 › app.model.cycleForward · 按键录制 | G | 按键字符串或按键列表 | `ctrl+p` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MODEL-CYCLE-FORWARD |
| CFG-KEY-APP-MODEL-CYCLE-BACKWARD | `app.model.cycleBackward` | 快捷键 › Pi 应用及终端 › app.model.cycleBackward · 按键录制 | G | 按键字符串或按键列表 | `shift+ctrl+p` (`alt+p` on Windows and WSL) | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MODEL-CYCLE-BACKWARD |
| CFG-KEY-APP-MODEL-SELECT | `app.model.select` | 快捷键 › Pi 应用及终端 › app.model.select · 按键录制 | G | 按键字符串或按键列表 | `ctrl+l` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MODEL-SELECT |
| CFG-KEY-APP-TOOLS-EXPAND | `app.tools.expand` | 快捷键 › Pi 应用及终端 › app.tools.expand · 按键录制 | G | 按键字符串或按键列表 | `ctrl+o` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TOOLS-EXPAND |
| CFG-KEY-APP-THINKING-TOGGLE | `app.thinking.toggle` | 快捷键 › Pi 应用及终端 › app.thinking.toggle · 按键录制 | G | 按键字符串或按键列表 | `ctrl+t` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-THINKING-TOGGLE |
| CFG-KEY-APP-SESSION-TOGGLE-NAMED-FILTER | `app.session.toggleNamedFilter` | 快捷键 › Pi 应用及终端 › app.session.toggleNamedFilter · 按键录制 | G | 按键字符串或按键列表 | `ctrl+n` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-SESSION-TOGGLE-NAMED-FILTER |
| CFG-KEY-APP-EDITOR-EXTERNAL | `app.editor.external` | 快捷键 › Pi 应用及终端 › app.editor.external · 按键录制 | G | 按键字符串或按键列表 | `ctrl+g` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-EDITOR-EXTERNAL |
| CFG-KEY-APP-MESSAGE-COPY | `app.message.copy` | 快捷键 › Pi 应用及终端 › app.message.copy · 按键录制 | G | 按键字符串或按键列表 | `ctrl+x` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MESSAGE-COPY |
| CFG-KEY-APP-MESSAGE-FOLLOW-UP | `app.message.followUp` | 快捷键 › Pi 应用及终端 › app.message.followUp · 按键录制 | G | 按键字符串或按键列表 | `alt+enter` (`ctrl+q` on Windows and WSL) | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MESSAGE-FOLLOW-UP |
| CFG-KEY-APP-MESSAGE-DEQUEUE | `app.message.dequeue` | 快捷键 › Pi 应用及终端 › app.message.dequeue · 按键录制 | G | 按键字符串或按键列表 | `alt+up` (`alt+q` on Windows and WSL) | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MESSAGE-DEQUEUE |
| CFG-KEY-APP-CLIPBOARD-PASTE-IMAGE | `app.clipboard.pasteImage` | 快捷键 › Pi 应用及终端 › app.clipboard.pasteImage · 按键录制 | G | 按键字符串或按键列表 | `ctrl+v` (`alt+v`, `ctrl+v` on Windows and WSL) | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-CLIPBOARD-PASTE-IMAGE |
| CFG-KEY-APP-SESSION-NEW | `app.session.new` | 快捷键 › Pi 应用及终端 › app.session.new · 按键录制 | G | 按键字符串或按键列表 | 未绑定 | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-SESSION-NEW |
| CFG-KEY-APP-SESSION-TREE | `app.session.tree` | 快捷键 › Pi 应用及终端 › app.session.tree · 按键录制 | G | 按键字符串或按键列表 | 未绑定 | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-SESSION-TREE |
| CFG-KEY-APP-SESSION-FORK | `app.session.fork` | 快捷键 › Pi 应用及终端 › app.session.fork · 按键录制 | G | 按键字符串或按键列表 | 未绑定 | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-SESSION-FORK |
| CFG-KEY-APP-SESSION-RESUME | `app.session.resume` | 快捷键 › Pi 应用及终端 › app.session.resume · 按键录制 | G | 按键字符串或按键列表 | 未绑定 | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-SESSION-RESUME |
| CFG-KEY-APP-TREE-FOLD-OR-UP | `app.tree.foldOrUp` | 快捷键 › Pi 应用及终端 › app.tree.foldOrUp · 按键录制 | G | 按键字符串或按键列表 | `ctrl+left`, `alt+left` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TREE-FOLD-OR-UP |
| CFG-KEY-APP-TREE-UNFOLD-OR-DOWN | `app.tree.unfoldOrDown` | 快捷键 › Pi 应用及终端 › app.tree.unfoldOrDown · 按键录制 | G | 按键字符串或按键列表 | `ctrl+right`, `alt+right` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TREE-UNFOLD-OR-DOWN |
| CFG-KEY-APP-TREE-EDIT-LABEL | `app.tree.editLabel` | 快捷键 › Pi 应用及终端 › app.tree.editLabel · 按键录制 | G | 按键字符串或按键列表 | `shift+l` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TREE-EDIT-LABEL |
| CFG-KEY-APP-TREE-TOGGLE-LABEL-TIMESTAMP | `app.tree.toggleLabelTimestamp` | 快捷键 › Pi 应用及终端 › app.tree.toggleLabelTimestamp · 按键录制 | G | 按键字符串或按键列表 | `shift+t` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TREE-TOGGLE-LABEL-TIMESTAMP |
| CFG-KEY-APP-SESSION-TOGGLE-PATH | `app.session.togglePath` | 快捷键 › Pi 应用及终端 › app.session.togglePath · 按键录制 | G | 按键字符串或按键列表 | `ctrl+p` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-SESSION-TOGGLE-PATH |
| CFG-KEY-APP-SESSION-TOGGLE-SORT | `app.session.toggleSort` | 快捷键 › Pi 应用及终端 › app.session.toggleSort · 按键录制 | G | 按键字符串或按键列表 | `ctrl+s` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-SESSION-TOGGLE-SORT |
| CFG-KEY-APP-SESSION-RENAME | `app.session.rename` | 快捷键 › Pi 应用及终端 › app.session.rename · 按键录制 | G | 按键字符串或按键列表 | `ctrl+r` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-SESSION-RENAME |
| CFG-KEY-APP-SESSION-DELETE | `app.session.delete` | 快捷键 › Pi 应用及终端 › app.session.delete · 按键录制 | G | 按键字符串或按键列表 | `ctrl+d` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-SESSION-DELETE |
| CFG-KEY-APP-SESSION-DELETE-NONINVASIVE | `app.session.deleteNoninvasive` | 快捷键 › Pi 应用及终端 › app.session.deleteNoninvasive · 按键录制 | G | 按键字符串或按键列表 | `ctrl+backspace` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-SESSION-DELETE-NONINVASIVE |
| CFG-KEY-APP-MODELS-SAVE | `app.models.save` | 快捷键 › Pi 应用及终端 › app.models.save · 按键录制 | G | 按键字符串或按键列表 | `ctrl+s` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MODELS-SAVE |
| CFG-KEY-APP-MODELS-ENABLE-ALL | `app.models.enableAll` | 快捷键 › Pi 应用及终端 › app.models.enableAll · 按键录制 | G | 按键字符串或按键列表 | `ctrl+a` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MODELS-ENABLE-ALL |
| CFG-KEY-APP-MODELS-CLEAR-ALL | `app.models.clearAll` | 快捷键 › Pi 应用及终端 › app.models.clearAll · 按键录制 | G | 按键字符串或按键列表 | `ctrl+x` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MODELS-CLEAR-ALL |
| CFG-KEY-APP-MODELS-TOGGLE-PROVIDER | `app.models.toggleProvider` | 快捷键 › Pi 应用及终端 › app.models.toggleProvider · 按键录制 | G | 按键字符串或按键列表 | `ctrl+p` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MODELS-TOGGLE-PROVIDER |
| CFG-KEY-APP-MODELS-REORDER-UP | `app.models.reorderUp` | 快捷键 › Pi 应用及终端 › app.models.reorderUp · 按键录制 | G | 按键字符串或按键列表 | `alt+up` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MODELS-REORDER-UP |
| CFG-KEY-APP-MODELS-REORDER-DOWN | `app.models.reorderDown` | 快捷键 › Pi 应用及终端 › app.models.reorderDown · 按键录制 | G | 按键字符串或按键列表 | `alt+down` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-MODELS-REORDER-DOWN |
| CFG-KEY-APP-TREE-FILTER-DEFAULT | `app.tree.filter.default` | 快捷键 › Pi 应用及终端 › app.tree.filter.default · 按键录制 | G | 按键字符串或按键列表 | `ctrl+d` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TREE-FILTER-DEFAULT |
| CFG-KEY-APP-TREE-FILTER-NO-TOOLS | `app.tree.filter.noTools` | 快捷键 › Pi 应用及终端 › app.tree.filter.noTools · 按键录制 | G | 按键字符串或按键列表 | `ctrl+t` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TREE-FILTER-NO-TOOLS |
| CFG-KEY-APP-TREE-FILTER-USER-ONLY | `app.tree.filter.userOnly` | 快捷键 › Pi 应用及终端 › app.tree.filter.userOnly · 按键录制 | G | 按键字符串或按键列表 | `ctrl+u` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TREE-FILTER-USER-ONLY |
| CFG-KEY-APP-TREE-FILTER-LABELED-ONLY | `app.tree.filter.labeledOnly` | 快捷键 › Pi 应用及终端 › app.tree.filter.labeledOnly · 按键录制 | G | 按键字符串或按键列表 | `ctrl+l` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TREE-FILTER-LABELED-ONLY |
| CFG-KEY-APP-TREE-FILTER-ALL | `app.tree.filter.all` | 快捷键 › Pi 应用及终端 › app.tree.filter.all · 按键录制 | G | 按键字符串或按键列表 | `ctrl+a` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TREE-FILTER-ALL |
| CFG-KEY-APP-TREE-FILTER-CYCLE-FORWARD | `app.tree.filter.cycleForward` | 快捷键 › Pi 应用及终端 › app.tree.filter.cycleForward · 按键录制 | G | 按键字符串或按键列表 | `ctrl+o` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TREE-FILTER-CYCLE-FORWARD |
| CFG-KEY-APP-TREE-FILTER-CYCLE-BACKWARD | `app.tree.filter.cycleBackward` | 快捷键 › Pi 应用及终端 › app.tree.filter.cycleBackward · 按键录制 | G | 按键字符串或按键列表 | `shift+ctrl+o` | 按官方 KeyId 录制；冲突按实际组件焦点、平台探测；[] 禁用 | R T | T-CFG-KEY-APP-TREE-FILTER-CYCLE-BACKWARD |
| CFG-KEY-KEY | `{*}` | 快捷键 › 高级/动态动作 · 按键录制 | G | 按键字符串或按键列表 | — | 按 KeyId 保留未识别键；使用注册该动作的扩展验证实际应用 | R T | T-CFG-KEY-KEY |

<a name="theme-fields"></a>

## Pi 主题各角色

文件中保留原始值，GUI 可在 Pi 主题预览与 HTML 导出检查。可选回退来源见固定 [Themes 文档](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/themes.md)。

| 映射 ID | 字段 | GUI 控件 | 作用域 | 类型 | 缺省 | 校验和运行语义 | 应用 | 兼容性测试 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CFG-THEME-DOLLAR-SCHEMA | `$schema` | 主题工作室 › $schema · 文本输入 | W | 字符串 | — | 符合字段类型 | R T | T-CFG-THEME-DOLLAR-SCHEMA |
| CFG-THEME-NAME | `name` | 主题工作室 › name · 文本输入 | W | 字符串 | — | 该层必填；匹配 `^[^/]+$`；名称唯一，不接受 system | R T | T-CFG-THEME-NAME |
| CFG-THEME-APPEARANCE | `appearance` | 主题工作室 › appearance · 分支选择与对应控件 | W | `"dark"` 或 `"light"` | 按颜色探测 | 选值或分支须符合类型列 | R T | T-CFG-THEME-APPEARANCE |
| CFG-THEME-VARS | `vars` | 主题工作室 › vars · 分组/键值编辑 | W | 对象 | — | 按子项结构校验 | R T | T-CFG-THEME-VARS |
| CFG-THEME-VARS-KEY | `vars.{*}` | 主题工作室 › 颜色变量 › {*} · 色板/值输入 | W | 字符串 或 整数 | — | 接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-VARS-KEY |
| CFG-THEME-COLORS | `colors` | 主题工作室 › colors · 分组/键值编辑 | W | 对象 | — | 该层必填；禁止额外键 | R T | T-CFG-THEME-COLORS |
| CFG-THEME-COLORS-ACCENT | `colors.accent` | 主题工作室 › 颜色角色 › accent · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-ACCENT |
| CFG-THEME-COLORS-BORDER | `colors.border` | 主题工作室 › 颜色角色 › border · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-BORDER |
| CFG-THEME-COLORS-BORDER-ACCENT | `colors.borderAccent` | 主题工作室 › 颜色角色 › borderAccent · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-BORDER-ACCENT |
| CFG-THEME-COLORS-BORDER-MUTED | `colors.borderMuted` | 主题工作室 › 颜色角色 › borderMuted · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-BORDER-MUTED |
| CFG-THEME-COLORS-SUCCESS | `colors.success` | 主题工作室 › 颜色角色 › success · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SUCCESS |
| CFG-THEME-COLORS-ERROR | `colors.error` | 主题工作室 › 颜色角色 › error · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-ERROR |
| CFG-THEME-COLORS-WARNING | `colors.warning` | 主题工作室 › 颜色角色 › warning · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-WARNING |
| CFG-THEME-COLORS-MUTED | `colors.muted` | 主题工作室 › 颜色角色 › muted · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-MUTED |
| CFG-THEME-COLORS-DIM | `colors.dim` | 主题工作室 › 颜色角色 › dim · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-DIM |
| CFG-THEME-COLORS-TEXT | `colors.text` | 主题工作室 › 颜色角色 › text · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-TEXT |
| CFG-THEME-COLORS-THINKING-TEXT | `colors.thinkingText` | 主题工作室 › 颜色角色 › thinkingText · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-THINKING-TEXT |
| CFG-THEME-COLORS-SCROLLBAR-TRACK | `colors.scrollbarTrack` | 主题工作室 › 颜色角色 › scrollbarTrack · 色板/值输入 | W | 字符串 或 整数 | 继承 `muted` | 接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SCROLLBAR-TRACK |
| CFG-THEME-COLORS-SCROLLBAR-THUMB | `colors.scrollbarThumb` | 主题工作室 › 颜色角色 › scrollbarThumb · 色板/值输入 | W | 字符串 或 整数 | 继承 `text` | 接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SCROLLBAR-THUMB |
| CFG-THEME-COLORS-SELECTED-BG | `colors.selectedBg` | 主题工作室 › 颜色角色 › selectedBg · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SELECTED-BG |
| CFG-THEME-COLORS-SEARCH-MATCH-BG | `colors.searchMatchBg` | 主题工作室 › 颜色角色 › searchMatchBg · 色板/值输入 | W | 字符串 或 整数 | 继承 `selectedBg` | 接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SEARCH-MATCH-BG |
| CFG-THEME-COLORS-SEARCH-MATCH-TEXT | `colors.searchMatchText` | 主题工作室 › 颜色角色 › searchMatchText · 色板/值输入 | W | 字符串 或 整数 | 继承 `text` | 接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SEARCH-MATCH-TEXT |
| CFG-THEME-COLORS-USER-MESSAGE-BG | `colors.userMessageBg` | 主题工作室 › 颜色角色 › userMessageBg · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-USER-MESSAGE-BG |
| CFG-THEME-COLORS-USER-MESSAGE-TEXT | `colors.userMessageText` | 主题工作室 › 颜色角色 › userMessageText · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-USER-MESSAGE-TEXT |
| CFG-THEME-COLORS-CUSTOM-MESSAGE-BG | `colors.customMessageBg` | 主题工作室 › 颜色角色 › customMessageBg · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-CUSTOM-MESSAGE-BG |
| CFG-THEME-COLORS-CUSTOM-MESSAGE-TEXT | `colors.customMessageText` | 主题工作室 › 颜色角色 › customMessageText · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-CUSTOM-MESSAGE-TEXT |
| CFG-THEME-COLORS-CUSTOM-MESSAGE-LABEL | `colors.customMessageLabel` | 主题工作室 › 颜色角色 › customMessageLabel · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-CUSTOM-MESSAGE-LABEL |
| CFG-THEME-COLORS-TOOL-PENDING-BG | `colors.toolPendingBg` | 主题工作室 › 颜色角色 › toolPendingBg · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-TOOL-PENDING-BG |
| CFG-THEME-COLORS-TOOL-SUCCESS-BG | `colors.toolSuccessBg` | 主题工作室 › 颜色角色 › toolSuccessBg · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-TOOL-SUCCESS-BG |
| CFG-THEME-COLORS-TOOL-ERROR-BG | `colors.toolErrorBg` | 主题工作室 › 颜色角色 › toolErrorBg · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-TOOL-ERROR-BG |
| CFG-THEME-COLORS-TOOL-TITLE | `colors.toolTitle` | 主题工作室 › 颜色角色 › toolTitle · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-TOOL-TITLE |
| CFG-THEME-COLORS-TOOL-OUTPUT | `colors.toolOutput` | 主题工作室 › 颜色角色 › toolOutput · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-TOOL-OUTPUT |
| CFG-THEME-COLORS-MD-HEADING | `colors.mdHeading` | 主题工作室 › 颜色角色 › mdHeading · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-MD-HEADING |
| CFG-THEME-COLORS-MD-LINK | `colors.mdLink` | 主题工作室 › 颜色角色 › mdLink · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-MD-LINK |
| CFG-THEME-COLORS-MD-LINK-URL | `colors.mdLinkUrl` | 主题工作室 › 颜色角色 › mdLinkUrl · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-MD-LINK-URL |
| CFG-THEME-COLORS-MD-CODE | `colors.mdCode` | 主题工作室 › 颜色角色 › mdCode · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-MD-CODE |
| CFG-THEME-COLORS-MD-CODE-BLOCK | `colors.mdCodeBlock` | 主题工作室 › 颜色角色 › mdCodeBlock · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-MD-CODE-BLOCK |
| CFG-THEME-COLORS-MD-CODE-BLOCK-BORDER | `colors.mdCodeBlockBorder` | 主题工作室 › 颜色角色 › mdCodeBlockBorder · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-MD-CODE-BLOCK-BORDER |
| CFG-THEME-COLORS-MD-QUOTE | `colors.mdQuote` | 主题工作室 › 颜色角色 › mdQuote · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-MD-QUOTE |
| CFG-THEME-COLORS-MD-QUOTE-BORDER | `colors.mdQuoteBorder` | 主题工作室 › 颜色角色 › mdQuoteBorder · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-MD-QUOTE-BORDER |
| CFG-THEME-COLORS-MD-HR | `colors.mdHr` | 主题工作室 › 颜色角色 › mdHr · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-MD-HR |
| CFG-THEME-COLORS-MD-LIST-BULLET | `colors.mdListBullet` | 主题工作室 › 颜色角色 › mdListBullet · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-MD-LIST-BULLET |
| CFG-THEME-COLORS-TOOL-DIFF-ADDED | `colors.toolDiffAdded` | 主题工作室 › 颜色角色 › toolDiffAdded · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-TOOL-DIFF-ADDED |
| CFG-THEME-COLORS-TOOL-DIFF-REMOVED | `colors.toolDiffRemoved` | 主题工作室 › 颜色角色 › toolDiffRemoved · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-TOOL-DIFF-REMOVED |
| CFG-THEME-COLORS-TOOL-DIFF-CONTEXT | `colors.toolDiffContext` | 主题工作室 › 颜色角色 › toolDiffContext · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-TOOL-DIFF-CONTEXT |
| CFG-THEME-COLORS-SYNTAX-COMMENT | `colors.syntaxComment` | 主题工作室 › 颜色角色 › syntaxComment · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SYNTAX-COMMENT |
| CFG-THEME-COLORS-SYNTAX-KEYWORD | `colors.syntaxKeyword` | 主题工作室 › 颜色角色 › syntaxKeyword · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SYNTAX-KEYWORD |
| CFG-THEME-COLORS-SYNTAX-FUNCTION | `colors.syntaxFunction` | 主题工作室 › 颜色角色 › syntaxFunction · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SYNTAX-FUNCTION |
| CFG-THEME-COLORS-SYNTAX-VARIABLE | `colors.syntaxVariable` | 主题工作室 › 颜色角色 › syntaxVariable · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SYNTAX-VARIABLE |
| CFG-THEME-COLORS-SYNTAX-STRING | `colors.syntaxString` | 主题工作室 › 颜色角色 › syntaxString · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SYNTAX-STRING |
| CFG-THEME-COLORS-SYNTAX-NUMBER | `colors.syntaxNumber` | 主题工作室 › 颜色角色 › syntaxNumber · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SYNTAX-NUMBER |
| CFG-THEME-COLORS-SYNTAX-TYPE | `colors.syntaxType` | 主题工作室 › 颜色角色 › syntaxType · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SYNTAX-TYPE |
| CFG-THEME-COLORS-SYNTAX-OPERATOR | `colors.syntaxOperator` | 主题工作室 › 颜色角色 › syntaxOperator · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SYNTAX-OPERATOR |
| CFG-THEME-COLORS-SYNTAX-PUNCTUATION | `colors.syntaxPunctuation` | 主题工作室 › 颜色角色 › syntaxPunctuation · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-SYNTAX-PUNCTUATION |
| CFG-THEME-COLORS-THINKING-OFF | `colors.thinkingOff` | 主题工作室 › 颜色角色 › thinkingOff · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-THINKING-OFF |
| CFG-THEME-COLORS-THINKING-MINIMAL | `colors.thinkingMinimal` | 主题工作室 › 颜色角色 › thinkingMinimal · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-THINKING-MINIMAL |
| CFG-THEME-COLORS-THINKING-LOW | `colors.thinkingLow` | 主题工作室 › 颜色角色 › thinkingLow · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-THINKING-LOW |
| CFG-THEME-COLORS-THINKING-MEDIUM | `colors.thinkingMedium` | 主题工作室 › 颜色角色 › thinkingMedium · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-THINKING-MEDIUM |
| CFG-THEME-COLORS-THINKING-HIGH | `colors.thinkingHigh` | 主题工作室 › 颜色角色 › thinkingHigh · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-THINKING-HIGH |
| CFG-THEME-COLORS-THINKING-XHIGH | `colors.thinkingXhigh` | 主题工作室 › 颜色角色 › thinkingXhigh · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-THINKING-XHIGH |
| CFG-THEME-COLORS-THINKING-MAX | `colors.thinkingMax` | 主题工作室 › 颜色角色 › thinkingMax · 色板/值输入 | W | 字符串 或 整数 | 继承 `thinkingXhigh` | 接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-THINKING-MAX |
| CFG-THEME-COLORS-BASH-MODE | `colors.bashMode` | 主题工作室 › 颜色角色 › bashMode · 色板/值输入 | W | 字符串 或 整数 | — | 必填；接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R T | T-CFG-THEME-COLORS-BASH-MODE |
| CFG-THEME-EXPORT | `export` | 主题工作室 › export · 分组/键值编辑 | W | 对象 | — | 禁止额外键 | R N | T-CFG-THEME-EXPORT |
| CFG-THEME-EXPORT-PAGE-BG | `export.pageBg` | 主题工作室 › HTML 导出颜色 › pageBg · 色板/值输入 | W | 字符串 或 整数 | 由主题 userMessageBg 推导 | 接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R N | T-CFG-THEME-EXPORT-PAGE-BG |
| CFG-THEME-EXPORT-CARD-BG | `export.cardBg` | 主题工作室 › HTML 导出颜色 › cardBg · 色板/值输入 | W | 字符串 或 整数 | 由主题 userMessageBg 推导 | 接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R N | T-CFG-THEME-EXPORT-CARD-BG |
| CFG-THEME-EXPORT-INFO-BG | `export.infoBg` | 主题工作室 › HTML 导出颜色 › infoBg · 色板/值输入 | W | 字符串 或 整数 | 由主题 userMessageBg 推导 | 接受 #RRGGBB、ANSI 索引 0–255、引用或空串；验证循环和未定义变量 | R N | T-CFG-THEME-EXPORT-INFO-BG |

<a name="resource-fields"></a>

## 凭据、资源文件与其他公开配置

这些配置来自固定源码或官方文档，下表的 `G/P/S/W` 同作用域说明。正式支持扩展声明的配置项时须给出字段登记和套件；未知的扩展私有键使用内置编辑器或扩展操作。

| 映射 ID | 文件或字段 | GUI 控件 | 作用域 | 类型 | 缺省 | 校验和应用 | 兼容性测试 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CFG-R-AUTH-PROVIDER | `auth.json` `{provider}` | 登录/凭据来源 | G | provider → 凭据映射 | — | 列出状态和认证方法；保存由官方 CredentialStore/文件后端管理，按 Provider 重取凭据 | T-CFG-R-AUTH-PROVIDER |
| CFG-R-AUTH-TYPE | `{provider}.type` | 登录方式选择 | G | `api_key` / `oauth` | — | 根据可用认证方法分支；切换/注销待确认，原凭据使用 Pi 规则 | T-CFG-R-AUTH-TYPE |
| CFG-R-AUTH-KEY | `{provider}.key` | 掩码输入或命令引用 | G | 可选 string | — | API key 条目；留空/环境按原版解析，`!command` 明确授权，保存后验证状态 | T-CFG-R-AUTH-KEY |
| CFG-R-AUTH-ENV | `{provider}.env` 与 `.{*}` | Provider 环境键值输入/掩码 | G | map<string, string> | — | 存储的 API key 环境覆盖此 Provider 的进程环境；重新获取认证快照 | T-CFG-R-AUTH-ENV |
| CFG-R-AUTH-ACCESS | OAuth `access` | 授权/刷新状态 | G | string | — | SDK 维护，OAuth 回调或刷新后生效；界面仅显示状态 | T-CFG-R-AUTH-ACCESS |
| CFG-R-AUTH-REFRESH | OAuth `refresh` | 重新登录及退出 | G | string | — | SDK 维护，验证错误、撤销、本地删除和失败恢复 | T-CFG-R-AUTH-REFRESH |
| CFG-R-AUTH-EXPIRES | OAuth `expires` | 到期/刷新信息 | G | number | — | SDK 管理时间；运行过期检测；原型防止把毫秒和秒混用 | T-CFG-R-AUTH-EXPIRES |
| CFG-R-AUTH-EXTRA | OAuth `{*}` 服务商附带元数据 | 登录日志与受保护诊断 | G | 开放键 | — | 原样保存与去敏；Provider 自解释，不暴露令牌 | T-CFG-R-AUTH-EXTRA |
| CFG-R-MCP-AUTH | `mcp-auth.json` | 服务器登录、注销、认证状态 | G | Pi 内部凭据存储 | — | 通过官方流程改动；按服务器名称和 URL 绑定，删除服务器配置不等于注销；内含 token，默认排除导出 | T-CFG-R-MCP-AUTH |
| CFG-R-MODEL-STORE | `models-store.json` | 模型目录来源、刷新和缓存状态 | G | 上游运行目录缓存 | — | 通过 ModelRuntime/固定 CLI 刷新；诊断可记录目录修订及 1.7.0 image model 迁移 | T-CFG-R-MODEL-STORE |
| CFG-R-TRUST | `trust.json` `{canonical-path}` | 信任当前目录/仅此次/父目录/拒绝或清除决定 | G / S | 路径 → 布尔或 null | 无决定 | 官方 ProjectTrustStore；最近祖先优先，清除后重新决策；保存后空闲重建 | T-CFG-R-TRUST |
| CFG-R-AGENTS-OVERRIDE | `AGENTS.override.md` | 指令来源、Markdown 编辑 | G / W | Markdown | 文件缺省 | 同目录覆盖普通 AGENTS/CLAUDE；未信任也可发现普通上下文；重载 | T-CFG-R-AGENTS-OVERRIDE |
| CFG-R-AGENTS | `AGENTS.md` | 同上，预览顺序 | G / W | Markdown | 文件缺省 | 相同目录的有效候选由 Pi 选择；空闲重载 | T-CFG-R-AGENTS |
| CFG-R-AGENTS-CASE | `AGENTS.MD` | 同上，显示实际文件名 | G / W | Markdown | 文件缺省 | 观测大小写敏感性和候选优先级；空闲重载 | T-CFG-R-AGENTS-CASE |
| CFG-R-CLAUDE | `CLAUDE.md` | 同上，兼容提示 | G / W | Markdown | 文件缺省 | 通过固定加载器解析；空闲重载 | T-CFG-R-CLAUDE |
| CFG-R-CLAUDE-CASE | `CLAUDE.MD` | 同上，显示实际文件名 | G / W | Markdown | 文件缺省 | 区分平台、目录和重复条目；空闲重载 | T-CFG-R-CLAUDE-CASE |
| CFG-R-SYSTEM | `SYSTEM.md` | 编辑替换 Prompt | G / P | Markdown | Pi 生成默认 Prompt | 可信项目覆盖全局同名，CLI 文本/文件覆盖路径另测；下一次请求 | T-CFG-R-SYSTEM |
| CFG-R-APPEND | `APPEND_SYSTEM.md` | 编辑附加 Prompt | G / P | Markdown | 文件缺省 | 项目同名优先；CLI 可另行追加，重载后下一次请求 | T-CFG-R-APPEND |
| CFG-R-SKILL-NAME | `SKILL.md` `name` | Skill 名字段 | W | string | 父目录名 | 便携规范 ≤64 字符，小写数字连字符；Pi 可加载带诊断条目；重载 | T-CFG-R-SKILL-NAME |
| CFG-R-SKILL-DESC | `description` | 模型路由描述 | W | 非空 string | — | 缺失跳过；便携规范 ≤1024 字符，保留上游诊断；重载 | T-CFG-R-SKILL-DESC |
| CFG-R-SKILL-DISABLE | `disable-model-invocation` | 模型自动选择开关 | W | boolean | false | 仅 true 隐藏在模型列表，显式命令仍可用；重载 | T-CFG-R-SKILL-DISABLE |
| CFG-R-SKILL-LICENSE | `license` | 高级/许可证 | W | string（便携规范） | — | YAML 类型与附带文件检查；保留、重载 | T-CFG-R-SKILL-LICENSE |
| CFG-R-SKILL-COMPAT | `compatibility` | 高级/环境需求 | W | string（便携规范） | — | YAML 类型诊断，原样往返；重载 | T-CFG-R-SKILL-COMPAT |
| CFG-R-SKILL-META | `metadata` / `metadata.{*}` | 高级/元数据键值 | W | map（便携规范） | — | 保留扩展数据，重载 | T-CFG-R-SKILL-META |
| CFG-R-SKILL-TOOLS | `allowed-tools` | 高级/工具声明 | W | string（便携规范） | — | Pi 对此字段无授权效力；保留、重载 | T-CFG-R-SKILL-TOOLS |
| CFG-R-SKILL-BODY | `SKILL.md` 正文/支持文件 | Markdown 和附件编辑 | W | 文本/资源文件 | — | 无效 frontmatter、重名、路径与来源；重载 | T-CFG-R-SKILL-BODY |
| CFG-R-PROMPT-DESC | 模板 frontmatter `description` | 模板描述 | W | string | 首个非空正文行（最多 60 字符） | 重载、命令面板预览 | T-CFG-R-PROMPT-DESC |
| CFG-R-PROMPT-ARGS | 模板 frontmatter `argument-hint` | 参数提示 | W | string | — | 重载、检查补全展示与原版解析 | T-CFG-R-PROMPT-ARGS |
| CFG-R-PROMPT-BODY | 模板文件名/Markdown 正文 | 模板命令名称、正文及参数展开预览 | W | 文件名 / string | 命令名取文件名 | 保留 `$1`、`$@`、`$ARGUMENTS` 及默认/切片语法；重载 | T-CFG-R-PROMPT-BODY |
| CFG-R-MANIFEST-PI | `package.json` `pi` | Pi 资源 manifest 高级编辑 | W | object | 资源目录自动发现 | Pi 解析已知键且保留其余 manifest；重载 | T-CFG-R-MANIFEST-PI |
| CFG-R-MANIFEST-EXT | `pi.extensions` / `[]` | 扩展清单 | W | string[] | 按目录扫描 | 包相对资源路径/规则，验证消失或空数组；重载 | T-CFG-R-MANIFEST-EXT |
| CFG-R-MANIFEST-SKILL | `pi.skills` / `[]` | 技能清单 | W | string[] | 按目录扫描 | 同上；重载 | T-CFG-R-MANIFEST-SKILL |
| CFG-R-MANIFEST-PROMPT | `pi.prompts` / `[]` | 模板清单 | W | string[] | 按目录扫描 | 同上；重载 | T-CFG-R-MANIFEST-PROMPT |
| CFG-R-MANIFEST-THEME | `pi.themes` / `[]` | 主题清单 | W | string[] | 按目录扫描 | 同上；重载 | T-CFG-R-MANIFEST-THEME |
| CFG-R-MANIFEST-LOG | `pi.changelogPath` | 更新日志相对路径 | W | string | `CHANGELOG.md` | 空串禁用，位置须在包内；重载 | T-CFG-R-MANIFEST-LOG |
| CFG-R-MANIFEST-VERSION | `version` | 包版本/变更解释 | W | manifest string | — | 用于 Pi 包日志和 npm 版本；重载或重新安装 | T-CFG-R-MANIFEST-VERSION |
| CFG-R-MANIFEST-DEPS | `dependencies`、`peerDependencies` | 依赖编辑与安装审核 | W | map<string, string> | — | npm 规则；Pi 为扩展提供共享运行依赖；安装时生效 | T-CFG-R-MANIFEST-DEPS |
| CFG-R-EXT-CONFIG | 扩展自有 schema/配置文件 | 已声明的安全表单或高级文本编辑/真实 Pi TUI | 扩展定义 | 扩展定义 | — | 使用扩展公开契约，记录重载/重启/专用命令，覆盖官方样例及关键工作流 | T-CFG-R-EXT-CONFIG |

固定来源：[凭据类型](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/ai/src/auth/types.ts)、[读取信任决策](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/trust-manager.ts)、[Skills](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/skills.md)、[模板](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/prompt-templates.md)、[Package manifest 解析](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/pi-manifest.ts)。

### Hadis 持久化偏好

这些条目属于应用配置档或工作台数据。Pi 原生文件仅由映射表的字段操作改动。

| 偏好 | 规划默认 | 作用域与应用 | 关联需求/测试 |
| --- | --- | --- | --- |
| 配置档模式、agentDir、运行位置 | 欢迎页建议独立档，用户可选 | H，切换时刷新 Worker 与路径索引 | REQ-WORK-01 / QA-WORK-01 |
| 界面语言、分栏、Hadis 外观与快捷键 | 初始面板跟随系统支持项，快捷键由应用录入 | H，立即应用，使用应用设置与 Pi TUI 样式分开 | REQ-REL-01 / QA-REL-01 |
| 工作区许可、文件、Shell、网络授权 | 最小范围；可取消或撤销明确的授权 | H / S，下一操作前由 Main 校验 | REQ-SEC-01 / QA-SEC-01 |
| 日志保留、去敏、Hadis 遥测 | 只保留诊断所需，遥测默认关闭 | H，立即应用于新记录，设置中查看已有数据 | REQ-SEC-02 / QA-SEC-02 |
| 工作区收藏、会话索引、应用归档 | 空；索引可重建 | H / W，SQLite 本地写入 | REQ-PLUS-01 / QA-PLUS-01 |

<a name="runtime-fields"></a>

## 官方运行期可配置接口

这些配置存在于作用域 S 或 W 的上游接口。它们通过启动设置、桌面图形控件或扩展 TypeScript 编辑器操作，保存为启动预设或合法扩展资源时标明来源，应用到下一次启动、注册或请求。代码和脚本的执行依赖可信来源和执行权限。

| 映射 ID | 字段 | 图形入口 | 作用域/类型 | 缺省 | 校验及应用 | 测试 |
| --- | --- | --- | --- | --- | --- | --- |
| CFG-RT-CODE-OUTPUT | Codemode `@options.max_output_tokens` | 脚本选项/输出上限 | S / 整数 | 10000 | ≥0 的安全整数；只允许用于第一行选项；下次脚本调用，截断时查看可授权的原生文件引用 | T-CFG-RT-CODE-OUTPUT |
| CFG-RT-CODE-TIMEOUT | Codemode `@options.timeout_ms` | 脚本选项/硬超时 | S / 整数 | 未设置 | 1–2147483647 ms；含等待 Worker，运行时验证取消 | T-CFG-RT-CODE-TIMEOUT |
| CFG-RT-VM-PROVIDER | 虚拟模型 `provider` | 扩展编辑器/目录归属 | W / string | 必填 | 匹配 Provider ID；无物理 Provider 时显示独立组；注册/reload | T-CFG-RT-VM-PROVIDER |
| CFG-RT-VM-ID | 虚拟模型 `id` | 扩展编辑器/模型 ID | W / string | 必填 | 保存前检查与已有物理模型冲突，验证同 key 替换及刷新 | T-CFG-RT-VM-ID |
| CFG-RT-VM-NAME | 虚拟模型 `name` | 扩展编辑器/显示名 | W / string | 必填 | 目录模型选择器展示，自原生注册或重载生效 | T-CFG-RT-VM-NAME |
| CFG-RT-VM-THINKING | 虚拟模型 `thinkingLevels` | 扩展编辑器/推理级别 | W / 枚举数组 | `["off"]` | 从官方等级中选，实际路由后按物理模型裁剪 | T-CFG-RT-VM-THINKING |
| CFG-RT-VM-WINDOW | 虚拟模型 `contextWindow` | 扩展编辑器/初始窗口 | W / number | 未知（0） | 首次响应前展示，之后观察实际回答模型 | T-CFG-RT-VM-WINDOW |
| CFG-RT-VM-MAX | 虚拟模型 `maxTokens` | 扩展编辑器/初始输出上限 | W / number | 未知（0） | 同上；限制与模型配置页一致显示来源 | T-CFG-RT-VM-MAX |
| CFG-RT-VM-INPUT | 虚拟模型 `input` | 扩展编辑器/输入模态 | W / text/image 数组 | 文本、图片 | 按注册定义接受；实际不支持图片的物理模型用原版占位 | T-CFG-RT-VM-INPUT |
| CFG-RT-VM-ROUTE | 虚拟模型 `route` | 审阅/编辑扩展路由，运行后查看选择 | W / 同步或异步函数 | 必填 | 只路由至有凭据的物理模型，覆盖失败和分支 state；按请求执行；不序列化函数到 models.json | T-CFG-RT-VM-ROUTE |
| CFG-RT-FLAG | 扩展 `registerFlag` 的 `name/type/default/description` | 扩展声明诊断与动态启动控件 | W / L，boolean 或 string | 取注册定义 | 检查 name 冲突和参数类别；新进程读取实际默认和用户覆盖 | T-CFG-RT-FLAG |
| CFG-RT-MODEL-TYPE | 扩展模型 `type`、Image `output`、Classifier `contextWindow` | Provider 扩展编辑/模型能力预览 | W / chat,image,classifier 等判别字段 | chat；按类型必填其他项 | 公共扩展模型类型使用 TypeScript 校验；图像/分类按原版 Provider API 注册，在运行目录验证 | T-CFG-RT-MODEL-TYPE |

Provider 扩展的代码级函数及对象（如 `refreshModels`、`streamSimple`、`images`、`classifiers`、旧版 `oauth` 回调或新式 Provider 对象）使用高级 TypeScript 编辑器与声明检查。GUI 展示该扩展登记的可用操作和错误。把其自定义函数留在扩展代码并保留原版 API 的注册/卸载/运行覆盖，参见[扩展功能矩阵](FEATURE_MATRIX.md#features-extensions)。运行级 `cwd`、`agentDir`、模型/推理、工具选择、注入设置和会话、资源加载器在[SDK 集成规格](ARCHITECTURE.md#processes)及启动/环境矩阵列明。额外的供应商请求参数以固定类型、原版动态声明或服务器 schema 验证。

固定来源：[虚拟模型接口](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/virtual-models.ts)、[扩展与 Provider 类型](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/extensions/types.ts)、[Codemode 脚本选项](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/codemode/src/source.ts)。

<a name="cli-fields"></a>

## CLI 启动、调用与子命令参数

表内所有配置只作用于新调用，作用域为 L（本次进程）或对应命令的本次请求；工作台启动预设可按 H 保存非敏感选项。应用方式统一为 GUI 表单/高级 argv 编辑器预检，保存预设不启动，明确运行后才创建固定 Pi 子进程或等价 SDK 启动配置。显式参数对应的 README、帮助输出、解析与互斥在兼容测试中分别核对。别名是同一测试 ID 的不同样本。

| 映射 ID | CLI 参数 | GUI 控件 | 类型或缺省 | 校验/实际应用 | 测试 |
| --- | --- | --- | --- | --- | --- |
| CFG-L-MESSAGE | 位置参数 `messages...` | 初始消息编辑器 | 有序 string[]；空 | 保序传递；预览打开的模式 | T-CFG-L-MESSAGE |
| CFG-L-ATTACH | `@files...` | 选择文本/图片文件 | 有序路径；空 | 从 cwd 解析；RPC 拒绝该 argv 形式 | T-CFG-L-ATTACH |
| CFG-L-STDIN | 管道 stdin | 一次性文本/文件输入 | 文本流；空 | print/JSON 拼入首提示，RPC 独立 JSONL 通道 | T-CFG-L-STDIN |
| CFG-L-END | `--` | 结束选项解析分隔符 | 无值；省略 | 让以连字符开始的消息作为位置参数；MCP argv 分隔另测 | T-CFG-L-END |
| CFG-L-PRINT | `--print`、`-p` | 一次性运行开关 | flag；未设 | 测 text 输出、非交互退出及有无 TTY | T-CFG-L-PRINT |
| CFG-L-MODE | `--mode` | 输出协议单选 | `text` / `json` / `rpc`；依据 TTY | text 仍可进入交互；JSON 和 RPC stdout 仅协议 | T-CFG-L-MODE |
| CFG-L-EXPORT | `--export <input> [output]` | 选会话和 HTML 输出路径 | 路径；自动派生输出 | 校验存在、目标目录、覆盖及权限 | T-CFG-L-EXPORT |
| CFG-L-PROVIDER | `--provider` | 服务商列表 | string；未设 | 要求 --model；与扩展注册和凭据校验 | T-CFG-L-PROVIDER |
| CFG-L-MODEL | `--model` | 选择器或模式表达 | string；未设 | 精确/模糊、provider/id、可加等级；多候选错误 | T-CFG-L-MODEL |
| CFG-L-APIKEY | `--api-key` | 本次运行凭据 | 掩码 string；未设 | 需要明确通过 model/models 选模型；SDK 可用内存覆写；CLI 需专用授权及临时进程秘密展示边界 | T-CFG-L-APIKEY |
| CFG-L-THINKING | `--thinking` | 推理等级选择 | off/minimal/low/medium/high/xhigh/max；未设 | 覆盖 --model 后缀，按模型 capability 有效值裁剪 | T-CFG-L-THINKING |
| CFG-L-MODELS | `--models` | 有序模型匹配规则 | 逗号分隔模式；未设 | 支持通配、模糊和等级；重叠来源提示、按上游匹配 | T-CFG-L-MODELS |
| CFG-L-LIST-MODELS | `--list-models [search]` | 模型搜索并查看 | 可选过滤文本；全部 | 只列目录并退出；核对可用性 | T-CFG-L-LIST-MODELS |
| CFG-L-CONTINUE | `--continue`、`-c` | 继续当前目录最近会话 | flag；未设 | 由官方会话选择；互斥和 cwd 验证 | T-CFG-L-CONTINUE |
| CFG-L-RESUME | `--resume`、`-r` | 打开原生会话选择器或图形恢复 | flag；未设 | 选择会话后结合原 cwd；跨目录 | T-CFG-L-RESUME |
| CFG-L-SESSION | `--session` | 指定会话路径/ID | string；未设 | 完整或部分 ID、同目录/异目录逻辑、占用检测 | T-CFG-L-SESSION |
| CFG-L-SESSION-ID | `--session-id` | 固定会话 ID | string；未设 | 允许字母数字、点、下划线、连字符，首尾字母或数字；与 fork 可组合 | T-CFG-L-SESSION-ID |
| CFG-L-FORK | `--fork` | 派生源路径/ID | string；未设 | 排除 session/continue/resume/no-session；可配 session-id | T-CFG-L-FORK |
| CFG-L-SESSION-DIR | `--session-dir` | 保存/查找目录 | 路径；依环境及设置 | 高于环境/设置，校验路径与 canonical workspace | T-CFG-L-SESSION-DIR |
| CFG-L-AGENT-DIR | `--agent-dir` | 配置档目录 | 路径；依环境/默认 | 抢先解析，覆盖环境；对子命令及其子进程可见 | T-CFG-L-AGENT-DIR |
| CFG-L-NO-SESSION | `--no-session` | 不持久化会话 | flag；未设 | 仅内存；TUI 交接检查无文件源 | T-CFG-L-NO-SESSION |
| CFG-L-NAME | `--name`、`-n` | 会话初始标题 | string；未设 | 按原版解析，确认保存源 | T-CFG-L-NAME |
| CFG-L-TOOLS | `--tools`、`-t` | 选择声明工具/修饰 | 逗号分隔列表；未设 | 普通模式允许 *，或全为精确 +/-，不能混写；按 mcp__ 规则与重载验证 | T-CFG-L-TOOLS |
| CFG-L-EXCLUDE-TOOLS | `--exclude-tools`、`-xt` | 排除工具模式 | 逗号分隔列表；未设 | 在可用集合之后应用，包含 MCP，支持 * | T-CFG-L-EXCLUDE-TOOLS |
| CFG-L-NO-BUILTIN-TOOLS | `--no-builtin-tools`、`-nbt` | 停用默认内置工具 | flag；未设 | 保留允许的扩展/自定义工具，验证设定覆盖与 reload | T-CFG-L-NO-BUILTIN-TOOLS |
| CFG-L-NO-TOOLS | `--no-tools`、`-nt` | 停用全部工具 | flag；未设 | 验证内置/扩展/MCP 无可用工具，按规则禁用 | T-CFG-L-NO-TOOLS |
| CFG-L-EXTENSION | `--extension`、`-e` | 追加扩展路径 | 可重复 string；空 | 本地路径或 builtin，来源和进程授权 | T-CFG-L-EXTENSION |
| CFG-L-NO-EXTENSIONS | `--no-extensions`、`-ne` | 停止默认发现扩展 | flag；未设 | 包括 builtins，显式 -e 仍可载入 | T-CFG-L-NO-EXTENSIONS |
| CFG-L-NO-MCP | `--no-mcp` | 停用内建 MCP | flag；未设 | 阻止内建行为；显示第三方替换独立状态 | T-CFG-L-NO-MCP |
| CFG-L-SKILL | `--skill` | 追加技能文件/目录 | 可重复路径；空 | cwd 解析，盘点发现结果 | T-CFG-L-SKILL |
| CFG-L-NO-SKILLS | `--no-skills`、`-ns` | 停用自动发现的技能 | flag；未设 | 显式 --skill 仍有效 | T-CFG-L-NO-SKILLS |
| CFG-L-PROMPT-TEMPLATE | `--prompt-template` | 追加模板文件/目录 | 可重复路径；空 | cwd 解析，来源诊断 | T-CFG-L-PROMPT-TEMPLATE |
| CFG-L-NO-PROMPT-TEMPLATES | `--no-prompt-templates`、`-np` | 停用自动发现模板 | flag；未设 | 显式 --prompt-template 仍有效 | T-CFG-L-NO-PROMPT-TEMPLATES |
| CFG-L-THEME | `--theme` | 追加主题路径 | 可重复路径；空 | schema 预检，记录来源 | T-CFG-L-THEME |
| CFG-L-USE-THEME | `--use-theme` | TUI 本次初始主题 | name[/name]；未设 | 校验可用名称/组合，恢复配置时按原版优先 | T-CFG-L-USE-THEME |
| CFG-L-NO-THEMES | `--no-themes` | 停用发现主题 | flag；未设 | 显式 --theme 仍有效 | T-CFG-L-NO-THEMES |
| CFG-L-NO-CONTEXT | `--no-context-files`、`-nc` | 停用普通上下文文件 | flag；未设 | 验证 AGENTS/CLAUDE 发现，其他提示来源单独报告 | T-CFG-L-NO-CONTEXT |
| CFG-L-SYSTEM | `--system-prompt` | 替换 Prompt | 文本或已有路径；未设 | 按 Pi 解释路径 vs 字面值，含换行 | T-CFG-L-SYSTEM |
| CFG-L-APPEND | `--append-system-prompt` | 追加 Prompt | 可重复文本或路径；空 | 保留顺序，预览最终提示词 | T-CFG-L-APPEND |
| CFG-L-TUI | `--tui-mode` | 本次 TUI 模式 | regular/fullscreen；来源 settings | 比较终端尺寸、全屏行为 | T-CFG-L-TUI |
| CFG-L-VERBOSE | `--verbose` | 显示启动详细信息 | flag；未设 | 覆盖 quietStartup，敏感信息去敏 | T-CFG-L-VERBOSE |
| CFG-L-APPROVE | `--approve`、`-a` | 允许本次 Pi 项目信任 | flag；未设 | 和 no-approve 互斥，执行由 Hadis 政策另行批准 | T-CFG-L-APPROVE |
| CFG-L-NO-APPROVE | `--no-approve`、`-na` | 拒绝本次 Pi 项目信任 | flag；未设 | 信任例外照实显示，访问策略另验 | T-CFG-L-NO-APPROVE |
| CFG-L-OFFLINE | `--offline` | 停止自动联网开关 | flag；未设 | 传递 PI_OFFLINE=1 等上游行为，测试请求留白与本地模式 | T-CFG-L-OFFLINE |
| CFG-L-HELP | `--help`、`-h`、子命令帮助 | 帮助/原生帮助 | flag；未设 | 枚举各命令公开参数和动态扩展参数 | T-CFG-L-HELP |
| CFG-L-VERSION | `--version`、`-v` | 关于 Pi | flag；未设 | 显示准确版本，不产生会话 | T-CFG-L-VERSION |
| CFG-L-EXT-FLAGS | 扩展注册的 `--<flag>` | 动态开关和输入 | boolean/string；读取声明 | 对固定当前加载扩展注册项、默认和错误做 round trip | T-CFG-L-EXT-FLAGS |
| CFG-L-PKG-SOURCE | install/remove/uninstall/update 的 `<source>` 及 update `[target]` | 来源/版本/更新目标 | npm/Git/路径，或 self/pi | 有效来源类型、目标、范围及执行安全，改对应 Pi 安装和设置 | T-CFG-L-PKG-SOURCE |
| CFG-L-PKG-LOCAL | install/remove/uninstall/config `--local`、`-l` | 项目范围 | flag；未设 | 项目需信任；资源配置和安装范围分开验证 | T-CFG-L-PKG-LOCAL |
| CFG-L-PKG-SELF | update `--self`、`self`、`pi` | 外部 Pi 自更新目标 | flag/别名；无目标默认 | 固定随包二进制按 Hadis 发布管理；外部路径查证版本 | T-CFG-L-PKG-SELF |
| CFG-L-PKG-EXTENSIONS | update `--extensions` | 更新所有包 | flag；未设 | 和目标互斥规则按上游；不更新随包 SDK | T-CFG-L-PKG-EXTENSIONS |
| CFG-L-PKG-MODELS | update `--models` | 刷新模型目录 | flag；未设 | 只刷新目录；显示离线及失败 | T-CFG-L-PKG-MODELS |
| CFG-L-PKG-ALL | update `--all` | 更新 Pi 与包 | flag；未设 | 外部 Pi 独立，校验其他目标冲突 | T-CFG-L-PKG-ALL |
| CFG-L-PKG-EXTENSION | update `--extension <source>` | 更新单包 | 来源 string；未设 | 验证等价目标与重复、冲突 | T-CFG-L-PKG-EXTENSION |
| CFG-L-PKG-FORCE | update `--force` | 确认外部 Pi 强制重装 | flag；未设 | 仅选中 Pi 更新路径，安装器支持与权限检测 | T-CFG-L-PKG-FORCE |
| CFG-L-AUTH-PROVIDER | login/logout `<provider>`、检查/打印 `--provider` | 账户选择 | provider ID；未设 | 与 --model 可结合的范围由命令校验 | T-CFG-L-AUTH-PROVIDER |
| CFG-L-AUTH-MODEL | auth check/print `--model` | 模型凭据选择 | 模型表达；未设 | 至少有 provider 或 model | T-CFG-L-AUTH-MODEL |
| CFG-L-AUTH-APIKEY | auth login `--api-key` | 选 API Key 方式 | flag；未设 | 交互无回显，与 --no-browser 互斥 | T-CFG-L-AUTH-APIKEY |
| CFG-L-AUTH-NO-BROWSER | auth login `--no-browser` | 选择替代授权方式 | flag；未设 | 按供应商支持的数据流，设备码等 | T-CFG-L-AUTH-NO-BROWSER |
| CFG-L-AUTH-JSON | auth check `--json` | 输出结构化诊断 | flag；未设 | 状态字段与退出码；秘密须独立授权 | T-CFG-L-AUTH-JSON |
| CFG-L-AUTH-CREDENTIALS | auth check `--credentials` | 运行兼容终端的凭据输出 | flag；未设 | 明确确认；与日志捕获隔离 | T-CFG-L-AUTH-CREDENTIALS |
| CFG-L-AUTH-NO-REFRESH | auth check `--no-refresh` | 只检查当前凭据 | flag；默认允许刷新 | 禁止刷新再观测状态 | T-CFG-L-AUTH-NO-REFRESH |
| CFG-L-AUTH-EXPIRY | auth print-bearer-token `--min-expiry` | 最小剩余有效期 | 时长，ms/s/m/h；未设 | 校验单位、凭据类型和授权 | T-CFG-L-AUTH-EXPIRY |
| CFG-L-MCP-SERVER | mcp add/remove/login/logout 的 `<server>` | 服务器名称 | string | 名称、规范化冲突、实际作用域 | T-CFG-L-MCP-SERVER |
| CFG-L-MCP-STDIO | mcp add `-- <command> [args...]` | 可执行文件与 argv | string 和有序参数 | 和 --url 互斥，单一可执行文件 | T-CFG-L-MCP-STDIO |
| CFG-L-MCP-LOCAL | mcp add/remove/login/logout `--local`、`-l` | 项目范围 | flag；未设 | 读写项目规则和登录时本项目定义的限制 | T-CFG-L-MCP-LOCAL |
| CFG-L-MCP-URL | mcp add `--url` | 远程连接 URL | string；未设 | 要求 HTTP(S) endpoint；和 stdio 互斥 | T-CFG-L-MCP-URL |
| CFG-L-MCP-ENV | mcp add `--env` | 环境键值 | 可重复 KEY=VALUE；空 | 仅 stdio，分隔、展开和授权 | T-CFG-L-MCP-ENV |
| CFG-L-MCP-CWD | mcp add `--cwd` | stdio 工作目录 | 路径；会话 cwd | 仅 stdio，解析路径 | T-CFG-L-MCP-CWD |
| CFG-L-MCP-HEADER | mcp add `--header` | 请求头 | 可重复 KEY=VALUE；空 | 仅 HTTP，私密输入 | T-CFG-L-MCP-HEADER |
| CFG-L-MCP-BEARER | mcp add `--bearer-token-env-var` | Bearer 密钥引用 | 变量名；未设 | HTTP，转换为原生 Authorization 引用 | T-CFG-L-MCP-BEARER |
| CFG-L-MCP-CLIENT-ID | mcp add `--oauth-client-id` | 预注册客户端 ID | string；未设 | HTTP，落入 oauth.clientId | T-CFG-L-MCP-CLIENT-ID |
| CFG-L-MCP-CLIENT-SECRET | mcp add `--oauth-client-secret` | 掩码客户端秘密 | string；未设 | HTTP，落入 oauth.clientSecret，禁止日志回显 | T-CFG-L-MCP-CLIENT-SECRET |
| CFG-L-MCP-CALLBACK-PORT | mcp add `--oauth-callback-port` | OAuth 端口 | integer；未设 | HTTP，1–65535；验证实际回调 | T-CFG-L-MCP-CALLBACK-PORT |
| CFG-L-MCP-CLIENT-NAME | mcp add `--oauth-client-name` | OAuth 客户端名 | string；Pi 缺省 pi | HTTP，落入 oauth.clientName | T-CFG-L-MCP-CLIENT-NAME |
| CFG-L-MCP-REGISTRATION | mcp add `--oauth-client-registration` | 客户端注册方式 | auto/cimd/dcr；auto | HTTP，检查对应模拟服务器 | T-CFG-L-MCP-REGISTRATION |
| CFG-L-MCP-EXPOSURE | mcp add `--exposure` | 暴露等级 | codemode/deferred/direct/hidden；codemode | 落盘并与工具可达性联测 | T-CFG-L-MCP-EXPOSURE |
| CFG-L-MCP-DESCRIPTION | mcp add `--description` | 服务器说明 | string；未设 | 写入配置，在成功连接后验证提示词摘要 | T-CFG-L-MCP-DESCRIPTION |
| CFG-L-MCP-JSON | mcp list `--json` | 结构化连接诊断 | flag；未设 | 保留 JSON 和退出码；会尝试连接所有启用条目 | T-CFG-L-MCP-JSON |
| CFG-L-MCP-TIMEOUT | mcp login `--timeout` | 登录超时秒数 | 正数；300 | 限制整个登录流程，含授权请求；与单工具超时分开 | T-CFG-L-MCP-TIMEOUT |

固定来源：[CLI 参考](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/cli.md)、[CLI 参数解析](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/cli/args.ts)、[提前解析 agentDir](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/cli/agent-dir-arg.ts)、[包命令](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/package-manager-cli.ts)、[认证命令](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/cli/auth-command.ts)、[MCP 命令](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/extensions/mcp/cli.ts)。运行模式与协议另见[功能矩阵](FEATURE_MATRIX.md#features-automation)。

<a name="env-fields"></a>

## 环境变量映射

环境面板显示继承、明确覆写和缺省来源，可对当前运行配置一次性设置。设为 `未设置` 会删除子进程中该键，区别于空串。L 作用于新启动的 Worker/CLI/TUI/该供应商后端，P 作用域仅用于可信配置或授权的少量变量，凭据使用掩码且仅注入需要的目标。进程派生字段为 O，仅显示状态。各变量用 `T-CFG-ENV-完整变量名` 的测试 ID（保留下划线）；源文件明确是模式的条目使用专用 ID。

| 变量 | GUI 控件/作用域 | 类型与可核实的缺省 | 验证和应用 | 测试 |
| --- | --- | --- | --- | --- |
| `PI_CODING_AGENT_DIR` | 启动/配置档目录，L | 路径；`~/.pi/agent` | `--agent-dir` 优先；SDK 显式 agentDir；重建 Worker | T-CFG-ENV-PI_CODING_AGENT_DIR |
| `PI_CODING_AGENT_SESSION_DIR` | 启动/会话目录，L | 路径；无覆写 | `--session-dir` 优先，其后为 settings；验证 cwd 和存储授权，新会话使用 | T-CFG-ENV-PI_CODING_AGENT_SESSION_DIR |
| `PI_PACKAGE_DIR` | 高级/外部 Pi 包目录，L | 路径；自动定位 | 预览实际资源根；隔离于 Hadis 随包文件；新进程 | T-CFG-ENV-PI_PACKAGE_DIR |
| `PI_OFFLINE` | 网络/停止自动联网，L | 文档设为 `1`；缺省未设 | `--offline` 等价入口；分别检查目录刷新、版本检查和允许的显式请求 | T-CFG-ENV-PI_OFFLINE |
| `PI_SKIP_VERSION_CHECK` | 网络/跳过启动版本检查，L | flag；缺省未设 | 不影响模型目录自动刷新；以新进程启动验证 | T-CFG-ENV-PI_SKIP_VERSION_CHECK |
| `PI_SELF_UPDATE_COMMAND` | 高级/外部 Pi 更新命令，L | 字符串；未设 | 按空白拆 argv，替换上游占位符，优先于全局设置；授权后执行 | T-CFG-ENV-PI_SELF_UPDATE_COMMAND |
| `PI_CODEMODE_MAX_WORKERS` | 工具/Codemode 并发 Worker，L | 正数；`2` | 进程级队列容量或限制，压测并验证无效值；重启生效 | T-CFG-ENV-PI_CODEMODE_MAX_WORKERS |
| `PI_CACHE_RETENTION` | 模型/缓存保留策略，L | `long`；具体 API 有不同默认 | 支持的服务商验证请求体，区分缓存保温与保留时长 | T-CFG-ENV-PI_CACHE_RETENTION |
| `PI_SHARE_VIEWER_URL` | 会话/分享查看器，L | URL；上游默认地址 | 高级覆盖，显示实际查看器域与实际上传目的地；启动后使用 | T-CFG-ENV-PI_SHARE_VIEWER_URL |
| `PI_RADIUS_GATEWAY` | 高级/Radius 网关，L | URL；上游默认网关 | 用于上游 Bug 上传等；覆盖需要检查 HTTPS 和数据目的地，使用去敏测试 | T-CFG-ENV-PI_RADIUS_GATEWAY |
| `PI_CLEAR_ON_SHRINK` | 终端/缩小时清行，L | `1`；关闭 | 显式 terminal.clearOnShrink 优先；观察 TUI | T-CFG-ENV-PI_CLEAR_ON_SHRINK |
| `PI_HARDWARE_CURSOR` | 终端/硬件光标，L | `1`；关闭 | 显式 showHardwareCursor 优先；观察 TUI | T-CFG-ENV-PI_HARDWARE_CURSOR |
| `PI_CLIPBOARD_OSC52` | 终端/OSC 52 复制，L | `1`；按远端连接推断 | 用户触发复制后检查目标终端能力；宿主剪贴板策略生效 | T-CFG-ENV-PI_CLIPBOARD_OSC52 |
| `PI_HYPERLINKS` | 终端/OSC 8，L | `1/0/auto`；自动 | 与 settings 能力值验证实际优先级；新终端 | T-CFG-ENV-PI_HYPERLINKS |
| `PI_PROGRAM_STATUS` | 终端/OSC 7501，L | `1/0`；协商 | 验证终端协商；新终端 | T-CFG-ENV-PI_PROGRAM_STATUS |
| `OSC7577_TOKEN` | 终端恢复协商状态，O | 由终端设置；无 | 不入下游环境或日志；验证只在支持的终端报告恢复命令 | T-CFG-ENV-OSC7577_TOKEN |
| `PI_IMAGE_PROTOCOL` | 终端/内联图片协议，L | `kitty/iterm2/none/auto`；自动 | 与终端能力设置和真实 PTY 联测 | T-CFG-ENV-PI_IMAGE_PROTOCOL |
| `PI_TRUE_COLOR` | 终端/24 位颜色，L | `1/0/auto`；自动 | 同时测试选择及环境自动探测 | T-CFG-ENV-PI_TRUE_COLOR |
| `PI_TUI_ESC_TIMEOUT` | 终端/Escape 等待毫秒，L | ms；普通 10，SSH 100 | ESC 与 Alt 键组合无误；新终端 | T-CFG-ENV-PI_TUI_ESC_TIMEOUT |
| `VISUAL` | 外部编辑器首选，L | string；未设时继续查找 | 设置 externalEditor 优先，再 VISUAL 再 EDITOR；经许可启动 | T-CFG-ENV-VISUAL |
| `EDITOR` | 外部编辑器回退，L | string；未设用平台默认 | 显示来源和命令检查；经许可启动 | T-CFG-ENV-EDITOR |
| `HTTP_PROXY` | 网络/HTTP 代理，L | URL；未设 | Pi 管理的请求使用；全局 httpProxy 仅填入未设置的该环境键，掩码凭据 | T-CFG-ENV-HTTP_PROXY |
| `HTTPS_PROXY` | 网络/HTTPS 代理，L | URL；未设 | 全局 httpProxy 仅填入未设置的该环境键；解析、测试目标，日志去敏 | T-CFG-ENV-HTTPS_PROXY |
| `AI_AGENT` | 自检/进程标记，O | CLI/RPC 子进程为 `pi` | SDK 不自动设置；核对子进程继承 | T-CFG-ENV-AI_AGENT |
| `PI_CODING_AGENT` | 自检/进程标记，O | CLI/RPC 子进程为 `true` | SDK 不自动设置；用标记验证启动入口 | T-CFG-ENV-PI_CODING_AGENT |
| `PI_SESSION_ID` | 工具/会话元数据，O | 当前会话标识 | LLM Bash/Powershell 启动时注入；`!`/`!!` 不注入该组 | T-CFG-ENV-PI_SESSION_ID |
| `PI_SESSION_FILE` | 工具/会话文件，O | 绝对路径；临时会话未设 | 同上；权限与临时状态验证 | T-CFG-ENV-PI_SESSION_FILE |
| `PI_PROVIDER` | 工具/当前供应商，O | 当前选择 | 每次命令根据当前值注入，不用响应路由的物理模型替代 | T-CFG-ENV-PI_PROVIDER |
| `PI_MODEL` | 工具/当前模型，O | 当前选择 | 切换模型后确认新值 | T-CFG-ENV-PI_MODEL |
| `PI_REASONING_LEVEL` | 工具/当前有效推理等级，O | 7 个等级，依模型 | 跨模型验证注入 | T-CFG-ENV-PI_REASONING_LEVEL |
| `PI_BASH_COMMAND` | Windows 兼容诊断，O | 内部命令载荷 | Git Bash 等 Bash 命令传输使用环境，严禁显示命令秘密；三平台测试运输与重放边界 | T-CFG-ENV-PI_BASH_COMMAND |
| `PI_OAUTH_CALLBACK_HOST` | 高级/兼容 OAuth 回调主机，L | string；127.0.0.1（适用 Provider） | 源码补充项，独立模式只允许安全 loopback 流程；在初始化前设置并验证相应 Provider | T-CFG-ENV-PI_OAUTH_CALLBACK_HOST |
| `LLAMA_BASE_URL` | 模型/llama.cpp Router URL，L | URL；http://127.0.0.1:9931 | 与交互登录的来源分别测试；新运行 | T-CFG-ENV-LLAMA_BASE_URL |
| `LLAMA_API_KEY` | 模型/llama.cpp 密钥，L | secret string；可选 | 掩码、只注入 Router | T-CFG-ENV-LLAMA_API_KEY |
| `HF_TOKEN_PATH` | 模型/Hugging Face token 路径，L | 路径；未设 | 仅经授权探测；与 HF_TOKEN、HF_HOME 先后比较 | T-CFG-ENV-HF_TOKEN_PATH |
| `HF_HOME` | 模型/Hugging Face Home，L | 路径；自动解析 | 探测其 token 文件；新进程 | T-CFG-ENV-HF_HOME |
| `XDG_CACHE_HOME` | 模型/Hugging Face 缓存文件路径来源，L | 路径；未设时查默认位置 | 按固定 llama.cpp 扩展发现路径 | T-CFG-ENV-XDG_CACHE_HOME |
| `ANTHROPIC_FEDERATION_RULE_ID` | 模型/Anthropic 联合身份，L | string；未设 | 与组织和身份文件组成前提；缺显式凭据时路径检查 | T-CFG-ENV-ANTHROPIC_FEDERATION_RULE_ID |
| `ANTHROPIC_ORGANIZATION_ID` | 模型/Anthropic 组织，L | string；未设 | 联合身份路径；显示来源 | T-CFG-ENV-ANTHROPIC_ORGANIZATION_ID |
| `ANTHROPIC_IDENTITY_TOKEN_FILE` | 模型/Anthropic token 文件，L | 私密路径；未设 | 仅授权后读取；测试刷新时重读、错误去敏 | T-CFG-ENV-ANTHROPIC_IDENTITY_TOKEN_FILE |
| `ANTHROPIC_SERVICE_ACCOUNT_ID` | 模型/Anthropic 服务账户，L | string；未设 | 按认证流程传递 | T-CFG-ENV-ANTHROPIC_SERVICE_ACCOUNT_ID |
| `ANTHROPIC_WORKSPACE_ID` | 模型/Anthropic 工作区，L | string；未设 | 只传 Anthropic 认证流程 | T-CFG-ENV-ANTHROPIC_WORKSPACE_ID |
| `AZURE_OPENAI_BASE_URL` | 模型/Azure Base URL，L | URL；未设 | 使用原生地址归一化及优先级 | T-CFG-ENV-AZURE_OPENAI_BASE_URL |
| `AZURE_OPENAI_RESOURCE_NAME` | 模型/Azure 资源名，L | string；未设 | 与 BASE_URL/自定义模型 URL 按原生解析 | T-CFG-ENV-AZURE_OPENAI_RESOURCE_NAME |
| `AZURE_OPENAI_DEPLOYMENT_NAME_MAP` | 模型/Azure 部署映射，L | 逗号分隔映射；无 | 验证 ID/部署名按上游配对，不改模型 ID | T-CFG-ENV-AZURE_OPENAI_DEPLOYMENT_NAME_MAP |
| `AZURE_OPENAI_API_VERSION` | 模型/Azure API 版本，L | string；`v1`（OpenAI 模型） | 验证实际选路与请求结构 | T-CFG-ENV-AZURE_OPENAI_API_VERSION |
| `AWS_PROFILE` | 模型/Bedrock AWS 档案，L | string；SDK 决定 | 仅在 AWS 凭据流程验证，机器可读秘密不传 UI | T-CFG-ENV-AWS_PROFILE |
| `AWS_REGION` | 模型/Bedrock 区域，L | string；由配置提供 | 测试凭据与区域选择 | T-CFG-ENV-AWS_REGION |
| `AWS_DEFAULT_REGION` | 模型/Bedrock 区域备选，L | string；由配置提供 | 测试 AWS_REGION 与此值的优先 | T-CFG-ENV-AWS_DEFAULT_REGION |
| `AWS_CONTAINER_CREDENTIALS_*` | 模型/Bedrock 云主机身份，L | AWS 标准系列；由宿主设置 | 按 AWS SDK 的 ambient credentials 验证，仅允许有意传到受控 Provider | T-CFG-ENV-AWS-CONTAINER-FAMILY |
| `AWS_WEB_IDENTITY_TOKEN_FILE` | 模型/Bedrock Web identity，L | 私密路径；未设 | 只在已授权 AWS SDK 使用，验证错误去敏 | T-CFG-ENV-AWS_WEB_IDENTITY_TOKEN_FILE |
| `CLOUDFLARE_ACCOUNT_ID` | 模型/Cloudflare 账户，L 或认证 env | string；未设 | 对 Provider 专用认证，存储 env 优先 | T-CFG-ENV-CLOUDFLARE_ACCOUNT_ID |
| `CLOUDFLARE_GATEWAY_ID` | 模型/Cloudflare 网关，L 或认证 env | string；未设 | 仅 AI Gateway 需要；检查三元配置就绪性 | T-CFG-ENV-CLOUDFLARE_GATEWAY_ID |
| `GOOGLE_CLOUD_PROJECT` | 模型/Vertex 项目，L | string；未设 | 支持 ADC 或相关认证模式，错误可诊断 | T-CFG-ENV-GOOGLE_CLOUD_PROJECT |
| `GCLOUD_PROJECT` | 模型/Vertex 项目兼容别名，L | string；未设 | 测试与 GOOGLE_CLOUD_PROJECT 的选择 | T-CFG-ENV-GCLOUD_PROJECT |
| `GOOGLE_CLOUD_LOCATION` | 模型/Vertex 位置，L | string；未设 | 配合项目与有效凭据测试 | T-CFG-ENV-GOOGLE_CLOUD_LOCATION |
| `GOOGLE_APPLICATION_CREDENTIALS` | 模型/Vertex 服务账户文件，L | 私密路径；未设 | 只供授权 SDK 路径，避免出现在日志 | T-CFG-ENV-GOOGLE_APPLICATION_CREDENTIALS |

<a name="provider-env"></a>
### Provider 令牌逐项映射

每行均为 L/Provider 后端范围，类型为掩码字符串，缺省无该环境覆写。控件为“模型 → 对应 Provider → 环境凭据引用”。按精确变量名与官方类型选择，验证缺失、有效/无效凭据及同一工作区不向非相关进程传播。CLI 和相关 Provider 的环境需在启动前准备；查看只返回状态，auth store 或 Provider 专用 env 的解析按官方规则。

| 变量 | Provider / 用途 | 测试 |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Anthropic | T-CFG-ENV-ANTHROPIC_API_KEY |
| `ANT_LING_API_KEY` | Ant Ling | T-CFG-ENV-ANT_LING_API_KEY |
| `OPENAI_API_KEY` | OpenAI | T-CFG-ENV-OPENAI_API_KEY |
| `DEEPSEEK_API_KEY` | DeepSeek | T-CFG-ENV-DEEPSEEK_API_KEY |
| `NVIDIA_API_KEY` | NVIDIA NIM | T-CFG-ENV-NVIDIA_API_KEY |
| `GEMINI_API_KEY` | Google Gemini | T-CFG-ENV-GEMINI_API_KEY |
| `COPILOT_GITHUB_TOKEN` | GitHub Copilot | T-CFG-ENV-COPILOT_GITHUB_TOKEN |
| `MISTRAL_API_KEY` | Mistral | T-CFG-ENV-MISTRAL_API_KEY |
| `GROQ_API_KEY` | Groq | T-CFG-ENV-GROQ_API_KEY |
| `CEREBRAS_API_KEY` | Cerebras | T-CFG-ENV-CEREBRAS_API_KEY |
| `XAI_API_KEY` | xAI | T-CFG-ENV-XAI_API_KEY |
| `OPENROUTER_API_KEY` | OpenRouter | T-CFG-ENV-OPENROUTER_API_KEY |
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway | T-CFG-ENV-AI_GATEWAY_API_KEY |
| `ZAI_API_KEY` | ZAI Coding Plan (Global) | T-CFG-ENV-ZAI_API_KEY |
| `ZAI_CODING_CN_API_KEY` | ZAI Coding Plan (China) | T-CFG-ENV-ZAI_CODING_CN_API_KEY |
| `OPENCODE_API_KEY` | OpenCode Zen and Go | T-CFG-ENV-OPENCODE_API_KEY |
| `RADIUS_API_KEY` | Radius | T-CFG-ENV-RADIUS_API_KEY |
| `TYPESAFE_API_KEY` | TypeSafe (decision models) | T-CFG-ENV-TYPESAFE_API_KEY |
| `HF_TOKEN` | Hugging Face | T-CFG-ENV-HF_TOKEN |
| `FIREWORKS_API_KEY` | Fireworks | T-CFG-ENV-FIREWORKS_API_KEY |
| `TOGETHER_API_KEY` | Together AI | T-CFG-ENV-TOGETHER_API_KEY |
| `BASETEN_API_KEY` | Baseten | T-CFG-ENV-BASETEN_API_KEY |
| `KIMI_API_KEY` | Kimi For Coding | T-CFG-ENV-KIMI_API_KEY |
| `META_API_KEY` | Meta | T-CFG-ENV-META_API_KEY |
| `MINIMAX_API_KEY` | MiniMax | T-CFG-ENV-MINIMAX_API_KEY |
| `MINIMAX_CN_API_KEY` | MiniMax (China) | T-CFG-ENV-MINIMAX_CN_API_KEY |
| `MOONSHOT_API_KEY` | Moonshot AI (Global and China) | T-CFG-ENV-MOONSHOT_API_KEY |
| `QWEN_TOKEN_PLAN_TEAM_API_KEY` | Qwen Token Plan Team | T-CFG-ENV-QWEN_TOKEN_PLAN_TEAM_API_KEY |
| `QWEN_TOKEN_PLAN_TEAM_CN_API_KEY` | Qwen Token Plan Team (China) | T-CFG-ENV-QWEN_TOKEN_PLAN_TEAM_CN_API_KEY |
| `QWEN_TOKEN_PLAN_INDIVIDUAL_API_KEY` | Qwen Token Plan Individual | T-CFG-ENV-QWEN_TOKEN_PLAN_INDIVIDUAL_API_KEY |
| `QWEN_TOKEN_PLAN_INDIVIDUAL_CN_API_KEY` | Qwen Token Plan Individual (China) | T-CFG-ENV-QWEN_TOKEN_PLAN_INDIVIDUAL_CN_API_KEY |
| `XIAOMI_API_KEY` | Xiaomi MiMo | T-CFG-ENV-XIAOMI_API_KEY |
| `XIAOMI_TOKEN_PLAN_CN_API_KEY` | Xiaomi MiMo Token Plan (China) | T-CFG-ENV-XIAOMI_TOKEN_PLAN_CN_API_KEY |
| `XIAOMI_TOKEN_PLAN_AMS_API_KEY` | Xiaomi MiMo Token Plan (Amsterdam) | T-CFG-ENV-XIAOMI_TOKEN_PLAN_AMS_API_KEY |
| `XIAOMI_TOKEN_PLAN_SGP_API_KEY` | Xiaomi MiMo Token Plan (Singapore) | T-CFG-ENV-XIAOMI_TOKEN_PLAN_SGP_API_KEY |
| `ANTHROPIC_OAUTH_TOKEN` | Anthropic API 凭据 | T-CFG-ENV-ANTHROPIC_OAUTH_TOKEN |
| `ANTHROPIC_AUTH_TOKEN` | Anthropic Bearer | T-CFG-ENV-ANTHROPIC_AUTH_TOKEN |
| `AZURE_OPENAI_API_KEY` | Azure OpenAI | T-CFG-ENV-AZURE_OPENAI_API_KEY |
| `AWS_ACCESS_KEY_ID` | AWS IAM | T-CFG-ENV-AWS_ACCESS_KEY_ID |
| `AWS_SECRET_ACCESS_KEY` | AWS IAM | T-CFG-ENV-AWS_SECRET_ACCESS_KEY |
| `AWS_SESSION_TOKEN` | AWS 临时凭据 | T-CFG-ENV-AWS_SESSION_TOKEN |
| `AWS_BEARER_TOKEN_BEDROCK` | Bedrock Bearer | T-CFG-ENV-AWS_BEARER_TOKEN_BEDROCK |
| `CLOUDFLARE_API_KEY` | Cloudflare AI Gateway 或 Workers AI | T-CFG-ENV-CLOUDFLARE_API_KEY |
| `GOOGLE_CLOUD_API_KEY` | Google Vertex AI | T-CFG-ENV-GOOGLE_CLOUD_API_KEY |

### 运行时检测与诊断

`TERM`、`COLORTERM`、`TERM_PROGRAM`、`SSH_CONNECTION`、`SSH_CLIENT`、`SSH_TTY`、`TMUX`、`STY`、`ZELLIJ`、`WT_SESSION` 等终端探测变量由宿主继承，在环境高级编辑器可以查看来源；为已有 Pi 包与扩展提供受控的任意键编辑，禁止覆盖保留的会话标记、回调/剪贴板凭据或秘密白名单。测试 `T-CFG-ENV-TERMINAL-DETECTION` 和 `T-CFG-ENV-CUSTOM`。上游内部调试、实验性开关、安装器专用变量（如 `PI_TUI_DEBUG`、`PI_TUI_WRITE_LOG`、`PI_TUI_DEBUG_REDRAW`、`PI_TIMING`、`PI_STARTUP_BENCHMARK`、`PI_EXPERIMENTAL`、`PI_INSTALLER_API_BASE`、`PI_MANAGED_INSTALL_ROOT`）仅在高级兼容/开发诊断中按受控授权运行，标记为非公开稳定配置；检测清单单独记录来源。可执行生产包不在用户项目环境中继承这些特权选项。

固定来源：[环境参考](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/environment-variables.md)、[Provider 认证](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/providers.md)、[本地 llama.cpp](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/llama-cpp.md)、[Shell 环境实现](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/utils/shell.ts)、[OAuth 回调实现示例](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/ai/src/auth/oauth/openai-chatgpt.ts)。
