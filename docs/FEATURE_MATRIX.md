# Hadis × Pi 功能对照与验收

**核对基线**　Pi Coding Agent `v1.8.0` · `@earendil-works/pi-coding-agent@1.8.0` · `867444aa64f64a5dd69efe74a620530fa5fd37ea` · 核对日期 2026-12-06。[发布说明](https://github.com/earendil-works/pi/releases/tag/v1.8.0) · [固定源码](https://github.com/earendil-works/pi/tree/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent) · [SDK 包清单](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/package.json)

**阅读方式**　N 复用 Pi 原生 SDK 或上游内置扩展，C 通过兼容层复用同版 Pi CLI/TUI、协议或文件，H 表示 Hadis 新增能力。表中的类型表示主要交付方式。所有 F 项是首发目标。通过栏列验收规则，分支实际覆盖、限制与补测见 [M3 审计](M3_AUDIT.md) 和 [M3 进度](M3_VALIDATION.md)。M0 进度与证据入口在 `docs/M0_VALIDATION.md`，后续以工作项和测试证据追踪。[PRD 页面](PRD.md) · [实施里程碑](PRD.md#5-实施顺序与发布条件)

**覆盖口径**　核对该 commit 的公开命令、运行模式、内置工具、公开扩展接口、配置、协议和存储契约。同一机制的可枚举协议项在后文逐项关联；动态提供方、扩展注册内容及模型由固定 SDK 枚举并测试。第三方资源只验兼容契约，monorepo 的其他应用和开发者实验代码属于各自产品。Pi README 提到的 plan mode、通用子代理工作台属于据需安装的扩展方向。Hadis 1.0 的覆盖声明使用该 commit 和本表。[基线 README](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/README.md)

<a id="features"></a>

## 1. 运行、对话和工具

| ID | Pi 能力 | 交付位置 | 通过条件 |
|---|---|---|---|
| F01 | Interactive TUI，regular 与 fullscreen | C · P06 · M3 | 同版常规／全屏分别启动、缩放、收尾，兼容终端可使用 TUI 专属操作 |
| F02 | Print、`--mode text`、stdin、初始消息和 `--` | C · P14 · M3 | Fake Provider 结果与同版原生 CLI 一致，最终文本、管道输入、多条提示与退出码均对照 |
| F03 | `--mode json` JSONL 输出 | C · P14 · M3 | 逐行 UTF-8 可解析，权威消息、工具、队列、压缩、重试、settled、退出均有 fixture。插件或子进程污染协议时报告原始错误位置 |
| F04 | `--mode rpc` 与 SDK `RpcClient` | C · P14 · M3 | 逐项覆盖 RPC 请求、响应、异步事件和 UI 关闭，验证 stdout framing 与背压。连接中断后区分原进程仍活跃和需从持久文件重启 |
| F05 | `createAgentSession`、`AgentSessionRuntime` | N · P02/P03 · M1 | 新建、替换、绑定与订阅释放正确；任一窗口断开可恢复最后持久状态 |
| F06 | 流式 text/thinking/toolcall、Agent/turn/message 事件 | N · P02 · M1 | 混合内容块和并行调用匹配顺序与 ID，`message_end` 校正最终文本、用量和错误 |
| F07 | `steer` 与 `steeringMode` | N · P02 · M1 | 等当前 assistant turn 和工具结束再递送。按两种队列策略核对顺序，检验扩展处理返回 |
| F08 | `followUp`、`followUpMode`、队列回取及清空 | N · P02 · M1 | 整轮完成后派发，清空归还草稿，双窗口并发、相同内容多条消息可正确归因 |
| F09 | 中断、重试、`agent_settled` | N · P02 · M1 | 工具运行、等待审批、模型流和重试四个时点分别取消，GUI 只在实际收敛后解锁 |
| F10 | `read` 文本、图片、行范围、截断 | N · P02/P05 · M1 | 保留上游行号、图片类型和输出截断。越界路径显示具体权限结果 |
| F11 | `bash`，输出、退出码、超时、取消 | N + C · P02/P06 · M3 | 在支持的执行模式核对 cwd、带空格的路径、部分输出、失败退出和子进程终止。Windows 覆盖 Git Bash |
| F12 | `powershell`，工具选择与 PowerShell 执行 | N + C · P02/P06 · M3 | Windows 通过显式工具选择调用，测试 Unicode、工作目录、退出码、超时、停止。其它平台显示适用条件 |
| F13 | `edit` 精确替换 | N · P05 · M1 | 唯一命中、多个匹配、未命中和目标改变分别走预期路径，diff 与文件内容一致 |
| F14 | `write` 创建、覆盖 | N · P05 · M1 | 新文件、覆盖、并行写冲突和拒绝均有证据，获批版本与写入内容匹配 |
| F15 | `grep` 内容搜索 | N · P05 · M2 | 搜索模式、路径、忽略规则、截断和 Unicode 匹配与原生 fixture 一致，受控搜索约束遍历范围 |
| F16 | `find` 文件匹配 | N · P05 · M2 | glob、排除、大小写和 Windows 路径与原生 fixture 对照 |
| F17 | `ls` 列目录 | N · P05 · M2 | 目录、错误、过长列表、符号链接及目录边界均测试 |
| F18 | `builtin:codemode` / `codemode` | N · P02/P08 · M3 | 校验 `on`、`only` 模式、声明预算、查询、结构化输出、存储随分支、限制及取消。脚本间接调用的工具仍经策略 |
| F19 | `builtin:tool-search` / `tool_search` | N · P02/P10 · M3 | 不在初始声明的工具能按暴露规则发现；下一请求与递次搜索行为可对照。隐藏工具保持不可达 |
| F20 | `@path`、附件、图片粘贴、自动缩放、阻止图片 | N + C · P02/P14 · M1 | 原生 `@path` 语义、非图片文本、图片能力协商与提示均有 fixture。RPC 拒绝 `@file` 命令行参数，GUI 走显式附件 |
| F21 | 聊天 Markdown、代码、Mermaid、思考与工具面板 | N + C · P02/P06 · M2 | 三种 Mermaid 设置、故障回退、输出与思考折叠、剪贴板、导出 HTML 证据齐 |
| F22 | TUI 编辑器历史、跳词、粘贴、大段输入、外部编辑器 | C · P02/P06/P12 · M3 | 原生键绑定在 TUI 生效。GUI 支持同任务的编辑、撤回、组合输入、草稿，外部编辑器需批准 |
| F23 | 用户 `!` / `!!` Shell，结果是否进入模型上下文 | N + C · P02/P06 · M3 | 两种输入都执行并显示结果。`!!` 仍生成当前会话的 `bashExecution` 记录，其输出不进入模型上下文。验证运行前缀、失败、独立中止、首条消息落盘条件，以及 TUI 的 `user_bash` 事件 |

工具基线以八个内置工具与四个内置扩展为准。`read,bash,edit,write` 为默认内置工具。独立 SDK 需接上 Codemode、Tool Search、MCP，且 `codemode` 与 `tool_search` 注册时为非活跃。Codemode 采用 Pi 的 QuickJS/WASI 实现，通过宿主工具与模型触达外部资源。 [CLI 工具选项](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/cli.md#tools) · [Codemode](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/codemode.md) · [JSON 事件](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/json.md)

## 2. 模型、会话和成本

| ID | Pi 能力 | 交付位置 | 通过条件 |
|---|---|---|---|
| F24 | 内置目录、可用目录、远程缓存、`--list-models`、`pi update --models` | N + C · P07/P14 · M2 | 内置、扩展和自定义目录可按来源识别。键控目录如 OpenRouter 可刷新，受控离线模式可使用已装目录 |
| F25 | 模型选择、范围、匹配、循环、thinking 七级与逐模型默认 | N · P02/P07/P08 · M1 | 同一 ID 多 provider、模糊匹配、通配、级别后缀、保存范围和恢复回退结果与 Pi 对照 |
| F26 | API key、环境认证、认证探测、一次性模型 key | N · P07/P14 · M2 | 按 Pi 的凭据解析测试环境、密钥库、端点配置与过期状态。CLI 探测状态及退出码与上游对照 |
| F27 | 支持提供方 OAuth／订阅、设备码、浏览器回调、注销与刷新 | N · P07 · M2 | 逐个验证 SDK 声明的登录方式和合成回调，真实服务用授权测试账号抽检。失效、取消、重入和刷新竞争有覆盖 |
| F28 | `models.json` 的兼容端点、模型、覆盖、输入限制、价格、缓存、请求兼容 | N · P07/P08 · M2 | 遍历固定 schema。使用本地假服务测试 API 类型、已知模型覆盖与协议形状，命令型凭据有专属授权 |
| F29 | Provider 注册／注销、虚拟模型路由与状态 | N · P07/P09 · M3 | 扩展的自定义 provider、API、更新／注销生效。虚拟模型的选中身份、实际应答模型、路由失败、分支状态可区分 |
| F30 | 内置 llama.cpp 路由及 `/llama`；决策模型／图像模型 | C + N · P07/P06/P02 · M3 | 原生 llama 管理验证列出已加载／未加载、首次自动加载及本地端点失败。Codemode 判定和图像 API 用替身服务校验输入、输出及用量（含 1.8.0 OpenRouter 区分） |
| F31 | 新建、继续、恢复、路径/ID、固定 ID、临时会话 | N + C · P02/P03/P14 · M1 | 覆盖源目录缺失、短 ID 冲突、新会话延迟落盘和 `--no-session`。只读预览不打开可能写入的 SessionManager |
| F32 | 会话选择器、重命名、统计、搜索、筛选、删除 | N + C · P02/P03 · M2 | 当前／全部可切换，排序与命名过滤，统计包含扩展追加用量。Hadis 受控删除有过程反馈 |
| F33 | `/tree`、标签、分支叶子、搜索和五种筛选 | N · P04 · M2 | 选用户或自定义消息恢复文本并移到父节点，其它条目本身成为叶子。纯切换只在内存生效，恢复时从最后落盘条目重建，并保留原分支 |
| F34 | 分叉、克隆、跨 cwd 分叉 | N + C · P03/P04/P14 · M2 | `/fork` 用选中用户消息前路径，`/clone` 用当前叶子所处路径，跨目录 `--fork` 复制整树并把目标 cwd 写入新头。三种行为均生成新 ID |
| F35 | 自动和手动压缩、阈值、溢出恢复、逐模型 token 覆盖 | N · P02/P08 · M2 | 测试阈值、溢出、长上下文、可选指令、自动关闭后仍可手动操作、取消和失败恢复 |
| F36 | 离开分支时的摘要与扩展的上下文编辑 | N · P04/P09 · M2–M3 | 分支摘要进入目标分支上下文，`skipPrompt` 时遵循上游分支行为；保留 `context_edit` 等已知条目与未来未识别内容 |
| F37 | 导入 JSONL、v1/v2 迁移至 v3 | N + C · P03 · M2 | Hadis 导入先做只读分流，迁移只在副本进行。测试 ID、头部 cwd、实际 cwd、同名文件、重复 ID、缺末行换行、坏尾部和未知版本。原生 `SessionManager.open` 可能迁移或修复其打开的文件 |
| F38 | 复制最后回复、HTML/JSONL 导出、`--export` | N + C · P02/P13/P14 · M2–M3 | `/export .jsonl` 只带活动分支，整树备份是 Hadis 文件操作。原生互动 HTML 带全部会话条目与可能的工具／系统元数据，独立 CLI HTML 从选定会话文件读取。用含旁支的 fixture 对照 P-A10 |
| F39 | `/share`、Radius、GitHub Gist、viewer URL | C + H · P13/P06 · M3 | 对照原生 Radius 活动分支并附元数据，原生 Gist 上传 HTML。Hadis 受控分享只发已批准的快照，切换目的地后重新审批。测试三种设置、访问链接、取消、失败和有旁支的 payload |
| F40 | `/bug`、上传私有报告或导出 ZIP | C · P13/P06 · M3 | 使用替身服务验证报告生成、可选会话内容、脱敏、拒绝、下载和上传失败回退 |

Pi v1.8.0 的会话格式为 v3。以 `SessionManager` 与 `AgentSessionRuntime` 的行为作为活动分支、工作目录和导入导出语义的对照。提供方清单依据固定 SDK 的目录、鉴权状态与扩展注册动态呈现。[会话操作](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/sessions.md) · [会话格式](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/session-format.md) · [模型与提供方](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/models.md) · [虚拟模型](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/virtual-models.md)

导出和上传验收以序列化后的实际内容为准，特别检查附加元数据与旁支。测试使用合成数据和替身收件端。[JSONL 导出源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/session-export.ts) · [HTML 导出源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/export-html/index.ts) · [原生分享源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/modes/interactive/session-share.ts)

## 3. 配置、资源、扩展与 MCP

| ID | Pi 能力 | 交付位置 | 通过条件 |
|---|---|---|---|
| F41 | settings 作用域、覆盖、诊断、迁移、`/reload` | N + C · P08 · M2 | 五个 schema 查全，项目与用户原值、最终值、来源明确，迁移保留旧文件，重载有并发与落盘证据 |
| F42 | `/trust`、`--approve` / `--no-approve`、`trust.json` | N + C · P01/P11/P14 · M2 | 父级信任继承、显式拒绝、最邻近记录、进程覆盖均对照，预读 `sessionDir` 与上下文的风险在 GUI 有单独处理 |
| F43 | 指令文件、`SYSTEM.md`、`APPEND_SYSTEM.md`、一次性系统提示 | N · P02/P05/P08 · M2 | 覆盖用户、祖先及 cwd 载入顺序、同目录 override、嵌套 linked worktree 同源去重、项目系统提示替换／追加与上下文关闭 |
| F44 | Skills、`SKILL.md` frontmatter、`/skill:name` | N · P02/P09 · M3 | 发现目录、递归、碰撞、禁用、直接指定路径与参数展开经过 fixture，展示支持文件来源 |
| F45 | Prompt Templates、`$1`、`$@`、`${@:N:L}` | N · P02/P09 · M3 | Markdown 模板可预览、选择和展开；引号参数、冲突、禁用与直接指定路径对照 |
| F46 | 内置与自定义主题，变量、颜色 token、`--use-theme` | N + C · P09/P12/P06 · M3 | 枚举 schema、缺必填颜色诊断、热重载、项目资源信任、预览与 TUI 色彩输出 |
| F47 | `keybindings.json` 与 `/hotkeys` | C · P12/P06 · M3 | 全部原生动作、数组及 `[]`，按平台默认和终端可用性验收。Hadis GUI 有独立快捷键 |
| F48 | Extension 加载、生命周期、命令、工具、状态、渲染与提供方注册 | N + C · P02/P09 · M3 | 逐项扩展契约见下文。静态资源能禁用、重载。任意扩展代码仅在确认的兼容或经验证隔离环境启动 |
| F49 | Extension UI 与 RPC Extension UI、TUI 组件 | C · P02/P06/P14 · M3 | 选项、确认、输入、编辑、取消、提示与状态桥接，任意 `Component`/overlay/custom editor 通过同版 TUI 验证 |
| F50 | Pi Packages npm、git、本地；安装、列出、更新、删除 | N + C · P09/P14 · M3 | 覆盖本地/全局、固定版本、解析身份、依赖及资源，移除后有效来源正确。模拟缺包触发原生自动安装、临时 `-e` 包刷新及安装脚本，验证受控层在同意前拦截 |
| F51 | 原生 `builtin:mcp`、`mcp.json`、stdio 与 HTTP、`pi mcp` | N + C · P10/P14 · M3 | 文件配置、项目屏蔽/替换、服务器与工具发现、连接/暂停/重连；同名扩展替换时单实现，`--no-mcp` 只关原生 |
| F52 | MCP OAuth、Authorization header、`auth.provider`、协商与 `2026-07-28` | N + C · P10 · M3 | Mock 覆盖登录／注销、CIMD/DCR、托管密钥加密保存、刷新竞争、项目覆盖限权、HTTP 与 stdio、握手回退／强制 stateless、订阅更新、超时与取消 |
| F53 | MCP 暴露、工具级覆盖、`mcp__`、资源与扩展注册 | N · P10/P09/P02 · M3 | 四种暴露、隐藏工具不可达、列表变动、`list_mcp_resources`、`list_mcp_resource_templates`、`read_mcp_resource`、注册与同名优先级。跟随上游跳过 MCP Apps UI，验证不支持的采样／输入请求的返回结果 |
| F54 | 缓存统计、缓存保温、代理／传输／重试、额外用量通知 | N · P02/P07/P08 · M2 | Fake Provider 测自校正、告警、可取消回退、SSE/WebSocket 的配置路径、价格与 cache warming 生效边界 |
| F55 | Shell 默认选择、别名、命令前缀、终端探测和平台差异 | C · P06/P08 · M3 | Windows Git Bash 环境变量命令传输、PowerShell、 macOS shell；OSC 8/9;4/52/7501/7577 与图像协议按 xterm 或宿主支撑表测试 |
| F56 | `--help`、`--version`、changelog、`/quit`、更新检查和原生自更新 | C · P15/P14/P06 · M4 | About 反映实际版本，原生启动参数与扩展标志帮助可查。外部 Pi 安装支持更新和 `--force` 重装，内置 Pi 只随 Hadis 更新 |
| F57 | `pi config`、`pi` manifest、过滤、`autoload`、包变更记录 | N + C · P09/P08 · M3 | 默认目录、manifest globs、空列表、`!`/`+`/`-`、同一包作用域和 pinned ref 验证 |
| F58 | `pi auth login/logout/check/print-api-key/print-bearer-token` | N + C · P07/P14/P06 · M3 | 合成凭据覆盖解析、状态、有效期及退出码。只有显式选择的 Pi 兼容终端可运行原生命令的机密输出 |
| F59 | 内置与动态 slash 命令发现、帮助、补全、执行 | N + C · P02/P06 · M3 | 核对下文命令全集，碰撞、参数和来源可见。按原生模式可用性进入 GUI 或兼容 TUI |

Pi 权限主要由操作系统账户决定。项目 trust 决定哪些项目资源被加载，SDK 宿主和兼容模式要分别实现此语义。MCP 是本基线原生功能，CLI 默认装载，SDK 通过 `createMcpExtension` 接线。官方 MCP 资源能力覆盖列表、模板、读取及协议发现；第三方服务的私有界面和任意 MCP 可选能力按实际实现展示。[配置与 trust](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/security.md) · [资源包](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/packages.md) · [内置扩展源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/extensions/index.ts) · [MCP 文档](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/mcp.md) · [v1.8.0 协议改动](https://github.com/earendil-works/pi/releases/tag/v1.8.0)

## 4. 命令与入口清单

CLI 参数作用域及 GUI 控件见 [配置映射](CONFIG_MAPPING.md#runtime-config)。按基线命令源码核对每个可操作入口。

| 命令组 | 内置命令与对照 ID |
|---|---|
| 模型与登录 | `/settings` F41，`/model` F25，`/thinking` F25，`/scoped-models` F25，`/login` F26/F27，`/logout` F27，`/llama` F30 |
| 会话 | `/new` F31，`/resume` F31，`/name` F32，`/session` F32，`/tree` F33，`/fork` F34，`/clone` F34，`/compact` F35，`/import` F37 |
| 输出 | `/copy` F38，`/export` F38，`/share` F39，`/bug` F40 |
| 管理 | `/trust` F42，`/mcp` F51–F53，`/reload` F41，`/hotkeys` F47，`/changelog` F56，`/quit` F56 |
| 动态命令 | 扩展命令和补全 F48/F59，按名称执行模板 F45，`/skill:<name>` F44 |
| CLI 包操作 | `pi install`、`pi list`、`pi remove`/`uninstall`、`pi update <source>`、`pi update --extensions`、`pi update --extension <source>` F50；`pi config` F57；`pi update`/`--self`/`self`/`pi` 与 `--force` F56；`--models` F24；`--all` F50/F56 |
| CLI 认证 | `pi auth login`、`logout`、`check`、`print-api-key`、`print-bearer-token` F58 |
| CLI MCP | `pi mcp add`、`remove`、`list` F51；`login`、`logout` F52 |

按 `get_commands` 获取扩展、模板与 Skill 的动态命令清单，GUI 将上表的内置命令自己注册为原生操作或 TUI 路由。兼容启动由 Pi 解释参数和别名。[Slash 命令参考](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/slash-commands.md) · [内置注册表](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/slash-commands.ts) · [CLI 参考](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/cli.md)

### RPC 逐项清单

| 测试组 | v1.8.0 RPC 请求 | 连带验收 |
|---|---|---|
| RPC-01 输入和取消 | `prompt`、`steer`、`follow_up`、`abort`、`clear_queue`、`new_session` | F06–F09、F31，参数验证、接受响应与完成事件分离 |
| RPC-02 状态 | `get_state`、`get_messages` | F05、F06，空会话、新请求、处理中与取消后状态 |
| RPC-03 模型 | `set_model`、`cycle_model`、`get_available_models` | F24、F25，未知模型与无可用模型路径 |
| RPC-04 思考与队列 | `set_thinking_level`、`cycle_thinking_level`、`get_available_thinking_levels`、`set_steering_mode`、`set_follow_up_mode` | F07、F08、F25，能力钳制与队列快照 |
| RPC-05 压缩／重试 | `compact`、`set_auto_compaction`、`set_auto_retry`、`abort_retry` | F35、F54，与 `agent_settled`、失败及取消事件配套 |
| RPC-06 Shell | `bash`、`abort_bash` | F11、F23，输出、终止、错误，以及和对话的独立生命周期 |
| RPC-07 会话切换 | `switch_session`、`fork`、`clone`、`get_fork_messages` | F31、F34，换会话后重新订阅，验证 cwd 和分支 |
| RPC-08 读写会话 | `get_session_stats`、`export_html`、`get_entries`、`get_tree`、`get_last_assistant_text`、`set_session_name` | F32、F33、F38，对照持久文件、增量条目和导出结果。RPC 的 `get_tree` 为读取，GUI 分支导航通过 SDK |
| RPC-09 扩展命令与 UI | `get_commands`、`extension_ui_response` 对应 `extension_ui_request` | F48、F49、F59，覆盖 `select`、`confirm`、`input`、`editor`；`notify`、`setStatus`、`setWidget`、`setTitle`、`set_editor_text` 为通知型操作 |

通过原生版本的 stdin/stdout 合约测试 request ID、事件类型、JSONL 编码、可取消的扩展对话框、未知请求及异步事件。原生 RPC 对自绘组件有模式限制，自绘交互在兼容 TUI 查看。[RPC 命令](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/rpc-commands.md) · [RPC 扩展 UI](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/rpc-extension-ui.md)

RPC 的 `prompt`、`steer`、`follow_up` 使用原生 `images` 协议字段，文本文件可由 Hadis 预览后作为文本发送。`extension_ui_response` 是对话子协议响应，单列于 33 个 `RpcCommand` 之外。兼容层保持 Pi 的关闭语义，应用可选择重启并恢复持久会话。[RPC 命令类型](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/modes/rpc/rpc-types.ts)

### 扩展契约验收

| 测试组 | 需覆盖的能力 | 验收证据 |
|---|---|---|
| EXT-01 | TypeScript/JavaScript 单文件与目录入口、异步 factory、依赖导入、发现、重载、冲突诊断 | 带依赖、重复命名、加载失败和故障扩展。启用前可查清单，禁用后重启进程停止加载 |
| EXT-02 | 启动/信任/资源、会话 start/switch/fork/tree/compact/shutdown、agent/turn/message/tool 与输入事件 | 用事件录制扩展对照 Pi 的调用时序与取消。重建会话后捕获旧上下文失效、新上下文可用 |
| EXT-03 | `registerTool`、`registerCommand`、`registerFlag`、`registerShortcut`、工具替换与动态启停 | 每个注册入口验证最小示例。命令补全参数、工具来路、规则重验、间接调用和隐藏曝光测齐 |
| EXT-04 | 消息发送、`appendEntry`、`appendUsage`、会话名和标签、context/provider 请求事件 | 恢复会话后自定义数据、统计、上下文转换仍一致，事件负载的敏感数据只停留在允许的进程 |
| EXT-05 | provider 和虚拟模型、`pi.events`、MCP 服务器注册／注销 | 校验启停和同名覆盖；派生状态和 SDK 命令在隔离边界内生效 |
| EXT-06 | 标准 `ctx.ui`、状态/通知/控件、消息/条目/工具渲染、自定义键位/组件/overlay/editor/Markdown 转换 | 标准结构化 UI 走窄桥接；自定义组件在同版 TUI 复现。RPC 返回能力与上游保持一致 |
| EXT-07 | Codemode 存储及模型、工具搜索、`callTool`、MCP 的动态服务 | 覆盖工具参数验证、触发授权、错误/截断、关停和网络隔离；拒绝后无外部副作用 |

**按固定版 `ExtensionAPI.on` 逐项验收**

| 事件域 | 注册事件 | 关联测试 |
|---|---|---|
| 初始化与资源 | `project_trust`、`resources_discover`、`mcp_servers_change` | EXT-01/EXT-02/EXT-05 |
| 会话 | `session_start`、`session_info_changed`、`session_before_switch`、`session_before_fork`、`session_before_compact`、`session_compact`、`session_compact_failed`、`session_shutdown`、`session_before_tree`、`session_tree` | EXT-02/EXT-04 |
| 模型上下文与传输 | `context`、`context_with_system`、`cache_warming_decision`、`before_provider_request`、`before_provider_headers`、`after_provider_response`、`provider_stream_event`、`model_select`、`thinking_level_select` | EXT-02/EXT-04/EXT-05 |
| 轮次与消息 | `before_agent_start`、`agent_start`、`agent_end`、`agent_before_settle`、`agent_settled`、`turn_start`、`turn_end`、`message_start`、`message_update`、`message_end` | EXT-02/EXT-04 |
| 端内交互与工具 | `ui_prompt_start`、`ui_prompt_end`、`input`、`tool_call`、`tool_result`、`tool_execution_start`、`tool_execution_update`、`tool_execution_end`、`user_bash` | EXT-02/EXT-03/EXT-06/EXT-07 |

结构化 UI 校验对话框请求与返回。自定义 footer、header、autocomplete、editor、终端按键、主题 API 和 widget 组件的原生行为通过 TUI 验证。扩展能注册命令、工具、快捷键和标志，也能调用 `pi.exec` 并注册 provider；加载前的信任和运行进程限制适用于这一整类代码。[扩展类型源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/extensions/types.ts)

[扩展 API 与生命周期](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/extensions.md) · [TUI 组件](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/tui.md) · [SDK 示例](https://github.com/earendil-works/pi/tree/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/examples/sdk)

## 5. Hadis 新增与验收

| ID | Hadis 能力 | 页面／验收 |
|---|---|---|
| H01 | Electron 原生窗口、多个工作区与会话误写保护 | P01–P05。重启、切目录、两窗口同文件锁及清理后可重开 |
| H02 | 可操作审批、工作区信任与审计、双运行模式 | P01/P05/P06/P10/P11。验证路径／网络、撤回、独立审批与有效配置修订 |
| H03 | 配置表单、覆盖来源、JSON 互换及可视化冲突 | P08/P12。对五份 schema 每个字段做覆盖盘点，复测 round-trip 和独立进程应用 |
| H04 | Monaco diff、文件授权与撤销 | P05。审批预览绑定文件版本，外部改动冲突可见 |
| H05 | 中文、英文、主题与辅助使用 | P02/P12。两语言控件、键盘、读屏、菜单和 IME 测试 |
| H06 | 安装包及更新，模型与 MCP 凭据存储 | P07/P10/P15。干净 macOS/Windows 验证，替身服务与签名发布证据齐 |
| H07 | GitHub 跟踪、配置和向上游对照的 CI | 版本哈希、F/H/P ID、用例对应与发行清单接入 PR。[开发流程](ARCHITECTURE.md#codex-github) |
| H08 | 工作台向模型声明 Hadis 助手身份 | M0 验证 P02 的最小链路，P05 的身份来源在 M2 展示。正向用例在本地 HTTP 模型接收端验证初始和回传请求各包含一次完整的 Hadis 身份及当前获准的项目指令。Pi `read` 从授权工作区读取文件，下一请求匹配调用 ID 和内容。`test:contracts` 覆盖 P-A11.1 至 P-A11.7。`test:e2e` 在 macOS 至少一种目标架构及 Windows x64 各跑 P-A11.1 至 P-A11.3。[P-A11 必跑场景](ARCHITECTURE.md#p-a11-cases) |

<a id="m35-coverage"></a>

### M3.5 界面验收

UI-01 至 UI-08 对应[八个工作项](M3_5_VALIDATION.md#work-items)。沿用原 F01–F59、H01–H08、P01–P14、P-A01–P-A11 和 RPC、扩展子项，原交付里程碑不变。每个操作在[入口追踪表](M3_5_UI_TRACE.md)关联原条款、旧入口、新位置和证据。进度和确认结论以[验收记录](M3_5_VALIDATION.md#current-work-item)为准。

| ID | 工作项 | 关联范围 | 需要核对的证据 |
|---|---|---|---|
| UI-01 | M3.5-1 界面审计与品牌清点 | P01–P14、F01–F59、H01–H08 | 分入口的清单、现状截图、双语自有文案与原始内容分类、既有缺口 |
| UI-02 | M3.5-2 设计系统、基础组件和高保真原型 | P01、P02、P07、P08、P11、P12、H02、H03、H05、H07 | M3.5-2A 的设计稿、规范和四场景可点击原型，含全量设置、双主题和两种窗口。用户[明确确认版本](M3_5_VALIDATION.md#design-review)后，M3.5-2B 核验组件、焦点、键盘和追踪漏项反例。两步均完成才通过 |
| UI-03 | M3.5-3 主窗口、侧边栏与工作区 | P01、P03、P07、H01、H02、P-A01、P-A04、P-A05、P-A09、P-A10 | 初始引导、配置导入、连接与草稿、会话库、历史滚动、工作区隔离及恢复 |
| UI-04 | M3.5-4 聊天、输入框与工具调用卡片 | P02、P05、P11、H02、H04、H08、P-A01–P-A03、P-A09、P-A11 | 附件、命令、停止和队列、审批前差异、目标改变后失效、真实工具回传 |
| UI-05 | M3.5-5 全量设置中心 | P01、P07–P12、H02、H03、H05、P-A01、P-A03、P-A04、P-A06、P-A07、P-A09 | 搜索与作用域、五份 schema 及其他配置入口、未知字段回写、外部冲突及原配置恢复 |
| UI-06 | M3.5-6 编辑器、终端、扩展、MCP 等页面 | P04–P07、P09–P11、P13、P14、H02、H04、H06、H08、P-A01、P-A03–P-A06、P-A08–P-A11 | 会话树、文件与差异、终端权限、模型、资源与包、MCP、凭据、权限与审计、导出、分享与报告、高级运行和 CLI 的正常与拒绝路径 |
| UI-07 | M3.5-7 品牌与双语 | P01–P14、H02、H05、H08、P-A07、P-A09、P-A11 | 自有界面及无障碍名称无旧品牌残留，技术原文、权限告知和工作台模型身份不变 |
| UI-08 | M3.5-8 深色模式、交互细节与全面回归 | P01–P14、H01–H08、P-A01–P-A11 本机适用部分 | 确认稿与实机对照、双语主题与窗口矩阵、源码及安装态报告、H08 接收记录、未验证项 |

M3.5 开发期只在本机 macOS arm64 测试。Intel macOS、Windows x64、DPAPI 与远程 CI 单列「未验证」。H06、F56 只复验已有入口，P15 和正式更新归 M4。H07 保留原检查，P-A01、P-A07、P-A11 等跨平台条款和三架构发布矩阵仍按原要求验收。

### M0 验证与正式交付

M0 按下表取得原型证据。各 F/H 条目按原里程碑判定正式交付。以 PRD 的退出条件及架构文档的检查命令收口。[M0 退出条件](PRD.md#m0-exit)

| M0 验证 | 关联条目 | 证据边界 |
|---|---|---|
| M0-1 上游与配置基线 | F41／H03／H07 | 精确依赖、五份 schema、配置和上游检查。完整表单及回写依 M2/M3 交付 |
| M0-2 最小桌面 SDK 链路、身份及上下文 | F05／F06／F09／F10／F28／F31／F43／H08 | 按 H08 的用例、测试层次和环境分别留证。相关 Pi 能力按各自里程碑补完 |
| M0-3 受控文件、Shell 和 Codemode 间接授权 | F11／F13／F14／F18／H02 | 受控写入、拒绝、越界及失效审批，Shell 隔离自检或经验证关闭。完整工作台及 Shell/Codemode 按 M1–M3 交付 |
| M0-4 MCP 和安全存储 | F51／F52／H06 | 本地 Fake MCP/OAuth 连通、工具发现、取消、加密和刷新互斥。正式管理 P10 归 M3 |
| M0-5 内置 Pi CLI、PTY 与独立安装 | F01–F04／H06 | macOS arm64、macOS x64、Windows x64 三套安装后的冒烟证据。M3 验收全模式，M4 验收正式签名、公证与更新 |
| M0-6 接续、覆盖追踪与 CI | H07／H08 | 接续演练从仓库还原当前工作项。CI 验证条目关联，缺失追踪或跳过适用任务时使检查失败。PR 当前候选保留各项运行证据 |

## 6. 防遗漏维护

1. 以固定源码、上游 npm 包的 exports、文档、五份 schema 和 v1.8.0 发布注记建立核对记录。关联 `commit → source → F/H → 工作项 → 验收 ID → test → workflow run`。为每个分组里的 CLI/RPC/扩展子项保留独立子测试 ID，例如 `RPC-07.clone`。
2. 上游升级时自动对比内置工具与扩展、slash 注册表、CLI 解析和帮助、RPC 命令与请求 schema、扩展 API 声明、模型元数据、配置 schema 路径与默认、会话格式版本。对未进入机器清单的文档和行为由评审者对照 release diff。
3. 遇到接口变动、旧会话兼容或条目缺失，CI 输出缺口与来源，PR 同步修正四文档及用例。必须明确是 GUI、TUI 还是协议验收。已知不支持的扩展或平台标注可复现条件。
4. M4 发版时记录 macOS arm64、macOS x64、Windows x64 三种发行架构的测试 SHA。每条 F/H 和稳定子测试由 `planned → in_progress → verified` 追踪，只有证据对应候选 commit 与实际分发架构才视为通过。第三方来源用有代表性的 fixture 校验协议，云 API 和真实服务仅走经批准的测试账户。
