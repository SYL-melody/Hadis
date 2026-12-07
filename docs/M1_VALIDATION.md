# Hadis M1 最小工作台进度与验收

M1 从 `origin/main` 的 M0 合并提交 `2148644dfcf0da399a8d028aa71c896cfbf4fbec8d252ace7ab1aae515ec3245` 开始，包含 M0-6 `6ee10d8`。开工时工作树干净。历史证据与延期范围继续见 [M0 验收记录](M0_VALIDATION.md#pr-3-macos-acceptance) 和 [M0 合并候选](https://github.com/SYL-melody/Hadis/actions/runs/47685489396)。

## 当前工作项

| 记录 | 当前值 |
|---|---|
| 工作项 | M1 结项，候选安装和核心路径复核 |
| 分支与 HEAD | `codex/m1-workbench`，`21bdd92` 为 M1-4 提交，安装冒烟和验收追踪在工作树 |
| 规格 | [PRD 流程验收](PRD.md#4-跨页面流程验收) · [进程边界](ARCHITECTURE.md#1-架构决定) · [身份契约](ARCHITECTURE.md#assistant-identity) |
| 验收基线 | macOS 15.6 arm64，Node 24.23.0，npm 11.21.3，Electron 45.6.1 |
| 待补测 | M0 的 Windows x64 新候选 P-A11、DPAPI 与安装态实测仍未验证。M1 双平台安装待本阶段候选 |
| 下一步 | 构建 M1 候选安装包，在无全局 Node 的环境验证 P-A01，补齐双平台证据 |
| 更新 | 2026-12-07（Asia/Shanghai） |

## 实施顺序

| 工作项 | 关联 | 独立验收 | 状态 |
|---|---|---|---|
| M1-1 工作区和首次启动 | P01、H01–H03 | 选取与恢复最近目录、重定位和移出、独立读与披露授权、安全配置导入预览、未连接时保留草稿 | macOS arm64 本地通过 |
| M1-2 聊天工作台与审批 | P02、F05–F10、F13、F14、F20、H02、H08、P-A02、P-A03 | 流式与最终校正、临时会话、steering/follow-up、重试停止与重连、附件、读写审批和撤销的核心路径 | macOS arm64 核心路径通过 |
| M1-3 基础会话库 | P03、F31、P-A01、P-A11 | 从 Pi JSONL 查找、搜索和恢复归属当前工作区的会话，普通与临时会话跨重启有实测 | macOS arm64 源码运行通过 |
| M1-4 模型连接和选择 | P07、F25、H06、P-A01 | 连接 Fake Provider 或配置模型，选择模型与思考级别，凭据状态隔离，恢复和失败保留原配置 | macOS arm64 本地通过 |
| M1 结项 | P-A01 至 P-A03、H08／P-A11 | 核对核心路径和 macOS／Windows 内部安装，逐环境记录实际候选和证据 | 未验证 |

逐项记录检查命令、环境、候选和结果。H08 的接收端依 [P-A11 契约](ARCHITECTURE.md#assistant-identity) 核对两次生效系统提示、项目指令和真实 Pi `read`。P05 的上下文来源界面按 M2 验收。

<a id="m1-p01"></a>

## M1-1 本地验收

macOS 15.6 arm64 上从 `2148644` 验证 P01 修改，使用锁定工具链。`lint`、`typecheck`、`check:upstream`、`check:config`、`check:traceability` 均通过，`test:unit` 12 项、`test:contracts` 21 项、`test:e2e` 8 项全部通过。首次桌面跑查到测试定位器错误，修正后复跑全套。记录在 `test-results/m1/p01/logs/`。[P01 桌面用例](../tests/e2e/m1-workspace.spec.ts)

主进程 SQLite 维护最近目录及安全设置。重启后可从最近目录重新授权，校验目录身份，支持重定位与移除索引。移除后原工作区文件仍可读。配置导入核对来源和设置修订，仅应用用户选择的白名单字段。测试验证源文件版本变化被拒绝、合成凭据未进入 SQLite、隐去的配置留在原文件。本轮复验 P-A11 七项合约和三项桌面场景，接收端证据在 `test-results/m1/p01/pa11/`。Windows 未验证。

<a id="m1-p02"></a>

## M1-2 本地验收

候选为 `codex/m1-workbench` 的 M1-2 工作树，在 `a440727` 上验证。系统为 macOS 15.6 (24G84) arm64，使用 Node 24.23.0、npm 11.21.3 与 Electron 45.6.1。

| 验收 | 实测与证据 |
|---|---|
| P-A02 | Pi 的队列先送 steering、再送 follow-up。对 follow-up 返回 overloaded 并观察到一次重试，HTTP 接收端的两次投递共享同一条历史。刷新 Renderer 后可重新取得队列及工具结果。停止后可取回排队文本，迟到分片未进入新的运行或请求。 |
| P-A03 | 在批准对话框期间外部修改后，旧预览失效。拒绝保持磁盘原样，批准只应用预览字节。撤销恢复获批前内容，出现外部写入时报告冲突并保留外部字节。新建文件后可以撤销。持续保留 M0-3 的外部并发风险记录。 |
| F20 | 用真实文件选择控件预览 UTF-8 文本。文本模型对图片在请求发出前拒绝，草稿仍可编辑。移除图片后由模型接收实际文本。支持图片的模型与级别选择由 M1-4 验证。 |
| H08／P-A11 | 合约 1–7、桌面 1–3 通过。模型接收端核对初始与回传请求的 Hadis 身份、当前已授权指令和使用同一调用 ID 的真实 Pi `read`，重载时核对新旧标记。 |

`npm run lint`、`typecheck`、`check:upstream`、`check:config`、`check:traceability` 通过。`npm run test:unit` 通过 12 项，`npm run test:contracts` 通过 21 项，`npm run test:e2e -- --output test-results/m1/p02/e2e` 通过 11 项。首次桌面聚焦运行发现两处对模型消息格式的断言错误，按 OpenAI 内容数组格式修正后复跑全套。检验日志、Playwright 报告、用例观测和 P-A11 HTTP 证据在 `test-results/m1/p02/`。[桌面用例](../tests/e2e/m1-chat.spec.ts)

Windows x64 未验证。使用对应环境、M1 候选和相同的合成服务重跑桌面与合约检查，并保留接收端输出。本轮没有 Windows CI 或安装态实测。

<a id="m1-p03"></a>

## M1-3 本地验收

在 `9884405` 上使用 M1-3 工作树与锁定工具链，macOS 15.6 arm64 的 `lint`、`typecheck`、`check:upstream`、`check:config`、`check:traceability` 通过。单元 12 项、合约 21 项、桌面 13 项通过。

- P-A01 源码运行验证了分段回复被最后一条完整消息校正，普通会话首次对话后落盘、可命名及重启恢复。一次临时对话与草稿在重启后均查不到，检查了会话目录与 SQLite 文件。两平台干净安装验收见结项记录。
- P03 从当前目录及最近目录的 Hadis 自有 Pi JSONL v3 搜索会话。短 ID 冲突提示、用绝对路径消歧、外部文件保持原样。跨工作区恢复先通过两个原生授权，目录移动后显示不可恢复并提供重新定位入口。会话的跨目录分叉及外部导入按后续会话里程碑实施。
- P-A11 合约 1–7 与桌面 1–3 通过。保留初始及回传请求的 Hadis 身份、已授权资源与对应调用 ID 的实际 Pi `read` 证据。

执行 `npm run test:contracts` 与 `npm run test:e2e -- --output test-results/m1/p03/e2e`，日志及证据在 `test-results/m1/p03/`。Windows x64 的同版桌面、P-A11 与安装态未验证。[会话库用例](../tests/e2e/m1-history.spec.ts)

<a id="m1-p07"></a>

## M1-4 本地验收

候选为 `63def70` 上的 M1-4 工作树，macOS 15.6 (24G84) arm64，Node 24.23.0、npm 11.21.3、Electron 45.6.1。

- P07 用两个真实本地 HTTP 服务验证同 ID 的不同提供方。主进程在用户授权后发送合成测试消息，接收端只收到该消息。改用失败端点时保留上次通过的配置与验证时间，确认后才写入 SQLite。
- F25 使用 Pi 范围规则和循环，验证 `:low`、实际 `medium` 请求字段、文本模型钳制为 `off`、逐模型默认、最近选择随 Pi JSONL 恢复，以及模型移除后回退提示。HTTP 接收端收到获准的工作区指令和实际合成图片。
- 本地测试配置使用合成键，检查 SQLite 无该键。真实提供方凭据、OAuth 和全目录按 [Pi 功能对照](FEATURE_MATRIX.md) 的 F24、F26–F28 交付。Windows DPAPI 沿用 M0 的「未验证」记录。

`npm run lint`、`npm run typecheck`、`npm run check:upstream`、`npm run check:config`、`npm run check:traceability` 通过。`npm run test:unit` 12 项、`npm run test:contracts` 21 项、`npm run test:e2e -- --output test-results/m1/p07/e2e` 14 项通过。早期聚焦运行发现保存默认模型导致当前思考级别重置，以及图片 fixture 编码问题，修正后复跑。日志、实测用例观测与 P-A11 接收端证据在 `test-results/m1/p07/`。P-A11 七项合约及三项桌面同初始和回传请求均核对了 Hadis 身份、获准上下文和 Pi `read` 的同一调用 ID。Windows x64 未验证。[P07 桌面用例](../tests/e2e/m1-models.spec.ts)

<a id="m1-installation"></a>

## M1 候选安装与验收

| 验收 | 核心路径证据 |
|---|---|
| P-A01 | [源码恢复与临时会话](../tests/e2e/m1-history.spec.ts) · [共用安装态场景](../tests/package/installed-workbench.ts) |
| P-A02 | [队列、重试、重连与停止](../tests/e2e/m1-chat.spec.ts) |
| P-A03 | [审批失效、拒绝、应用与撤销冲突](../tests/e2e/m1-chat.spec.ts) |

| 环境 | P-A01 安装态 | P-A11 |
|---|---|---|
| darwin-arm64 | 未验证，待构建 M1 候选并运行安装冒烟 | M1-4 合约及桌面已通过 |
| darwin-x64 | 未验证，缺少原生 Intel 环境。使用锁定的 x64 工具链和同一候选构建后重跑 | M1 候选未验证 |
| win32-x64 | 未验证，缺少目标环境。按下述命令构建 NSIS 并在 Windows 测试账户验证 | M1 候选未验证，旧候选见 M0 记录 |

macOS 使用 `HADIS_PACKAGE_STAGE=m1 npm run package:mac` 及 `HADIS_PACKAGE_STAGE=m1 npm run package:smoke`。Windows x64 原生环境使用 `npm run package:win` 及 `npm run package:smoke`。使用独立 Windows 测试账户运行 NSIS 安装和卸载，并用 `npm run test:mcp-platform` 补测真机 DPAPI。测试启动已安装程序时使用系统 PATH 和空应用数据，验证实际找不到全局 Node、npm。按目标记录 `release/m1/<平台>-<架构>/SHA256SUMS` 与 `test-results/m1/<平台>-<架构>/installed-smoke.json`。
