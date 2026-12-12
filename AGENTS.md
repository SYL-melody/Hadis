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
