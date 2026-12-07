# Hadis M2 会话与配置进度与验收

M2 从已合并 M1 的 `origin/main` 开始，合并 SHA 为 `67041b61978c2efd977aa3c3390c5a8ed826743fb90ce70e8f608bbdd13a144e`。[M1 PR #4](https://github.com/SYL-melody/Hadis/pull/4) · [双架构 macOS 验收](https://github.com/SYL-melody/Hadis/actions/runs/47848229159)

| 记录 | 当前值 |
|---|---|
| 当前工作项 | M2-1 P04 本地验收通过，接续 M2-2 P05 |
| 分支与候选 | `codex/m2-session-config`，P04 候选提交以 `git log -1 -- packages/pi-adapter/session-tree.ts` 核对。M1 基线 `67041b6`，开工前工作树干净 |
| 规格 | [M2 退出条件](PRD.md#5-实施顺序与发布条件) · [流程验收](PRD.md#4-跨页面流程验收) · [会话存储](ARCHITECTURE.md#4-存储事务与迁移) |
| 验证状态 | P04 在 macOS 15.6 arm64 本地通过。M1 的 macOS 合并证据见 [M1 记录](M1_VALIDATION.md#m1-installation) |
| 待补测 | M1 Windows x64 安装、桌面核心路径、P-A11 和 DPAPI 未验证，双平台正式结项保留待补测 |
| 下一步 | P05 从获准的上下文来源开始，实施文件浏览、编辑与差异预览，复验 P-A03 和 P-A11 |

| 工作项 | 对应需求与验收 | 状态 |
|---|---|---|
| M2-1 P04 会话树 | F33、F34、F36、F37、P-A05、H08／P-A11。区分内存与落盘叶子，纯切换、摘要、复制、导入和恢复 | macOS arm64 本地通过 |
| M2-2 P05 文件、差异与上下文 | F13–F17、F43、H08、P-A03、P-A11。校验文件权限、审批与撤销，展示实际上下文来源 | 待办 |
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
