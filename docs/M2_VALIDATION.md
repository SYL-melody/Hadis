# Hadis M2 会话与配置进度与验收

M2 从已合并 M1 的 `origin/main` 开始，合并 SHA 为 `67041b61978c2efd977aa3c3390c5a8ed826743fb90ce70e8f608bbdd13a144e`。[M1 PR #4](https://github.com/SYL-melody/Hadis/pull/4) · [双架构 macOS 验收](https://github.com/SYL-melody/Hadis/actions/runs/47848229159)

| 记录 | 当前值 |
|---|---|
| 当前工作项 | P05 本地验收通过，接续 M2-3 P08 设置 |
| 分支与候选 | `codex/m2-session-config`，P04 提交 `9d7366e68f3024388383dfcf584c9afea17785f969b4fbe9a0e9ede94201d75e`，P05 候选以 `git log -1 -- apps/desktop/src/renderer/workspace-context.tsx` 核对 |
| 规格 | [M2 退出条件](PRD.md#5-实施顺序与发布条件) · [流程验收](PRD.md#4-跨页面流程验收) · [会话存储](ARCHITECTURE.md#4-存储事务与迁移) |
| 验证状态 | P04、P05 在 macOS 15.6 arm64 本地通过。M1 的 macOS 合并证据见 [M1 记录](M1_VALIDATION.md#m1-installation) |
| 待补测 | M1 Windows x64 安装、桌面核心路径、P-A11 和 DPAPI 未验证，双平台正式结项保留待补测 |
| 下一步 | P08 先实现用户与项目配置的来源、作用域和修订，继续高级 JSON 编辑、配置迁移、压缩和重载验收 |

| 工作项 | 对应需求与验收 | 状态 |
|---|---|---|
| M2-1 P04 会话树 | F33、F34、F36、F37、P-A05、H08／P-A11。区分内存与落盘叶子，纯切换、摘要、复制、导入和恢复 | macOS arm64 本地通过 |
| M2-2 P05 文件、差异与上下文 | F13–F17、F43、H08、P-A03、P-A11。校验文件权限、审批与撤销，展示实际上下文来源 | macOS arm64 本地通过 |
| M2-3 P08 设置 | F35、F41、F54、P-A04、P-A05。按作用域编辑和回写，测试外部冲突、迁移与重载 | 待办 |
| M2-4 P11 权限与审计 | F42、P-A03、P-A09 受控权限部分。验证作用域、撤销、超时和审计脱敏 | 待办 |
| M2-5 P12 外观与快捷键 | P-A07 的语言、主题、快捷键与输入法路径 | 待办 |
| M2-6 P13 本地导出 | F38、P-A10 本地部分。验证活动分支 JSONL、整树备份、HTML 的范围及预览 | 待办 |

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
