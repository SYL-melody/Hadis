# Hadis 技术架构与交付流程

**基线**　`@earendil-works/pi-coding-agent@1.8.0`，上游 tag `v1.8.0`，commit `867444aa64f64a5dd69efe74a620530fa5fd37ea`。本文件是截至 2026-12-06 的实施规格。技术选型、接口、门禁和脚本名为 Hadis 约定，通过 M0 原型和实施 PR 落实。对应 [PRD](PRD.md)、[功能矩阵](FEATURE_MATRIX.md)、[配置映射](CONFIG_MAPPING.md)。[固定版本发布说明](https://github.com/earendil-works/pi/releases/tag/v1.8.0) · [SDK 声明入口](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/index.ts)

## 1. 架构决定

| 决定 | 实现 |
|---|---|
| 保持 Pi 核心与上游同步 | ESM 依赖精确版本和锁文件。Pi 管理 agent loop、模型、工具语义、会话和扩展。Hadis 负责 GUI、权限策略、持久化索引和流程编排。上游专属类型集中在 `pi-adapter`，不暴露给 renderer |
| GUI 与原生兼容工作流共存 | 主工作台嵌入 SDK。完整 TUI 和官方 Print/JSON/RPC 复用包的 CLI，分别管理运行实例和权限。尽量使用 package exports，若确需补丁则保留独立补丁、合同测试、上游追踪和移除条件 |
| 双平台 | macOS 与 Windows 优先使用实际发行架构做验证。Linux 平台实现从路径、密钥库、进程管理和更新接口接入 |
| 桌面栈 | Electron、React、TypeScript、Vite、shadcn/ui、Tailwind、Zustand；Monaco、react-markdown、React Flow、xterm.js + node-pty；主进程 SQLite；AJV 2020-12 校验 Pi schema，Zod 校验 IPC；Vitest、Playwright、electron-builder |

上游 Coding Agent 包为 MIT。分发 Pi 时附其版权及许可，并收录锁定依赖、Node、WASM、PTY 和终端资产的第三方许可。Hadis 的发布名称、应用 ID、凭据键和更新通道独立。SDK 包声明 Node.js `>=22.19.0`。M0 检查每个直接依赖的实际 engines、Electron 内置 Node、独立 CLI runtime 和 ABI，再锁定构建版本。[Pi 包清单](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/package.json) · [Pi 许可证](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/LICENSE)

```mermaid
flowchart LR
  UI["Renderer · React / Zustand"] -->|typed API| PL["Preload · contextBridge"]
  PL <-->|validated IPC and ports| Main["Electron Main · policy, storage, lifecycle"]
  Main <-->|MessagePort| Eng["Agent Engine · Pi SDK"]
  Main <-->|validated jobs / PTY| Run["Runner · CLI, PTY, packages"]
  Main --> Store[("SQLite · indexes and audit")]
  Main --> Vault["Keychain / DPAPI"]
  Eng --> Session[("Pi JSONL")]
  Eng --> Model["Approved model endpoints"]
  Eng -. approved transport .-> MCP["MCP server"]
  Run -. separate runtime .-> CLI["Bundled Pi CLI"]
```

| 边界 | 拥有 | 接口及权限 |
|---|---|---|
| Renderer | 交互、视图模型、流式缓冲、窗口内草稿 | `sandbox:true`、`contextIsolation:true`、`nodeIntegration:false`。仅调用 preload 白名单。显示 Markdown、ANSI、文件和扩展消息时都将其视为数据 |
| Preload | `window.hadis` 精确方法，事件订阅释放 | 每个方法固定通道与负载。主进程复验 sender、frame、窗口、workspace、session 归属。事件端口绑定单一会话和代次 |
| Electron Main | 窗口、系统对话框、权限规则与审批、配置事务、租约、可信桥接、凭据库、索引、更新 | 只执行登记的工作。拒绝任意 Shell、文件路径、RPC 代理或 URL 的通配 IPC。只允许明确的系统操作 |
| Agent Engine | 每个运行配置／工作区绑定的 `ModelRuntime`、会话 runtime、Pi 文件及事件归约 | 通过 `utilityProcess.fork` 或经 M0 验证的受控专用 Node 进程。启动 cwd 与 env 显式提供，维护串行会话变更队列。所有可访问凭据受进程角色与集成层限制 |
| Runner | `node-pty`、子进程树、包 staging、原生 CLI 模式 | xterm.js 渲染 PTY。交互 TUI 用 PTY；Print/JSON/RPC 使用标准管道，stderr 独立。兼容 runner 按独立配置启动，受控任务绑定审批及执行环境 |

这些进程划分支持崩溃恢复与限制桥接功能。Pi 扩展一旦运行，具备其 Node 进程及操作系统身份的能力。完整隔离由受控入口和已验证的操作系统执行环境负责，详见 [权限策略](#security)。[Electron Security](https://www.electronjs.org/docs/latest/tutorial/security) · [Electron utilityProcess](https://www.electronjs.org/docs/latest/api/utility-process)

<a id="m35-architecture"></a>

### M3.5 界面、品牌与验收边界

1. **设计评审。** 用户确认计划后，M3.5-1 只盘点现状。M3.5-2A 在产品构建之外交付版本化的设计稿、视觉规范与可点击高保真原型，使用本地合成数据，不接生产 IPC、真实凭据或系统操作。首次启动、未连接模型、聊天与审批、全量设置中心都要能在浅色和深色、正常和最小窗口实际预览。交付即暂停。只有[评审记录](M3_5_VALIDATION.md#design-review)中用户明确确认的具体版本才允许进入 M3.5-2B 和后续实现。
2. **复用业务入口。** 2B 起在 Renderer 统一管理颜色、字体、布局、焦点和动效，沿用现有 DTO、动作、事件和窄 IPC。Pi 1.8.0、进程隔离、权限决策、凭据存储、配置兼容及 JSONL 格式不变。切换导航、主题或语言不能重建会话、丢失草稿、重放工具或绕过审批。仍在执行端复核窗口、资源归属、参数、授权与版本，取消后丢弃迟到事件。真实隔离自检未通过时受控 Shell 保持关闭。
3. **按来源显示。** Hadis 自有文案用稳定标识管理中英文，包括主进程对话框、错误摘要和可访问名称。技术标识、参数、路径、终端数据、许可和用户内容保留原值，敏感信息沿用脱敏规则。禁止在渲染出口统一替换字符串。安全告知在决策位置完整可见。参见[显示规则](CONFIG_MAPPING.md#m35-labels)。
4. **验证与追踪。** 按角色和双语可访问名称操作，保留业务与安全断言。核对 [外观](../tests/e2e/m2-appearance.spec.ts)、[设置](../tests/e2e/m2-pi-settings.spec.ts)、[终端](../tests/e2e/m3-terminal.spec.ts)等用例。2B 将 [UI-01 至 UI-08](FEATURE_MATRIX.md#m35-coverage) 及[旧入口与新入口](M3_5_UI_TRACE.md)接入追踪。确认稿、视觉对照、源码、真实 DMG 安装和 H08 模型端证据分别归档。
5. **验证范围。** M3.5 开发期只在本机 macOS arm64 测试，不在 Cloud 或远程 CI 运行。Intel macOS、Windows x64、DPAPI 和远程 CI 逐项标「未验证」。后续合并仍须满足[原检查与分支规则](#merge-gates)，本机结果不能代替这些检查。M4 的签名、更新、回滚和三架构发布要求不变。

### 建议仓库结构

```text
Hadis/
├── AGENTS.md
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── FEATURE_MATRIX.md
│   ├── CONFIG_MAPPING.md
│   ├── M0_CODEX_PROMPT.md
│   └── M0_VALIDATION.md
├── apps/desktop/src/
│   ├── main/
│   ├── preload/
│   └── renderer/
├── packages/
│   ├── contracts/        # Zod IPC、版本化 DTO
│   ├── pi-adapter/       # Pi 公开接口与基线合同测试
│   ├── config/           # Pi schema、差异和映射
│   ├── policy/           # 信任、权限计划、文件操作
│   └── runner/           # PTY、进程、包与受控传输
├── tests/fixtures/       # 合成会话、扩展示例、本地测试服务
├── scripts/             # 上游对照、追踪与打包验证
└── .github/             # Issue、PR、Actions、CODEOWNERS
```

## 2. SDK、扩展与运行生命周期

1. Main 规范化并授权工作区路径，获取项目配置快照和权限分组。启动 Engine 后通过版本握手提交 `workspaceId`、规范化 `cwd`、选定 `agentDir`、策略和配置修订。新旧版本握手不兼容时拒绝挂载并显示可用恢复路线。
2. Engine 显式创建 `SettingsManager`、`ModelRuntime`、`SessionManager` 及资源加载器。在受控流程中先掌握项目文件清单、信任结果、存储位置及加载白名单，再运行资源加载。SDK 的 `SettingsManager.create` 在公共代码中默认视 project trusted 为 true，宿主要显式传入决定，并阻止未经批准的 `DefaultResourceLoader.reload()` 自动安装未就绪的包。
3. 使用 `createAgentSession` 或 `createAgentSessionRuntime` 连接实例。先订阅事件，再 `session.bindExtensions({ uiContext, mode, ... })`，待应用允许的启动步骤结束后接收请求。MCP 的 `session_start` 可以并行建立连接，界面区分可发消息与服务器仍在连接。资源不变时复用同实例，配置需要重建时等待当前工作收敛。
4. 持久化 Pi 已完成的会话条目，向 GUI 发送归约事件。使用 `message_end` 成为最终消息，`agent_settled` 成为 SDK 自动工作终点。显式等待本地持久状态与执行网关的完成。模型使用量、审批和输出分开记录。
5. `AgentSessionRuntime` 可新建、切换、分叉与导入。克隆使用公开 runtime 的当前分支分叉选项，对照原生 clone 行为。每次替换使旧订阅退出、终结旧审批并递增 `generation`，新会话重新握手、绑定扩展和复原快照。关停调用 SDK 对应取消和 dispose，等待扩展和接管的子进程清理，超时后报告异常并关闭进程。

| 能力 | 接入方式 |
|---|---|
| 默认工具、工具开关及自定义工具 | 受控模式用同名 `customTools` 替换需要接管的 Pi ToolDefinition。v1.8.0 先登记内置工具，再用自定义定义覆盖同名项。未接管的本地工具加入强制排除名单。测试注册、重载和历史 tool loadout 恢复。工具选择和实际授权各自计算 |
| 手动 Shell 与 PTY | `!`／`!!` 与模型调用的 Bash 工具入口独立。GUI 仅在注入受控 `BashOperations` 时使用 `executeBash`，按拼接后的命令审批。无法接管的 Bash 命令、PTY 和原生 RPC `bash` 转至显式启动的兼容模式 |
| 启动模型、模型范围 | 调用公开的 `resolveModelScopeWithDiagnostics` 和 `resolveCliModel`，将匹配及诊断映射为 GUI 结果。明确向 SDK 提供 `scopedModels`，只在用户显式覆盖及新会话作用域选择时设置 `model` 或 `thinkingLevel`，恢复由会话选择及能力钳制决定 |
| SDK 内置扩展接线 | 用 `DefaultResourceLoader.extensionFactories` 注册 `createCodemodeExtension()`、`createToolSearchExtension()`、`createMcpExtension()`，以具名 `builtin:...` 元数据保持上游开关和可替换语义。同会话一次绑定。条目只有符合工具荷载与扩展规则才激活 |
| llama.cpp | CLI 内置工厂在 v1.8.0 SDK 根入口无公开 export。P07 可配置兼容 endpoint，管理原生 router、模型装卸和特有发现使用同版 CLI 的 `/llama`。若上游增加公开工厂，再升级为 SDK 直连 |
| 标准 Extension UI | 使用 Pi 已有的 `rpc` 能力级别实现结构化 `select`、`confirm`、`input`、`editor`、通知、标题、状态与文本 widget。回传匹配对话框 ID、会话、代次和限时。需真实终端的组件由 Pi TUI 处理。P10 明令调用图形 MCP 管理器，裸 `/mcp` 在 SDK 的 `rpc` 模式原生只通知状态 |
| 资源、包与终端 | 受控启动用有效配置快照与批准后的资源集合。未就绪的包、临时 `-e` 或可能执行代码的资源在调用 `DefaultResourceLoader.reload` 前被隔离或过滤。若默认 loader 无法在 I/O 前阻止刷新，改用公开 `ResourceLoader` 接口加载已校验的资源。原生 CLI runner 保留路径、manifest、发现与运行参数 |
| 网络与模型配置 | CLI 的进程级 HTTP dispatcher 来自 `main.ts`。独立 SDK 会话需要在对应进程显式配置代理、HTTP idle 和 WebSocket 超时，并测试下载、OAuth、模型、MCP 对各自设置的使用。进程环境与全局 dispatcher 在进程启动时锁定，变更后按配置修订重启 |

预设内置扩展名字须与基线源码一致，验证用户与项目的 `-builtin:...`、`-e builtin:...`、可替换规则、精确工具名和 `noExtensions`。自绘组件按原生 TUI 路径验收。项目的不明扩展严禁在渲染器求值。[SDK 与实例替换](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/sdk.md) · [内置扩展注册](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/extensions/index.ts) · [会话 runtime 实现](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/agent-session-runtime.ts) · [SDK 的 MCP 示例](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/examples/sdk/14-codemode-mcp.ts)

工具展示状态和权限各自测试。`defaultTools`、`getActiveToolNames()` 和 `tools` 一般作用于选择或可见性，`codemode`、`deferred` 工具仍可能间接执行。执行端始终检查最终工具与参数。对于受控模式的「全部禁用」显式指定 `noTools:"all"` 或等效硬禁用状态，并通过间接调用验证。HTTP 代理设置是对应环境变量的回退，已有变量优先。Engine 与 Runner 只继承白名单环境。[工具注册与执行](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/agent-session.ts) · [上游 HTTP 初始化](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/http-dispatcher.ts)

<a id="assistant-identity"></a>

### 工作台的模型身份 · H08

在 Hadis 工作台的资源加载器中，通过 Pi SDK 的 `DefaultResourceLoader.appendSystemPromptOverride` 将原始追加内容和应用管理的身份声明组成追加段。身份文本固定为 `You are the assistant in the Hadis desktop app. When asked your assistant or app name, identify yourself as Hadis. Pi is the underlying agent engine.`。从加载器的原始追加内容重建，避免在 JSONL 历史或现有提示上重复拼接。保留 Pi 的结构化提示生成。`.pi/SYSTEM.md` 沿用 Pi 的前言替换语义，项目指令与追加段各自生效。Hadis 根据当前工作区检查文本披露与工具授权。兼容 CLI 的系统提示随原生启动配置生效。[SDK 追加提示示例](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/examples/sdk/03-custom-prompt.ts#L47) · [系统提示构建](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/system-prompt.ts#L128)

Pi 的项目信任控制项目 `.pi/SYSTEM.md` 与 `.pi/APPEND_SYSTEM.md` 的发现，`AGENTS.md` 有独立的发现路径。受控工作台依据授权决定项目提示来源。需要限制上下文发现时用 `noContextFiles` 关闭默认扫描，按需从获准文件显式构建上下文。[Pi 资源加载与发现](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/resource-loader.ts#L685)

**P-A11 接收端契约。** 使用独立的临时工作区、测试应用数据目录和 Pi `agentDir`。用绑定本机回环地址的 HTTP Fake Provider，通过 Pi `openai-completions` 适配器接收原型或 Engine 发出的真实模型 API 请求。合成模型设置 `reasoning: false` 和 `compat.supportsMidConvoSystemMessages: false`，由 Pi 将生效系统提示合并到请求的 `system` 消息。测试从接收端解析已序列化的请求体。其他提供方接入后按其字段和重放规则验证生效提示。[Chat Completions 序列化](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/ai/src/api/openai-completions.ts#L1111) · [系统消息重放](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/ai/src/utils/transcript.ts#L73)

| 验证内容 | 通过条件 |
|---|---|
| Hadis 身份 | 首个请求及回传工具结果的请求中，接收端解析的生效 `system` 消息各包含且仅包含一次完整的固定身份声明 |
| 工作区上下文 | 两个请求分别在 `project_context` 和 `addendum` 中包含当前获准工作区的 `AGENTS.md` 与 `.pi/APPEND_SYSTEM.md` 独立标记。更新两个文件后重载，在生效 `system` 消息中验证新标记出现、旧标记被替换 |
| Pi 工具 | 首个请求的 `tools` 声明 `read` 及其必填 `path` 参数。测试端点返回带唯一 ID 的工具调用。校验参数后使用 Pi `createReadToolDefinition`，经受控 `ReadOperations` 从授权工作区读取相对路径指向的真实合成文件。回传请求的 `tool` 消息带对应 `tool_call_id` 和测试文件内容。文件内容与指令标记分开生成 |

<a id="p-a11-cases"></a>

#### P-A11 必跑场景

`test:contracts` 逐项覆盖 P-A11.1 至 P-A11.7。`test:e2e` 从桌面实际操作入口在 macOS 至少一种目标架构及 Windows x64 分别完成 P-A11.1 至 P-A11.3。两种环境各留三项证据。[PRD 验收](PRD.md#p-a11)

| 用例 ID | 场景 | 通过条件 |
|---|---|---|
| P-A11.1 | 新建会话 | 跑完身份、工作区上下文、Pi `read` 往返三项接收端断言 |
| P-A11.2 | 从应用已落盘的 JSONL v3 恢复会话 | 恢复后首个请求与回传请求通过同一套三项断言 |
| P-A11.3 | 修改临时工作区的 `AGENTS.md` 和 `.pi/APPEND_SYSTEM.md` 后重载资源 | 跑完三项断言，接收端的生效提示中，新标记替换旧标记 |
| P-A11.4 | 恢复尚无 Hadis 身份的 v3 会话副本 | 恢复后首轮通过三项断言 |
| P-A11.5 | 启用自定义 `.pi/SYSTEM.md` | 接收端保留自定义前言，并通过三项断言 |
| P-A11.6 | 在新会话中关闭项目指令的披露授权 | 接收端首个请求仍含一份 Hadis 身份，项目 `AGENTS.md` 和 `.pi/APPEND_SYSTEM.md` 的两个标记均未发送 |
| P-A11.7 | 通过仍声明的 Pi `read` 请求未授权文件 | 实际执行入口拒绝。接收端看到匹配调用 ID 的拒绝结果，回传中无该文件内容 |

同一测试流程可提供多个用例的证据。按用例、测试层次和运行环境分别记录结果。M0 逐项填入 `docs/M0_VALIDATION.md`，后续里程碑写入各自验收记录，保留 M0 历史。[Pi `read` 实现](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/tools/read.ts#L229)

保留合成请求的系统字段、工具声明、调用 ID 和回传结果，并关联操作授权结果和场景。模型身份问答用于体验检查，API 客户端归属用于连接诊断。M0 测试数据与账户均为合成，工作台上下文来源界面归 M2。[M0 退出条件](PRD.md#m0-exit)

### MCP 连接、认证与生命周期

- 按 Pi 的用户／项目合并、同名扩展注册及 `auth.provider` 语义解析。Native extension options 的 `loadConfig` 只拿当前批准快照。因为它不会限制扩展动态注册的服务器，`createTransport` 仍在创建和重连时授权实际服务器。对最终 `tools/call`、资源读取和协议允许的其它有副作用请求逐项复验。服务器的 `readOnlyHint` 等注解用于预览，授权由 Hadis 规则决定。通知与发现请求使用同一连接的权限范围。
- Pi 的 `updateConfig` 是同步回调。受控模式的持久配置变化从 P10 调用 Main 事务，提交成功后载入新 revision。原生回调在托管模式拒绝越过该事务的写入，`openUrl` 由 Main 验证目标。兼容 TUI 使用原生写入及打开浏览器路径，按启动时显示的操作系统权限运行。
- 将 server ID 与 scope、配置哈希、endpoint、认证身份关联授权。HTTP 验证协议、代理配置、DNS/实际连接与跳转目标。只针对用户批准的本地服务允许 loopback 或私网例外。Pi 的 `auth.provider` 仅可配置于用户层，连接时为要接收该 token 的目标单独授权。OAuth 回调核对来源、state、PKCE 和超时。stdio 以可执行文件和 argv 逐项传递，清理环境、限制 cwd 并掌控子进程生命周期。连接前以真实效果预览，多路暴露的实际调用仍经过同一策略。
- Native MCP 选项的 `credentials` 引用带私有字段的 `McpOAuthCredentialStore`，而本版根 SDK 未公开构造器。M0 首选保留原生扩展，需要时只对锁定版本的 SDK 入口加最小导出补丁，将公开构造器记为上游跟踪项。验证运行时 JS、TypeScript 声明和补丁摘要。Pi 的 `AuthStorageBackend.withLock` 为同步接口。托管 MCP 使用只给受信 Engine 解封的 profile 专用密钥，在该进程内通过带认证的加密和原子替换实现同步后端，并使用原生刷新锁。Main 用系统安全存储封装密钥。跨进程通信保持异步，受控 profile 禁止回落到原生明文 `mcp-auth.json`。
- 若导出补丁不能满足构建门槛，验证公开的 `@earendil-works/pi-mcp/oauth` 和传输适配能否承担受控登录、刷新、连接及权限语义，再在 M0 记录选型。兼容 profile 可以保留原生 MCP 登录和文件，并主动提示其目录以及账号级访问能力。正式发布以受控 MCP 加密落盘、刷新互斥、失败时关闭连接的实测为准。
- `2026-07-28` stateless、自动识别、传统 MCP initialize/工具变化、直连/延迟/脚本/隐藏暴露、资源列表/模板/读取都通过协议 fixture 验证。取消或配置替换时阻止旧连接的迟到结果。

[MCP 手册](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/mcp.md) · [原生 MCP options](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/extensions/mcp/index.ts#L71) · [MCP 凭据类](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/extensions/mcp/oauth.ts) · [公开 pi-mcp 包 exports](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/mcp/package.json)

## 3. IPC、事件与并发

### 通道和数据结构

所有命令有 `requestId`，返回成功或脱敏错误。下例是 Hadis 合约草案。SDK 声明作为 adapter 编译时输入。DTO 数据仅由结构化可克隆值组成，图片、长输出和文件用有范围的引用。

```ts
type RequestMeta = {
  v: 1
  requestId: string
} & (
  | { scope: "app" }
  | { scope: "workspace"; workspaceId: string }
  | { scope: "session"; workspaceId: string; sessionId: string; generation: number }
)

type Result<T> =
  | { ok: true; requestId: string; data: T }
  | { ok: false; requestId: string; error: HadisError }

type HadisError = {
  code: "BAD_INPUT" | "DENIED" | "CONFLICT" | "CANCELLED" | "TIMEOUT"
      | "UNSUPPORTED" | "ENGINE_EXITED" | "AUTH_REQUIRED" | "UPSTREAM"
  messageKey: string
  retryable: boolean
  detailId?: string
}

type FileRef = { id: string; displayName: string; mime: string; byteCount: number }
type AgentInput = {
  text: string
  attachments: FileRef[]
  intent: "send" | "steer" | "followUp"
  draftId: string
}

type EventMeta = {
  v: 1
  workspaceId: string
  sessionId: string
  generation: number
  seq: number
  runId?: string
}
type SessionEvent =
  | { kind: "message.delta"; messageId: string; blockIndex: number; text: string }
  | { kind: "message.final"; message: MessageView }
  | { kind: "tool.updated"; toolCallId: string; parentToolCallId?: string; tool: ToolView }
  | { kind: "approval.changed"; approval: ApprovalView }
  | { kind: "runtime.state"; state: RunView }
  | { kind: "snapshot"; state: SessionView }
type EventEnvelope = EventMeta & SessionEvent
```

`MessageView` 有角色、内容块、时间、用量和 `entryId?`。内容块区分 text、thinking、attachment、toolCall 和扩展摘要。工具输出由 `ToolView` 记录来源、状态、耗时、结果摘要与受控输出引用。权限预览和终端输出也使用有期限且绑定窗口的引用。Pi 的条目 ID 与 Hadis 流期 ID 分开，结束时关联。会话 IPC 使用 Hadis 的实例 ID，不能靠从文件导入的 Pi ID 作为授权凭证。

| IPC 域 | 方法草案 | 约束 |
|---|---|---|
| `workspace` | `pick`、`open`、`list`、`trustPreview`、`setTrust` | 路径由系统对话框授权或已验证的 ID 解引用，后续统一使用 workspace ID |
| `session` | `create`、`list`、`open`、`snapshot`、`rename`、`tree`、`navigate`、`fork`、`clone`、`compact`、`import`、`export` | 导入导出文件由明确选择产生引用。快照带 `generation` 和 `lastSeq` |
| `agent` | `submit`、`abort`、`queueUpdate`、`selectModel`、`selectThinking`、`subscribe` | 接受确认与结束事件分别交付。入口检查 `intent`、发送窗口和当前状态。关闭窗口释放订阅和待审请求 |
| `permission` | `decide`、`listRules`、`revoke`、`audit` | 决定只接受审批 ID、挑战 nonce 和有限选项，参数在 Main 保存 |
| `file` / `terminal` | `preview`、`save`、`requestUndo`；`start`、`input`、`resize`、`kill` | 文件操作带内容修订。终端仅向绑定进程发送数据，设大小上限、去噪、关闭即回收 |
| `config` / `auth` | `read`、`validate`、`commit`、`watch`；`status`、`setSecret`、`login`、`logout` | 无读取明文凭据的 GUI 方法。配置 commit 带范围、版本和变更列表 |
| `resource` / `mcp` | `list`、`planInstall`、`commitInstall`、`reload`；`inspect`、`test`、`connect`、`disconnect`、`setExposure` | 提交时重验规划、来源、哈希和权限。测试连接也受同一目的地策略 |
| `compat` / `app` | `previewLaunch`、`launch`、`stop`、`respondUi`；`version`、`checkUpdate`、`diagnostics` | 仅本机子进程或明确连接的实例，发送和接收上限。原生 RPC wire format 单独桥接 |

### 流式与重入规则

- 命令走 `ipcRenderer.invoke`，高频事件走 `MessagePort`，Main 与 Engine 使用版本化消息。连续 delta 可以在分配对外序号之前合并。事件用序号确认，final、当前审批和持久状态可从一致快照恢复。超过缓冲时重建 snapshot 并续订。原生 JSON/RPC 流使用增量 UTF-8 解码和协议验证，记录污染行及协议错误，原始流独立于诊断留存，界面不把 stderr 或未知文本伪装为协议事件。
- 对每个 session 串行接受变更命令，`requestId` 在会话代次内幂等。批准、用户输入和配置命令可并发进入，执行时重新判断状态。Abort 使用独立控制通路以免卡在队列。完成状态以 `agent_settled`、最终落盘和引用清理为准。
- 建立订阅时由 Main 原子登记游标和快照水位，缓冲该水位之后的事件。客户端应用 `generation + lastSeq`，随后追上缓冲并接实时事件。序号缺口、旧代次或过期游标触发重新获取快照。Engine 重启时由 Main 分配新代次。再次挂载 JSONL 时标明未收敛任务及外部副作用未知状态，用户可在确认结果后重发。
- 会话、文件、扩展包和审批使用显式状态转换。配额、并发、超时和响应类型符合受控策略。运行结束与重启时不自动重放 Shell、上传、安装或有外部副作用的 MCP 调用。

## 4. 存储、事务与迁移

| 所有者 | 数据 | 约定 |
|---|---|---|
| Pi `SessionManager` | JSONL v3，header 记录启动 cwd。分支投影由 `id/parentId` 重建，原生 reopen 以最后一个非 header 条目为叶子。模型、思考、压缩、`context_edit`、分支摘要、标签、用量使用 Pi 原语 | 纯树导航只变更内存叶子。标记摘要或追加一轮后，由追加条目决定重启的活跃位置。索引可重建，源文件写入有跨进程租约 |
| SQLite | `workspaces(id, canonicalPath, trustState)`、`sessions(workspaceId, piId, path, name, lastEntryId, updatedAt, revision)`、`config_revisions(scope, fileKey, sha256, updatedAt)`、`permission_rules(id, grantKey, expiresAt, policyRevision)`、`audit_events(id, ts, actor, targetClass, decision, outcome)` | Session 唯一键采用 workspace、Pi ID 与来源路径策略，导入冲突显示选择。Full Text Search 默认为标题与可选用户授权内容。用事务、WAL、迁移版本和备份。删除、权限撤销同步更新索引及缓存 |
| 用户配置目录 | Hadis 管理的 `pi/` profile、Hadis 偏好、备份、导入日志、会话、兼容 profile | 通过 Electron `app.getPath("userData")` 定位；项目保留现有 `.pi` 结构。默认新 profile 避免更改 `~/.pi/agent`，可显式导入或选互操作目录 |
| 平台安全存储 | 模型凭据、MCP OAuth、敏感配置值。SQLite/配置中只记录引用、显示标签及状态 | 使用 Main 的 Keychain / DPAPI（通过可信适配或 Electron safeStorage 的加密值）。Linux 延后并验证安全后端。不可访问密钥库时提供临时凭据模式 |
| 临时文件 | 大输出、Codemode 图像与导出预览、安装 staging、撤销备份 | 使用目录权限、大小与 TTL。未审批流程清理临时数据，退出时终止相关 runner 和清除句柄 |

- 配置保存使用 scope 与基线哈希比较，解析前验证路径，写临时文件、刷新后原子替换。检查外部写入、权限与 schema。对共享 Pi 配置协调相同锁协议或显式文件交接，文件监听处理自己的提交及外部替换。跨文件迁移用日志记录准备、提交和恢复状态。已提交且待重载单独可见。
- JSONL 首次导入走只读预检，限定体积和每行大小，验证 header、ID、`parentId`、循环、坏尾部和可识别版本，诊断未知条目。原生 `SessionManager.open` 会迁移旧版，加载器也会给缺少换行的末行追加换行，所以只读预览用无写入解析，迁移和修复仅在 staging 副本进行。候选副本和索引按提交日志安装，失败回收候选而保留源文件；显式原地互操作需备份并获得写入租约。租约绑定规范化路径和可验证文件标识，检测外部写入后停止共享写入。按 header cwd、文件身份和项目归属索引，处理 Pi 默认会话目录名编码碰撞。空会话按 Pi 延迟落盘规则显示为尚未保存。
- 临时会话用 `SessionManager.inMemory()`，对话、草稿和内容索引无持久化。临时附件引用有生命周期并可清理。工作区文件、命令产物、经过同意的导出、外部服务记录和最小元数据审计仍受各自策略。
- 模型 `CredentialStore` 注入 `ModelRuntime.create({ credentials, modelsPath, ... })`。对同一 profile/provider，Main 仲裁所有 Engine 的 `modify` 与 `delete`，锁涵盖读取、SDK 执行刷新回调与落盘写入。提交使用 revision 和唯一租约标识，处理刷新、注销和进程退出。单次 token 刷新结果未确认时进入待核对或重新登录，避免重复发起副作用。只有对应提供方请求可解封其凭据，日志、快照和状态响应里只放元信息。

[会话格式](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/session-format.md) · [Pi CredentialStore 接口](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/ai/src/auth/types.ts) · [Electron safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage)

### 导出和分享事务

| 路径 | 内容与提交方式 |
|---|---|
| 活动分支 JSONL | 通过 SDK `exportToJsonl` 序列化当前路径，导出内的 header 使用会话 ID 与当前运行 cwd。其余分支留在原会话 |
| 整树备份 | 在无并发写入的稳定点复制原始已落盘 JSONL，保留所有分支、头部及扩展条目。导入时按原生最后条目恢复；只打开过某个历史节点属于未落盘状态 |
| HTML | 原生 `session.exportToHtml` 包含所有已加载条目、活跃叶子，以及可能的系统提示、工具 schema 和扩展渲染。独立原生 `--export` 从选定文件生成。Hadis 的活动分支 HTML 或脱敏 HTML 使用已裁剪的临时 JSONL 生成，并明确标明范围 |
| Hadis 受控分享 | 先选择和验证接收方，再生成用户审阅的实际载荷。审批绑定文件摘要与大小、访问范围、目的地、账户和配置修订。批准后发送冻结文件，变更、失效或换目标要求重新审批。失败时分别显示取消、明确未发送和结果未知 |

兼容 TUI 的原生 `/share` 中，Radius 上传活动分支 JSONL 及额外的 `pi.share` 元数据，包含系统提示和工具 schema；Gist 上传原生 HTML。GUI 分享在独立 adapter 复用固定版的目标和格式语义。Gist 使用已批准文件和 GitHub CLI，Radius 由有期限的提供方凭据访问已验证目的地。因 Radius 认证不可用触发的自动目的地选择要在预览前确定，已确认后的上传失败不能自动转投其它目标。M3 使用固定协议替身验证 Radius，再用获授权账号核对真实接口。Hadis 的 GUI 预览与原生终端授权拥有独立边界。[JSONL 导出](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/session-export.ts) · [HTML 导出](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/export-html/index.ts) · [原生分享](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/modes/interactive/session-share.ts)

<a id="security"></a>

## 5. 权限与执行

### 审批模型

```ts
type Operation =
  | "file.read" | "file.write" | "shell.run" | "package.install"
  | "extension.activate" | "mcp.connect" | "mcp.call"
  | "network.connect" | "session.share" | "compat.launch"

type ApprovalPlan = {
  id: string
  workspaceId: string
  sessionId?: string
  generation?: number
  operation: Operation
  sourceId: string
  targetSummary: string
  effectDigest: string
  policyRevision: string
  configRevision: string
  expiresAt: number
}
```

1. 可信 I/O 代理从实际操作生成计划并保存完整参数，包括规范化目标、可执行文件、argv、cwd、涉及的文件修订或服务器身份。GUI 展示安全摘要和差异。审批 nonce 绑定窗口、作用域、参数摘要、时限及当前配置。
2. 用户一次批准后，以同一目标与参数消费一次授权。可保存的规则限定工作区、操作、目标与资源版本。高影响操作，例如覆盖敏感文件、命令使用完整主机权限、凭据导出与对外分享，只针对当前已展示的计划。撤销规则、改参、重载、换路径/服务器或资源变更都会触发重验。
3. 真正发起 I/O 之前在执行端复验。Pi 的 `tool_call` 处理链可以改参，扩展也能直接用 Node。因而在最后的操作实现中验证输入、比对审批摘要和有效状态。跨工具的间接调用共用该入口。拒绝、超时与进程退出均写脱敏审计结果。

### 各执行面的实现

| 执行面 | 受控路径 | 兼容路径 |
|---|---|---|
| 文件读写 | 真实路径和目录能力限制，覆盖符号链接、junction、UNC、大小写、相对路径和路径换指向。写入前用可信文件句柄核对内容版本，支持的文件系统上安全替换。无法确立目录或句柄边界时中止 | 原生 Pi 与本地账号权限相同。审计启动、退出和可观察的本地活动 |
| Shell 与 PTY | 受控工具可用时由受限 executor 建立目录、环境、进程树及网络策略。默认以最小环境传递参数。无经验证 OS/容器隔离时关闭 Agent Shell，目录路径与审批只用来决定是否进入兼容模式 | 明确显示拥有本机 Shell 能力，启动一次确认，后续由用户在兼容进程操作。启动前审查已授权工作区和配置，运行 CLI/终端可停止进程树 |
| 扩展与安装 | 只执行受控的内置工厂和经过隔离验证的代码。包查看元数据先行，下载、执行安装脚本、加载分别审批。钉住 npm integrity 或 Git commit，按修订允许。预览只读，staging 失败可恢复 | 运行传统 Node 扩展与安装过程时提示可能访问账户可见资源。与 Main 之间无通用文件、凭据或执行代理 |
| 模型与 MCP | 精确来源与目的地，验证 TLS、重定向、代理和真正连接的地址。授权的远程模型和服务按需获得凭据。禁用项目中的任意认证命令，显式授权的命令由限定 runner 解析，密码遮蔽 | 允许原生 Pi 配置中的命令型凭据、OAuth 和扩展覆盖。兼容 profile 凭用户单独导入或登录。应用的密钥库不直接传给该 profile |
| 页面与终端 | 本地自定义安全协议和严格 CSP。渲染非可信 Markdown 时禁用原始 HTML 或经过受约束的净化。外链、远程图、SVG、Mermaid、OSC 与剪贴板使用限定配置和用户动作 | 原生输出视为终端数据。xterm 限制 OSC 导航/剪贴板等宿主动作，保存与分享使用明确确认 |

Pi 的项目信任能阻止自动加载项目资源。它在原生 CLI 仍会在 trust 前读 `sessionDir`，并独立发现上下文文件。Hadis 的受控路径先检查目录及信任，再选择项目路径和上下文范围。应用密钥加密保护静态文件。以同一个 OS 用户运行的兼容代码可能访问该用户可访问的文件和凭据，具体隔离以操作系统为准。[Pi 安全与 trust](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/security.md) · [扩展工具事件](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/docs/extensions.md#tool_call)

## 6. 上游升级、测试与发布

### 升级一批一审

1. `pi-upstream.lock.json` 记录 Pi npm 名、精确版本、repo、tag、40 位 commit、五份 schema SHA-256，待实施时补 npm dist integrity 与工具链版本。CI 比对 lockfile、依赖和当前快照。Pi AI、MCP 等直接依赖与主 SDK 按其兼容约束一起升级。
2. 单独升级 PR 核对发布说明、配置、CLI/SDK/扩展接口差异、会话版本、许可证和安全修复。扩展已有补丁符号消失时优先迁移到公开 API。对到达未知字段、CLI 新选项、兼容输出变化的测试不允许静默忽略。
3. 在 macOS、Windows 运行 adapter 合约、schema round-trip、会话兼容、假模型、打包和签名验证。批准的试用渠道先试发。失败时撤回候选，按清单发布已签名版本或走恢复安装流程。回滚前检查旧 runtime 能否读取升级后的文件。

### 验证层次

| 检查 | 场景 | 发布证据 |
|---|---|---|
| `check:traceability`、`check:upstream`、`check:config` | 抽取 F/H/P ID、命令/工具/扩展清单、schema 字段及 enum、会话格式。M0 核对已固定的基线、文档映射和本阶段测试，后续里程碑按各自交付范围扩展实现门禁 | PR 汇总有通过状态与变动，等待人工案例显示负责人及执行时机 |
| `typecheck`、`lint`、`test:unit` | TypeScript 严格模式、渲染归约、权限状态、配置应用、平台路径及 Zod/AJV | GitHub Actions 两平台报告；单元测试覆盖拒绝、取消、重试、外部写入及旧数据 |
| `test:contracts` | M0 用固定 Pi 包完成 P-A11 全部场景、受控文件、Shell、MCP 凭据及 CLI 协议的原型检查。后续增加完整扩展、兼容与配置回归 | 记录合成请求的身份、工作区指令、工具往返及授权证据。真实付费 OAuth/云服务按发布计划抽检 |
| `test:e2e` | M0 用 Playwright Electron 从桌面 UI 触发 P-A11 的新建、恢复和资源重载。后续逐步覆盖 P-A01 至 P-A11。原生文件选择器在测试构建可由 Main 测试钩子替换 | M0 在 macOS 至少一种目标架构与 Windows x64 各留报告，保留脱敏 trace 和接收端证据 |
| `package:smoke` | M0 在 macOS arm64、macOS x64、Windows x64 的干净环境安装测试包。验证内置 Node、CLI/PTY、WASM、worker、原生模块、系统安全存储及 Fake Provider 对话 | 测试包的 OS/架构、实际运行时、commit、安装包 SHA-256 和运行结果。正式签名、公证及更新另按 M4 验收 |
| `release:verify` | 签名、macOS 公证、更新元数据与版本，前一版本升级/恢复演练 | 只在标记过的受保护发布环境执行，失败阻断发布 |

M0 在 `docs/M0_VALIDATION.md` 汇总 `lint`、`typecheck`、`test:unit`、`test:contracts`、`test:e2e`、`check:upstream`、`check:config`、`check:traceability`、`package:smoke` 的命令、被测版本、环境和证据路径。按「通过／失败／未验证」逐项记录。在最新候选版本通过退出条件后关闭 M0。[M0 退出条件](PRD.md#m0-exit) · [GitHub 合并检查](#merge-gates)

安装包 macOS 选 DMG 和更新所需 ZIP，包含 Developer ID 签名、公证及嵌套二进制完整性校验。Windows 选 NSIS 并对应用和安装器做 Authenticode 签名，固定 publisher 和升级策略。Node、npm、Pi CLI 及其运行资源随包供应，PTY 原生模块针对 Electron ABI 重建，WASM、assets、worker 和可执行文件检查 ASAR 外路径与签名。Git、Git Bash、gh、rg、fd 及其它可选组件按功能列出可用来源，安装包测试与各能力的依赖检查分别记录。应用自身在无开发工具的机器完成安装及基本使用。

- 存储签名后的更新 manifest 和安装包，使下载端验证架构、通道和摘要。私有源码仓库可输出到公共的二进制分发仓库或公共验证了签名的更新站点。发布凭据仅留在 CI。公开用户可匿名取得对应架构的 feed。内部测试若选私有渠道，则在运行者端控制授权，并与生产通道隔离。
- 打包发行件的 Node 调试与 `RunAsNode` fuse 与开发测试分别管理。Playwright Electron 用独立的测试构建运行；签名的发行件关闭已决定的调试入口，用系统启动与安装 smoke 检查正式安装包。Utility 进程启动不要依赖 Electron `child_process.fork` 的 RunAsNode 行为；Pi CLI 使用随包交付的匹配 Node。
- GitHub Actions 锁定三种发行架构的系统标签和证据，例如 macOS `macos-15` 和 `macos-15-intel`、Windows `windows-2025`（均以项目实际可用的 runner 为准）。签名、公证、真实安装与更新手动验收使用独立受信机器或 job。

[electron-builder 签名](https://www.electron.build/docs/features/code-signing/) · [自动更新与私有源](https://www.electron.build/docs/features/auto-update/) · [Electron Fuses](https://www.electronjs.org/docs/latest/tutorial/fuses) · [Playwright Electron 限制](https://playwright.dev/docs/api/class-electron) · [GitHub Actions runner 架构](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)

<a id="codex-github"></a>

## 7. Codex 与 GitHub 工作流

### 把规格和任务交给 Codex

1. 在 Hadis Git 仓库根目录解压交接包，随首个文档提交保存根目录 `AGENTS.md`、`docs/` 中的四份规格、`M0_CODEX_PROMPT.md` 和 `M0_VALIDATION.md`。仓库已有指导文件时合并适用条款。Codex 桌面版将 Hadis 仓库设为项目的主目录，确认检出包含交接文件的分支。[Codex 项目目录](https://learn.chatgpt.com/docs/projects)
2. 产品范围和退出条件看 PRD，技术与安全约束看架构，覆盖范围按功能和配置对照表查找。M0 的进度、下一步和历史验证证据归 `docs/M0_VALIDATION.md`。GitHub Issue 记录任务负责人、依赖和需要确认的决定，并链接到对应工作项。GitHub Actions 和 PR 的检查结果用于判定当前候选版本能否合并。
3. `AGENTS.md` 保持简短，放接续入口、共用规则和验证要求。Codex 开始运行时从 Git 根目录沿启动目录路径加载项目指南，同目录优先采用非空的 `AGENTS.override.md`。项目指南默认合计上限为 32 KiB，可由配置调整。四份规格当作按任务查阅的普通文件。首次启动、更新指南或更换执行环境后，核对 Codex 的仓库根、当前版本及读到的指南。处理子目录时检查沿途适用的指南。[OpenAI 的 AGENTS.md 发现规则](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
4. 首次启动 M0 时把 `docs/M0_CODEX_PROMPT.md` 正文发给 Codex。默认在一个 M0 任务分支顺序做 M0-1 至 M0-6，每次聚焦一个可验收的工作项。首次进度标为「未开始」时从 M0-1 开始。Issue 待分配时，使用进度表的当前工作项确定范围、F/H/P ID 和验收条件。H08 的接续核对使用 P-A11 原文。后续里程碑可据同样的模板拆 Issue 和 PR。[M0 退出条件](PRD.md#m0-exit) · [Codex 工作实践](https://learn.chatgpt.com/guides/best-practices)

<a id="codex-resume"></a>

### 压缩、中断与换会话后的接续

Codex 会在长会话中自动压缩上下文。CLI 的 `/compact` 也可手动触发。接续流程以 Git 工作区和仓库记录为依据，适用于桌面、CLI 和 Cloud，不要求能观察到压缩事件。[Codex 长会话工作实践](https://learn.chatgpt.com/guides/best-practices#organize-long-running-chats)

**每个工作项开始、验收后、遇到阻塞或主动交接前**，更新当前里程碑进度表的「当前工作项」和对应证据。M0 使用 `docs/M0_VALIDATION.md`，M3.5 使用 [M3.5 进度与验收](M3_5_VALIDATION.md)，同时核对已确认设计版本。写明任务 ID 与规格入口、分支或工作树和 `HEAD`、待提交改动、已实际运行的检查、剩余事项、下一条可执行动作及所需权限。把长日志保存在本地证据目录或 Actions，记录只保存摘要和链接。新会话先核对前置条件。M3.5 遇计划待确认、原型待评审、版本不符或要求改稿时，保持暂停并记录待确认项，不得自动进入下一步。

**开始或恢复时**，先核对 `git rev-parse --show-toplevel`、`git branch --show-current`、`git rev-parse --verify HEAD`、`git status --short --branch`，按需检查 `git diff`、`git diff --cached`、未跟踪文件和最近提交。仅解压的目录可用于只读交接预检，实际开工使用用户选定的 Hadis 仓库根目录。仓库已有 Git 但还无提交时，在进度表记录「暂无 HEAD」并保留已有文件。Issue 待建立时按当前工作项继续。同一工作树可以继续已有改动。新工作树或 Cloud 核对接续提交是否已出现在目标环境。若 `HEAD` 或差异和记录不一致，按当前事实重建进度并保护现有文件。确认工作项、在当前候选上有证据的事项和下一步后再继续。[Codex 工作区模式](https://learn.chatgpt.com/docs/environments/modes) · [Cloud 工作区状态](https://learn.chatgpt.com/docs/environments/cloud-environments)

| 情况 | 接续做法 |
|---|---|
| 自动压缩、主动压缩或打开新对话 | 重读根 `AGENTS.md`、当前工作项和它引用的规格章节。每次开始下一工作项都执行同一动作。H08 按 P-A11 的模型接收端、真实 Pi `read` 往返和工作区上下文三项重新核对 |
| M3.5 设计或范围待定 | 查看[当前工作项](M3_5_VALIDATION.md#current-work-item)和[用户确认的版本](M3_5_VALIDATION.md#design-review)。未确认时不得从分支、提交、测试结果或会话摘要推断授权。缺少本机原件时先核对版本与摘要，再继续已获准的工作。 |
| 应用退出、额度耗尽、命令超时或网络中断 | 回看实际 diff、进程或 Actions 运行状态。根据可用证据确认操作是否完成，再重跑受影响的检查。记录阻塞和重现命令，同时推进独立的已授权工作 |
| 换电脑、工作树、Cloud 或并行接手 | 用准确的 Git 引用交接已提交代码和记录。只在有授权时提交或推送到目标任务分支。保留并标注仍在原工作树的改动。并行任务各有工作树、分支和范围，各自 Issue 保留接续信息，集成人将证据汇总进里程碑记录 |
| 权限、密钥、网络、runner 或目标架构缺失 | 用已批准的环境执行。暂时缺少实测时按「未验证」标记相关条款，写明受影响的工作项、证据缺口和补测方式。测试用合成数据 |
| 聊天摘要、旧 Issue 或实现与规格相冲突 | 用仓库中的规格和实际 diff 核对，修正陈旧记录。真实的范围或验收变更交给维护者裁定，获批后同步相关规格、测试和追踪条目 |

M0 在第一个有实质进展的工作项落盘记录后做一次接续演练。维护者在同一分支和工作树打开一条无旧聊天的 Codex 会话，仅给仓库及任务记录路径。对照 Git 和 `docs/M0_VALIDATION.md`，确认它能复原当前工作项、已验证与未验证事项、约束和下一步，并记录结果。支持 Hook 的环境可在另行审查信任后，以 `SessionStart` 的 `compact` 或 `resume` 来源提示重读记录。文件接续和 GitHub 验收适用于没有 Hook 的环境。[Codex Hooks](https://learn.chatgpt.com/docs/hooks#sessionstart)

**Issue 示例**

```text
标题：F13/H02 在受控模式审批精确文件替换
里程碑：M1
关联：PRD P05 与 P-A03，ARCHITECTURE 权限与执行，F13/H02
范围：文件变更计划、审批、同一版本应用、结果事件
依赖：M0 Pin 及主进程文件能力
验收：精确命中、重复命中、审前外部改写、拒绝、批准一次后重复提交
证据：Vitest 用例 ID，macOS/Windows CI 链接，涉及的文档条款
```

**可直接交给 Codex 的任务提示**

```text
在 Hadis 仓库实现 GitHub Issue #17，交付 F13 和 H02 的文件精确替换审批。
先读根目录 AGENTS.md，以及 docs/PRD.md 的 P05/P-A03、
docs/ARCHITECTURE.md 的 IPC 与权限、docs/FEATURE_MATRIX.md 的 F13/H02。
使用锁定的 Pi 1.8.0 公开工具接口。审批绑定当前文件修订和预览中的变更。
覆盖拒绝、重复提交、审批时目标已改写，以及一次批准后实际落盘。
改动范围是文件操作、应用审批接口及相关测试。保留其他工作区的现有行为。
先运行对应单元及合约检查，再给出用例与 P-A03 的对应，记录未执行项的原因。
在 feature/f13-edit-approval 分支提交。只有本任务显式授权时，
才推送到事先确认的 OWNER/Hadis，并打开目标为 main 的 Draft PR。
交付时附提交 SHA、PR 链接、已执行检查与尚需双平台验证的条款。
```

### 本机 GitHub SSH 与分支推送

**一次配置，由仓库操作者完成。** 先检查已有 SSH key。可复用有目标仓库访问权限的用户 key，也可生成专用 Ed25519 key，设置口令，使用新文件名。以下例子假定使用默认 `id_ed25519` 路径且尚没有该文件。已有时跳过生成，并按现有文件名操作。

```bash
# macOS
ssh-keygen -t ed25519 -C "your-github-email@example.com"
eval "$(ssh-agent -s)"
ssh-add --apple-use-keychain ~/.ssh/id_ed25519
pbcopy < ~/.ssh/id_ed25519.pub
```

```powershell
# Windows PowerShell，使用系统 OpenSSH
ssh-keygen -t ed25519 -C "your-github-email@example.com"
# 若 ssh-agent 服务未启用，在管理员 PowerShell 配置一次
Get-Service ssh-agent | Set-Service -StartupType Manual
Start-Service ssh-agent
# 回到平时用于开发的账户
ssh-add "$HOME/.ssh/id_ed25519"
Get-Content "$HOME/.ssh/id_ed25519.pub" | Set-Clipboard
```

在 GitHub `Settings → SSH and GPG keys → New SSH key` 添加 `.pub` 公钥，组织要求 SAML SSO 时再执行 `Configure SSO`。私钥与口令由系统密钥代理保管。SSH 登录成功后检查账户名是否正确。首次看到主机密钥指纹时与 GitHub 官方指纹比对。Windows 如果 Git 走 Git for Windows 自带的 SSH，可在此仓库设置 `git config --local core.sshCommand C:/Windows/System32/OpenSSH/ssh.exe`，让其使用同一系统 agent；或整套改用 Git Bash 的 agent。

```bash
ssh -T git@github.com
git remote -v
# 仅当已有仓库 origin 需改成目标 SSH URL，先人工核对 OWNER 和仓库名
git remote set-url origin git@github.com:OWNER/Hadis.git
git ls-remote origin
git config --local user.name "Your Name"
git config --local user.email "your-github-email@example.com"
```

`ssh -T` 显示认证成功后仍可能以状态码 1 退出，因为 GitHub 不提供 SSH Shell。`git ls-remote` 验证仓库读取，写入仍取决于 GitHub 角色及 ruleset。团队账户给目标仓库足够的 `Write` 权限。SSH 认证与提交作者身份分别配置。 [生成 SSH key](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/generating-a-new-ssh-key-and-adding-it-to-the-ssh-agent) · [添加公钥](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/adding-a-new-ssh-key-to-your-github-account) · [测试连接与指纹](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/testing-your-ssh-connection) · [组织 SSH SSO](https://docs.github.com/en/authentication/authenticating-with-single-sign-on/authorizing-an-ssh-key-for-use-with-single-sign-on)

**让 Codex 自行推送当前任务。** 用已配置的本机账户打开 Codex 项目。让它确认仓库、remote、当前分支、变更范围和测试。任务提示明确授权提交、推送当前 feature 分支及创建 Draft PR。Codex 的网络、写 `.git` 或 SSH agent 访问仍受当前权限模式、组织策略和审批控制。普通开发保持 workspace 权限；遇到 Git 操作授权按会话允许目标操作。提示词或 `AGENTS.md` 约定可用范围，实际授权由执行环境和 GitHub 决定。

```bash
# CLI 从 Hadis 仓库根目录启动，按实际任务审批 Git 网络操作
codex --sandbox workspace-write --ask-for-approval on-request
```

桌面端选择本地运行以及允许工作区内编辑、按需审批的权限模式。系统弹窗请求时核对执行命令和目标仓库再准许。推送与创建 PR 分别依赖本地 SSH 身份与 GitHub API 身份。

```bash
# gh 需另行登录以调用 PR API，SSH 推送本身只需要 Git 与 SSH 认证
gh auth login --hostname github.com --git-protocol ssh --web --skip-ssh-key
gh auth status --hostname github.com
git switch -c feature/f13-edit-approval
git status --short
# 使用 git add -- <实际修改文件> 暂存已核对的文件
git diff --cached
git commit -m "Add approval for exact file edits"
git push -u origin feature/f13-edit-approval
gh pr create --repo OWNER/Hadis --base main --head feature/f13-edit-approval --draft --title "F13 Approve exact file edits" --body-file work/pr-body.md
```

`work/pr-body.md` 为本地临时文件，用于提交摘要、`Closes #17` 和测试证据。用窄权限操作当前分支，保留 GitHub 上的保护和审查。常见失败按认证、remote、仓库角色、组织 SSO、分支规则、Codex 网络/文件授权的顺序排查。 [Codex 执行权限](https://learn.chatgpt.com/docs/agent-approvals-security) · [gh auth login](https://cli.github.com/manual/gh_auth_login) · [gh pr create](https://cli.github.com/manual/gh_pr_create)

首次检查应包含两边的身份。用 `ssh -T` 看 SSH 实际账户，用 `gh auth status` 看 API 账户，确认两者均可操作目标仓库。若组织阻止本机命令联网或修改 Git 数据，按策略使用组织已批准的 Codex GitHub 连接或其他获授权交付渠道。遇到规则拒绝后记录具体拒绝与已通过的验证，提交本地变更与测试证据供接手。

**Codex Cloud 与 CI。** Cloud 连接 GitHub 并只授权该仓库，在支持的 Codex Cloud 环境中安装锁定依赖、运行可执行的检查、检查差异后走该界面的提交或 PR 操作。Cloud 使用它的连接和会话凭据，与本机 SSH 独立。平台专属 Electron/签名交给 GitHub Actions。常规 CI 仍使用只读 GITHUB_TOKEN。发布或确需自动化写入时，以独立 job 和仓库范围授权对应权限，例如发布用 `contents: write`、创建 PR 用 `pull-requests: write` 并遵守组织设置。需要独立机器人身份时优先使用仅安装到目标仓库的 GitHub App。将权限限制在具体 job，发布证书和生产 secrets 只进入受保护环境。[Codex Cloud](https://learn.chatgpt.com/docs/cloud) · [GitHub Actions token 权限](https://docs.github.com/en/actions/tutorials/authenticate-with-github_token)

<a id="merge-gates"></a>

### GitHub 合并检查

1. **先让检查可运行，再设为必需。** 在 M0 创建并跑通 CI 后，由有权限的维护者将 GitHub Actions 的 `required-checks` 汇总 job 配置为 `main` 的必需检查，要求通过 PR 合并。选择规则集支持的检查来源，限制可绕过角色，启用分支更新要求或合并队列。禁止强推、删除，按团队可用人员设置评审及 CODEOWNERS。受计划或角色限制时记录托管保护未启用，由维护者按同一证据清单复核后合并。[GitHub 规则集及适用计划](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
2. **运行适用的实测任务。** `pull_request` 使用只读 `contents: read`、检出后清除 Git 凭据、锁定 Actions 和工具版本。启用合并队列时增加 `merge_group` 触发。让 `required-checks` 通过 `if: always()` 等待各 `needs`，只有适用的检查都实际运行、成功并生成预期结果才通过。适用任务缺失、跳过、被取消或失败时显式使汇总失败。必需任务将测试失败传到检查结果，整个必需工作流按目标分支触发。M0 结项候选覆盖 H08／P-A11、两种 OS 的桌面实测和三种架构的安装证据。[GitHub 必需检查与跳过行为](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)
3. **防止覆盖遗漏。** `check:traceability` 对照规格、功能和配置清单检查任务声明、涉及路径、F/H/P 及验收 ID、用例入口和适用检查。M0 固定验证六项退出条件及 P-A11 的用例 ID、测试层次和桌面验证环境，分别演练缺一条追踪项和跳过一个适用 job 都会使检查失败。后续按里程碑扩展。改动验收规则、关键用例、工作流或依赖基线时在 PR 明示并由维护者审阅。外部 PR 用合成凭据和本地测试服务。[M0 退出条件](PRD.md#m0-exit) · [P-A11 必跑场景](#p-a11-cases)
4. **按当前候选核对证据。** PR 填写工作项、受影响的 F/H/P ID 和验收 ID、CI 运行链接及待验证条款。核对 PR 源提交和 Actions 实际检出的 SHA。测试合并提交、合并队列提交及源提交的 SHA 各按实际记录。工作树有未提交改动的运行属于本地预检，早期提交的结果属于历史证据。最终结果由最新候选的 PR 检查和 Actions 记录提供，记录最终 CI 链接时使用 PR 或构建产物，避免为了把 SHA 写回同一候选而产生新提交。[GitHub 最新候选检查](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks#required-check-needs-to-succeed-against-the-latest-commit-sha)
5. **发布走独立流程。** 限定受信 tag 和受保护的 `release` environment，审批后签名、公证、生成更新元数据、验证一致性并发布候选。通过条件覆盖配置 schema、兼容行为、上游证据、权限和三个目标架构。[GitHub Actions 密钥与权限](https://docs.github.com/en/actions/tutorials/authenticate-with-github_token)

### 根目录 AGENTS.md 完整示例

以下内容与仓库根目录 [AGENTS.md](../AGENTS.md) 同步。修改任务接续或验收规则时同步更新本示例。

```markdown
# Hadis 项目指引

## 开始工作

- 核对 Hadis 是否在预期的 Git 仓库根目录，读取分支与工作树，保留已有用户修改。首次提交前在进度表记录「暂无 HEAD」。
- 根据 Issue 或进度表的当前工作项明确 F/H/P ID、范围和验收。M0 标为「未开始」时从 M0-1 开始，Issue 可随后补录。
- 浏览 [PRD](docs/PRD.md)、[架构](docs/ARCHITECTURE.md)、[功能矩阵](docs/FEATURE_MATRIX.md) 和 [配置映射](docs/CONFIG_MAPPING.md) 的相关章节。
- 仅在执行 M0 时从 [M0 进度与验收](docs/M0_VALIDATION.md) 选择当前工作项，按 [M0 退出条件](docs/PRD.md#m0-exit) 和 [启动提示词](docs/M0_CODEX_PROMPT.md) 执行。P05 身份来源界面按 M2 交付，正式发布按 M4 验收。
- M0 合并后，从 [M1 进度与验收](docs/M1_VALIDATION.md) 接续最小工作台，按 PRD 的 M1 实施顺序及退出条件验证。
- M1 合入 `main` 后，从 [M2 进度与验收](docs/M2_VALIDATION.md) 接续会话与配置，保留上阶段各平台的实际验收状态。
- M2 合入 `main` 后，从 [M3 进度与验收](docs/M3_VALIDATION.md) 接续 P06、P09、P10、P13 分享和 P14，按各工作项核对实际验收状态。
- M3 已合入 `main`。从 [M3.5 当前工作项](docs/M3_5_VALIDATION.md#current-work-item) 接续 Hadis UI/UX 全面重构与品牌统一。M3-5 仍是 P14。计划确认前暂停，用户明确同意启动后才开始 M3.5-1。M4 另行启动。
- M3.5-2A 交付可预览的设计稿、视觉规范与可点击高保真原型后必须暂停。核对[设计确认记录](docs/M3_5_VALIDATION.md#design-review)，用户明确确认具体版本且与交付物一致，才可进入 M3.5-2B 实现基础组件及后续界面。记录缺失、待修改或版本不符时停在评审。
- 用固定 Pi 源码核对上游行为。真实的范围或验收变更由维护者裁定，获批后同步规格、追踪和测试。

## 任务接续

- 在工作项开始、验收后、遇到阻塞或主动交接前，更新当前任务、分支与 `HEAD`、已有改动、未完成项、检查证据和下一步。M0 的记录写入 [M0 进度与验收](docs/M0_VALIDATION.md)。
- 压缩后、换会话、换环境或每次开始下一工作项，重读本文件、进度记录和当前条款。对照真实 Git 状态确定从哪一步继续。并行子任务保留各自 Issue 和工作树，里程碑记录由集成人更新。详见 [接续流程](docs/ARCHITECTURE.md#codex-resume)。

## 兼容与安全

- 固定 Pi Coding Agent 1.8.0，commit 867444aa64f64a5dd69efe74a620530fa5fd37ea。更换版本需走独立升级 PR。
- 将 Pi 类型、事件和上游补丁集中在 pi-adapter。React 仅使用合约 DTO。
- Renderer 通过窄 IPC 调用主进程。新增通道需校验调用方、数据、资源归属和权限。
- Shell、项目扩展、包、MCP、文件写入和上传遵循所属运行模式和审批契约。
- 改系统提示、资源加载、会话恢复、模型适配或工具授权时复验 H08／P-A11。在新建、恢复、重载三个场景检查模型接收端。初始和回传请求的生效提示各含一次 Hadis 身份及当前 `AGENTS.md`、`.pi/APPEND_SYSTEM.md` 标记，重载后以新标记取代旧标记。用获准的 Pi `read` 读取真实测试文件，凭调用 ID 对照下一请求中的结果。详见 [P-A11 契约](docs/ARCHITECTURE.md#assistant-identity)。
- Hadis 自有界面和无障碍名称按[品牌与配置对照](docs/CONFIG_MAPPING.md#m35-labels)统一中英文。保留技术标识、原文、真实执行目标和本机权限告知。禁止全局替换 Pi。
- Pi JSONL 为会话事实来源。配置保留未知字段，处理版本冲突，保护密钥和真实会话内容。
- 更改前考虑 macOS、Windows、zh-CN 与 en。测试优先使用 fixtures 和本地 Fake Provider。

## 验证与交接

- M0-1 先检查项目清单和锁文件的现状。项目清单及依赖锁建立后用 npm ci 验证。日常检查运行 npm run lint、npm run typecheck、npm run test:unit。
- 改 Pi、配置或 IPC 运行 npm run test:contracts、npm run check:upstream、npm run check:config。
- 改 GUI 运行 npm run test:e2e。改分发运行 npm run package:smoke。
- 运行 npm run check:traceability。关联 Issue、文档段落、F/H/P ID、实现和测试。
- M0 用 test:contracts 跑 P-A11.1 至 P-A11.7，用 test:e2e 在 macOS 至少一种目标架构与 Windows x64 各跑 P-A11.1 至 P-A11.3。package:smoke 覆盖 macOS arm64、macOS x64、Windows x64。记录每个必跑场景和环境的结果，核对最新候选的 CI 证据。详见 [M0 必跑检查](docs/M0_VALIDATION.md#m0-required-checks)。
- M3.5 开发期仅在本机 macOS arm64 测试。维护[入口追踪](docs/M3_5_UI_TRACE.md)和[视觉及测试证据](docs/evidence/m3-5/README.md)，分开核对源码、独立 DMG 和 H08／P-A11 实收请求。Intel macOS、Windows x64、DPAPI、远程 CI 均标「未验证」。保留原有 CI、合并和发布条件。
- 交付列出运行命令、验证结果、验证环境和待执行项。按已得到的授权提交、推送任务分支或创建 Draft PR。由最新候选的 [GitHub 检查](docs/ARCHITECTURE.md#merge-gates) 和维护者决定合并及发布。

## Code Review Rules

- 报告造成跨进程授权扩大、隐藏副作用、会话损坏或配置覆盖的可复现问题。
- 检查操作的末端是否重新验证参数和审批，流式取消后是否会接收旧事件。
- 检查新字段或命令是否具备 GUI/兼容入口、测试与合适的版本记录。
- 核对测试和 CI 变更的实际覆盖，检查省略用例、跳过任务或沿用旧证据是否会让未验收代码被误判为通过。
```
