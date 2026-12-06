# Hadis 功能矩阵

> 开发与验收清单，所有 Hadis 实现及产品测试状态均为**待实现／待验证**。上游基线为 Pi Coding Agent `v1.8.0`，commit `867444aa64f64a5dd69efe74a620530fa5fd37ea`。

本矩阵服务于“开发 Pi Agent 的完整图形化工作台”。对应[需求与流程](PRD.md#requirements)、[架构与接口](ARCHITECTURE.md#ipc-contract)、[配置及测试映射](CONFIG_MAPPING.md)。矩阵的覆盖等级是稳定版目标。发行验收须留下按行可检索的通过证据。

| 等级 | 操作路径 | 判定 |
| --- | --- | --- |
| G | Hadis 原生 GUI | 有控件、动作和完整的正常/异常状态，通过 SDK 或官方 CLI 实际执行 |
| A | Hadis 高级图形化入口 | 内置 JSON、Markdown、TypeScript 编辑器、配置表单或结构化启动器；可验证实际应用 |
| T | 原生 Pi TUI 兼容 | 从应用可发现并启动固定版本的真实 TUI，拥有正确上下文、会话单写交接和权限边界 |
| X | 官方对接契约 | 原版 SDK 或本地 CLI/stdio RPC/JSONL 可达，交付验证覆盖官方契约 |
| L | 上游能力边界 | 说明锁版上游不可用或仅部分可用的能力，测试限制提示及允许的后备路径 |
| P0 / P1 / P2 | 基础纵切 / 稳定版兼容 / 后续增强 | P0、P1 需通过；复合等级的各承诺路径都要测试；安全前置失败要给出明确状态 |

行中 `T-FT-*` 是 Hadis 测试 ID。每条用例要记录锁版、执行环境、动作输入和权限、结果及恢复。CLI 顶层参数、子命令参数、环境变量、主题角色与 TUI 快捷键各值的实际读写另见[逐字段配置测试](CONFIG_MAPPING.md#scope-application)。

## 导航

[交互与 Agent 循环](#features-dialogue) · [模型、认证和服务目录](#features-models) · [原生会话、上下文及数据兼容](#features-session) · [工具、Shell 与终端运行能力](#features-tools) · [设置、安全兼容和配置文件](#features-config) · [指令、Skills、Prompt、主题、Packages](#features-resources) · [扩展运行及公开 API 能力](#features-extensions) · [扩展 UI 逐接口验收](#features-ext-ui) · [原生 MCP](#features-mcp) · [Codemode、工具发现与非对话模型调用](#features-codemode) · [Slash 命令逐项](#features-slash) · [CLI 子命令、执行模式及官方 SDK](#features-automation) · [RPC 命令逐项](#features-rpc) · [JSON/RPC 事件与消息契约](#features-events) · [Hadis 自有增强与稳定版约束](#features-hadis)

<a name="features-dialogue"></a>

## 交互与 Agent 循环

固定来源为 [usage](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/usage.md) · [how-pi-works](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/how-pi-works.md) · [sdk](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/sdk.md) · [message-types](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/message-types.md)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-CHAT-PROMPT | 正常对话与启动提示 | [REQ-CHAT-01](PRD.md#req-chat-01) | G+X | P0 | 编辑器交给 Pi `prompt`，支持多轮和启动可选初始提示 | 两轮消息顺序及工具往返与 Pi 一致；取消后发送新草稿 | T-FT-CHAT-PROMPT |
| FT-CHAT-STREAM | 流式文本、推理、代码和工具输出 | [REQ-CHAT-01](PRD.md#req-chat-01) | G | P0 | `subscribe` 消费段增量，`message_end` 校准最终消息；安全 Markdown 和代码复制 | 流中有 text/thinking/toolcall；重连无重复，最终文本及内容块和 SDK 相等 | T-FT-CHAT-STREAM |
| FT-CHAT-FILE | 引用文件、路径补全、CLI `@path` | [REQ-CHAT-01](PRD.md#req-chat-01) | G+X | P0 | 拖入/选择/补全，预检附件；CLI 保持官方文件解析 | 从工作区含空格路径读内容；缺失/越界/过大拒绝并保留草稿；RPC 入口拒绝 argv `@file` | T-FT-CHAT-FILE |
| FT-CHAT-IMAGE | 图片拖入、粘贴、缩放、阻止发送 | [REQ-CHAT-01](PRD.md#req-chat-01) | G | P0 | 用用户选择和模型输入校验连接 Pi ImageContent，沿用 Pi 缩放和模型限制 | 文本型模型和 blockImages 状态提示拒绝；支持图片的模型获得正确编码 | T-FT-CHAT-IMAGE |
| FT-CHAT-STEER | Steering | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P0 | 显式 `steer()` 或带 streamingBehavior 的 prompt；显示待投递队列 | 当前回合与工具完成后投递；测试扩展已处理及 all/one-at-a-time | T-FT-CHAT-STEER |
| FT-CHAT-FOLLOW | Follow-up | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P0 | 显式 `followUp()` 及队列订阅；队列按原顺序恢复到编辑器 | 现有工作结束才执行后续；取消/清队列可恢复文本 | T-FT-CHAT-FOLLOW |
| FT-CHAT-ABORT | 取消与运行态 | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P0 | `abort()/waitForIdle()`；跟踪 settled 与单回合结束 | 流式、工具、重试、压缩分别可停止；迟到事件归属正确 | T-FT-CHAT-ABORT |
| FT-CHAT-RETRY | Agent 重试、服务商重试与恢复 | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P0 | 分开展示 Agent 层和 Provider 层配置、重试、超时和状态 | 429/临时异常/最终错误按 Pi 次数处理；停止期间不继续重放 | T-FT-CHAT-RETRY |
| FT-CHAT-COMMAND | 扩展命令、模板、Skill 补全和分流 | [REQ-CHAT-03](PRD.md#req-chat-03) | G | P1 | 固定命令表加动态来源，执行交给 Pi，GUI 区分只在 TUI 可用的命令 | 禁用/冲突、参数提示、不同来源和未找到状态；不会将已有命令发模型 | T-FT-CHAT-COMMAND |
| FT-CHAT-REPLAY | 切换分支并重发/修改用户消息 | [REQ-CHAT-03](PRD.md#req-chat-03) | G | P1 | 采用 `navigateTree` 与原生草稿回填语义；提交创建同树新分支 | 保留旧 leaf 和内容；从助手节点继续时不误回填用户输入 | T-FT-CHAT-REPLAY |
| FT-CHAT-DISPLAY | 推理折叠、工具展开、Markdown/Mermaid | [REQ-CHAT-01](PRD.md#req-chat-01) | G+T | P1 | 投影官方内容块；设置按目标 Renderer/TUI 分开，Mermaid 用相应时机`off/final/streaming` | 对照推理折叠与模型等级独立；多渲染方式下终态和文本可读 | T-FT-CHAT-DISPLAY |
| FT-CHAT-HISTORY | 编辑器输入历史、外部编辑器、快捷键 | [REQ-CHAT-03](PRD.md#req-chat-03) | G+T | P1 | 应用级编辑器/外部编辑动作，Pi TUI 重用原有 keybindings；焦点不同设置域分开 | 草稿恢复、多行、终端冲突及编辑器退出无数据丢失 | T-FT-CHAT-HISTORY |

<a name="features-models"></a>

## 模型、认证和服务目录

模型目录中的决策/图像类型、虚拟模型与动态流式 Provider 由 Pi 运行目录和扩展 API 提供，具体 JSON 文件可设置的字段遵循 [models.json 逐项映射](CONFIG_MAPPING.md#models-fields)。

固定来源为 [models](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/models.md) · [models-configuration](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/models-configuration.md) · [providers](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/providers.md) · [subscriptions](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/subscriptions.md) · [virtual-models](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/virtual-models.md) · [llama-cpp](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/llama-cpp.md) · [custom-provider](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/custom-provider.md)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-MODEL-CATALOG | Pi 模型清单、可用性和动态 Provider | [REQ-MOD-01](PRD.md#req-mod-01) | G+X | P0 | 通过 ModelRuntime 列举，标注内建、扩展、自定义、虚拟和资格来源 | 空目录、未认证、目录刷新、扩展注册和跨档过滤均可见 | T-FT-MODEL-CATALOG |
| FT-MODEL-SELECT | 模型切换、默认与轮换 | [REQ-MOD-01](PRD.md#req-mod-01) | G | P0 | 使用 SDK model/scoped/persist选项，区分当前选择与默认设置 | 切换记录入本分支，改变启动默认用新会话验证；不可用模型提示回退 | T-FT-MODEL-SELECT |
| FT-MODEL-THINKING | 推理等级、模型覆写、预算 | [REQ-MOD-02](PRD.md#req-mod-02) | G+A | P1 | 模型 UI 从可用等级生成；保存 `settings.json` 和模型等级 map | 同一模型不同配置由请求数据证实；不支持的等级有解释 | T-FT-MODEL-THINKING |
| FT-MODEL-KEY | API key、过程键与凭据来源 | [REQ-MOD-01](PRD.md#req-mod-01) | G | P0 | CredentialStore、ModelRuntime 和原生环境解析；UI 仅看状态 | 按官方优先级选择文件、运行期、环境或模型覆写；错误去敏 | T-FT-MODEL-KEY |
| FT-MODEL-OAUTH | Provider OAuth、设备码、浏览器/回调/粘贴 | [REQ-MOD-01](PRD.md#req-mod-01) | G+T | P0 | 使用官方认证互动和凭据存储；某流程依赖终端时可切到 TUI | 成功/失败/取消/超时/过期刷新/退出；没有凭据回显或擅自清除环境 | T-FT-MODEL-OAUTH |
| FT-MODEL-SUB | 订阅、区域和 ambient 云凭据 | [REQ-MOD-02](PRD.md#req-mod-02) | G+A | P1 | 以 Providers 与订阅文档动态呈现 OAuth、API/环境、Bedrock/Vertex 认证模式 | 模拟每个认证族，并在有权限环境抽测；状态对应 provider 及 region | T-FT-MODEL-SUB |
| FT-MODEL-CONFIG | 自定义端点、增补模型、兼容性和覆盖 | [REQ-MOD-02](PRD.md#req-mod-02) | G+A | P1 | 固定 schema 表单，复杂 compat/动态参数切换高级表单 | 新增/替换/覆盖三条路径写回，CLI 请求体及错误与 fixture 一致 | T-FT-MODEL-CONFIG |
| FT-MODEL-REFRESH | 模型刷新与缓存，个性化模型目录 | [REQ-MOD-02](PRD.md#req-mod-02) | G+X | P1 | ModelRuntime 原版刷新及 `pi update --models`，显示离线缓存；OpenRouter 过滤依认证与上游行为 | 模拟刷新、目录无法访问、离线恢复和切换 token，不泄漏目录凭据 | T-FT-MODEL-REFRESH |
| FT-MODEL-LOCAL | 兼容本地模型、llama.cpp Router | [REQ-MOD-02](PRD.md#req-mod-02) | G+A | P1 | 模型页配置本地端点，兼容 `builtin:llama.cpp` 加载/发现；管理动作见 Slash | 显示缓存与 --models-dir 的未加载模型、自动/手动加载及失败原因 | T-FT-MODEL-LOCAL |
| FT-MODEL-ROUTE | 虚拟模型、自定义路由和分支状态 | [REQ-MOD-02](PRD.md#req-mod-02) | A+G | P1 | 扩展代码及 fixture 打开编辑；原生选择、展示 `model_change` 和实际回答模型 | 验证 user/continuation/retry/direct、取消和分支恢复时路由状态 | T-FT-MODEL-ROUTE |
| FT-MODEL-DECISION | 决策模型目录和分类能力 | [REQ-MOD-02](PRD.md#req-mod-02) | G+A | P1 | 展示 SDK 能力，不把 classify 当聊天；测试 Codemode/扩展调用 | 以合成的文本/图片许可和输出 schema 验证，分类与普通对话模型区分 | T-FT-MODEL-DECISION |
| FT-MODEL-IMAGE | 图像模型与 1.8.0 OpenRouter 迁移 | [REQ-MOD-02](PRD.md#req-mod-02) | G+A | P1 | 在能力选择/脚本入口绑定实际图像模型；辅助迁移已确认旧 API 条目 | Chat Completions 与 POST /images 分别验证，旧缓存由 Pi 迁移，用户文件经预览才转换 | T-FT-MODEL-IMAGE |
| FT-MODEL-INPUT | 输入限制、图片预处理及单价 | [REQ-MOD-02](PRD.md#req-mod-02) | G+A | P1 | 展示模型 inputLimits、context/max token、缓存成本与分层价格 | 预处理规则与 Pi 一致，成本依据实际或估算标记；无图像支持时正确处理 | T-FT-MODEL-INPUT |

<a name="features-session"></a>

## 原生会话、上下文及数据兼容

固定来源为 [sessions](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/sessions.md) · [session-format](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/session-format.md) · [compaction](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/compaction.md) · [message-types](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/message-types.md)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-SES-JSONL | 持久化树、v1/v2→v3、active leaf | [REQ-SES-01](PRD.md#req-ses-01) | G+X | P0 | SessionManager 为权威，SQLite 索引可重建；保留非当前分支和自定义记录 | CLI→GUI→CLI 双向可继续，分支、parentId、cwd、JSONL 格式不丢 | T-FT-SES-JSONL |
| FT-SES-SELECTOR | 选择会话、跨目录、标题排序和删除 | [REQ-SES-01](PRD.md#req-ses-01) | G+T | P0 | 会话列表支持按路径、时间、名称过滤，使用上游可操作入口 | 验证只读、目录不存在、大小写冲突、删除确认与结果 | T-FT-SES-SELECTOR |
| FT-SES-EPHEMERAL | 有/无持久化、位置及固定 ID | [REQ-SES-01](PRD.md#req-ses-01) | G+X | P1 | SDK inMemory 与显式 SessionManager；启动目录按上游层次应用 | 退出后临时会话不可恢复，固定 ID、同名、自定义位置及异 cwd 均通过 | T-FT-SES-EPHEMERAL |
| FT-SES-LINKED | 派生/克隆关系与父会话标记 | [REQ-SES-02](PRD.md#req-ses-02) | G | P1 | runtime fork/clone 的 position 语义和 parentSession 按上游处理 | fork 在选中用户消息前，用其文本回填；clone 从当前 leaf 复制活动分支 | T-FT-SES-LINKED |
| FT-SES-FORMAT | 系统消息增量、自定义条目和版本兼容 | [REQ-SES-02](PRD.md#req-ses-02) | G+X | P1 | 以 SessionManager entries 保留所有消息和条目，UI 未知条目可安全检查 | 对 system sections、toolsAdded/toolsRemoved、context_edit、usage 和扩展负载做 round trip | T-FT-SES-FORMAT |
| FT-SES-IO | 会话导入/HTML 导出/JSONL 导出 | [REQ-SES-02](PRD.md#req-ses-02) | G+X | P1 | 用 Runtime.importFromJsonl 和 SDK 导出路径；文件类型、目标及冲突显式校验 | 保留会话 ID、cwd、分支；缺失 cwd 诊断，导入和 HTML 不执行活跃扩展 HTML | T-FT-SES-IO |
| FT-CTX-STATUS | Token、费用、缓存、上下文使用 | [REQ-CTX-01](PRD.md#req-ctx-01) | G | P1 | 观察 provider usage、session stats、后续 extension usage，标记估算与实时值 | 有、无 usage 和缓存缺失/保温/命中和路由情况均可回溯 | T-FT-CTX-STATUS |
| FT-CTX-SYSTEM | 有效系统提示词、来源、上下文角色 | [REQ-CTX-01](PRD.md#req-ctx-01) | G+A | P1 | Tools/skills/instructions 与 `session.systemPrompt` 原生值供只读预览，编辑资源文件 | 验证来源层级、动态扩展注入、no-context-files、影响下一次请求 | T-FT-CTX-SYSTEM |
| FT-CTX-COMPACT | 自动/手动 compaction、溢出及重试 | [REQ-CTX-01](PRD.md#req-ctx-01) | G+X | P1 | SDK 自动压缩、`compact(instructions)` 与事件；每模型设置按 Pi 合并 | 阈值、手工、模型尺寸恢复、重试取消、失败及旧条目完整；禁自动不禁手工 | T-FT-CTX-COMPACT |
| FT-CTX-BRANCH | 分支摘要、标签、段折叠、过滤 | [REQ-CTX-01](PRD.md#req-ctx-01) | G+T | P1 | Tree UI 提供摘要选项、标签和原版过滤；Pi 生成可选摘要 | 跨叶移动、标签与摘要有可复现持久化记录，取消不改变分支 | T-FT-CTX-BRANCH |

<a name="features-tools"></a>

## 工具、Shell 与终端运行能力

默认工具四项为 read、bash、edit、write。PowerShell、grep、find、ls 按原生选择启用。Codemode 与 tool_search 由内建扩展注册，按工具选择和 MCP 状态启用。

固定来源为 [cli](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/cli.md) · [usage](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/usage.md) · [shell-aliases](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/shell-aliases.md) · [windows](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/windows.md) · [terminal-setup](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/terminal-setup.md)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-TOOL-READ | `read` | [REQ-TOOL-01](PRD.md#req-tool-01) | G+X | P0 | 用 Pi 原生 read，呈现输出、图片和截断信息 | 文本、图片、缺失路径与工作区权限分别验证 | T-FT-TOOL-READ |
| FT-TOOL-WRITE | `write` | [REQ-TOOL-01](PRD.md#req-tool-01) | G+X | P0 | 用 Pi 原生 write、路径策略和编辑器 diff | 创建/覆盖、写失败及拒绝均留检查与审计，未批准的文件未写入 | T-FT-TOOL-WRITE |
| FT-TOOL-EDIT | `edit` | [REQ-TOOL-01](PRD.md#req-tool-01) | G+X | P0 | 调用 Pi 精准替换，实现调用细节和前后差异查看 | 唯一/不匹配/歧义片段和冲突，按固定版本结果反映 | T-FT-TOOL-EDIT |
| FT-TOOL-BASH | `bash` | [REQ-TOOL-01](PRD.md#req-tool-01) | G+X | P0 | 有权限原生 Shell 工具管线；Windows 传输按固定版 | 含退出码和截断/取消；平台 Bash 选择以及工具 session 环境正确 | T-FT-TOOL-BASH |
| FT-TOOL-POWERSHELL | `powershell` | [REQ-TOOL-01](PRD.md#req-tool-01) | G+X | P1 | Windows 支持的原生 PowerShell 调用；平台能力提示 | pwsh/Windows PowerShell 选择、退出码、转义和缺失 Shell | T-FT-TOOL-POWERSHELL |
| FT-TOOL-GREP | `grep` | [REQ-TOOL-01](PRD.md#req-tool-01) | G+X | P1 | 原生文本搜索工具、查看有效输出及错误 | 搜索匹配、忽略规则或截断、不可用依赖状态 | T-FT-TOOL-GREP |
| FT-TOOL-FIND | `find` | [REQ-TOOL-01](PRD.md#req-tool-01) | G+X | P1 | 原生 glob 查询工具 | 组合匹配、数量限制、跨平台路径，拒绝超范围执行 | T-FT-TOOL-FIND |
| FT-TOOL-LS | `ls` | [REQ-TOOL-01](PRD.md#req-tool-01) | G+X | P1 | 原生路径列表工具 | 目录可读、无权、空目录和截断分别验证 | T-FT-TOOL-LS |
| FT-TOOL-SETS | 工具列表、Schema、启动选集与可达性 | [REQ-TOOL-01](PRD.md#req-tool-01) | G+A | P1 | 展示 `getAllTools/getActiveToolNames/getCallableToolNames/getToolDefinition`；设置/CLI/会话覆盖分开 | allowlist、修饰、reload 与 MCP 替换；能观察只对 Codemode 可达的工具 | T-FT-TOOL-SETS |
| FT-TOOL-SEARCH | `tool_search` | [REQ-CODE-01](PRD.md#req-code-01) | G+X | P1 | 显式加载/启用内建或按上游替代，展示搜索结果与 branch loadout | BM25 发现后工具声明入下一轮与分支，禁用/hidden 有明确状态 | T-FT-TOOL-SEARCH |
| FT-TOOL-USER-BASH | 用户输入 `!` / `!!` | [REQ-TERM-01](PRD.md#req-term-01) | G+T | P1 | 按 Pi user_bash 拦截和执行流程，使用本地许可 | 分别验证输出进入上下文或仅展示，取消、日志和 Shell 权限 | T-FT-TOOL-USER-BASH |
| FT-TOOL-TUI-HANDOFF | 固定版本 Pi TUI 最小入口及单会话交接 | [REQ-TERM-02](PRD.md#req-term-02) | G+T | P0 | 独立 PTY 启动锁版 CLI，复用当前允许的 cwd、agentDir、sessionDir 与文件；原生登录的回退流程复用这个入口 | GUI 停写后 TUI 才能写，相同文件完成退出回读；凭据不可用及终端异常退出时可检查和恢复 | T-FT-TOOL-TUI-HANDOFF |
| FT-TOOL-TERMINAL | 普通与全屏 TUI 能力 | [REQ-TERM-01](PRD.md#req-term-01) | G+T | P1 | PTY 底层保留原版滚动/搜索/鼠标/链接/图片/剪贴板；终端设置给出适用性 | 从 GUI 打开 TUI 验证 regular/fullscreen、尺寸、平台协议和退出回执 | T-FT-TOOL-TERMINAL |
| FT-TOOL-TERM-RESUME | 终端恢复、状态及挂起 | [REQ-TERM-01](PRD.md#req-term-01) | T+L | P1 | 透传固定 TUI 支持的 OSC 7501/7577、键盘/IME、退出输出，按 PTY 支持显示 | 支持时观测状态和恢复命令，未协商、Windows 无 Unix job control 路径可解释 | T-FT-TOOL-TERM-RESUME |

<a name="features-config"></a>

## 设置、安全兼容和配置文件

保护范围见[信任与权限](ARCHITECTURE.md#security-boundaries)，字段范围与逐项测试见[配置矩阵](CONFIG_MAPPING.md#scope-application)。

固定来源为 [configuration](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/configuration.md) · [settings](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/settings.md) · [environment-variables](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/environment-variables.md) · [keybindings](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/keybindings.md) · [themes](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/themes.md) · [security](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/security.md)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-CFG-SCOPES | 用户/项目/启动/会话配置分层 | [REQ-CFG-01](PRD.md#req-cfg-01) | G+A | P0 | 读取官方设置和实际来源；提供删除覆盖和选择作用域 | 验证 G/P/S/L 优先级、全局特有键、资源组合与未知/空值 | T-FT-CFG-SCOPES |
| FT-CFG-BASE | 固定 schema 的常用配置读写 | [REQ-CFG-01](PRD.md#req-cfg-01) | G+A | P0 | 内置固定 schema 与字段登记，按 REQ-CFG-01 实现 M1 的常用配置表单和作用域选择 | 默认模型和推理、消息队列、会话目录与信任的改值、移除、外部冲突可在 Pi CLI/SDK 交叉验证 | T-FT-CFG-BASE |
| FT-CFG-SCHEMA | 全部固定 schema 可写字段与高级编辑 | [REQ-CFG-03](PRD.md#req-cfg-03) | G+A | P1 | 用表单、编辑器、开关、CLI/环境配置入口覆盖所有公开可写项 | [配置映射](CONFIG_MAPPING.md#schema-baseline)提供字段级断言；从 GUI 改值后 Pi CLI/SDK 可读，应用路径有证据 | T-FT-CFG-SCHEMA |
| FT-CFG-MIGRATE | 旧设置、外部改动和原子写入 | [REQ-CFG-02](PRD.md#req-cfg-02) | G+A | P1 | 原版迁移、冲突预览、scope 锁与回滚；只写目标字段 | 迁移 fixture 覆盖旧值同时含新值、坏文件、冲突、落盘断电，不丢未知键 | T-FT-CFG-MIGRATE |
| FT-CFG-IMPORT | 配置导入导出与档案模式 | [REQ-CFG-02](PRD.md#req-cfg-02) | G+A | P1 | 选择独立/共享配置、去敏预览、按文件事务提交 | 共享档继续使用 Pi，独立档无未同意写入原档，默认导出无凭据 | T-FT-CFG-IMPORT |
| FT-CFG-ENV | 环境变量和运行预设 | [REQ-AUTO-01](PRD.md#req-auto-01) | G+A | P1 | 图形启动预设与安全环境配置；显示继承及实际准备值 | 交叉验证 [环境映射](CONFIG_MAPPING.md#env-fields)，机密只进入批准进程 | T-FT-CFG-ENV |
| FT-CFG-MODES | 主题、键绑定及终端和显示配置 | [REQ-RES-01](PRD.md#req-res-01) | G+A+T | P1 | 校验并写入 Pi theme/keybindings；TUI 实测并显示当前状态 | 两语言可操作、默认与覆写、重载和特定终端能力覆盖 | T-FT-CFG-MODES |
| FT-CFG-TRUST | Pi trust 与受限资源发现 | [REQ-SEC-01](PRD.md#req-sec-01) | G+X | P0 | 所有会话入口先判定 Hadis 许可并显式配置 Pi SettingsManager 和资源加载；持久决定经 ProjectTrustStore 管理 | 首次和恢复到新 cwd 均测试；未信任 fixture 的加载标记不会写入；验证父目录、sessionDir、普通指令和 CLI 覆写边界 | T-FT-CFG-TRUST |
| FT-CFG-NET | 离线、代理与缓存连接配置 | [REQ-CFG-01](PRD.md#req-cfg-01) | G+A | P1 | 配置原生代理、超时、transport 和 offline；网络阻断由执行环境保证 | 以受控服务记录自动/显式流量及 timeout/代理来源，显示实际边界 | T-FT-CFG-NET |

<a name="features-resources"></a>

## 指令、Skills、Prompt、主题、Packages

固定来源为 [configuration](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/configuration.md) · [skills](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/skills.md) · [prompt-templates](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/prompt-templates.md) · [themes](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/themes.md) · [packages](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/packages.md)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-RES-CONTEXT | AGENTS/CLAUDE 发现、同级覆盖 | [REQ-RES-01](PRD.md#req-res-01) | G+A | P1 | Pi 资源加载器和路径编辑；显示各层实际来源 | 全局、cwd/父目录、override、信任/no-context-files 测试 | T-FT-RES-CONTEXT |
| FT-RES-SYSTEM | SYSTEM.md 替换与 APPEND_SYSTEM.md 追加 | [REQ-RES-01](PRD.md#req-res-01) | G+A | P1 | 文件原样编辑并由 SDK loader 生成 Prompt，CLI 启动参数达原生 | 可信项目 > 全局同名，CLI 文本/文件覆盖及 append 顺序验证 | T-FT-RES-SYSTEM |
| FT-RES-SKILL-DISCOVERY | 技能发现、忽略规则、frontmatter | [REQ-RES-01](PRD.md#req-res-01) | G+A | P1 | 扫描原生 `skills`、`.agents/skills`、包和显式路径，编辑说明和资源 | 目录/独立 Markdown、项目范围、重名、缺 description、多来源冲突及忽略规则 | T-FT-RES-SKILL-DISCOVERY |
| FT-RES-SKILL-CALL | `/skill:name` 显式执行/自动模型发现 | [REQ-RES-01](PRD.md#req-res-01) | G | P1 | 沿用 SDK 的技能命令和内容加载，显示是否供模型自动挑选 | disable-model-invocation 与 enableSkillCommands 分别验证；显式参数到达原生内容 | T-FT-RES-SKILL-CALL |
| FT-RES-PROMPT | Markdown Prompt Templates | [REQ-RES-01](PRD.md#req-res-01) | G+A | P1 | 编辑 Markdown、参数、变量与来源，使用官方模板解析 | 验证引号/默认/切片、重名、从本地或包中发现以及一次重载 | T-FT-RES-PROMPT |
| FT-RES-THEME | 发现、切换、创建和预览 Pi 主题 | [REQ-RES-01](PRD.md#req-res-01) | G+A+T | P1 | 主题 schema 与 Pi Theme 加载器，TUI 与 HTML 导出验证 | 名称冲突、颜色引用、默认浅/深与缺省颜色，原生配置有效 | T-FT-RES-THEME |
| FT-RES-PKG-SOURCE | npm/Git/URL/本地路径及版本固定 | [REQ-RES-02](PRD.md#req-res-02) | G+A+X | P1 | 包安装走原版管理器或 CLI，先预览命令、签收来源及权限 | 验证 pin、相对路径、同名覆盖、取消和不完整安装清理 | T-FT-RES-PKG-SOURCE |
| FT-RES-PKG-FILTER | 包资源过滤、autoload、项目覆写 | [REQ-RES-02](PRD.md#req-res-02) | G+A+X | P1 | 写原版对象和 include/exclude/exact 条目，使用 `pi config` 验证 | 项目 autoload=false 断点/继承、空筛选、禁启内建和混合路径 | T-FT-RES-PKG-FILTER |
| FT-RES-PKG-MANIFEST | 包 manifest、依赖与更新日志 | [REQ-RES-02](PRD.md#req-res-02) | G+A | P1 | 编辑实际 package.json，展示 PackageManager 解析和资源归属 | 显式与隐式发现、包内日志、未知键、依赖安装与移除后读取 | T-FT-RES-PKG-MANIFEST |
| FT-RES-PKG-UPDATE | 全局/项目包更新、列出和卸载 | [REQ-RES-02](PRD.md#req-res-02) | G+X | P1 | 读原版包安装列表和更新结果；目标预览与失败日志可见 | 无变化/版本变化/单包或全部更新/移除保留本地来源与其他配置 | T-FT-RES-PKG-UPDATE |
| FT-RES-RELOAD | Settings、扩展、主题及资源重载 | [REQ-EXT-01](PRD.md#req-ext-01) | G | P1 | 空闲走 `AgentSession.reload()` 与 TUI keybinding 刷新，重绑事件并报告差异 | 新命令生效、旧 ctx 失效、错误项保留上次可用状态或明确禁用 | T-FT-RES-RELOAD |

<a name="features-extensions"></a>

## 扩展运行及公开 API 能力

下表的 SDK 事件族以完整事件注册类型为准，每个事件按具名参数化断言。可执行扩展运行在 Worker 或 TUI 的实际系统权限内，参见[安全边界](ARCHITECTURE.md#security-boundaries)。

固定来源为 [extensions](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/extensions.md) · [custom-provider](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/custom-provider.md) · [virtual-models](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/virtual-models.md) · [ExtensionAPI](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/extensions/types.ts) · [固定扩展示例](https://github.com/earendil-works/pi/tree/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/examples/extensions)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-EXT-INSTALL | 本地、包、临时路径、内建或 inline 扩展 | [REQ-EXT-01](PRD.md#req-ext-01) | G+A | P1 | 原生加载器，安装/启用/禁用/检查加载诊断和作用范围 | 覆盖文件/目录、替换 builtin、动态资源 sourceInfo 和挂载错误 | T-FT-EXT-INSTALL |
| FT-EXT-TOOL | `registerTool`、覆盖原生、schema 和调用嵌套 | [REQ-EXT-01](PRD.md#req-ext-01) | G+A | P1 | SDK 工具注册及输出 DTO，自定义渲染走 UI 桥或 TUI | 工具暴露、参数 schema、宿主授权、parentToolCallId 与各结果状态 | T-FT-EXT-TOOL |
| FT-EXT-COMMAND | `registerCommand/getCommands` 和参数补全 | [REQ-EXT-01](PRD.md#req-ext-01) | G+A | P1 | 命令面板显示注册来源、自动补全和取消；用 SDK 执行 | 同名冲突解析、命令上下文动作和补全的无副作用检查 | T-FT-EXT-COMMAND |
| FT-EXT-KEYFLAG | `registerShortcut/registerFlag/getFlag` | [REQ-EXT-01](PRD.md#req-ext-01) | A+T | P1 | 声明的 flags 进高级启动器；TUI 保持扩展快捷键 | 类型和缺省按注册，加载时验证扩展快捷键分派 | T-FT-EXT-KEYFLAG |
| FT-EXT-RESOURCE | `project_trust` 与 `resources_discover` | [REQ-EXT-01](PRD.md#req-ext-01) | A+X | P1 | 使用 Pi 生命周期，宿主许可在发现可执行资源前生效 | 用户/CLI 扩展与内建 trust 钩子顺序正确，动态资源可见 | T-FT-EXT-RESOURCE |
| FT-EXT-SESSION | `session_start/session_info_changed/session_before_switch/session_before_fork/session_before_compact/session_compact/session_compact_failed/session_shutdown/session_before_tree/session_tree` | [REQ-EXT-01](PRD.md#req-ext-01) | A+X | P1 | 用 runtime 钩子和订阅，遵循取消及替换规则 | 每个实际事件逐一断言事件顺序、payload 和可取消行为 | T-FT-EXT-SESSION |
| FT-EXT-AGENT | `before_agent_start/agent_start/agent_end/agent_before_settle/agent_settled/ui_prompt_start/ui_prompt_end` | [REQ-EXT-01](PRD.md#req-ext-01) | A+X | P1 | 使用 SDK 原始扩展 runner；记录诊断映射 | 以同步/异步事件、二次 settle 和通知 fixture 验证真实上下文 | T-FT-EXT-AGENT |
| FT-EXT-MESSAGES | `turn_start/turn_end/message_start/message_update/message_end` 与 `input` | [REQ-EXT-01](PRD.md#req-ext-01) | A+X | P1 | 保留 extension 事件及消息处理；UI 映射结果 | 覆盖改写与扩展消费、turn 结果、丢弃旧上下文 | T-FT-EXT-MESSAGES |
| FT-EXT-REQUEST | `context/context_with_system/cache_warming_decision/before_provider_request/before_provider_headers/after_provider_response/provider_stream_event` | [REQ-EXT-01](PRD.md#req-ext-01) | A+X | P1 | 上下文与网络钩子在 Worker 执行，诊断脱敏 | 对模型请求与响应 fixture 保持顺序，检查终止与保温选择 | T-FT-EXT-REQUEST |
| FT-EXT-TOOL-HOOK | `tool_call/tool_result/user_bash/tool_execution_start/tool_execution_update/tool_execution_end` | [REQ-EXT-01](PRD.md#req-ext-01) | A+X | P1 | 沿原版合成结果和拦截；宿主权限应覆盖嵌套及扩展工具管线 | 验证短路、错误、拒绝、Bash 手工路径和调用 ID | T-FT-EXT-TOOL-HOOK |
| FT-EXT-MODEL-HOOK | `model_select/thinking_level_select/mcp_servers_change` | [REQ-EXT-01](PRD.md#req-ext-01) | A+X | P1 | 使用注册的 SDK 钩子，UI 刷新模型/推理/MCP | 当前选择、动态连接变化和低级/用户模型选择相互独立 | T-FT-EXT-MODEL-HOOK |
| FT-EXT-STATE | `sendMessage/sendUserMessage/appendEntry/appendUsage` | [REQ-EXT-01](PRD.md#req-ext-01) | A+X | P1 | 用官方 API 注入与持久化可扩展消息和用量，支持 branch replay | 验证投递策略、展示/隐藏、持久条目、汇总费用和 v1.8.0 appendUsage | T-FT-EXT-STATE |
| FT-EXT-SESSION-API | ctx 会话管理、等待、压缩、树、reload 和取消 | [REQ-EXT-01](PRD.md#req-ext-01) | A+X | P1 | 绑定 CommandContext Actions 与 runtime；提供生效配置、当前工具/模型读取 | 在切换/派生/reload 后验证当前有效 ctx 并拒绝旧 ctx | T-FT-EXT-SESSION-API |
| FT-EXT-ADMIN-API | 设置读取、工具集合、模型、推理、名称和标签 | [REQ-EXT-01](PRD.md#req-ext-01) | A+X | P1 | 复用官方 `getSettings`、模型/工具更改与原生树条目，按实际 API 行为投影 | 扩展写名称/标签进入 JSONL；已选工具及推理真正可用 | T-FT-EXT-ADMIN-API |
| FT-EXT-PROVIDER | `registerProvider/unregisterProvider`、虚拟路由 | [REQ-MOD-02](PRD.md#req-mod-02) | A+X | P1 | 扩展注册 streaming API、动态目录或 OAuth，`registerVirtualModel` 等保持 SDK 语义 | 目录刷新、请求取消、真实路由、无凭据错误与已注销不再解析 | T-FT-EXT-PROVIDER |
| FT-EXT-MCP-SERVER | `registerMcpServer/unregisterMcpServer/getMcpServers` | [REQ-MCP-01](PRD.md#req-mcp-01) | G+A+X | P1 | 显示扩展来源和文件覆写，按原版会话临时变更 | 同名文件优先，注销后无法调用，cli mcp 命令只看文件 | T-FT-EXT-MCP-SERVER |
| FT-EXT-EVENTBUS | `pi.events`、`pi.exec` 和自定义状态 | [REQ-EXT-01](PRD.md#req-ext-01) | A+X | P1 | Worker 内透传扩展语义；执行能力取决于信任和隔离环境 | 扩展间事件、退出清理和安全许可；未经 OS 限制的扩展权限有提示 | T-FT-EXT-EVENTBUS |

<a name="features-ext-ui"></a>

## 扩展 UI 逐接口验收

G 表示 Hadis 自己的结构化桥具备对应能力。X 列只在上游原 RPC 有明确定义时承诺线协议兼容。TUI 工厂依赖终端组件、按键或 ANSI 行，安全的 GUI 基础呈现和原生运行路径可同时存在。

固定来源为 [extensions](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/extensions.md) · [rpc-extension-ui](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/rpc-extension-ui.md) · [tui](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/tui.md) · [ExtensionUIContext](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/extensions/types.ts)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-UI-SELECT | `ctx.ui.select` | [REQ-EXT-01](PRD.md#req-ext-01) | G+X | P1 | 原生选择对话框和 RPC select 桥 | 传入候选、键盘、取消、超时返回 undefined | T-FT-UI-SELECT |
| FT-UI-CONFIRM | `ctx.ui.confirm` | [REQ-EXT-01](PRD.md#req-ext-01) | G+X | P1 | 原生确认对话框；RPC confirmed/cancelled；独立于 Hadis 安全授权 | true/false、关闭、超时与不匹配 ID 均正确 | T-FT-UI-CONFIRM |
| FT-UI-INPUT | `ctx.ui.input` | [REQ-EXT-01](PRD.md#req-ext-01) | G+X | P1 | 原生单行输入，受限文本，显示发起扩展 | 保留空串，与取消区分；超时处理 | T-FT-UI-INPUT |
| FT-UI-EDITOR | `ctx.ui.editor` | [REQ-EXT-01](PRD.md#req-ext-01) | G+X | P1 | 原生多行编辑、预填与返回；RPC editor 以锁版类型为准 | 确认、取消、预填和中文换行一致 | T-FT-UI-EDITOR |
| FT-UI-NOTIFY | `ctx.ui.notify` | [REQ-EXT-01](PRD.md#req-ext-01) | G+X | P1 | 按文本与 severity 展示，显示来源 | 事件无应答，预设级别和同扩展来源可见 | T-FT-UI-NOTIFY |
| FT-UI-STATUS | `ctx.ui.setStatus` | [REQ-EXT-01](PRD.md#req-ext-01) | G+X | P1 | 每扩展的状态条键，清理事件按 key | 生效、替换与清除，替换会话后旧状态失效 | T-FT-UI-STATUS |
| FT-UI-WORKING-MESSAGE | `ctx.ui.setWorkingMessage` | [REQ-EXT-01](PRD.md#req-ext-01) | G+T | P1 | Hadis 异步状态文本；原生 RPC 为 no-op | 有活动工作时显示并可恢复默认；真实 TUI 验证 | T-FT-UI-WORKING-MESSAGE |
| FT-UI-WORKING-VISIBLE | `ctx.ui.setWorkingVisible` | [REQ-EXT-01](PRD.md#req-ext-01) | G+T | P1 | Hadis 运行指示可隐藏；原生 RPC 为 no-op | 显隐与重新加载的复位，基础运行状态可观测 | T-FT-UI-WORKING-VISIBLE |
| FT-UI-WORKING-INDICATOR | `ctx.ui.setWorkingIndicator` | [REQ-EXT-01](PRD.md#req-ext-01) | G+T | P1 | 可序列化的选项按 UI 支持映射，终端特定样式用 TUI；RPC 为 no-op | 可映射样例更新，终端组件路径验证 | T-FT-UI-WORKING-INDICATOR |
| FT-UI-THINKING-LABEL | `ctx.ui.setHiddenThinkingLabel` | [REQ-EXT-01](PRD.md#req-ext-01) | G+T | P1 | 自定义折叠标签，RPC 为 no-op | 设置和恢复默认，模型推理级别保持上游值 | T-FT-UI-THINKING-LABEL |
| FT-UI-WIDGET-TEXT | `ctx.ui.setWidget` 文字数组 | [REQ-EXT-01](PRD.md#req-ext-01) | G+X | P1 | 纯文本面板，可上/下放置或清除 | 校验生命周期、文本安全、摆放/删除语义 | T-FT-UI-WIDGET-TEXT |
| FT-UI-WIDGET-FACTORY | `ctx.ui.setWidget` 组件工厂 | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | 识别 UI 组件 factory，提供运行原版 TUI 路径；RPC 忽略 | 官方组件样例在真 TUI 可操作，GUI 报出支持限制 | T-FT-UI-WIDGET-FACTORY |
| FT-UI-HEADER | `ctx.ui.setHeader` | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | 原生 TUI 接管工厂；RPC 为 no-op | 加载、图层与 dispose，识别并避免误报 GUI 转换 | T-FT-UI-HEADER |
| FT-UI-FOOTER | `ctx.ui.setFooter` | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | 原生 TUI 接管布局或渲染；RPC 为 no-op | 键盘提示、输出、替换与释放 | T-FT-UI-FOOTER |
| FT-UI-TITLE | `ctx.ui.setTitle` | [REQ-EXT-01](PRD.md#req-ext-01) | G+X | P1 | 组件标题显示安全文本，发送 RPC title 通知 | 更新当前会话标题区，过滤控制序列 | T-FT-UI-TITLE |
| FT-UI-CUSTOM | `ctx.ui.custom`、overlay 和组件事件 | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | 真实 TUI 或按扩展明确协议提供专用适配；RPC 返回 undefined | 官方样例键盘控制、overlay、关闭、恢复主界面；不得自动重放副作用 | T-FT-UI-CUSTOM |
| FT-UI-RAW-INPUT | `ctx.ui.onTerminalInput` | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | 真实 PTY/TTY 按终端输入契约，RPC 为 no-op | 键序列处理和解除订阅；原生 GUI 反馈不适用 | T-FT-UI-RAW-INPUT |
| FT-UI-PASTE | `ctx.ui.pasteToEditor` | [REQ-EXT-01](PRD.md#req-ext-01) | G+T | P1 | 文本插入编辑器；真正的终端 paste 参数与键处理用 TUI | 稳定插入对话草稿，验证 RPC 降级等价与 TUI 粘贴 | T-FT-UI-PASTE |
| FT-UI-SET-TEXT | `ctx.ui.setEditorText` / RPC `set_editor_text` | [REQ-EXT-01](PRD.md#req-ext-01) | G+X | P1 | 设置当前编辑器草稿，显示来源 | 旧 epoch 请求不能覆盖新会话草稿 | T-FT-UI-SET-TEXT |
| FT-UI-GET-TEXT | `ctx.ui.getEditorText` | [REQ-EXT-01](PRD.md#req-ext-01) | G+T | P1 | GUI 桥读取当前会话的安全草稿镜像；RPC 官方返回空串 | 确认无权跨会话读取、离焦与换会话一致 | T-FT-UI-GET-TEXT |
| FT-UI-AUTOCOMPLETE | `ctx.ui.addAutocompleteProvider` | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | TUI 继续使用其 provider factory；指令级补全可走命令注册 | 原生非 factory 命令有补全，自定义 provider 走真 TUI | T-FT-UI-AUTOCOMPLETE |
| FT-UI-SET-EDITOR | `ctx.ui.setEditorComponent` | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | 自定义终端编辑器工厂由 Pi TUI 承载；RPC 为 no-op | 模式切换、资源销毁以及返回默认编辑器 | T-FT-UI-SET-EDITOR |
| FT-UI-GET-EDITOR | `ctx.ui.getEditorComponent` | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | 终端栈按原版返回；RPC 返回 undefined | 组件替换及 API 查询可在 TUI 重现 | T-FT-UI-GET-EDITOR |
| FT-UI-THEME-CURRENT | `ctx.ui.theme` | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | 使用 Pi Theme 对象的上游终端接口；安全的色彩预览由工作台接管 | 原版颜色角色适用于组件；RPC/GUI 通道标明能力范围 | T-FT-UI-THEME-CURRENT |
| FT-UI-THEME-LIST | `ctx.ui.getAllThemes` | [REQ-EXT-01](PRD.md#req-ext-01) | G+T | P1 | 工作台提供已加载主题源数据，真实 TUI 使用原接口；原 RPC 返回空数组 | 启动/重载后目录及称谓正确 | T-FT-UI-THEME-LIST |
| FT-UI-THEME-GET | `ctx.ui.getTheme` | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | 保留原版 Theme 对象在 TUI，RPC 不返回 Theme | 按名称读取与不存在对比 | T-FT-UI-THEME-GET |
| FT-UI-THEME-SET | `ctx.ui.setTheme` | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | TUI 使用上游方法，GUI 提供主题配置入口；RPC 返回失败 | string/Theme、更换/失败均与上游一致 | T-FT-UI-THEME-SET |
| FT-UI-TOOLS-GET | `ctx.ui.getToolsExpanded` | [REQ-EXT-01](PRD.md#req-ext-01) | G+T | P1 | 工作台桥返回实际可用状态，原 RPC 仅 false | GUI 折叠、展开后返回正确值，隔离会话 | T-FT-UI-TOOLS-GET |
| FT-UI-TOOLS-SET | `ctx.ui.setToolsExpanded` | [REQ-EXT-01](PRD.md#req-ext-01) | G+T | P1 | 工作台桥更新工具卡片；RPC 官方 no-op | 展开/收起状态双向一致 | T-FT-UI-TOOLS-SET |
| FT-UI-RENDERER | `registerMessageRenderer/registerEntryRenderer/registerToolRenderer` | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | 默认 UI 渲染安全标准输出，自定义 TUI Renderer 在 Pi 运行 | fixture 对自定义组件显示、折叠和原版 HTML 导出做区别验证 | T-FT-UI-RENDERER |
| FT-UI-MD-TRANSFORM | `registerMarkdownTransformer` | [REQ-EXT-01](PRD.md#req-ext-01) | T+L | P1 | 终端主题/组件型语义保留给 TUI；经显式安全适配的内容转为可审计文本 | 执行固定扩展示例，未知变换不注入特权页面 | T-FT-UI-MD-TRANSFORM |
| FT-UI-KEYHINT | 扩展工具和消息渲染的 `keyText/keyHint` | [REQ-EXT-01](PRD.md#req-ext-01) | T | P1 | Pi TUI 提供真实键绑定上下文 | 加载定制快捷键后渲染提示正确，默认和覆盖均测试 | T-FT-UI-KEYHINT |

<a name="features-mcp"></a>

## 原生 MCP

Hadis 使用 Pi 内建 MCP 客户端。字段定义和应用时点见 [MCP 配置矩阵](CONFIG_MAPPING.md#mcp-fields)。1.8.0 的 schema、协议选择和终端操作均以固定提交验证。

固定来源为 [mcp](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/mcp.md) · [cli](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/cli.md)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-MCP-BUILTIN | 内建 MCP 工厂、按范围发现及替换 | [REQ-MCP-01](PRD.md#req-mcp-01) | G+A+X | P1 | 显式提供原生扩展并 bind；配置图形化，加载禁用和同名扩展按官方规则 | 无内建时不会凭空连服务器；测试替换、no-mcp、file 与扩展注册优先 | T-FT-MCP-BUILTIN |
| FT-MCP-STDIO | MCP stdio 启动 | [REQ-MCP-01](PRD.md#req-mcp-01) | G+A | P1 | 从 schema 构建命令、args、cwd、env；启动、超时和退出用上游 transport | 正常/缺失程序/错误符号/Windows 路径与进程树清理 | T-FT-MCP-STDIO |
| FT-MCP-HTTP | Streamable HTTP | [REQ-MCP-01](PRD.md#req-mcp-01) | G+A | P1 | 使用 Pi HTTP transport 和原配置请求头/认证；旧 SSE 明确拒绝 | 连接、断线、重试、无凭据和格式错误，不自动请求预览中的地址 | T-FT-MCP-HTTP |
| FT-MCP-PROTOCOL | 有状态与 `2026-07-28` 无状态 | [REQ-MCP-01](PRD.md#req-mcp-01) | G+X | P1 | UI 设置 auto 或强制，沿用上游 initialize/server discover 与订阅 | 有状态成功、拒绝 initialize 后匹配回退、强制双栈、stdio 重启与 list change | T-FT-MCP-PROTOCOL |
| FT-MCP-OAUTH | MCP OAuth，CIMD/DCR/预注册与本地回调 | [REQ-MCP-01](PRD.md#req-mcp-01) | G+A+T | P1 | 原版授权及 `mcp-auth.json`，含 scope 与重新授权状态；TUI 保留粘贴重定向兼容 | 登录、取消、回调失败、不同名称/URL、scope 变化、断开及注销 | T-FT-MCP-OAUTH |
| FT-MCP-AUTH-TOKEN | headers/env 与 Provider token `auth.provider` | [REQ-MCP-01](PRD.md#req-mcp-01) | G+A | P1 | 保存原生引用并按官方规则解析；仅 G 绑定供应商 token | 可信目标、拒绝不适用作用域和传输、令牌刷新和去敏验证 | T-FT-MCP-AUTH-TOKEN |
| FT-MCP-STATUS | 服务器状态、启停、重连和日志 | [REQ-MCP-01](PRD.md#req-mcp-01) | G+T | P1 | 可用 SDK 事件与原生命令驱动，完整原生选择器留 TUI | 连接中/需认证/断开/失败均可检查；坏配置不阻断其他服务器 | T-FT-MCP-STATUS |
| FT-MCP-EXPOSURE | codemode、deferred、direct、hidden 及旧别名 | [REQ-MCP-01](PRD.md#req-mcp-01) | G+A | P1 | 显示服务级和工具级字段、项目覆盖及各路径可达性状态 | 四种原生曝光与别名、精确/通配优先级、自动激活、重连生效 | T-FT-MCP-EXPOSURE |
| FT-MCP-LIST | 动态工具发现、Schema、namespace 和 annotations | [REQ-MCP-01](PRD.md#req-mcp-01) | G+X | P1 | 复用注册列表及官方事件；可看来源和是否真正可调用 | 验证工具新增/删除、名称碰撞下稳定命名、Schema、工具权限与 ToolCallResult | T-FT-MCP-LIST |
| FT-MCP-RESOURCES | `list_mcp_resources/list_mcp_resource_templates/read_mcp_resource` | [REQ-MCP-01](PRD.md#req-mcp-01) | G+X | P1 | 复用上游资源工具结果（文本/图片/文件引用）与模板列表 | 空、分页/异常来源及资源工具暴露；UI Apps 不显示为可用 | T-FT-MCP-RESOURCES |
| FT-MCP-BOUNDARY | MCP Apps、旧 SSE、无状态采样/elicitation 边界 | [REQ-MCP-01](PRD.md#req-mcp-01) | L | P1 | 声明锁版对这些路径的实际不支持，保持失败反馈和其他功能可用 | 以对应 fixture 观察拒绝、遗漏标识、可用 transport 或普通工具路径 | T-FT-MCP-BOUNDARY |
| FT-MCP-IO | 导入导出 `mcp.json`、字段校验与第三方配置迁移 | [REQ-MCP-01](PRD.md#req-mcp-01) | G+A | P1 | 用固定 MCP schema 和运行检查，先预览再写入 | stdio/HTTP/覆盖均往返，验证 project auth、非法 port、覆盖冲突、不覆写秘密 | T-FT-MCP-IO |

<a name="features-codemode"></a>

## Codemode、工具发现与非对话模型调用

固定来源为 [codemode](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/codemode.md) · [cli](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/cli.md) · [extensions](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/extensions.md) · [models](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/models.md)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-CODE-ENGINE | `codemode` 原生 QuickJS 调用 | [REQ-CODE-01](PRD.md#req-code-01) | G+X | P1 | 复用内建扩展/官方工具管线，显示脚本输出、工具轨迹、异常 | 普通脚本、并发嵌套、拒绝、取消、部分结果及执行后副作用有准确记录 | T-FT-CODE-ENGINE |
| FT-CODE-EXPOSE | Codemode `on/only`、声明预算、自动激活 | [REQ-CODE-01](PRD.md#req-code-01) | G+A | P1 | 映射 settings/defaultTools/mcp.autoEnableCodemode，显示工具可达性及说明预算 | 测 mode 跨 provider 请求、inlineBudget 0 和超出、MCP 动态注册 | T-FT-CODE-EXPOSE |
| FT-CODE-DISCOVER | `ALL_TOOLS/searchTools/describeTool/describeNamespace` | [REQ-CODE-01](PRD.md#req-code-01) | G+A+X | P1 | 官方脚本全局与工具描述渲染，显示声明、指引及命名空间 | BM25、按 namespace 搜索、缓存与隐藏过滤按原版验证 | T-FT-CODE-DISCOVER |
| FT-CODE-DATA | `text/image/console/return/exit/store/load` | [REQ-CODE-01](PRD.md#req-code-01) | G+A+X | P1 | 原版脚本输出与 session 存储，定位实际产物 | 输出结构、跨调用取值、隔离、有限状态及错误保留部分输出 | T-FT-CODE-DATA |
| FT-CODE-OPTIONS | 脚本 `@options`、超时、输出、内存与 Worker 配额 | [REQ-CODE-01](PRD.md#req-code-01) | G+A+X | P1 | 可视化诊断和高级脚本编辑；`max_output_tokens/timeout_ms` 与环境变量验证 | 首行解析、错误、截断、等待 Worker 和取消、内存限制与不允许嵌套 Codemode | T-FT-CODE-OPTIONS |
| FT-CODE-CLASSIFY | `models.classify`、模型清单与 schema 约束 | [REQ-CODE-01](PRD.md#req-code-01) | G+A+X | P1 | 复用 Pi model APIs 处理文本/图像和输出，UI 判定实际分类模型 | 分类请求、结构化结果、不可用输入或授权失败有解释 | T-FT-CODE-CLASSIFY |
| FT-CODE-IMAGE | `models.generateImages`、图像模型清单与结果 | [REQ-CODE-01](PRD.md#req-code-01) | G+A+X | P1 | 原版图像模型、请求配项与返回图片预览；OpenRouter 新旧 API 分开验证 | 支持格式/尺寸/模型取值、失败路径、计费信息及安全落盘 | T-FT-CODE-IMAGE |

<a name="features-slash"></a>

## Slash 命令逐项

覆盖静态命令、内建扩展命令、已观察的互动分支和动态资源命令的呈现与执行。在 CLI SDK/RPC 模式中，TUI 内建词不会自动成为 SDK/RPC 命令。GUI 解析按固定源码和当前注册情况，避免把原生命令当作提示词。

固定来源为 [slash-commands](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/slash-commands.md) · [usage](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/usage.md) · [sessions](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/sessions.md) · [核心命令注册](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/slash-commands.ts) · [Interactive handler](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/modes/interactive/interactive-mode.ts) · [MCP 扩展注册](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/extensions/mcp/index.ts) · [llama.cpp 扩展注册](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/extensions/llama/index.ts)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-SL-SETTINGS | `/settings` | [REQ-CFG-01](PRD.md#req-cfg-01) | G | P0 | 设置中心直达，保存至 Pi 层 | 变更可由 TUI/SDK 读取，展示未生效和覆盖 | T-FT-SL-SETTINGS |
| FT-SL-MODEL | `/model [provider/model]` | [REQ-MOD-01](PRD.md#req-mod-01) | G | P0 | 仅切换当前模型，支持查找及原版选择语义 | 已配置/权限不足/重名/不存在；验证 session 记录 | T-FT-SL-MODEL |
| FT-SL-THINKING | `/thinking [level]` | [REQ-MOD-01](PRD.md#req-mod-01) | G | P0 | 条件化等级选择或解析参数 | 未支持等级提示；模型状态和有效级别同步 | T-FT-SL-THINKING |
| FT-SL-SCOPED-MODELS | `/scoped-models` | [REQ-MOD-02](PRD.md#req-mod-02) | G | P1 | 可编辑轮换列表、顺序及过滤并按需保存 | 循环仅选生效 scope，保存到设置后再启动验证 | T-FT-SL-SCOPED-MODELS |
| FT-SL-LOGIN | `/login [provider]` | [REQ-MOD-01](PRD.md#req-mod-01) | G+T | P0 | 按认证方法开启登录面板或 Pi 原生操作 | 登录后刷新模型与状态；取消保留旧登录 | T-FT-SL-LOGIN |
| FT-SL-LOGOUT | `/logout` | [REQ-MOD-01](PRD.md#req-mod-01) | G+T | P0 | 列出可清除本地保存的凭据 | 环境仍有效时提示来源；重复注销安全 | T-FT-SL-LOGOUT |
| FT-SL-LLAMA | `/llama`（builtin:llama.cpp） | [REQ-MOD-02](PRD.md#req-mod-02) | G+T | P1 | 模型页显示 Router 和可用模型；管理加载/卸载经原版 TUI 或经门禁的受支持原生入口 | 测试选择未加载模型、手动载入、卸载和连接出错 | T-FT-SL-LLAMA |
| FT-SL-NEW | `/new` | [REQ-SES-01](PRD.md#req-ses-01) | G | P0 | runtime 新会话并继承选定上下文 | 有无当前 active run、是否持久化、路径正确 | T-FT-SL-NEW |
| FT-SL-RESUME | `/resume` | [REQ-SES-01](PRD.md#req-ses-01) | G | P0 | 选择列表，runtime 切换 | 独立/共享档、缺目录、锁冲突和不同 cwd | T-FT-SL-RESUME |
| FT-SL-NAME | `/name [name]` | [REQ-SES-01](PRD.md#req-ses-01) | G | P0 | 读/改原子标题信息，缺参展示当前名称 | 命名后 CLI 可见，空与取消有明确反馈 | T-FT-SL-NAME |
| FT-SL-SESSION | `/session` | [REQ-SES-01](PRD.md#req-ses-01) | G | P0 | 信息面板展示路径、ID、统计、成本与缓存安排 | 与原版统计、appendUsage 和空会话结果核对 | T-FT-SL-SESSION |
| FT-SL-TREE | `/tree` | [REQ-SES-01](PRD.md#req-ses-01) | G | P0 | 树选择、回填、切换、过滤、标签和摘要 | 相同文件 leaf 改变，旧分支保留 | T-FT-SL-TREE |
| FT-SL-FORK | `/fork` | [REQ-SES-02](PRD.md#req-ses-02) | G | P1 | 从历史用户消息派生新会话 | 父链、工作目录、选中提示处理及文件位置正确 | T-FT-SL-FORK |
| FT-SL-CLONE | `/clone` | [REQ-SES-02](PRD.md#req-ses-02) | G | P1 | 按当前 leaf 派生副本 | 有 leaf 时复制活动分支；空会话报错，无损原会话 | T-FT-SL-CLONE |
| FT-SL-COMPACT | `/compact [instructions]` | [REQ-CTX-01](PRD.md#req-ctx-01) | G | P1 | 手动压缩控件和可选指导语 | 验证压缩记录、摘要、取消和异常恢复 | T-FT-SL-COMPACT |
| FT-SL-IMPORT | `/import <path>` | [REQ-SES-02](PRD.md#req-ses-02) | G | P1 | 选 JSONL 导入并核对目标 | 保留 ID/cwd；目录丢失、冲突和新版警示 | T-FT-SL-IMPORT |
| FT-SL-COPY | `/copy` | [REQ-CHAT-01](PRD.md#req-chat-01) | G | P1 | 按 Pi 语义复制上一条助手响应 | 内容正确；无响应时有明确状态 | T-FT-SL-COPY |
| FT-SL-EXPORT | `/export [path]` | [REQ-SES-02](PRD.md#req-ses-02) | G+X | P1 | 选择导出格式和路径，默认 HTML | 本地建产物，JSONL 和 HTML 经过受控文件处理 | T-FT-SL-EXPORT |
| FT-SL-SHARE | `/share` | [REQ-SES-02](PRD.md#req-ses-02) | G+T | P1 | 查看目的地、账户和内容后主动确认，保留 Radius/gist 官方路径 | 成功得到对应 viewer URL；未授权、离线或工具缺失不发送，用户可选择本地导出 | T-FT-SL-SHARE |
| FT-SL-BUG | `/bug [description]` | [REQ-SEC-02](PRD.md#req-sec-02) | G+T | P1 | 准备诊断预览，支持摘要、带/不带 transcript、原版 ZIP/上传 | 去敏且可审阅；授权后上传失败可导出对应包 | T-FT-SL-BUG |
| FT-SL-TRUST | `/trust` | [REQ-SEC-01](PRD.md#req-sec-01) | G+T | P1 | 读写 ProjectTrustStore，同步策略面板 | 设置本目录/父级/仅本次/清除；拒绝信任后的资源状态准确 | T-FT-SL-TRUST |
| FT-SL-MCP | `/mcp` 及 `login/logout/reconnect <server>`（builtin:mcp） | [REQ-MCP-01](PRD.md#req-mcp-01) | G+T | P1 | 状态、登录和管理入口；原版菜单/子操作留 TUI 实际可达 | 未启用不展示为可执行，三子操作、启停项目覆写及暴露测试成功 | T-FT-SL-MCP |
| FT-SL-RELOAD | `/reload` | [REQ-EXT-01](PRD.md#req-ext-01) | G+T | P1 | 空闲重载设置、资源和 UI 桥 | 新增命令、工具、主题、快捷键和指令重新加载；处理当前任务 | T-FT-SL-RELOAD |
| FT-SL-HOTKEYS | `/hotkeys` | [REQ-RES-01](PRD.md#req-res-01) | G+T | P1 | 显示实际 TUI 快捷键、作用范围与 GUI 同义操作 | 修改原生键绑定后真实 TUI 验证读到对应配置 | T-FT-SL-HOTKEYS |
| FT-SL-CHANGELOG | `/changelog` | [REQ-REL-01](PRD.md#req-rel-01) | G+T | P1 | 展示固定版本更新日志；包变更单独读取 | 可核对版本、展开变更与折叠偏好 | T-FT-SL-CHANGELOG |
| FT-SL-QUIT | `/quit` | [REQ-TERM-01](PRD.md#req-term-01) | G+T | P1 | 退出 Pi 会话/终端或拾取应用关闭操作，先 flush | 活跃任务、pty 和保存状态验证 | T-FT-SL-QUIT |
| FT-SL-DEBUG | `/debug`（源码和使用指南） | [REQ-SEC-02](PRD.md#req-sec-02) | T+G | P1 | 保留原版 pi-debug.log 诊断；图形诊断默认去敏、预览 | 在受控 fixture 检查文件位置与内容授权，文件不自动共享 | T-FT-SL-DEBUG |
| FT-SL-ARMIN | `/arminsayshi`（源码隐藏彩蛋） | [REQ-TERM-01](PRD.md#req-term-01) | T | P1 | 随原版 TUI 获得显示组件 | 锁版 smoke 验证组件显示且不触发模型 | T-FT-SL-ARMIN |
| FT-SL-DELVES | `/dementedelves`（源码隐藏彩蛋） | [REQ-TERM-01](PRD.md#req-term-01) | T | P1 | 随原版 TUI 获得公告组件 | 锁版 smoke 验证组件显示且不触发模型 | T-FT-SL-DELVES |
| FT-SL-EXT | 扩展动态命令 | [REQ-EXT-01](PRD.md#req-ext-01) | G+A+T | P1 | 结合实际资源注册；需要 TUI 的 handler 有明确入口 | 在标准、结构化输入、自定义 TUI 三种扩展示例中发现、执行与取消 | T-FT-SL-EXT |
| FT-SL-PROMPT | `/<template> [args]` | [REQ-RES-01](PRD.md#req-res-01) | G | P1 | 动态模板命令与补全，调用官方变量展开 | 模板文件、重名及参数扩展结果正确 | T-FT-SL-PROMPT |
| FT-SL-SKILL | `/skill:<name> [args]` | [REQ-RES-01](PRD.md#req-res-01) | G | P1 | 动态技能列表和动作，使用官方处理 | 保持 scope、隐藏发现、参数和实际注入 | T-FT-SL-SKILL |

<a name="features-automation"></a>

## CLI 子命令、执行模式及官方 SDK

如需逐个查看启动参数的类型、作用域和测试，用 [CLI 参数映射](CONFIG_MAPPING.md#cli-fields)。包更新、模型刷新、外部 Pi 更新以及随附版本更新分别记录。

固定来源为 [cli](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/cli.md) · [cli-integration](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/cli-integration.md) · [sdk](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/sdk.md) · [rpc](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/rpc.md) · [CLI 解析源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/cli/args.ts) · [包命令源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/package-manager-cli.ts) · [SDK 导出](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/index.ts)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-CLI-TUI | 直接 `pi` / `--mode text` 的交互模式 | [REQ-TERM-01](PRD.md#req-term-01) | T+X | P1 | 固定 Pi CLI 与真实 PTY，保留 TTY 探测和会话交接 | TTY 打开 TUI，重定向可触发打印；CLI 产出的会话可回到 GUI | T-FT-CLI-TUI |
| FT-CLI-STARTUP | 原版首次运行向导与配置档选择 | [REQ-WORK-01](PRD.md#req-work-01) | G+T | P1 | Hadis 有独立启动向导；TUI 保留 Pi 的交互启动行为及固定版实验性首次设置入口 | 空配置档、已有设置、取消及实验功能关闭的启动行为有固定 fixture | T-FT-CLI-STARTUP |
| FT-CLI-PRINT | `-p/--print`、管道输入与 text 输出 | [REQ-AUTO-01](PRD.md#req-auto-01) | G+X | P1 | 一次性运行器调用固定 CLI，保留最终输出和退出码 | 比较从 argv/stdin 构造的首条 prompt、非零退出和标准输出边界 | T-FT-CLI-PRINT |
| FT-CLI-JSON | `--mode json` | [REQ-AUTO-01](PRD.md#req-auto-01) | G+X | P1 | 进程托管、一行一 JSON 原样导出，带 GUI 事件预览 | 第一行会话头，持续读 LF，保留事件顺序与退出码 | T-FT-CLI-JSON |
| FT-CLI-RPC | `--mode rpc`、`./rpc-entry` 和 RpcClient | [REQ-AUTO-01](PRD.md#req-auto-01) | A+X | P1 | 高级连接器可启动固定 Pi stdio，GUI 主路径继续使用 SDK | 请求 ID、stdout 纯净、stderr、取消、进程退出和 JSON framing | T-FT-CLI-RPC |
| FT-CLI-PARAMS | 顶层 model/session/tools/resources 等启动参数 | [REQ-AUTO-01](PRD.md#req-auto-01) | G+A+X | P1 | 每个公开参数有控件或编辑入口，直接运行的原生 CLI 也可用 | 用 [CLI 逐项配置表](CONFIG_MAPPING.md#cli-fields) 验证默认、类型、优先级和互斥 | T-FT-CLI-PARAMS |
| FT-CLI-LIST-MODELS | `pi --list-models [search]` | [REQ-MOD-02](PRD.md#req-mod-02) | G+X | P1 | 模型目录入口保留 CLI 查询模式 | 有无过滤、返回格式、退出及扩展模型可见性按版本 | T-FT-CLI-LIST-MODELS |
| FT-CLI-HELP | `pi --help`、子命令帮助 | [REQ-AUTO-01](PRD.md#req-auto-01) | G+X | P1 | 启动器加载固定 help 输出及解析参数，显示扩展注册 flags | 顶层/子命令/动态 flags 语义完整且命令不意外执行 | T-FT-CLI-HELP |
| FT-CLI-VERSION | `pi --version` | [REQ-REL-01](PRD.md#req-rel-01) | G+X | P1 | 显示随包原版版本+commit 与外部二进制版本 | 本地 UI 和 CLI 回显一致 | T-FT-CLI-VERSION |
| FT-CLI-EXPORT | `pi --export <input> [output]` | [REQ-SES-02](PRD.md#req-ses-02) | G+X | P1 | 文件选择器调用固定 CLI 或 SDK 只读导出 | 路径默认规则、HTML 内容与退出码相符 | T-FT-CLI-EXPORT |
| FT-CLI-INSTALL | `pi install <source>` | [REQ-RES-02](PRD.md#req-res-02) | G+X | P1 | 包安装面板调用官方实现，校验 source、scope、trust | 全局/项目 npm、Git 和本地固定来源成功，失败不改其他包 | T-FT-CLI-INSTALL |
| FT-CLI-REMOVE | `pi remove <source>` | [REQ-RES-02](PRD.md#req-res-02) | G+X | P1 | 包卸载触发原版命令和重载 | 不同来源作用域正确，报告不属于当前 scope 的条目 | T-FT-CLI-REMOVE |
| FT-CLI-UNINSTALL | `pi uninstall <source>`（别名） | [REQ-RES-02](PRD.md#req-res-02) | G+X | P1 | 原版 remove 同义入口 | 结果与 remove 一致，接受原版范围参数 | T-FT-CLI-UNINSTALL |
| FT-CLI-UPDATE | `pi update`、--self/--extensions/--models/--all/--extension/--force | [REQ-REL-01](PRD.md#req-rel-01) | G+A+X | P1 | 绑定更新目录、包与外部 Pi 操作；随包引擎由 Hadis 升级 | 分目标验证参数约束、版本日志、无变化和失败，不改锁版随包二进制 | T-FT-CLI-UPDATE |
| FT-CLI-LIST | `pi list` | [REQ-RES-02](PRD.md#req-res-02) | G+X | P1 | 显示包与资源根及范围 | CLI/工作台列表一致，信任条件照上游 | T-FT-CLI-LIST |
| FT-CLI-CONFIG | `pi config` | [REQ-RES-02](PRD.md#req-res-02) | G+T+X | P1 | GUI 包资源过滤及内建开关，TUI 操作真正保存 | 项目与全局修改、快捷键和文件一致，真实重载后有效 | T-FT-CLI-CONFIG |
| FT-CLI-AUTH-LOGIN | `pi auth login <provider>` | [REQ-MOD-01](PRD.md#req-mod-01) | G+T+X | P1 | 官方账户认证、API key 无回显、设备码 | 终端与 SDK 读取相同共享凭据，退出后可续用 | T-FT-CLI-AUTH-LOGIN |
| FT-CLI-AUTH-LOGOUT | `pi auth logout <provider>` | [REQ-MOD-01](PRD.md#req-mod-01) | G+X | P1 | 移除官方已存凭据 | 空凭据状态退出 0，环境及 models.json 仍保留 | T-FT-CLI-AUTH-LOGOUT |
| FT-CLI-AUTH-CHECK | `pi auth check` | [REQ-MOD-01](PRD.md#req-mod-01) | G+X | P1 | 展示 ready/not_ready/invalid 和原版 exit 0/1/2 | 比较 JSON/文本、no-refresh 并测试秘密字段需明确授权 | T-FT-CLI-AUTH-CHECK |
| FT-CLI-AUTH-PRINT-API | `pi auth print-api-key` | [REQ-SEC-02](PRD.md#req-sec-02) | T+X | P1 | 通过明确请求的专用原版终端路径输出 | 用合成凭据验证 stdout 和日志隔离、没有回显至通用设置面板 | T-FT-CLI-AUTH-PRINT-API |
| FT-CLI-AUTH-PRINT-BEARER | `pi auth print-bearer-token` | [REQ-SEC-02](PRD.md#req-sec-02) | T+X | P1 | 专用终端流程，支持剩余时长参数 | 验证 token 期限、错误状态和秘密不进日志 | T-FT-CLI-AUTH-PRINT-BEARER |
| FT-CLI-MCP-ADD | `pi mcp add` | [REQ-MCP-01](PRD.md#req-mcp-01) | G+A+X | P1 | 应用原生参数/同等配置补丁，保持工作区及授权上下文 | HTTP 和 stdio 新增/替换，add 不连接，参数逐项有测试 | T-FT-CLI-MCP-ADD |
| FT-CLI-MCP-REMOVE | `pi mcp remove` | [REQ-MCP-01](PRD.md#req-mcp-01) | G+X | P1 | 按 scope 修改 mcp.json，认证操作另行控制 | 验证修改范围，移除后凭据保留并可单独注销 | T-FT-CLI-MCP-REMOVE |
| FT-CLI-MCP-LIST | `pi mcp list` | [REQ-MCP-01](PRD.md#req-mcp-01) | G+X | P1 | GUI 连接测试和固定 CLI 状态输出 | 检查启用时连接、--json 结果、无效项或连接失败的退出码，扩展服务器在 CLI 外排除 | T-FT-CLI-MCP-LIST |
| FT-CLI-MCP-LOGIN | `pi mcp login <server>` | [REQ-MCP-01](PRD.md#req-mcp-01) | G+T+X | P1 | 官方 OAuth 并支持回调与兼容终端 | 授权/失败/取消、项目范围和 timeout，且下一轮认证生效 | T-FT-CLI-MCP-LOGIN |
| FT-CLI-MCP-LOGOUT | `pi mcp logout <server>` | [REQ-MCP-01](PRD.md#req-mcp-01) | G+X | P1 | 官方凭据存储注销 | 只删除指定服务器本地凭据，验证共享档及项目选择 | T-FT-CLI-MCP-LOGOUT |
| FT-SDK-SESSION | `createAgentSession/SessionManager/AgentSessionRuntime` | [REQ-SES-01](PRD.md#req-ses-01) | X | P0 | Main 监督独立 Worker，适配层管理 Pi 对象而非循环 | 编译固定 SDK 示例并运行开会话/续用/树/替换/释放探针 | T-FT-SDK-SESSION |
| FT-SDK-MODEL | `ModelRuntime`、`model/thinkingLevel/scopedModels` | [REQ-MOD-01](PRD.md#req-mod-01) | X | P0 | 提供官方服务、注入自定义配置和 CredentialStore | 有无模型、目录、凭据和请求选项均与上游一致 | T-FT-SDK-MODEL |
| FT-SDK-SET-RES | `SettingsManager/DefaultResourceLoader/ResourceLoader` | [REQ-CFG-01](PRD.md#req-cfg-01) | X | P0 | 明确注入配置、资源加载条件与会话管理器 | 配置全局/项目作用域测试，挂载资源错误与取消 | T-FT-SDK-SET-RES |
| FT-SDK-TOOLS | `tools/noTools/excludeTools/customTools` | [REQ-TOOL-01](PRD.md#req-tool-01) | X | P1 | 用公开 SDK 参数选工具及更改可达性 | 默认、显式禁止、通配、修饰和自定义工具验证 | T-FT-SDK-TOOLS |
| FT-SDK-EXT | `extensionFactories/bindExtensions` | [REQ-EXT-01](PRD.md#req-ext-01) | X | P1 | 按官方保存签名；支持 inline、内建及三种模式差异 | 自定义工具、MCP 首个 session_start、重新绑定和 shutdown | T-FT-SDK-EXT |
| FT-SDK-PROMPT | `prompt/steer/followUp/subscribe/abort/dispose` | [REQ-CHAT-02](PRD.md#req-chat-02) | X | P0 | 直接复用 SDK 异步运行、状态与事件 | 同步受理、延迟发出、事件完整、单次取消且进程清理 | T-FT-SDK-PROMPT |
| FT-SDK-QUIRKS | SDK 启动与 CLI 约定补齐 | [REQ-AUTO-01](PRD.md#req-auto-01) | G+X | P1 | 显式维护工具/资源/绑定、CLI 进程标记、代理和环境；SDK scope 解析单测 | 用同一工作区比较初始化能力、信任与会话路径诊断 | T-FT-SDK-QUIRKS |

<a name="features-rpc"></a>

## RPC 命令逐项

每行都以固定 Pi stdio 实际调一次，验证请求字段、缺省、返回结构、响应 ID、进入正确工作区和与事件交错后的前端状态。原版 SDK 走独立会话接口，RPC 路径保持原协议。

固定来源为 [rpc-commands](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/rpc-commands.md) · [rpc](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/rpc.md) · [rpc-extension-ui](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/rpc-extension-ui.md) · [请求及响应类型](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/modes/rpc/rpc-types.ts) · [命令 dispatch](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/modes/rpc/rpc-mode.ts)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-RPC-PROMPT | `prompt` | [REQ-CHAT-01](PRD.md#req-chat-01) | G+X | P0 | prompt 含可选图片和 streamingBehavior，接收 disposition | 验证 started/queued/handled、并行调用冲突，等 settled 后才完成 | T-FT-RPC-PROMPT |
| FT-RPC-STEER | `steer` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P0 | 发送图片或文本进当前运行队列 | queued/handled、投递点和无运行异常 | T-FT-RPC-STEER |
| FT-RPC-FOLLOW-UP | `follow_up` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P0 | 发送图片或文本到工作完成后 | 当前回合和任务结束后按模式投递 | T-FT-RPC-FOLLOW-UP |
| FT-RPC-ABORT | `abort` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P0 | 原版中止等待空闲 | 区分低级结束、settled 和未清队列可能继续运行 | T-FT-RPC-ABORT |
| FT-RPC-CLEAR-QUEUE | `clear_queue` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P0 | 返回两个队列文本并清除 | 模拟 Esc：先清队列，再 abort，草稿可以恢复 | T-FT-RPC-CLEAR-QUEUE |
| FT-RPC-NEW-SESSION | `new_session` | [REQ-SES-01](PRD.md#req-ses-01) | G+X | P0 | 创建新会话并允许 parentSession | 默认/指定 parent，扩展取消及新会话 ID | T-FT-RPC-NEW-SESSION |
| FT-RPC-GET-STATE | `get_state` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P0 | 读取模型、级别、运行、路径、消息与队列状态 | 无模型/无文件/活跃任务均准确，RPC 没有初始会话头 | T-FT-RPC-GET-STATE |
| FT-RPC-SET-MODEL | `set_model` | [REQ-MOD-01](PRD.md#req-mod-01) | G+X | P0 | Provider/ID 精确设置 | 已有、不可用、新模型有效 thinking 和事件可验证 | T-FT-RPC-SET-MODEL |
| FT-RPC-CYCLE-MODEL | `cycle_model` | [REQ-MOD-02](PRD.md#req-mod-02) | G+X | P1 | 按作用域和 credential 可用性循环 | 单/多/无可用模型覆盖 | T-FT-RPC-CYCLE-MODEL |
| FT-RPC-GET-AVAILABLE-MODELS | `get_available_models` | [REQ-MOD-01](PRD.md#req-mod-01) | G+X | P0 | 转发原版目录记录，UI 去敏 | 动态、自定义、凭据缺失和空列表 | T-FT-RPC-GET-AVAILABLE-MODELS |
| FT-RPC-SET-THINKING-LEVEL | `set_thinking_level` | [REQ-MOD-01](PRD.md#req-mod-01) | G+X | P0 | 透传等级请求并显示有效等级 | 支持值、非法与模型不支持的处理 | T-FT-RPC-SET-THINKING-LEVEL |
| FT-RPC-CYCLE-THINKING-LEVEL | `cycle_thinking_level` | [REQ-MOD-01](PRD.md#req-mod-01) | G+X | P1 | 按模型定义循环 | 无可用级别或多档时循序正确 | T-FT-RPC-CYCLE-THINKING-LEVEL |
| FT-RPC-GET-AVAILABLE-THINKING | `get_available_thinking_levels` | [REQ-MOD-01](PRD.md#req-mod-01) | G+X | P1 | 获取本模型实际可用等级 | 随模型/compat 映射变化，测试 xhigh/max | T-FT-RPC-GET-AVAILABLE-THINKING |
| FT-RPC-SET-STEERING-MODE | `set_steering_mode` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P1 | 切换运行期队列设置 | all 与 one-at-a-time 在后续队列实际应用，落盘口径按 Pi RPC 验证 | T-FT-RPC-SET-STEERING-MODE |
| FT-RPC-SET-FOLLOW-UP-MODE | `set_follow_up_mode` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P1 | 切换运行期后续队列设置 | 两种模式及坏参数，读取状态验证 | T-FT-RPC-SET-FOLLOW-UP-MODE |
| FT-RPC-COMPACT | `compact` | [REQ-CTX-01](PRD.md#req-ctx-01) | G+X | P1 | 选填 customInstructions 发起压缩 | 验证 result、压缩进度、失败/中止 | T-FT-RPC-COMPACT |
| FT-RPC-SET-AUTO-COMPACTION | `set_auto_compaction` | [REQ-CTX-01](PRD.md#req-ctx-01) | G+X | P1 | 开关自动压缩 | 阈值触发和禁用，手工仍可用 | T-FT-RPC-SET-AUTO-COMPACTION |
| FT-RPC-SET-AUTO-RETRY | `set_auto_retry` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P1 | 开关自动重试 | 重复调用及 transient failure 前后对照 | T-FT-RPC-SET-AUTO-RETRY |
| FT-RPC-ABORT-RETRY | `abort_retry` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P1 | 停止当前重试流程 | 等待窗口取消，状态和最终事件一致 | T-FT-RPC-ABORT-RETRY |
| FT-RPC-BASH | `bash` | [REQ-TERM-01](PRD.md#req-term-01) | G+X | P1 | 原版 user_bash、可选 excludeFromContext、有授权的日志流 | 输出块关联 ID，最终结果/截断、上下文和工作目录验证 | T-FT-RPC-BASH |
| FT-RPC-ABORT-BASH | `abort_bash` | [REQ-TERM-01](PRD.md#req-term-01) | G+X | P1 | 原版中止用户 Shell | 正在运行及无运行时行为、退出和子进程状态正确 | T-FT-RPC-ABORT-BASH |
| FT-RPC-GET-SESSION-STATS | `get_session_stats` | [REQ-CTX-01](PRD.md#req-ctx-01) | G+X | P1 | 传递用量、上下文与统计 | 当前估算与完整会话用量分别核对 | T-FT-RPC-GET-SESSION-STATS |
| FT-RPC-EXPORT-HTML | `export_html` | [REQ-SES-02](PRD.md#req-ses-02) | G+X | P1 | 使用原版 HTML 导出和文件授权 | 省略路径、显式路径、不可写盘及产物验证 | T-FT-RPC-EXPORT-HTML |
| FT-RPC-SWITCH-SESSION | `switch_session` | [REQ-SES-01](PRD.md#req-ses-01) | G+X | P1 | 选择 JSONL 文件并让 Runtime 切换 | 原 cwd、扩展取消、运行中保护 | T-FT-RPC-SWITCH-SESSION |
| FT-RPC-FORK | `fork` | [REQ-SES-02](PRD.md#req-ses-02) | G+X | P1 | 从 active branch 用户 entryId 派生 | 成功返回原文本；取消或无效 ID 不创建会话 | T-FT-RPC-FORK |
| FT-RPC-CLONE | `clone` | [REQ-SES-02](PRD.md#req-ses-02) | G+X | P1 | 使用当前 leaf 派生新 session | 当前活动分支、无 leaf、取消三条路径 | T-FT-RPC-CLONE |
| FT-RPC-GET-FORK-MESSAGES | `get_fork_messages` | [REQ-SES-02](PRD.md#req-ses-02) | G+X | P1 | 列举可派生用户消息 | 仅可派节点及显示可回查 | T-FT-RPC-GET-FORK-MESSAGES |
| FT-RPC-GET-ENTRIES | `get_entries` | [REQ-SES-01](PRD.md#req-ses-01) | G+X | P1 | 全量或按 since 读取 entries 与 leafId | 正常游标、未知游标和分支 entries 报告 | T-FT-RPC-GET-ENTRIES |
| FT-RPC-GET-TREE | `get_tree` | [REQ-SES-01](PRD.md#req-ses-01) | G+X | P1 | 取原生树和当前 leaf | 保持分支、标签和无 active 节点语义 | T-FT-RPC-GET-TREE |
| FT-RPC-LAST-TEXT | `get_last_assistant_text` | [REQ-CHAT-01](PRD.md#req-chat-01) | G+X | P1 | 供文本复制与快照 | 纯文字、含工具调用、缺助手文本分别测 | T-FT-RPC-LAST-TEXT |
| FT-RPC-SET-NAME | `set_session_name` | [REQ-SES-01](PRD.md#req-ses-01) | G+X | P1 | 会话名称由原版校验和写入 | 无空名称，触发更新并持久 | T-FT-RPC-SET-NAME |
| FT-RPC-MESSAGES | `get_messages` | [REQ-CHAT-01](PRD.md#req-chat-01) | G+X | P0 | 取会话权威消息供恢复或检查 | 多轮和压缩后的有效消息按上游，未泄漏同档其他会话 | T-FT-RPC-MESSAGES |
| FT-RPC-GET-COMMANDS | `get_commands` | [REQ-CHAT-03](PRD.md#req-chat-03) | G+X | P1 | 读取 extension/prompt/skill 和 sourceInfo，与 GUI 内建表组合 | 三类型都可用；内建 TUI 并非 RPC 枚举中的动态资源 | T-FT-RPC-GET-COMMANDS |
| FT-RPC-UI-SUBPROTOCOL | `extension_ui_request/extension_ui_response` | [REQ-EXT-01](PRD.md#req-ext-01) | G+X | P1 | 逐方法比对类型、ID、响应类型及通知无回包 | 测试 select、confirm、input、editor、notify、setStatus、setWidget、setTitle、set_editor_text | T-FT-RPC-UI-SUBPROTOCOL |
| FT-RPC-WIRE-ERROR | 失败响应、未知命令与 stderr | [REQ-AUTO-01](PRD.md#req-auto-01) | A+X | P1 | 官方错误契约，GUI 诊断提供相关 request ID | 非法指令、schema 失败、进程出错和扩展 stdout 转移测试；无网络监听 | T-FT-RPC-WIRE-ERROR |

<a name="features-events"></a>

## JSON/RPC 事件与消息契约

以[内部通信规格](ARCHITECTURE.md#ipc-contract)校验事件投影，原版 JSON/RPC 流另留 golden fixtures。

固定来源为 [json](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/json.md) · [message-types](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/message-types.md) · [session-format](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/session-format.md) · [Session 事件类型](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/agent-session.ts) · [JSON 转换](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/modes/json-event.ts)。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-EV-HEADER | `session` 首条记录及标准 framing | [REQ-AUTO-01](PRD.md#req-auto-01) | X | P1 | 仅 JSON print 模式首行 session；按 LF 解码支持 CR 和 Unicode | 无 session header 的 RPC 正常；恶劣块边界和 stderr 对照 | T-FT-EV-HEADER |
| FT-EV-AGENT | `agent_start/agent_end/agent_settled` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P0 | Agent 低级回合结束与逻辑运行 settled 分开 | 重试期间 end 不提前标空闲，最终 aborted 清晰 | T-FT-EV-AGENT |
| FT-EV-TURN | `turn_start/turn_end` | [REQ-CHAT-01](PRD.md#req-chat-01) | G+X | P0 | 记录 turn 和 toolResults | 时间序列可对照固定 SDK 与 CLI 效果 | T-FT-EV-TURN |
| FT-EV-MESSAGE | `message_start/message_update/message_end` | [REQ-CHAT-01](PRD.md#req-chat-01) | G+X | P0 | SDK 部分项累积，原线协议 delta-only，最终消息覆盖重建 | 按 contentIndex 和累计 usage 对照 `text_start/text_delta/text_end`、`thinking_start/thinking_delta/thinking_end`、`toolcall_start/toolcall_delta/toolcall_end` 及可接受的 `start/done/error` | T-FT-EV-MESSAGE |
| FT-EV-TOOLS | `tool_execution_start/tool_execution_update/tool_execution_end` | [REQ-TOOL-01](PRD.md#req-tool-01) | G+X | P1 | 按 toolCallId 关联、父调用、result 和 duration | 验证嵌套、干预、部分更新、失败和未执行无 duration | T-FT-EV-TOOLS |
| FT-EV-QUEUE | `queue_update` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P0 | 用完整快照替换两个队列 | 断线恢复和并发输入不丢状态 | T-FT-EV-QUEUE |
| FT-EV-ENTRIES | `entry_appended/session_info_changed/thinking_level_changed` | [REQ-SES-01](PRD.md#req-ses-01) | G+X | P1 | 快照校正分支和当前选择，投影字段变化 | 库中真实更新与显示一致，消息和扩展条目清楚 | T-FT-EV-ENTRIES |
| FT-EV-COMPACT | `compaction_start/compaction_end` | [REQ-CTX-01](PRD.md#req-ctx-01) | G+X | P1 | 展示触发原因、成功、溢出待重试或失败 | 手工/阈值/溢出、取消与有无 result 的事件正确 | T-FT-EV-COMPACT |
| FT-EV-RETRY | `auto_retry_start/auto_retry_end` | [REQ-CHAT-02](PRD.md#req-chat-02) | G+X | P1 | 展示次数、延时与归因 | 成功、最终错误和停止独立测试 | T-FT-EV-RETRY |
| FT-EV-SUMMARY-RETRY | `summarization_retry_scheduled/summarization_retry_attempt_start/summarization_retry_finished` | [REQ-CTX-01](PRD.md#req-ctx-01) | G+X | P1 | 合并压缩与分支摘要重试通知，保留 source/reason 差异 | branchSummary 无 reason，compaction 包含已知原因 | T-FT-EV-SUMMARY-RETRY |
| FT-EV-RPC-BASH | `bash_execution_update` | [REQ-TERM-01](PRD.md#req-term-01) | G+X | P1 | 原 RPC stdout 事件保留 id | 多块输出和最终响应即使截断仍可核对 | T-FT-EV-RPC-BASH |
| FT-EV-RPC-EXT | `extension_error` | [REQ-EXT-01](PRD.md#req-ext-01) | G+X | P1 | 错误基于来源去敏；原版事件不改变协议 | 扩展 hook 抛错后能识别扩展/pathRef 及当前会话 | T-FT-EV-RPC-EXT |
| FT-EV-ROLES | 原版消息内容和角色 | [REQ-SES-02](PRD.md#req-ses-02) | G+X | P1 | 保留 system/user/assistant/toolResult/bashExecution/custom/branchSummary/compactionSummary、文本/图像/推理/工具调用 | 原始记录不损坏，未知类型可安全检查，测试导出导入 | T-FT-EV-ROLES |
| FT-EV-SESSIONS | 会话条目公开类型及扩展持久化 | [REQ-SES-02](PRD.md#req-ses-02) | G+X | P1 | 分别测试 message/model_change/thinking_level_change/usage/compaction/context_edit/branch_summary/custom/custom_message/label/session_info | 会话树和读取结果与固定原版一致，包括自定义条目和多分支 | T-FT-EV-SESSIONS |

<a name="features-hadis"></a>

## Hadis 自有增强与稳定版约束

这些是 Hadis 自身的能力和验收，单独统计。它们的状态同样是待实现和待验证。

| 功能 ID | Pi 能力 / Hadis 增强 | PRD | 等级 | 优先级 | 实现与操作入口 | 可核对的验收条件 | 测试 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FT-HADIS-WORKSPACE | 多工作区、文件浏览/编辑与本地索引 | [REQ-WORK-02](PRD.md#req-work-02) | G | P1 | 工作区与文件视图，隔离会话和进程环境；SQLite 本地索引 | 跨工作区同时运行和错误归属；工作区关闭后索引可复建 | T-FT-HADIS-WORKSPACE |
| FT-HADIS-DIFF | 文件 Diff、Git 状态与可撤销快照 | [REQ-WORK-02](PRD.md#req-work-02) | G | P1 | 展示文件级变更与可恢复范围；预检工作树、更改冲突拦截 | 验证工作树原有修改、无 Git 项目、部分恢复失败和恢复前预览 | T-FT-HADIS-DIFF |
| FT-HADIS-PERM | 审批、凭据保护、审计和隔离 | [REQ-SEC-01](PRD.md#req-sec-01) | G | P0 | Main 权限 broker，可信工作区和可验证的隔离；独立密钥存储 | 未许可的写入、命令、远程副作用拒绝，TUI/扩展直接权限如实提示 | T-FT-HADIS-PERM |
| FT-HADIS-TERM | 普通终端、工具日志、嵌入式 Pi TUI 的容器 | [REQ-TERM-01](PRD.md#req-term-01) | G+T | P1 | 三入口分开，按运行所有权和授权开终端 | 同一会话单写交接，终端输入退出和重启不丢已落盘历史 | T-FT-HADIS-TERM |
| FT-HADIS-RECOVERY | 崩溃恢复与配置回退 | [REQ-CFG-02](PRD.md#req-cfg-02) | G | P1 | Worker 监督、异常重开、应用前校验与文件写入事务 | 崩溃发生在请求/更新/切换窗口时都可安全恢复流程 | T-FT-HADIS-RECOVERY |
| FT-HADIS-LANG | 简体中文、英文、辅助功能和更新 | [REQ-REL-01](PRD.md#req-rel-01) | G | P1 | 窗口、安装包、键盘服务和诊断 | 三目标平台打包/签名/升级/回退，核心任务两语言完成 | T-FT-HADIS-LANG |
| FT-HADIS-INDEX | 收藏、归档、搜索增强和批量操作 | [REQ-PLUS-01](PRD.md#req-plus-01) | G | P2 | 本地元数据及按工作区/历史检索 | 删除前预览范围，索引损坏时重建，逐项验证结果 | T-FT-HADIS-INDEX |

<a name="acceptance-reconciliation"></a>

## 核对与签收

1. 用锁版源码生成五份 JSON Schema、静态与内建扩展 Slash、CLI 帮助及解析、RPC 参数与 dispatch、会话事件类型、资源格式和扩展 UI 接口的清单。把动态扩展/Provider/资源的代表性 fixture 与实际目录输出一并保存；任何新行或类型差异关联测试 ID。
2. 每项有效路径在稳定版证据中可定位：G 要能从页面操作、A 要能编辑且应用、T 要在真实锁版 TUI 操作、X 要走实际 SDK/CLI/协议、L 要显示适用限制并对请求作明确处理。验证菜单可发现、操作可执行、结果与上游一致、安全策略正确、异常能恢复。
3. 发布时按 [PRD 验收门槛](PRD.md#release-gates) 及 [测试目录](ARCHITECTURE.md#test-catalog) 综合评估。表中的 P0/P1 都必须得到对应的测试结果。对第三方的文档缺失、私有 UI 或隐藏配置，记录适用的原版路径和限制，保留可重复的代表性用例。
