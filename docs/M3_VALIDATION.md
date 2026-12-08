# Hadis M3 扩展与全模式进度与验收

M3 从 `origin/main` 的 M2 合并提交 `f801ce884292fbd042fc638aa7d90ce5b56f5845b47fe9b2d2a63c075c16ead8` 开始。已核对 M2 候选 `50da90e` 和 12 个独立提交进入 `main`。新分支保留了本地 M2 合并及证据复核记录。[PR #5](https://github.com/SYL-melody/Hadis/pull/5) · [M2 双架构验收](M2_VALIDATION.md#m2-merged)

| 记录 | 当前值 |
|---|---|
| 里程碑状态 | 进行中。本次交接范围为 P06／F01 |
| 工作项 | M3-1 P06，F01 原生 Pi TUI 的两种启动布局、交互、缩放与退出已在 macOS arm64 通过 |
| 分支与候选 | `codex/m3-p06-f01` 从 `c06fd79` 创建，保留原开发分支的代码提交 `4b353d8d106a4b49e7a1ae24e6accb6cc315dc06222a6887b98a37941ded403e` 与验收记录提交 `c06fd79`。最新候选和合并记录见 [交接 PR](https://github.com/SYL-melody/Hadis/pulls?q=is%3Apr+head%3Acodex%2Fm3-p06-f01) |
| 待补测 | 以下本机记录的 Intel x64 为「未验证」，双架构 CI 结果见交接 PR。Windows x64 安装、桌面核心路径、P-A11 和 DPAPI 继续「未验证」。P08 扩展网络和 P12 读屏补测沿用 M2 记录 |
| 下一步 | 继续 P06 的终端动作、会话快照与 Shell 条款，再进入 P09 |

| 工作项 | 主要验收 | 状态 |
|---|---|---|
| M3-1 P06 终端 | F01、F11、F12、F22、F23、F55、H02。P-A08、P-A09 的原生 TUI、终端、Shell 与权限路径 | F01 在 macOS arm64 通过，P06 其余条款待实施 |
| M3-2 P09 资源与包 | P-A06、P-A09，发现、信任、安装、激活、重载与自绘 TUI | 待开始 |
| M3-3 P10 MCP | P-A06、P-A09，stdio 与 HTTP、授权、凭据、工具暴露 | 待开始 |
| M3-4 P13 分享 | P-A09、P-A10，冻结的分享预览、目标及问题报告 | 待开始 |
| M3-5 P14 高级运行 | P-A08、P-A09，Print、JSON、RPC、原生调用与权限 | 待开始 |

<a id="m3-p06"></a>

## M3-1 P06 终端

首项验收 F01 和 P-A08／P-A09 的原生 TUI 部分。沿用工作区绑定、单独的本机权限提示和退出清理。以锁定 Pi `--tui-mode` 分别启动 regular 与 fullscreen，使用本地模型完成交互并验证输出、终端缩放和进程退出。[P06](PRD.md#p06-终端) · [F01](FEATURE_MATRIX.md) · [原生终端设置](CONFIG_MAPPING.md)

| 验收 | 实现与测试 | 命令 |
|---|---|---|
| F01、P-A08、P-A09 兼容入口 | [终端 IPC](../packages/contracts/terminal.ts) · [Pi 启动参数](../packages/pi-adapter/cli-runtime.ts) · [双布局桌面验收](../tests/e2e/m3-terminal.spec.ts) | `npm run test:e2e -- --grep 'P-A08 launches the approved native Pi'` |

macOS 15.6 (24G84) arm64，Node 24.23.0、npm 11.21.3、Pi 1.8.0。初次聚焦观测与报告在 `test-results/m3/p06/first/`。在干净候选 `4b353d8` 上复跑并保留独立日志。

| 命令 | 实测结果 |
|---|---|
| `npm run lint`、`npm run typecheck` | 通过 |
| `npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过，核对固定 Pi、五份 schema 和 M3 工作顺序与用例连接 |
| `npm run test:unit` | 17 项通过，包含终端启动布局枚举和 IPC 数据限制 |
| `npm run test:contracts` | 31 项通过，含 P-A11.1 至 P-A11.7 |
| `npm run test:e2e -- --output test-results/m3/p06/4b353d8/electron` | 34 项通过，零跳过，含 F01 两种布局和 P-A11.1 至 P-A11.3 |

Pi 原生 `/settings` 分别显示实际 regular 与 fullscreen。两种布局均验证错误工作区及首次拒绝无 PTY，授权后只启动对应进程并完成一次模型交互。用 `stty` 核对 PTY 从 99×44 缩至 65×35。退出均为 0，核对原 PID 已结束且临时 Pi 配置已清理。工作台的受控 Shell 保持隔离自检规则，在本次环境显示关闭。

证据在 `test-results/m3/p06/4b353d8/`。Playwright 报告 `e2e-report.json` SHA-256 `5a5ace649c3618b47b1dbdf2cf5bff4592e4ff3c86d6a9e39f6ee7d29f595233`。独立复核 P-A11 七个合约、三个桌面场景及两份重载前对照的实际接收请求，核对身份与指令出现次数、重载替换及真实 `read` 匹配结果。`receiver-audit.json` SHA-256 `f729d91a58598eda893d754db4f77fb0f02df713afd19d59e38f34cee4c60f13`。

后续按 P06 补齐复制、粘贴、清屏、中断、关闭确认、会话快照和终端 Shell。原生 Intel 复跑同候选的终端用例，Windows 在兼容终端接入后补做目标机运行与权限验证。保留原有 P-A06、P-A08、P-A09、P-A10 结项要求。

### P06／F01 交接门禁

同仓库的 `codex/m3-p06-f01` 指向 `main` 的 PR 使用 `macos-15` arm64 与 `macos-15-intel` 原生 x64。两架构均执行源码桌面回归及 `HADIS_PACKAGE_STAGE=m2` 的构建、DMG 安装与冒烟。`required-checks` 核对两架构源码和安装态的 regular／fullscreen 原生布局、审批、真实模型交互、PTY 缩放和退出清理，也核对同候选的 H08／P-A11、Keychain 与 M2 核心回归。分支范围在开 PR 前配置，其他分支使用各自的验收矩阵。

本机用锁定工具链执行 `npm run lint`、`npm run typecheck`、`npm run check:traceability` 和 `node --test tests/ci/m0-ci.test.mjs`，全部通过。10 项 CI 测试覆盖同仓库分支限定、缺少安装态布局证据和源码布局不匹配。日志见 `test-results/m3/p06/handoff/prepush/`。

最终 CI 链接、实际检出的 SHA、两架构结果及合并 SHA 记录在 [交接 PR](https://github.com/SYL-melody/Hadis/pulls?q=is%3Apr+head%3Acodex%2Fm3-p06-f01)。证据由 CI 按运行、尝试和架构归档。Windows 项目保持「未验证」。
