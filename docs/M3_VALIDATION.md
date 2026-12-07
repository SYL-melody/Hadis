# Hadis M3 扩展与全模式进度与验收

M3 从 `origin/main` 的 M2 合并提交 `f801ce884292fbd042fc638aa7d90ce5b56f5845b47fe9b2d2a63c075c16ead8` 开始。已核对 M2 候选 `50da90e` 和 12 个独立提交进入 `main`。新分支保留了本地 M2 合并及证据复核记录。[PR #5](https://github.com/SYL-melody/Hadis/pull/5) · [M2 双架构验收](M2_VALIDATION.md#m2-merged)

| 记录 | 当前值 |
|---|---|
| 工作项 | M3-1 P06，先完成 F01 原生 Pi TUI 的启动布局、交互、缩放和退出 |
| 本地分支与基线 | `codex/m3-extensions-modes`，基线 `f801ce8` |
| 待补测 | Windows x64 安装、桌面核心路径、P-A11 和 DPAPI 为「未验证」。P08 扩展网络和 P12 读屏补测沿用 M2 记录 |
| 下一步 | 完成 F01 双布局后，继续 P06 的终端动作、会话快照与 Shell 条款，再进入 P09 |

| 工作项 | 主要验收 | 状态 |
|---|---|---|
| M3-1 P06 终端 | F01、F11、F12、F22、F23、F55、H02。P-A08、P-A09 的原生 TUI、终端、Shell 与权限路径 | 进行中 |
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

macOS 15.6 arm64 聚焦预检通过，两种布局各完成一轮本地模型对话，原生 PTY 从 99×44 缩至 65×35，退出状态均为 0。初次观测与报告保存在 `test-results/m3/p06/first/`。在本地代码提交上复跑全量适用检查后记录结论。
