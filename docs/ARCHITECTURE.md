# Hadis 技术架构

> 开发规格。本文中的 Hadis 进程、协议、策略、测试和目录均为设计要求。Pi 版本与已核对的上游事实见下节。

Hadis 的架构目标是支持“开发 Pi Agent 的完整图形化工作台”。TypeScript 贯穿进程边界，Electron 提供桌面运行壳，React 提供工作台。Pi 的代理循环、工具调用机制、会话树、模型与资源系统使用锁定版本的官方实现。参见[产品需求](PRD.md)、[功能验收](FEATURE_MATRIX.md)、[配置映射](CONFIG_MAPPING.md)。

<a name="upstream-baseline"></a>

## 上游基线

| 项目 | 锁定结果 |
| --- | --- |
| 产品、仓库与对象 | Pi Coding Agent，`earendil-works/pi`，`v1.8.0` → `867444aa64f64a5dd69efe74a620530fa5fd37ea`。以 GitHub release 指向的 commit 和官方 tag 压缩包的 Git 归档注释交叉确认。 [仓库](https://github.com/earendil-works/pi) · [发布](https://github.com/earendil-works/pi/releases/tag/v1.8.0) · [提交](https://github.com/earendil-works/pi/commit/867444aa64f64a5dd69efe74a620530fa5fd37ea) · [官方源码包](https://codeload.github.com/earendil-works/pi/tar.gz/refs/tags/v1.8.0) |
| 版本查证日期 | 2026-12-06（北京时间）。GitHub Latest、Pi 官方更新日志和 npm latest 当次均指向 1.8.0。官方发布日期 2026-12-03。 [GitHub Latest](https://github.com/earendil-works/pi/releases/latest) · [官方日志](https://pi.dev/changelog/releases/1.8.0) · [npm latest](https://registry.npmjs.org/@earendil-works/pi-coding-agent/latest) |
| SDK 与依赖 | `@earendil-works/pi-coding-agent@1.8.0`，ESM，npm manifest 的 Node.js 要求 `>=22.19.0`；锁定相关 Pi 包及传递依赖。CLI 的 npm bin 为 `dist/bundle/cli.js`，npm 另导出 `./rpc-entry`。 [npm 固定元数据](https://registry.npmjs.org/@earendil-works/pi-coding-agent/1.8.0) · [固定 manifest](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/package.json) |
| 契约来源 | 文档和可操作 surface 以固定提交的 `packages/coding-agent` 为准。代码、生成的 schema、文档三者冲突时，在兼容 fixture 分别记录可写语义、运行时解析、默认值和编辑器校验；发布结论以固定版本运行测试为准。 [固定文档目录](https://github.com/earendil-works/pi/tree/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs) · [SDK 导出](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/index.ts) |
| 许可 | 固定提交标示 MIT；发布产物包含 Pi 与各第三方依赖所需的许可文本与归属清单。 [Pi LICENSE](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/LICENSE) |

官方 schema 散列、文件路径与字段见[配置基线](CONFIG_MAPPING.md#schema-baseline)。`docs.pi.dev/latest` 与 `pi.dev/schemas/*.schema.json` 用于找线索；交付产品的离线 schema 固定为同一提交字节。`main` 及独立 Pi Durable 的新功能不自动进入兼容清单。Hadis 版本、Pi 包版本、IPC 协议版本、SQLite schema 版本各自记录。

<a name="processes"></a>

## 进程、职责和依赖

```mermaid
flowchart LR
  UI["React Renderer"] --> Bridge["Preload"]
  Bridge --> Main["Electron Main"]
  Main --> Worker["独立 Agent Worker<br/>Pi SDK"]
  Main --> Terminal["原生 Pi CLI / PTY"]
  Main --> Host["OS 凭据存储与应用元数据"]
  Worker --> Files["Pi 原生配置、资源、会话"]
  Terminal --> Files
  Worker --> Services["模型与 MCP"]
```

| 边界 | 职责 | 运行约束 |
| --- | --- | --- |
| React Renderer | 聊天/树/工具/设置、终端显示、表单、国际化、投影缓存 | sandbox、context isolation、关闭 Node integration，严格 CSP。无文件系统、子进程、直接网络和密钥访问接口 |
| Preload | 将类型化的少量能力公开给对应窗口；确认来源，解绑订阅 | 每个操作有参数 schema，受限的文件选择返回引用而不是任意文件读写接口；不暴露通用 IPC |
| Electron Main | 窗口与生命周期；进程监督、请求路由、OS 对话与授权、文件写入协调、PTY、发布更新、审计；安全存储由专用进程代理也须受 Main 授权 | 确认窗口、frame、配置档、工作区和会话的关联。Main 不加载扩展，不生成提供给模型的指令 |
| Agent Worker | 在独立带 Node 运行时的进程中创建、绑定和释放 Pi SDK；把 SDK 状态转换为 DTO；工作区 CWD、环境、资源、凭据和代理策略按运行上下文管理 | 进程自启动时固定 CWD、环境和配置档，Agent SDK 在此导入；承载单个活跃会话，多个工作区由 Main 分配独立进程并限额。Worker 隔开进程故障；系统权限取决于实际启动隔离 |
| Pi CLI/TUI 子进程 | 固定版本 CLI 执行包/授权/离线导出等受支持流程，真实 PTY 运行终端 UI；print、JSON 和 RPC 使用专用进程 | 会话写入所有权显式交接。print/JSON/RPC 按语义接 stdio 通道。普通终端、CLI 凭据打印和 Agent 工具日志分别处理 |
| 可执行外部组件 | 扩展、Shell、MCP stdio、包管理、外部编辑器与工作区程序 | 根据来源、工作区批准、进程隔离和环境变量策略执行。确保路径、子进程树、超时、退出码可追踪 |

首选 Electron utility process 承载 Worker，M0 验证 Electron 所带 Node、ESM、WASM、Worker threads、原生模块 ABI 和子进程权限。若运行时不满足固定 Pi 版本，随应用打包符合版本的 Node 来运行 Agent Worker 与 CLI；Mac/Windows/Linux 均从已安装产物验证。React/Vite 搭配 Monaco、xterm.js、node-pty、SQLite、Zod/Ajv、Vitest、Playwright 是候选实现，具体版本与打包方式由 M0 锁定，双语和可访问性作为组件采购条件。建议 monorepo 边界为 `apps/desktop/{main,preload,renderer}`、`packages/{agent-worker,pi-adapter,ipc-contracts,config,storage,policy}`、`tests/{fixtures,compat,e2e}`。把 SDK 引用限制在适配层和兼容测试中。

### SDK、CLI 和 TUI 调用分工

- Worker 以 `createAgentSession` 配合 `AgentSessionRuntime`/`createAgentSessionRuntime`、`SessionManager`、`SettingsManager`、`ModelRuntime`、`DefaultResourceLoader` 建立环境。用 SDK 读取、运行及管理会话。`cwd`、`agentDir`、`settingsManager`、`sessionManager`、`modelRuntime`、`resourceLoader`、`tools`/`noTools`/`excludeTools` 按实际选择传入。
- 锁版 `createAgentSession` 在未传 `settingsManager` 时创建默认管理器，后者默认将 `projectTrusted` 视为 `true`。若宿主未传 `resourceLoader`，SDK 会构造加载器并立即执行 `reload()`。Hadis 需在所有会话启动、切换和 TUI 交接入口集中验证 cwd、信任和执行许可。无决定或拒绝时从只读预览开始，跳过 SDK 会话创建和可执行资源加载。在获准的执行路径显式传入绑定该 cwd 与信任状态的 `SettingsManager` 和资源加载器。已有会话切换至新 cwd 或授权撤销后，必须重新验证目标范围。 [SDK 默认创建路径](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/sdk.ts#L191-L207) · [SettingsManager 信任默认值](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/settings-manager.ts#L331-L339)
- 还原 CLI 的运算条件。SDK 默认不加载 CLI 的 MCP、Codemode、工具搜索；按官方例子显式提供 `createCodemodeExtension()`、`createToolSearchExtension()`、`createMcpExtension()` 工厂，调用 `session.bindExtensions(...)` 触发 `session_start`。测试命名/可替换内建、`-builtin:...`、`--no-extensions`、`--no-mcp` 和第三方同名注册；`builtin:llama.cpp` 按固定版本资源加载能力集成或沿用真实 TUI。比较 CLI 启动对作用域模型、全局代理、会话目录、信任与网络初始化的处理。 [SDK](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/sdk.md) · [SDK 例 14](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/examples/sdk/14-codemode-mcp.ts) · [CLI 启动](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/main.ts)
- 使用已导出且运行测试通过的 API。没有公共 SDK 控制面时，包管理走 `DefaultPackageManager` 或固定 CLI。MCP 状态优先读扩展暴露的事件与工具，命令重连等使用上游可用命令；需要 TUI 菜单或非公开接口时走真实 TUI。若要把该路径提升至原生 GUI，必须先验证可维护的固定上游公开入口或可上游化的适配，矩阵记录实际路径。包安装、更新或测试连接的用户操作都可能执行程序或联网。
- 原生对话 UI 用 `bindExtensions` 的 `uiContext`，基线公式为与 RPC 相近的 `mode: "rpc"`，保留 `ctx.hasUI` 的语义，M0 验证该行为和扩展假设。当前 `ExtensionMode` 枚举为 `tui/rpc/json/print`。标准对话、文字 Widget 和显示状态转为结构化请求；终端组件工厂、终端原始输入和自定义渲染器通过独立 TUI 操作或有明确协议的专用适配器。触发 UI 降级时生成诊断并允许用户重新发起操作，避免重复有副作用的任务。 [UI 类型](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/extensions/types.ts) · [RPC UI 能力](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/rpc-extension-ui.md)
- RPC 是固定版本 Pi 的本地 stdio 兼容入口。JSON 模式用于单次非交互输出，RPC 是持续请求/响应/事件交错的 JSONL。原版 stdout 用于协议，stderr 单独诊断。保留原事件字段，按请求 ID 回收响应。两类协议都不将 Hadis 自身的按段 IPC 投影冒充上游格式。外接 RPC 默认不对网络开放。 `get_commands` 来自 Pi 资源命令，GUI 内建 Slash 命令来自固定命令清单，二者需一起正确解析。 [RPC 协议](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/rpc.md) · [JSON 事件](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/json.md)

<a name="ipc-contract"></a>

## 通信契约

Renderer 通过 Preload 对 Main 发绑定身份的类型化请求。Main 与 Worker 通过专用 MessagePort 或受控进程 IPC 传输 DTO；大附件走带所有者/有效期的文件引用或受限流。Worker 首先返回 `hello`（`protocolVersion, piVersion, capabilities, limits`），Main 核对后发工作区和选择的环境引用。旧 Worker 的事件以 `epoch` 忽略，协议不兼容时提供受控重启恢复。下表名称是 Hadis 设计契约。

| 消息类 | 拟接口与载荷 | 结果和约束 |
| --- | --- | --- |
| 工作者/会话 | `workspace.open/close`（`profileId, workspaceId`）；`session.create/open/switch/fork/clone/import/export/tree/reload`（文件引用、`entryId`、目标 cwd 选项与 CAS） | 读写需分别授权，会话切换返回新的 `epoch` 或取消。Tree 返回节点及 active leaf。纯读写导出与分享分开授权 |
| 请求运行 | `run.submit`（`text, attachmentRefs, sendMode`）、`run.abort`、`run.clearQueue`、`run.getSnapshot` | 提交回执含请求 ID 和 disposition，如开始/排队/扩展已处理。完成以 settled 状态为准，提交重复可返回已有回执 |
| 模型与配置 | `models.list/refresh/select/setThinking/authBegin/authCancel/authLogout`；`config.describe/read/validate/preview/commit/reload`（`resourceRef, scope, baseRevision, patch`） | 返回模型能力、去敏状态、差异、待生效原因；`AUTH_REQUIRED`、`SCHEMA_INVALID`、`CONFLICT` 错误含可定位字段 |
| 资源和管理 | `resources.list/preview/reload`、`packages.plan/apply`、`mcp.describe/check/reconnect/auth`、`tools.list/setActive`、`terminal.open/input/resize/close` | 启动类调用按拥有者、配置与信任策略逐项授权，并返回异步状态和结束通知。资源副作用的异步操作可取消 |
| 交互 | `ui.request/reply/cancel`（`interactionId, deadline, kind, payload`）；`permission.request/reply`（`intentId, workspaceId, redactedEffect`） | 一次性消费 ID，严验返回来源与值域，窗口关闭、超时、epoch 失效或取消时按上游取消值回应。扩展对话与真实权限决策使用独立授权域 |
| 公共错误 | `INVALID_ARGUMENT, PERMISSION_DENIED, UNSUPPORTED_MODE, NOT_FOUND, BUSY, CONFLICT, OFFLINE, WORKER_LOST, CANCELLED, INTERNAL` | 有 `safeMessage`、`retryable`、可选 `pathRef/field`；Renderer 没有原始堆栈、原始机密或未批准的路径 |

请求统一包含 `v, requestId, workspaceId, sessionId?, epoch?`；变更型重试用有限寿命的幂等键，同一键带不同 payload 拒绝。主进程仅在同一运行上下文通过已接收结果去重，跨进程崩溃后见未知状态并重新查询，不自动重放有副作用的调用。响应以错误类型和数据分支建模。通知包含 `v, workspaceId, sessionId, epoch, seq, type, payload`。对话框选择仅接受登记的候选，确认布尔值和取消保持原语义；拒绝超长字段和未声明的通道。

| 上游触发 | Hadis 投影处理 |
| --- | --- |
| `agent_start`、`turn_start/end`、`agent_end`、`agent_settled` | 记录运行与 turn。`agent_end` 是一轮；`agent_settled` 并检查操作状态后更新到 idle |
| `message_start/update/end` | 用消息局部标识及 `contentIndex` 合并文本/推理/参数增量；`message_end` 为准；累计 usage 随最新值替换 |
| `tool_execution_start/update/end` | 用 `toolCallId`、来源和可用的父调用关联；依据工具契约替换或聚合部分结果，结束写退出状态和时长 |
| `queue_update`、`thinking_level_changed`、`session_info_changed`、`entry_appended` | 队列是完整快照；更新 UI、会话索引与模型面板，可消费附带的条目。模型状态依 SDK 选择钩子与快照归并 |
| `compaction_start/end`、`auto_retry_start/end`、`summarization_retry_*` | 独立显示等待、可取消和最终错误；分别记录压缩或分支摘要，原因、结果或估计尺寸可复查 |
| Worker、权限和外部改动 | 发布 `worker.health`、`permission.changed`、`config.externalChanged`、`session.replaced`、`diagnostic.added`；由宿主生成并标明来源 |

高频增量合并、窗口逐批 ack 和有限缓冲。保留终态、权限、配置冲突和诊断。有序队列出现缺口时请求快照（快照附最新 seq），从该序号重接；长日志使用按范围读取。进程归属、统计和错误可以从去敏诊断复原。工作台的“停止并收回队列”先清队列，再 abort，随后恢复能确定的草稿与附件引用。直接调用原版 RPC `abort` 时，队列保留内容可能继续执行。 [RPC 队列与中止](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/rpc-commands.md#clear_queue)

<a name="runtime-lifecycle"></a>

## 会话生命周期和数据模型

主状态为 `closed → opening → idle → running → idle`。`running` 内展示工具、排队、扩展交互、压缩和自动重试等状态。`stopping` 时发 `session.abort()` 并等 `waitForIdle()`；用户操作引起的 Bash 等单独管理取消。切换时先阻止新请求，等运行停止与当前已提交内容刷新，释放交互/扩展/子进程和监听，再由 runtime 替换会话。`AgentSessionRuntime` 可能先销毁旧会话再发现目标加载失败，宿主必须保存当前旧文件引用，报告失败并重开旧会话。通过 `setRebindSession` 重设事件和桥接，切换后从新 epoch 发快照。重载按 `session.reload()` 与配置应用表处理，资源在空闲态重载。克隆复用上游在 leaf 处 fork（`position: "at"`），GUI 通过 `navigateTree` 等公共能力完成树操作。 [Runtime](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/agent-session-runtime.ts) · [RPC 克隆实现](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/modes/rpc/rpc-mode.ts)

**权威数据与投影**

| 数据 | 权威位置 | 关系和恢复 |
| --- | --- | --- |
| Pi 会话与上下文 | `SessionManager` 持久化 JSONL 或 in-memory；当前格式 v3 | header 独立于节点；`id/parentId` 建树，保留分支、压缩、标签与自定义条目；`cwd`、`parentSession` 及系统消息的提示词/工具增量具备原生意义。Pi 负责 v1/v2→v3 与重建上下文，损坏时保留原件并对副本操作。 [会话格式](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/session-format.md) |
| 配置及资源 | Pi 文件、设置管理器和资源加载器 | `Profile` 保存 canonical agentDir、独立/共享、凭据模式；`Workspace` 保存路径、配置档 ID、去敏索引信息。`ConfigRevision` 绑定文件内容散列、范围和观察时间 |
| Hadis 工作台数据 | 本地 SQLite（WAL、事务迁移）和受限二进制缓存 | `SessionIndex` 用档案/工作区/文件引用和文件修订号建可重建索引；`WorkspaceMeta` 保存视图、收藏/归档；`PolicyDecision` 审计动作、时效、批准范围和结果；`LaunchProfile` 保存启动字段的非秘密数据；`OperationJournal` 跟踪应用内变更与恢复 |
| 秘密与敏感工件 | OS 安全存储或明确选用的 Pi 原生凭据文件；本地目录受用户 ACL 保护 | 接口只返回安全存储能力、引用和状态。工作台备份默认排除凭据及带秘密配置副本。会话、备份、外部导出和 Crash 数据视为可能含敏感文本 |

Main 对 canonical 会话文件持有本应用协调 lease（进程、epoch、心跳、修订和拥有者）。交接 `SDK → TUI` 时等待 idle、停掉相关后台任务、确认落盘、解绑 SDK 并关闭写入句柄，再以同一 `cwd/agentDir/sessionDir` 和版本启动 TUI。TUI 退出后获取新修订并重建投影。Pi 外部进程未必遵守 Hadis lease；共享档发现外部变化立即冻结写入并检查，外部 CLI 交接需用户确认旧写者已退出，检测不了所有外部并发写入。需要同时使用时创建独立 Pi fork/副本或以只读查看。崩溃后扫描最后持久化的有效状态，报出截断或非预期修改，禁止静默修改原文件或自动重放任务。`SessionManager.open(path)` 省略自定义 `sessionDir` 时，新建、派生、克隆使用会话 CWD 的默认会话目录。要保留指定目录须显式传入。 [1.8.0 变更](https://github.com/earendil-works/pi/releases/tag/v1.8.0)

<a name="config-transaction"></a>

## 配置读写、外部变更与迁移

1. **读与求值**。作用域、层级和相对路径用 Pi 管理器求值；采集 raw/effective/origin/default 及诊断。独立模式使用应用管理的 agentDir；共享模式选择真实 Pi agentDir。信任决策前只能安全预览。若读取不可信目录的 `sessionDir` 会越界，工作台明确使用受控启动目录，诊断同时记录上游原生规则。
2. **校验与提交**。表单及文本编辑共享固定 schema、字段约束和来源策略。将字段补丁应用到原始最新内容，保留未知键和顺序相关数组/映射。`null`、缺省与移除操作分别建模。写前在目标文件锁内比较 revision，做 schema 与运行语义检查；对可以共用的 Pi 原生锁按上游协议协调，同目录暂存与原子替换并验证有效性，保留权限。对于固定版本或文件系统无法可靠协调的文件，要求单写者或独立档；冲突只给出比较及用户选择。Native SDK 若在运行时会持久化某个设置，要统一通过写入服务或协调该 setter 的落盘行为，同时把会话级切换参数与修改全局默认分开。
3. **应用与回滚**。空闲态按配置表标记立即、原生重载、下次请求、重建 Worker/TUI、仅 CLI 或只读。监听者按原始 revision 去重，坏外部文件保留上一次有效配置和解析诊断。多文件操作（例如包和设置）记录阶段及校验和，以文件锁、日志和新旧一致性检查恢复，回滚前二次比较版本。共享档完成前后均核对 Pi 可读性。凭据备份不可写入普通设置备份。
4. **迁移**。调用 Pi 的上游迁移，展示前后差异、保留原始文件及未知字段；`queueMode`、`websockets`、旧 `skills` 对象、`showCacheMissNotices`、`retry.maxDelayMs` 见[字段表](CONFIG_MAPPING.md#settings-fields)。`openrouter-images` 在 1.8.0 表示 `POST /images`，经证实是旧 Chat Completions 自定义条目时提示改成 `openrouter-chat-images`。官方会在加载 1.7.0 model store 时处理已保存的旧图像模型，用户 `models.json` 的迁移需辨认 API，保留变更确认和回滚。SQL 迁移版本独立。较新的不兼容版本先只读预览，由用户明确选择转换。 [迁移源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/settings-manager.ts) · [发布说明](https://github.com/earendil-works/pi/releases/tag/v1.8.0)

锁协议按文件验证。Pi 的 `settings.json` 有上游文件锁，锁版 MCP 编辑路径直接读改写 `mcp.json`，没有同类锁。Hadis 的修订号检查和原子替换可防止本应用内失去更新；共享文件的外部写入需约定单写窗口。无法确认写入协调时提供只读视图或独立副本。验收同时运行受控的原生 CLI 和应用编辑器，覆盖重复写入、外部改动与恢复提示。 [SettingsManager 文件存储](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/settings-manager.ts#L187-L255) · [MCP 文件编辑](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/extensions/mcp/config.ts#L216-L235)

<a name="security-boundaries"></a>

## 信任、权限与隐私

| 风险面 | 控制点 | 边界与验收 |
| --- | --- | --- |
| 工作区配置和内容 | 把 Pi 原生 trust、Hadis 执行许可、资源来源许可分别建模；规范化 cwd、真实路径和 Windows 大小写/卷/UNC，谨慎处理符号链接和临时路径 | Pi 在信任前会读项目 `sessionDir`，AGENTS/CLAUDE 等普通上下文也可加载。Hadis 浏览模式避免启动未知项目代码，发送前提示包含的上下文，强隔离另行验证 |
| Renderer/数据注入 | Main 限定消息来源、身份、资源句柄、目录和协议；安全渲染 Markdown、代码、Mermaid/SVG、终端输出和 OAuth；随应用固定依赖 | 远程内容不得导航到拥有 Preload 能力的窗口。禁止任意自定义 HTML/JS 进入特权视图，外链仅允许预期协议，终端 OSC URL/剪贴板等按政策限制 |
| Agent 工具 | Worker 在真实执行前依据参数、范围、工具来源与策略进行授权。使用原生 tool pipeline（`tool_call`，含 MCP 和 Codemode 嵌套调用）及可控包装；用户 `!`/`!!`、终端和包管理另立入口 | 允许对话读取、写入、Shell、网络范围的细粒度状态；工具暴露和 MCP 注解不能替代许可。退出及拒绝不会自动继续执行危险操作。上线前通过一致拒绝测试 |
| 任意扩展/子进程 | 扩展是 Node/Bun 可执行代码；受信任配置档、经批准转入 TUI、最小子进程环境及 OS 容器/隔离可作为执行边界 | 扩展可以使用自身系统权限，Worker 分进程和 GUI 门禁不能覆盖直接系统调用。严格模式只有在目标平台隔离有效时可启用；若当前环境无法保证该策略，禁止启动相应工作负载，给出兼容方式 |
| 身份与秘密 | 独立档用 OS Keychain／Credential Manager／可用的 Secret Service 等实现 `CredentialStore`。共享档通过 Pi 原生存储协作，明确原版 `auth.json`、`mcp-auth.json` 的文件可读风险 | 已存秘密仅进入授权后端与官方认证模块；首次键入使用独立受限的凭据界面并立即清除临时值，工作台与 IPC 日志仅收到状态。独立档进入真实 Pi CLI/TUI 若无法接入 OS 凭据适配，默认以无凭据/重新登录方式运行；临时兼容档须另行同意、最小权限且清理可检验。MCP 文件型凭据标识能力需经 M0 实测，不承诺 SDK 与 CLI 自动共享安全存储 |
| 网络/交付 | 确认目标域和有效目的地后连接，OAuth 保持官方数据流，固定 updater 公钥和完整性；型号目录刷新、分享、Bug 上传与真实工具联网有单独入口 | 本地优先允许离线浏览与配置；Pi 的离线开关不能作为网络强隔离。含秘密的 proxy、headers、`!command` 与环境变量单独处理。分享或 Bug 上传需预览并确认目的地，日志按最小内容保留 |

Windows 的 Git Bash/其他 `bash.exe` 在 1.8.0 非 WSL 启动器场景使用 `getShellConfig().commandTransport === "env"` 与 `SHELL_COMMAND_ENV_VAR`。工具和 TUI 正常执行走官方实现；若宿主需用这些导出启动进程，必须按该传输方式兼容。MCP `command` 与 `args` 分离，验收覆盖空格路径与原生 PowerShell。 [Shell 源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/utils/shell.ts) · [Windows 指南](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/windows.md)

独立档启动时由凭据后端报告持久化能力。锁定密钥环、Linux 缺少可用系统安全服务或只能使用降级后端时，提示用户解锁或选用仅本次运行的凭据，禁用静默持久化。需验证应用重启、临时后端丢失及 GUI ↔ TUI 重新授权的界面行为。采用 Electron `safeStorage` 时按所固定的 Electron 版本核对同步与异步后端，Linux 同步 `basic_text` 属于降级路径。 [Electron 凭据存储说明](https://www.electronjs.org/docs/latest/api/safe-storage)

<a name="test-catalog"></a>

## 测试和发布

测试以固定 npm/CLI 包、三个目标平台和机器可判定的 fixture 构建。`FT-*` 行的测试 ID 用 `T-FT-*`，配置用 `T-CFG-*`；两者记录输入、期望、实际结果与版本。验收结果须区分自动、手动依赖、上游限制、待测和失败。本次只核对规格与源数据，所有产品测试均待执行。

| 集成或端到端组 | 必须留下的证据 |
| --- | --- |
| `QA-WORK-01`、`QA-WORK-02` | 跨平台路径与权限 fixture、独立/共享档、文件冲突、外部修改及恢复 diff |
| `QA-CHAT-01`、`QA-CHAT-02`、`QA-CHAT-03` | 合成模型流、工具事件、取消/重试/队列、流重连、命令来源与扩展冲突 |
| `QA-MOD-01`、`QA-MOD-02` | 模拟认证、动态模型目录、定向请求结构及迁移；真实外部服务用受控凭据做发布抽测 |
| `QA-CFG-01`、`QA-CFG-02`、`QA-CFG-03` | M1 验证常用项，M2 逐字段验证缺省/合法/非法/移除、scope、保存与实际应用，格式往返和未知字段保留；并发、断电或进程退出留原文件/恢复路径 |
| `QA-SES-01`、`QA-SES-02`、`QA-CTX-01` | CLI ⇄ SDK 树、不同 CWD/自定义目录、v1/v2/v3、压缩/摘要、导入导出、同 ID、权限与损坏的 golden files |
| `QA-TOOL-01`、`QA-CODE-01`、`QA-MCP-01` | 八个核心工具和内建扩展测试；模拟 stdio/HTTP 有状态与无状态 MCP；调用权限、资源及暴露、登录、子进程清理 |
| `QA-EXT-01`、`QA-RES-01`、`QA-RES-02` | 固定示例（标准 UI、自定义 TUI、工具、Provider、扩展 Flags）、包来源及权限域、动态加载和卸载 |
| `QA-TERM-01`、`QA-TERM-02`、`QA-AUTO-01` | M1 验证最小真实 PTY 入口、同一会话的 GUI ↔ TUI 单写交接和认证回退；M2 验证终端管理、stdio、CLI 帮助、RPC 命令及崩溃恢复 |
| `QA-SEC-01`、`QA-SEC-02` | 信任决策前/拒绝后没有运行 fixture 的项目扩展加载代码，恢复到其他 cwd 时重新校验；假密钥掩码、范围校验、隔离、认证生命周期和发送预览 |
| `QA-REL-01`、`QA-PLUS-01` | 安全安装、升级/回滚、资源解包、中文/英文、键盘、长会话性能、索引可重建及独立元数据恢复 |

### 上游变更检测与发布门禁

- M0 建立可在版本控制中检索的任务与验收记录。每个开发切片登记任务 ID、阶段、依赖、关联 REQ/FT/CFG/测试 ID、预期平台、验证命令或手工操作、结果和证据链接。记录通过、失败、待测及阻塞。脚本验证孤立 ID、没有验证路径的必做条目和锁定清单差异。M1 先验收常用配置和最小 TUI 链路，M2 验收全量可写配置与终端管理。发行阶段依据记录核对证据覆盖哪些版本和平台。
- 每次锁版升级和定期只读检查 GitHub release/tag、npm version/integrity。基线清单记录 commit、schema 哈希、直接和传递包锁及平台标识。依赖更新必须先在固定分支建立兼容差异及回滚包。
- 机器生成差异对照项来自五份 schema 展开后的属性/枚举/默认/范围/必填条件、source-only 字段和官方 env 文档、核心及内建扩展 Slash 注册、CLI 顶层及子命令帮助与源码、RPC unions 和 dispatch、SDK exports/type tests、资源发现规范、会话 entries 及扩展 UI。Provider/工具目录的远端动态数据需要独立快照与刷新 fixture。新键、删除、复制、作用域变化或 default 改变要求补充矩阵映射和验收。将差异报告保存在 CI 工件与版本评审中。
- 固定支持平台分别构建、签名/公证或提供签名校验，记录依赖与许可、SBOM、权限自检、ZIP/安装包完整性、Native/WASM 资源路径及更新通道。Hadis updater 负责随应用更新 Pi。外部 Pi 或自定义 `selfUpdateCommand` 与随包 Pi 的版本分开管理。
- 任一 P0/P1 未通过、未知字段进入配置写入但无映射、覆盖矩阵可操作性未验证、权限或数据损坏问题未关闭，阻断兼容稳定版。证据需可反查到每行测试 ID、运行平台与 Pi commit；[PRD 的门槛](PRD.md#release-gates)适用于该次发布。
