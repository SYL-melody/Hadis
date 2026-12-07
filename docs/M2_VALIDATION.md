# Hadis M2 会话与配置进度与验收

M2 从已合并 M1 的 `origin/main` 开始，合并 SHA 为 `67041b61978c2efd977aa3c3390c5a8ed826743fb90ce70e8f608bbdd13a144e`。[M1 PR #4](https://github.com/SYL-melody/Hadis/pull/4) · [双架构 macOS 验收](https://github.com/SYL-melody/Hadis/actions/runs/47848229159)

| 记录 | 当前值 |
|---|---|
| 当前工作项 | M2 macOS 双架构验收通过，[PR #5](https://github.com/SYL-melody/Hadis/pull/5) 已合入 `main` |
| 分支与候选 | `codex/m2-session-config`，PR 候选 `50da90e`。首个本机结项候选 `c9d9b45`，验收记录提交 `faeddca`。P04 为 `9d7366e`，P05 为 `8b6fe28`，P08 为 `ca92ca3`，P11 为 `c7d028b`，P12 为 `ff7bab5`，P13 为 `d0084fa` |
| 规格 | [M2 退出条件](PRD.md#5-实施顺序与发布条件) · [流程验收](PRD.md#4-跨页面流程验收) · [会话存储](ARCHITECTURE.md#4-存储事务与迁移) |
| 验证状态 | `50da90e` 的两种原生 macOS 真实 DMG 安装、核心路径、原生 Keychain、H08／P-A11 和 `required-checks` 全部通过。[最终验收](#m2-merged) |
| 待补测 | Windows x64 安装、桌面核心路径、P-A11 和 DPAPI 继续「未验证」。P08 网络及 P12 实机补测见下方 PR 验收。 |
| 下一步 | 已核对 `origin/main` 为 `f801ce8`，从该基线接续 [M3 P06](M3_VALIDATION.md#m3-p06) |

| 工作项 | 对应需求与验收 | 状态 |
|---|---|---|
| M2-1 P04 会话树 | F33、F34、F36、F37、P-A05、H08／P-A11。区分内存与落盘叶子，纯切换、摘要、复制、导入和恢复 | macOS arm64 本地通过 |
| M2-2 P05 文件、差异与上下文 | F13–F17、F43、H08、P-A03、P-A11。校验文件权限、审批与撤销，展示实际上下文来源 | macOS arm64 本地通过 |
| M2-3 P08 设置 | F35、F41、F54、P-A04、P-A05。按作用域编辑和回写，测试外部冲突、迁移与重载 | macOS arm64 核心路径及配置迁移恢复通过，F54 扩展场景待验收 |
| M2-4 P11 权限与审计 | F42、P-A03、P-A09 受控权限部分。验证作用域、撤销、超时和审计脱敏 | macOS arm64 受控权限本地通过 |
| M2-5 P12 外观与快捷键 | H03、H05、F46、F47、P-A07 的语言、主题、快捷键与输入法路径 | macOS arm64 工作台及 Pi TUI 本地通过，P-A07 完整跨平台流程待验收 |
| M2-6 P13 本地导出 | F38、P-A10 本地部分。验证活动分支 JSONL、整树备份、HTML 的范围及预览 | macOS arm64 本地通过 |

每项验收后记录候选提交、锁定工具链、实际命令与证据路径。按 [接续流程](ARCHITECTURE.md#codex-resume) 核对 Git 状态后再推进下一项。

<a id="m2-p04"></a>

## M2-1 P04 会话树

用 Pi v1.8.0 会话树和上下文投影验证活动路径、标签与重启恢复。用包含旁支、摘要、旧格式和损坏末行的合成数据做 P-A05 验收。会话恢复变化需复验 H08／P-A11 的新建、恢复及资源重载。

| 验收 | 实现与用例 | 命令和证据位置 |
|---|---|---|
| P-A05 | [Pi 树操作](../packages/pi-adapter/session-tree.ts) · [副本导入](../packages/pi-adapter/session-import.ts) · [会话树桌面用例](../tests/e2e/m2-session-tree.spec.ts) · [导入合约](../tests/contracts/session-import.test.ts) | `npm run test:contracts` 与 `npm run test:e2e`，证据在 `test-results/m2/p04/` |
| H08／P-A11 | [新建、恢复与资源重载](../tests/e2e/pa11.spec.ts) · [七项合约](../tests/contracts/pa11.test.ts) | 设置 `HADIS_EVIDENCE_DIR=test-results/m2/p04/pa11` 后运行合约与桌面测试 |

2026-12-07 在 macOS 15.6 (24G84) arm64 使用 Node 24.23.0、npm 11.21.3 和 Pi 1.8.0，测试 `67041b6` 上的 P04 工作树。

| 命令 | 实测结果 |
|---|---|
| `npm run lint`、`npm run typecheck` | 通过。日志 `lint.log`、`typecheck.log` |
| `npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过。锁定 Pi 与五份 schema 核对成功，P04 流程及测试已关联。日志 `upstream.log`、`config.log`、`traceability.log` |
| `npm run test:unit` | 14 项通过。日志 `unit.log` |
| `HADIS_EVIDENCE_DIR=test-results/m2/p04/pa11 npm run test:contracts` | 23 项通过，含 P-A11.1 至 P-A11.7 与两项 JSONL 导入合约。日志 `contracts.log` |
| `HADIS_EVIDENCE_DIR=test-results/m2/p04/pa11 npm run test:e2e -- --output test-results/m2/p04/e2e` | 17 项通过，含三项 P-A05、P-A01 至 P-A03、P-A11.1 至 P-A11.3。日志 `e2e.log`，报告 `e2e-report.json` |

上述日志及 Playwright 观测保存在 `test-results/m2/p04/`。报告 SHA-256 为 `a8864ea11360b452d073f1767619307a23d30644da19d14051b9d209f190bab6`。初跑 fixture 缺少思考级别记录，Pi 恢复时追加了元数据节点。补齐与锁定 SDK 一致的 fixture 后全套复跑通过，初跑记录在 `first/`。

- P-A05 对照锁定 Pi 的树和会话头。v1、v2 迁移只作用于副本，保留未知记录，末行修复、同名二次导入、非法父节点及源文件变化都有断言。纯切换后文件字节一致，重启回到落盘叶子，追加后从新分支恢复。用户消息回编辑器，标签在重启后保留。
- 分叉、克隆和跨目录复制生成新 ID。拒绝跨目录复制后仍停留在原会话，授权后副本含两条分支且 cwd 为目标目录。实际模型接收了摘要和压缩指令，取消的摘要未写入 JSONL。
- P-A11 的合约与桌面接收端记录在 `pa11/`。选中导入分支后还验证了模型只收到该分支的历史、一次 Hadis 身份、当前获准的指令、匹配调用 ID 的 Pi `read` 文件结果，外部会话的历史系统前缀没有进入请求。该轮证据为 `pa11/e2e/darwin-arm64/P-A05.tree-read.json`，SHA-256 `6bb08d7d42320e01670a80e2ff8d13e7f213570bc722a4b89329bad014350101`。

当前 M2 候选的远程 CI、Intel x64 和 Windows x64 均为「未验证」。补测时以同一候选运行合约和桌面用例并保留模型接收端证据。Windows 的 M1 双平台结项缺口沿用 [M1 记录](M1_VALIDATION.md#m1-installation)。

<a id="m2-p05"></a>

## M2-2 P05 文件、差异与上下文

从 `9d7366e` 开始，分别核对工作区读取授权、单次编辑批准及向模型披露指令的授权。复用已批准文件变更的校验和撤销逻辑，文件查看与差异采用 Monaco。上下文来源读取实际用于 Pi 的加载结果，已有 Windows 未验证项沿用。

| 验收 | 实现与用例 | 命令和证据位置 |
|---|---|---|
| P-A03 · F13–F17 | [工作区路径与搜索](../packages/policy/workspace-files.ts) · [受控文件变更](../packages/policy/workspace-edit.ts) · [文件与上下文桌面用例](../tests/e2e/m2-workspace-files.spec.ts) | `npm run test:e2e`，证据在 `test-results/m2/p05/` |
| H08／P-A11 · F43 | [资源加载及来源](../packages/pi-adapter/workspace-resources.ts) · [Git 工作树来源合约](../tests/contracts/workspace-context.test.ts) · [接收端回归](../tests/e2e/pa11.spec.ts) | 设置 `HADIS_EVIDENCE_DIR=test-results/m2/p05/pa11` 后运行合约与桌面测试 |

2026-12-07 在 `9d7366e` 基线上的 P05 工作树测试。系统为 macOS 15.6 (24G84) arm64，Node 24.23.0、npm 11.21.3、Pi 1.8.0。Monaco Editor 固定为 0.58.0，按官方 ESM 文档将编辑器及 JSON worker 随渲染器打包，测试确认 Electron 实际启动了 worker。[Monaco ESM 接入文档](https://github.com/microsoft/monaco-editor/blob/main/docs/integrate-esm.md)

| 命令 | 实测结果 |
|---|---|
| `npm ci --prefer-offline --no-audit --no-fund` | 通过，按更新后的锁文件安装 423 个包。日志 `npm-ci.log` |
| `npm run lint`、`npm run typecheck`、`npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过。日志分别为 `lint.log`、`typecheck.log`、`check-upstream.log`、`check-config.log`、`check-traceability.log` |
| `npm run test:unit` | 14 项通过。日志 `unit.log` |
| `HADIS_EVIDENCE_DIR=test-results/m2/p05/pa11 npm run test:contracts` | 24 项通过，含七项 P-A11、工作树来源去重和 M0-3／M0-4 回归。日志 `contracts.log` |
| `HADIS_EVIDENCE_DIR=test-results/m2/p05/pa11 npm run test:e2e -- --output test-results/m2/p05/e2e` | 19 项通过，含新增文件编辑和实际模型上下文用例、P-A01 至 P-A03、P-A05、P-A11.1 至 P-A11.3。日志 `e2e.log`，报告 `e2e-report.json` |

日志和报告位于 `test-results/m2/p05/`。报告 SHA-256 为 `cdd3c5373b13b6a3d65da18046f44b376ca9b500c543d7daef5c98d14c5ab737`。初跑修改了未保存确认、等待披露变更和 glob 大小写匹配，首次到第三次聚焦运行保存在 `first/`、`second/` 和 `third/`。构建提示 Monaco 延迟加载的 chunk 大于 Vite 默认告警阈值。

- P-A03 使用真实临时文件验证二进制资料、Unicode 查询、忽略规则、glob 大小写、越界和符号链接拒绝。验证过期草稿拒绝、保留或丢弃草稿、拒绝与批准保存、目标文件外部变更时的撤销冲突，以及新建后撤销。工具变更可在工作台打开 Monaco 差异。
- F43 核对用户、祖先、项目、前言与追加段来源，核验 Git worktree 的 `.git` 双向引用后去重。现阶段工作台的模板和 Skills 未加载，来源面板显示「未读取」。
- P-A11 实测增加用户和祖先来源并关闭披露的两轮 `read`。获准来源按顺序进入初始和回传请求，工作区追加段优先于用户同名文件。关闭后请求仍保留 Hadis 身份和同一调用 ID 的文件结果。证据位于 `pa11/e2e/darwin-arm64/P05.approved-sources.json` 和 `P05.disclosure-disabled.json`。Mac Intel、Windows x64 和远程 CI 对 P05 仍为「未验证」。

<a id="m2-p08"></a>

## M2-3 P08 设置

基线 `8b6fe28`。先复用 Pi v1.8.0 的原生配置迁移和层合并，并校验仓库锁定的五份 schema。P-A04 核对坏 JSON、未知字段、源变更和空工具列表，P-A05 核对实际压缩阈值。再接入设置面板、带修订检查的写回和重载。

| 验收 | 实现与用例 | 命令与证据位置 |
|---|---|---|
| P-A04／F41 | [配置校验与原生合并](../packages/pi-adapter/settings-layers.ts) · [作用域写回](../apps/desktop/src/main/pi-settings.ts) · [配置合约](../tests/contracts/pi-settings.test.ts) | `npm run test:contracts`，证据在 `test-results/m2/p08/` |
| P-A04、P-A05／F35 | [桌面设置验收](../tests/e2e/m2-pi-settings.spec.ts) · [接收端回归](../tests/e2e/pa11.spec.ts) | `HADIS_EVIDENCE_DIR=test-results/m2/p08/pa11 npm run test:e2e` |

2026-12-08 在 `8b6fe28` 基线上的 P08 工作树测试。macOS 15.6 (24G84) arm64，Node 24.23.0、npm 11.21.3、Pi 1.8.0。AJV 锁定为 8.20.0，五份 schema 的上游校验和一致。

| 命令 | 实测结果 |
|---|---|
| `npm ci --prefer-offline --no-audit --no-fund` | 通过，安装 423 个依赖包 |
| `npm run lint`、`npm run typecheck`、`npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过 |
| `npm run test:unit` | 14 项通过 |
| `HADIS_EVIDENCE_DIR=test-results/m2/p08/pa11 npm run test:contracts` | 29 项通过，含 5 项 P08 合约和 7 项 P-A11 |
| `HADIS_EVIDENCE_DIR=test-results/m2/p08/pa11 npm run test:e2e -- --output test-results/m2/p08/e2e` | 22 项通过，含 3 项 P08 新用例和 P-A11.1 至 P-A11.3 |
| `npm run test:mcp-platform` | 1 项通过，macOS Keychain 实际封存和解封，多进程刷新及 mock 安全存储关闭回归通过 |

日志及报告位于 `test-results/m2/p08/`。`e2e-report.json` SHA-256 为 `757985a557447e4154e9298ee045a2269ec4384a49ffccd60b4ae683ccc09ccb`。较早的桌面用例暴露了 JSON 草稿替换时的自动包围及用例选取文件名而非状态行的问题，修正后全套复跑通过。

- P-A04 实测旧字段迁移预览、逐文件诊断、保留未知字段、配置信息遮蔽、外部修改后拒绝保存和按新修订合并。原生 Pi 用户层 `read` 与项目空列表合并后仍有 `read`，独立关闭策略移除工具后，模型端收到匹配调用 ID 的拒绝结果，文件未创建。重载后实测 Hadis 身份、最新获准指令和真实 Pi `read`，证据 `pa11/e2e/darwin-arm64/P08.settings-reload.json`，SHA-256 `e0e0682d30a10fc1418a35d19b152d0fb454676ce09c86d9161b93c8f02c532f`。
- P-A05 实测手动压缩在自动压缩关闭时可用，逐模型保留阈值生效。重载后开启自动压缩，接收端实测阈值触发。模型溢出重试、代理与 WebSocket、额外用量与缓存保温实效保留「未验证」。
- 合约使用注入的备份回调见证损坏原文件的字节保留。原生安全存储回归见 `platform.log`。设置界面保存后的原生加密备份读取、恢复和重载由 [M2 结项复验](#m2-local-closure) 补测。
- 回归命令的默认路径曾覆盖本地滚动报告和 M0-4 本地证据副本。P08 回归副本已保存至 `controlled-regressions/`，M0-4 本地副本由 [原 Git 归档](evidence/m0-4/) 恢复，默认 Playwright 报告恢复到 M1 合并前的本地复验归档。后续指定 `HADIS_M03_EVIDENCE_DIR`、`HADIS_M04_EVIDENCE_DIR`、`HADIS_EVIDENCE_DIR` 和 `PLAYWRIGHT_JSON_OUTPUT_FILE`。

当前 P08 的远程 CI、Intel x64 和 Windows x64 均为「未验证」。

<a id="m2-p11"></a>

## M2-4 P11 权限与审计

基线 `ca92ca3`。在工作区权限下复用现有单次审批，增加与目录身份绑定的可撤销规则和脱敏审计。验证最近目录规则、拒绝、超时和撤销后的实际模型工具范围，复跑 H08／P-A11。按各 M2 证据变量分别保存回归工件。

| 验收 | 实现与用例 | 命令和证据位置 |
|---|---|---|
| P-A03／F42 | [记住规则与审计存储](../apps/desktop/src/main/workspace-store.ts) · [桌面权限用例](../tests/e2e/m2-permissions.spec.ts) | `npm run test:e2e` 与 `npm run test:unit`，证据在 `test-results/m2/p11/` |
| P-A09 受控边界 | [单次审批及审计结果](../packages/policy/edit-approvals.ts) · [一次性及超时用例](../tests/unit/controlled-approval.test.ts) · [受控文件合约](../tests/contracts/controlled-edit.test.ts) | `npm run test:unit` 与 `npm run test:contracts` |
| H08／P-A11 | [模型接收端用例](../tests/e2e/pa11.spec.ts) · [继承与撤销场景](../tests/e2e/m2-permissions.spec.ts) | 复验初始和回传请求及配置和权限变更后的实际工具范围 |

2026-12-08 在 `ca92ca3` 基线上的 P11 工作树用 macOS 15.6 (24G84) arm64、Node 24.23.0、npm 11.21.3、Pi 1.8.0 实测。

| 命令 | 实测结果 |
|---|---|
| `npm run lint`、`npm run typecheck`、`npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过 |
| `npm run test:unit` | 14 项通过，核对超时和取消的脱敏结果 |
| `npm run test:contracts` | 29 项通过，含七项 P-A11 及 M0-3、M0-4 合约 |
| `npm run test:e2e -- --output test-results/m2/p11/e2e` | 25 项通过，含 3 项 P11 桌面用例及 P-A11.1 至 P-A11.3 |

日志与报告在 `test-results/m2/p11/`。`PLAYWRIGHT_JSON_OUTPUT_FILE` 指向本阶段 `e2e-report.json`，SHA-256 `b8d6c5706fff0b06c6744ae86f2269992726a56591df8790f2c38702ac85bfb8`。`HADIS_EVIDENCE_DIR`、`HADIS_M03_EVIDENCE_DIR`、`HADIS_M04_EVIDENCE_DIR` 分别指向本阶段 `pa11/`、`m0-3/`、`m0-4/`。

- 在真实临时目录完成文件写入的拒绝和批准。审计分别记录审批和执行。按结果和当前会话筛选后导出 JSON，实测导出只含对应记录，文件路径、内容、聊天及工具调用数据未进入副本。
- 子工作区实测继承读取授权，最近的显式拒绝在重新打开后仍生效。目录同路径替换后旧规则失效。继承时模型端点收到一次 Hadis 身份、获准指令和匹配调用 ID 的真实 Pi `read`。撤销后实时工具清单为空，模型收到匹配 ID 的拒绝结果，文件内容未回传。继承证据 `pa11/e2e/darwin-arm64/P11.inherited-read.json`，SHA-256 `a3a5eaec73d3b9549b0633f1ccf5f38522a64019000f217f291995ed0422da07`。
- 单次票据在取消或到期时消费并写脱敏事件，旧票据复用、目标变化和 Codemode 间接调用回归通过。兼容入口记录审批与执行状态，受控 Shell 继续按隔离自检关闭。

Windows x64、Intel x64 与远程 CI 对 P11 当前候选仍为「未验证」。P-A09 的实际第三方扩展和包以及 Pi 原生 `trust.json` 进程覆盖按兼容入口验收，P11 本地证据覆盖 Hadis 的动作级规则和现有受控入口。

<a id="m2-p12"></a>

## M2-5 P12 外观与快捷键

基线 `c7d028b`。Hadis 的语言、主题、字号、减少动画和 GUI 快捷键属于本机工作台。Pi 的颜色及快捷键使用固定版格式，仅在独立兼容终端中应用。

| 验收 | 实现与用例 | 命令和证据位置 |
|---|---|---|
| P-A07／H05 | [外观与快捷键面板](../apps/desktop/src/renderer/appearance.tsx) · [双语、焦点、终端和组合事件桌面用例](../tests/e2e/m2-appearance.spec.ts) | `npm run test:e2e`，证据在 `test-results/m2/p12/` |
| H03／F46／F47 | [Pi 外观适配](../packages/pi-adapter/appearance.ts) · [主题和快捷键合约](../tests/contracts/pi-appearance.test.ts) | `npm run test:contracts` |

2026-12-08 使用 macOS 15.6 (24G84) arm64、Node 24.23.0、npm 11.21.3、Pi 1.8.0。

| 命令 | 实测结果 |
|---|---|
| `npm ci --prefer-offline --no-audit --no-fund` | 通过，安装 423 个包。因 npm 跳过了 node-pty 安装脚本，对开发安装的 `spawn-helper` 补了执行权限。 |
| `npm run lint`、`npm run typecheck`、`npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过。新增直接使用的 Pi TUI 依赖与锁定 Pi 同为 1.8.0，五份 schema 校验一致。 |
| `npm run test:unit`、`npm run test:contracts` | 分别 14、31 项通过，含七项 P-A11 与两项外观合约。 |
| `npm run test:e2e -- --output test-results/m2/p12/e2e` | 全量复跑 27 项通过，含两项新增 P-A07 与三项 P-A11。报告 `e2e-report.json` 的 SHA-256 为 `71be9b39a60f7f6f6348b6265cf637d7457d680b79d0ce70bbc0d13180ca4a9f`。 |

- 界面中英文及原生菜单切换、字号、深色和减少动画重启后保留。GUI 录制冲突被拒绝，合成组合输入事件未触发发送，真实按下备用键后测试模型收到消息。
- 在独立 Pi TUI 导入并导出自定义 JSON，修改颜色变量后实测渲染为 `rgb(51, 204, 153)`。备用绑定在原生终端发起一轮真实模型交互，正常退出后临时 profile 已清理。聚焦实测的报告和观测在 `test-results/m2/p12/fourth/`。更早的定位失败日志保存在 `first/`、`second/`、`third/` 和 `initial-suite/`。
- H08 的模型接收端记录位于 `test-results/m2/p12/pa11/`。应用配置与独立 Pi TUI 文件分别持久化和加载，未修改锁定 Pi 的发行内容。
- P-A07 的 macOS 实体输入法、系统读屏、Windows Git Bash 与 PowerShell、安装与更新流程在本轮仍为「未验证」。在目标环境用相同候选切换两种语言，按 P-A07 手工走完对应路径。完整更新流程按 M4，扩展自定义动作在其实际注册后按 M3 验收。

<a id="m2-p13"></a>

## M2-6 P13 本地导出

基线 `ff7bab5`。使用含私有旁支、合成配置密钥、历史系统消息和工具结果的会话。以锁定 Pi 序列化活动分支和原生 HTML，整树直接复制稳定的落盘文件。预览绑定当前会话、文件摘要与待保存内容，由系统保存对话框提供目标。

| 验收 | 实现与用例 | 命令和证据位置 |
|---|---|---|
| F38／P-A10 本地部分 | [Pi 导出适配](../packages/pi-adapter/session-export.ts) · [主进程保存和剪贴板](../apps/desktop/src/main/session-export.ts) · [带分支的桌面用例](../tests/e2e/m2-session-export.spec.ts) | `npm run test:e2e`，证据在 `test-results/m2/p13/` |

2026-12-08 使用 macOS 15.6 (24G84) arm64、Node 24.23.0、npm 11.21.3、Pi 1.8.0 实测。运行时的源版本是 `ff7bab5` 加此工作项改动。

| 命令 | 实测结果 |
|---|---|
| `npm run lint`、`npm run typecheck`、`npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过。追踪关联 P-A10 本地用例。 |
| `npm run test:unit`、`npm run test:contracts` | 15 与 31 项通过，包含导出 IPC 拒绝替换目标、字节和摘要，以及 P-A11.1 至 P-A11.7。 |
| `npm run test:e2e -- --output test-results/m2/p13/e2e` | 29 项通过，含 P-A03、P-A04、P-A05、P-A11.1 至 P-A11.3。临时会话用例误判了常驻的禁用恢复按钮，修正后聚焦复跑。报告 SHA-256 `5cc7f0e86d036d0c267e323ef3d3ec31e6e49b88e19ac787aa791513d02a9c5c`。 |
| `npm run test:e2e -- tests/e2e/m2-session-export.spec.ts --output test-results/m2/p13/fourth/e2e` | 三项 P-A10 本地测试全部通过。报告 `fourth/e2e-report.json` 的 SHA-256 为 `bfa084d55721a8296acbfb39d90f5ce1fd4e780429f97e0930bf0a03316ac301`。 |

- 活动 JSONL 使用同版 Pi 打开，叶子与会话标识匹配，私有旁支和其工具结果没有进入文件。整树备份和原始落盘文件逐字节一致。原生 HTML 含两个分支、导入会话的历史系统提示和 `read` 工具定义。测试解码产物核对实际载荷。脱敏 HTML 只保留活动分支的角色顺序，验证合成敏感标记、工具结果与原路径均未进入。
- 用例记录四种文件的真实 SHA-256，并逐一匹配保存前预览。保存选择取消、同名文件保留、源文件外部变化和重新预览后另存均实测。启动清理遗留的私有暂存目录。临时会话显式导出后重启索引仍为空，目标文件保留。系统保存对话框在测试中返回合成选择，剪贴板采用拦截写入以保留本机剪贴板。
- P-A11 的 HTTP 初始和回传观测在 `test-results/m2/p13/pa11/`。原生 HTML 的历史系统字段与实际模型接收的新对话、恢复和重载提示分别核对。第四次聚焦前的测试日志及错误上下文保留。
- P-A10 的 Radius、Gist 和问题报告按 M3 验收。当前候选 Windows x64、Intel x64 和远程 CI 为「未验证」。Windows 补测时用同版 Pi 重跑导出用例并保存四种工件摘要与模型接收端记录。

<a id="m2-local-closure"></a>

## M2 本地结项复验

以 PRD 的 P-A03 至 P-A05、P-A10 本地范围和配置恢复为准，复验 H08／P-A11 的实际模型接收端。

| 验收 | 实现与用例 | 命令与证据位置 |
|---|---|---|
| P-A04 配置升级恢复 | [P08 写回和 Keychain 恢复桌面验证](../tests/e2e/m2-pi-settings.spec.ts) | `npm run test:e2e`，证据在 `test-results/m2/closure/` |
| H08／P-A11 | [七项合约](../tests/contracts/pa11.test.ts) · [三项桌面接收端用例](../tests/e2e/pa11.spec.ts) | `npm run test:contracts`、`npm run test:e2e`，证据在 `test-results/m2/closure/pa11/` |

原生恢复聚焦运行通过，证据见 `test-results/m2/closure/native-retry/`。默认 Playwright Electron 启动器带模拟 Keychain 标志，本用例指定锁定的 Electron 可执行文件并检查模拟标志均未设置。设置界面写回迁移值并生成密文，测试进程只对临时工作区解封并恢复原字节，随后在工作台重载和重启。

2026-12-08 在干净候选 `c9d9b459327a02240599fc711f14144b98a1d966321e487b0b56a6a9ed732128` 上实测，使用 macOS 15.6 (24G84) arm64、Node 24.23.0、npm 11.21.3 和 Pi 1.8.0。命令日志、候选 SHA、工件和证据均在 `test-results/m2/closure/`。四个证据变量 `HADIS_EVIDENCE_DIR`、`HADIS_M03_EVIDENCE_DIR`、`HADIS_M04_EVIDENCE_DIR`、`PLAYWRIGHT_JSON_OUTPUT_FILE` 分别指向此目录下的 `pa11/`、`m0-3/`、`m0-4/`、`e2e-report.json`。

| 命令 | 实测结果 |
|---|---|
| `npm run lint`、`npm run typecheck` | 通过 |
| `npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过，核对 Pi、工具链、五份 schema 和六项需求追踪 |
| `npm run test:unit` | 15 项通过 |
| `npm run test:contracts` | 31 项通过，含 P-A11.1 至 P-A11.7 |
| `npm run test:mcp-platform` | 1 项通过，实测 macOS 原生安全存储及不可用时关闭 |
| `npm run test:e2e -- --output test-results/m2/closure/e2e` | 31 项通过，零跳过。报告 SHA-256 `96698c6b5efeab75c886353e9a7e0737f9ed0438e818993763741b5a67a56c59` |

| 核心流程 | macOS arm64 实测 |
|---|---|
| P-A03 | 审批过期与拒绝、一次性写入、撤销与外部冲突通过 |
| P-A04 | 两层设置、旧值迁移、未知字段保留、坏 JSON 预览、外部冲突、独立禁用工具通过。Keychain 加密备份在临时项目内恢复后重载和重启通过 |
| P-A05 | 分支切换、落盘恢复、派生、摘要、压缩和旧 JSONL 副本迁移通过 |
| P-A10 本地导出 | 活动 JSONL、整树备份、原生及脱敏 HTML、预览失效、临时会话显式导出通过 |
| P-A11.1／P-A11.2／P-A11.3 | 新建、重启恢复和资源重载均通过。实测接收端初始请求和工具回传请求中的 Hadis 身份及当前两个获准文件标记各出现一次。重载替换旧标记，真实 Pi `read` 返回内容与调用 ID 匹配 |

- Keychain 生成了 147 字节的备份密文。原配置和恢复字节的 SHA-256 均为 `b046c763991265d2cb593b601d2b5208a9322de1126aed8f3f461d7a2e84fee6`。观测见 `e2e/m2-pi-settings-P-A04-saves-c0637--reloads-the-restored-bytes/observations.json`。初跑使用默认测试启动器时产品拒绝模拟安全存储，改用原生启动后测试的文件读取接口亦已修正。初跑日志保存在 `focused/`、`second/` 和 `native/`。
- 使用 `node --input-type=module` 独立复核四份桌面 HTTP 观测及用例数，其中包含重载前对照。生成的 `receiver-audit.json` 校验和为 `2d5a41f05c5c047dc66adf9b2cce6b2d1a3e315d51943f5906564b64a297ca82`。
- 远程 CI、Intel x64、Windows x64 对本候选为「未验证」。M1 Windows x64 的安装、桌面核心路径、P-A11 和 DPAPI 继续按 [M1 记录](M1_VALIDATION.md#m1-installation) 补测。M2 目标环境用同候选重跑表中命令和各自安装态检查。
- P08 扩展网络场景以及 P12 实体输入法、系统读屏和更新流程仍待实测。按工作项保留边界，实际分享、问题报告及扩展注册后的动作按 M3，正式应用更新按 M4。

<a id="m2-macos-merge"></a>

## PR #5 macOS 验收

从干净的 `codex/m2-session-config` 开始，已测本地代码候选为 `c9d9b45`，验收记录为 `faeddca`。按维护者确认，仅同仓库 PR #5 从该分支指向 `main` 时选用 macOS arm64 和原生 Intel x64。其它 PR 和手动工作流沿用原范围。两种架构以 `HADIS_PACKAGE_STAGE=m2` 生成独立的 DMG 与 ZIP，安装在临时应用目录并确认系统 PATH 上没有 Node 或 npm。源码与安装态均验收 P-A03 至 P-A05、P-A10 本地导出、原生 Keychain 配置恢复和 H08／P-A11；汇总检查逐一核验同候选、同运行尝试的回归结果及工件摘要。

每次本机复跑选用新的 `test-results/m2/pr5/` 子目录。CI 证据目录包含运行 ID、尝试号和目标架构。Windows x64 安装、桌面核心路径、P-A11 和 DPAPI 继续标为「未验证」，正式应用更新归 M4。[Draft PR #5](https://github.com/SYL-melody/Hadis/pull/5)

Draft 创建时旧配置自动调度过 Windows 源码作业。该旧候选的 `test:mcp-platform` 启动 Electron 替身失败，未产出 Windows 验收证据。PR 范围配置生效后的候选仅调度两种原生 macOS。补测 Windows 时需要复跑系统存储和同候选源码、安装态路径，保留独立证据。[历史 Windows 日志](https://github.com/SYL-melody/Hadis/actions/runs/47874825939/job/146823752041#step:15:50)

### P08 扩展网络补测

| 场景 | 当前证据与剩余条件 |
|---|---|
| 模型上下文溢出 | macOS arm64 本地通过。替身实际返回 HTTP 400，Pi 发送一次摘要请求及一次重试。替身在重试收到原问题和摘要标记，旧首轮上下文已压缩 |
| WebSocket 传输 | 在 `websocket-cached` 设置下，当前 `openai-completions` 回环适配器完成真实 HTTP SSE 对话。真正 WebSocket 握手、断线及回退为「未验证」，补测需支持该能力且获准的提供方 |
| HTTP 代理 | 受控回环模型直接使用绑定的模型 URL，独立代理替身未收到 HTTP 请求。真实转发为「未验证」。当前受控进程没有接入 `httpProxy`，补测需要支持代理的独立运行配置及可记录 CONNECT／HTTP 请求的代理替身 |
| 缓存保温及额外用量 | 用固定 Pi 策略核对当前模型无缓存 TTL、零价格，空闲保温判定为 `stop`，且目录声明流式用量为 false。真实保温请求、额外用量和费用显示为「未验证」，补测需提供可控 TTL、价格和用量的提供方替身 |

本地命令为锁定 Node 执行 `node node_modules/@playwright/test/cli.js test --grep 'recovers a real provider overflow' --output test-results/m2/pr5/p08-network-first/electron`。回归报告 SHA-256 为 `280ac1e79efec489028d7d4e88e492cd2124023e27cee47350e14549f78c16e1`，另用固定 SDK 的 `getPromptCacheTtlMs` 和 `evaluateCacheWarming` 写入同目录 `cache-policy.json`，SHA-256 `7f5ea6038c79a067fc729ecc4fba0c51d4060fbddd94c480c1d06b2cc1004d1a`。

### P12 原生输入法与旁白补测

| 场景 | macOS 15.6 arm64 实测与剩余条件 |
|---|---|
| P-A07 系统拼音与组合键 | 在 `189e973` 的 m2 打包应用里通过 macOS 系统拼音键入，英文和简体中文界面分别发出 `你好` 和 `测试`。组合态及候选确认未发请求，完成选字后单独按 Return 才发送。HTTP 接收端只记两次发送，证据 `test-results/m2/pr5/p12-native/receiver.json`，SHA-256 `b4e14c91a3d04b00b7bf5cda311627ac1a076024c31fee74ed789d2af32d6223` |
| P-A07 VoiceOver | 在系统设置启用旁白，原生辅助功能树公开消息列表、输入区、发送和 Pi 设置控件，输入区可取得焦点。已尝试旁白方向键。第二次独立运行确认系统字幕面板选项已启用，读取字幕窗口超时。完整读屏路径和 Intel 主机输入法为「未验证」，补测在目标 Mac 录制 VoiceOver 语音或字幕面板，连续验证设置、输入、发送和回复朗读。系统旁白已恢复原有关闭状态 |
| 安装及应用更新 | DMG 安装纳入本次验收。正式更新及失败恢复按 M4 验收 |

### macOS arm64 本机安装预检

在干净候选 `189e973c96fa4f547d0ab58c7b02232289f5aa956a5a2d792d45c80abff1f192` 上运行 `HADIS_PACKAGE_STAGE=m2 npm run package:mac` 和 `HADIS_PACKAGE_STAGE=m2 npm run package:smoke`，使用锁定 Node 24.23.0、npm 11.21.3。macOS 15.6 (24G84) 下挂载 DMG、复制到临时应用目录、卸载镜像后启动。系统 PATH 无 Node 或 npm。内置 Pi CLI、PTY 和 16 项安装态桌面回归通过，覆盖核心路径、原生 Keychain 和 P-A11.1 至 P-A11.3。日志与 Playwright 报告在 `test-results/m2/pr5/arm64-install-189e973/`，`installed-smoke.json` SHA-256 为 `2c7a26d6b5cfadbd33f577e16d99af90db9851ec25649f7eb48aac3cbe8430ce`。

| 工件 | SHA-256 |
|---|---|
| `release/m2/darwin-arm64/Hadis-0.0.0-macos-arm64.dmg` | `22901be71ecc57397471bbb6d0fde00d9f22fd713ad6ce3c85d9262cf636d824` |
| `release/m2/darwin-arm64/Hadis-0.0.0-macos-arm64.zip` | `01594a5241c143fe362a5f6eeff2b633b96e644f3af41cfd58e11c412a58bbc1` |

下一步核对 PR 最新候选的双架构 CI 和分支必需检查。此处保留本机预检的独立候选和证据。

### P-A07 干净开发安装的 PTY 修复

`189e973` 的 Intel 源码回归在 P-A07 终端启动处超时，其余 30 项已执行用例通过。使用独立目录执行锁定工具链的 `npm ci --offline --no-audit --no-fund`，本机复现 `node-pty` 包内 `spawn-helper` 权限为 `0644`、实际 PTY 启动报 `posix_spawnp failed.`。将原打包阶段的执行权限设置移至 `npm run build` 的 `prebuild`，覆盖从源码启动和分发构建。独立副本应用脚本后主机架构助手为 `0755`，用 PTY 启动真实子进程并以状态 `0` 退出。安装与前后对照证据见 `test-results/m2/pr5/pty-clean-repro/`。[Intel 失败日志](https://github.com/SYL-melody/Hadis/actions/runs/47875644128/job/146826700715)

### 双架构 CI 尝试与本地复验

此前 PR 候选 `d115b340bb07510f92fd9a35c6c2b3d33dd07f614840cd281e2c1f4b0e88e2af` 在 macOS 15.6 arm64 使用锁定工具链运行 `npm run test:e2e -- --output test-results/m2/pr5/arm64-source-d115b34/electron`，32 项通过。报告 SHA-256 `f9d8c88c8ece89b8ad434561daf9afe9a85add954648381071a63a3992df3934`。在同目录对接收端原始观测独立复核 P-A11.1、P-A11.2、P-A11.3 及重载前对照，核对初始和回传两请求中身份和各指令标记的出现次数、实际读取字节和调用 ID。`receiver-audit.json` SHA-256 `f3c374347d8e5823069e84b9434acf9154d50c9b9c1892e2f5beb2308576a640`。此前 `0a6cd75` 的 macOS arm64 单元 17 项、合约 31 项、系统安全存储 1 项和桌面 32 项通过，证据位于独立目录 `test-results/m2/pr5/arm64-source-0a6cd75/`。

另在 `test-results/m2/pr5/arm64-package-d115b34/checkout/` 干净检出 `d115b34`，执行 `npm ci --offline --no-audit --no-fund`、锁定 Electron 的安装脚本、`HADIS_PACKAGE_STAGE=m2 npm run package:mac` 和 `HADIS_PACKAGE_STAGE=m2 npm run package:smoke`。macOS 15.6 (24G84) arm64 的安装、内置资源、原生 Keychain 和 16 项桌面用例通过。安装证据为同一目录组下 `m2/darwin-arm64/installed-smoke.json`，SHA-256 `3279c434dc6d9690556f11e5311978b6c5d62559c9dc5f4bceee4197a1c9a9a0`。DMG 和 ZIP 保留在该检出目录的 `release/m2/darwin-arm64/`，对应 SHA-256 分别为 `b9e988c9caf3c88392024cd1b14b64ba836b6d780b137f50733ca2903821415e` 和 `05f850b35ddf4fafe4d9f267df70571d1304961522b137f606fdf86d66e3b173`。

首次 CI 尝试的 Intel `package:mac` 在制作 DMG 时因 `hdiutil` 无法卸载构建用设备而失败，`Resource busy` 发生在安装冒烟前。两个架构的源码回归已通过并上传证据。arm64 安装等待托管 runner 超过 16 分钟，首次尝试结束后保留日志和工件，使用 GitHub 的 `Re-run all jobs` 在同一候选启动第二次完整尝试。`required-checks` 要求同一尝试的全部证据。[第二次 CI](https://github.com/SYL-melody/Hadis/actions/runs/47878709413/attempts/2) · [Intel 首次打包日志](https://github.com/SYL-melody/Hadis/actions/runs/47878709413/job/146837432736)

第二次尝试的双架构源码和 arm64 安装通过，三个证据归档保存在 `test-results/m2/pr5/ci-47878709413-2/`。独立复核 28 份真实 HTTP 接收端记录及其摘要，`receiver-audit.json` SHA-256 为 `8c37ec829aec88eb82549f8599c39daa2ffafa44a1afc7c9991ff432d795b2d9`。Intel 的 `package:mac` 通过，安装冒烟从挂载的 DMG 复制应用超过了 `ditto` 的 45 秒时限，被测试以 `SIGTERM` 结束，汇总检查按设计失败。`50da90e` 将复制这一步的时限调整为 150 秒，记录实际耗时，同时保留 DMG、二进制架构和安装后启动的所有要求。CI 增加带独立运行标识的失败报告归档。[Intel 安装日志](https://github.com/SYL-melody/Hadis/actions/runs/47878709413/job/146849598253)

修复后 PR head 为 `50da90ef8fa023b0dce90353ad97bc09a414b3a25fa2010ee829b71918171096`，远程 `refs/pull/5/merge` 为 `97cb4e6f970cff7459a24d6a1bdbe64a6362f9f3e042d0e1f0294a9042052de9`。已运行锁定工具链的 `npm run lint`、`npm run typecheck` 和 `npm run check:traceability`，均通过。相同候选的远程结果已记录在[最终验收](#m2-merged)。

本机用 `50da90e` 的测试代码对已归档的 `d115b34` arm64 DMG 复跑 `HADIS_PACKAGE_STAGE=m2 npm run package:smoke`。复制耗时 10.844 秒，16 项桌面与完整安装冒烟通过。证据和报告在 `test-results/m2/pr5/install-copy-precheck/`，本次复验沿用 `d115b34` 安装包。

<a id="m2-merged"></a>

### 双架构验收与合并

[PR #5](https://github.com/SYL-melody/Hadis/pull/5) 的 [CI](https://github.com/SYL-melody/Hadis/actions/runs/47885269444) 第一次尝试通过全部六项检查，验证 PR head `50da90ef8fa023b0dce90353ad97bc09a414b3a25fa2010ee829b71918171096` 与实际检出 `97cb4e6f970cff7459a24d6a1bdbe64a6362f9f3e042d0e1f0294a9042052de9`。两架构均以 `HADIS_PACKAGE_STAGE=m2` 构建 DMG，并在系统 PATH 无 Node/npm 时实际安装和启动。源码各 32 项桌面用例、安装态各 16 项，P-A03 至 P-A05、P-A10 本地导出、原生 Keychain 回写备份解封及配置字节恢复、H08／P-A11 通过。适用通用检查、七项 P-A11 合约和原生系统安全存储检查通过。

| 实测环境 | 安装复制 | DMG SHA-256 | ZIP SHA-256 |
|---|---|---|---|
| macOS 15.8.2 (24H232) arm64 | 13.114 秒 | `7721134307e38d710837d65e5b17b70162ea15815c7b62ce3458212dba831da5` | `d0583b3a054a2d4dd6ad3b148ff6c9fa4cfc124c1f092050e7eb4dca9ded6f91` |
| macOS 15.7.9 (24G830) Intel x64，Core i7-8700B，Rosetta 为 false | 32.476 秒 | `5d738bcf4a050d5166e3583d881564edcd2040b760795b05659b732466ba03ad` | `7eac85e81a33620153107470ca874409ddff4816e34e529f1459e6dc7936e60f` |

四份证据 ZIP、Playwright 报告及原始接收端记录在 `test-results/m2/pr5/ci-47885269444-1/`。使用锁定 Node 执行 `node scripts/check-ci.mjs verify test-results/m2/pr5/ci-47885269444-1/proofs` 核查候选、尝试及全部证据 SHA-256，输出在 `verify.log`。另独立复核 32 份接收端观测，确认初始与回传各含一次 Hadis 身份、当前获准的工作区指令，以及真实 Pi `read` 的调用 ID 与结果。重载替换旧标记，关闭披露及越界拒绝的反例通过。`receiver-audit.json` SHA-256 为 `3b16fa39f6ab539c48240e6f9482f72d69856028f2600ab8df550702fd873076`。

GitHub 用 merge commit 合并 12 个独立提交。已从 `origin` 拉取并核对 `main` 合并 SHA `f801ce884292fbd042fc638aa7d90ce5b56f5845b47fe9b2d2a63c075c16ead8`、双父提交及候选树一致。Windows x64 与上文 P08、P12 缺少实测的项目继续按各自条款补测。[合并提交](https://github.com/SYL-melody/Hadis/commit/f801ce884292fbd042fc638aa7d90ce5b56f5845b47fe9b2d2a63c075c16ead8)
