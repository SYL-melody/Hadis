请在当前 Hadis 仓库实施 **M0 依赖与风险验证**。先读根目录 `AGENTS.md`、`docs/M0_VALIDATION.md` 的「当前工作项」，以及 `docs/PRD.md` 的 M0 退出条件。核对仓库根目录、分支、`HEAD` 和工作树差异，保留已有用户改动。首次提交前记录「暂无 HEAD」。首次启动从 M0-1 开始，Issue 待分配时按进度表执行。已有进度时按记录和实际 Git 状态继续。一次推进一个可验收的工作项。按需读取 `ARCHITECTURE.md`、`FEATURE_MATRIX.md`、`CONFIG_MAPPING.md` 的相关章节。M0-2 须读取架构文档的 P-A11 接收端契约和必跑场景。完整工作台按后续里程碑交付，P05 身份来源界面归 M2，正式签名、公证和更新归 M4。

开始、验收、遇到阻塞或主动交接时，将工作项、相关 F/H/P ID、当前 `HEAD` 与未提交改动、已运行的检查、证据和明确的下一步写入 `docs/M0_VALIDATION.md`。压缩后、重开会话、切换环境或开始下一项时，重读 `AGENTS.md`、记录和当前条款，按实际 Git 状态继续。需求或验收确需修改时交由维护者确认。授权或环境缺失时记录受影响条款，并推进其余已授权工作。

**交付与验收**

1. **M0-1 锁定上游和工具链。** 首先确认 `package.json`、npm 锁文件及 `pi-upstream.lock.json` 的现状。使用 `@earendil-works/pi-coding-agent@1.8.0`，对应 tag `v1.8.0`、commit `867444aa64f64a5dd69efe74a620530fa5fd37ea`。建立缺失的清单和锁文件，记录工具链版本、npm 包完整性值和五份 schema 的 SHA-256。核对 SDK 的 Node 要求、Electron 内置 Node、独立 CLI Node、原生模块 ABI 和最低目标 OS。锁文件就绪后用 `npm ci` 验证可复现安装。用 `check:upstream`、`check:config` 发现版本、schema 或基线清单的意外变化。

2. **M0-2 跑通最小 SDK 链路，完成 Hadis 身份验收 H08／P-A11。** 搭建 Electron、React、TypeScript、Vite 原型。桌面端通过受校验的 IPC 将请求交给独立 Engine。验证流式输出、`message_end` 收尾校正、`agent_settled`、取消、JSONL v3 落盘和恢复。

   用 `DefaultResourceLoader.appendSystemPromptOverride` 将固定身份段追加在加载器的原始内容之后，身份声明为 `You are the assistant in the Hadis desktop app. When asked your assistant or app name, identify yourself as Hadis. Pi is the underlying agent engine.`。保留 Pi 的结构化提示和工作区权限检查。使用独立的临时工作区、测试应用数据目录和 Pi `agentDir`。用 Pi `openai-completions` 适配器连接绑定本机回环地址的 HTTP Fake Provider，合成模型设置 `reasoning: false` 和 `compat.supportsMidConvoSystemMessages: false`。在接收端解析已序列化的请求。

   - **身份和上下文。** 在首个请求和工具结果回传请求的生效 `system` 消息中分别断言完整身份声明恰好出现一次。分别检查 `project_context` 中的 `AGENTS.md` 标记及 `addendum` 中的 `.pi/APPEND_SYSTEM.md` 标记，确认来自当前获准的工作区。
   - **Pi 工具往返。** 断言首个请求的 `tools` 声明 Pi `read` 及必填 `path`。让测试端点返回带唯一 ID 的工具调用。通过 Pi `createReadToolDefinition` 和受控 `ReadOperations` 按相对路径读取已授权工作区的真实测试文件，核对下一次模型请求的 `tool` 消息中的 `tool_call_id` 和文件内容。为文件内容和指令标记使用不同的合成值。
   - **场景。** P-A11.1 至 P-A11.3 分别在新建、从已落盘的 JSONL v3 恢复、修改两个指令文件后重载资源时跑完整往返。重载后验证新标记替换旧标记。P-A11.4 验证尚无 Hadis 身份的 v3 会话副本，P-A11.5 验证自定义 `.pi/SYSTEM.md` 前言。两项都跑三项正向断言。P-A11.6 验证未获披露授权时保留 Hadis 身份，项目标记未发送。P-A11.7 保留测试用 `read` 声明，验证真实的工具执行入口拒绝未授权读取，回传同一调用 ID 对应的拒绝结果。
   - **证据。** 保存合成系统字段、工具声明、调用 ID、回传结果和授权状态。身份问答用于体验检查，API 客户端归属用于连接诊断。`test:contracts` 覆盖 P-A11.1 至 P-A11.7。`test:e2e` 从桌面 UI 触发 P-A11.1 至 P-A11.3，在 macOS 至少一种目标架构与 Windows x64 各留证据。按 `docs/M0_VALIDATION.md` 中每个用例和环境的结果格分别记录。

3. **M0-3 验证受控文件和 Shell 边界。** 用临时工作区跑通一次受控编辑或写入。覆盖一次批准后重复提交、拒绝、目标版本变化、越界路径以及经 Codemode 间接发起的操作。受控 Shell 通过隔离自检才启用，缺少可用隔离时验证安全关闭。兼容入口经确认后运行并明确标记。

4. **M0-4 验证 MCP 与凭据存储。** 给 SDK 显式接入原生 MCP 扩展并绑定会话。用本地 MCP 服务和合成 OAuth 验证连接、工具发现、取消、加密落盘和刷新互斥。实测 macOS Keychain 和 Windows DPAPI 路径能封存并解封测试凭据，验证受控模式无明文凭据文件。验证 v1.8.0 同步凭据后端的适配。如果需要最小导出补丁，记录内容、验证结果和移除条件。

5. **M0-5 验证原生 CLI 与独立安装。** 为 **macOS arm64、macOS x64、Windows x64** 配置 CI 作业，用对应的实际环境安装测试包并记录 SHA-256。在无全局 Node.js 的干净环境完成一轮 Fake Provider 对话，用内置运行时冒烟验证同版 Pi 的 Print、JSON、RPC 和 TUI/PTY。检查 WASM、worker、原生模块和安全存储在安装后的使用。

6. **M0-6 交付可续接、可复核的证据。** 建立并运行 `lint`、`typecheck`、`test:unit`、`test:contracts`、`test:e2e`、`check:upstream`、`check:config`、`check:traceability`、`package:smoke`。按架构文档的 GitHub 合并检查设计 `required-checks`，验证漏掉追踪项、跳过适用任务时会失败。按接续流程协调一次无旧聊天的新会话演练，确认能从仓库复原当前任务、已验证项、未完成项和下一步。在 `docs/M0_VALIDATION.md` 逐项记录「通过／失败／未验证」及复现方式。最新候选的证据以 PR 和 Actions 记录为准，核对被测 SHA。仅在已有授权范围内提交、推送或设置仓库规则。失败或未运行的退出条件留待验收，正式功能按各自里程碑判定通过。
