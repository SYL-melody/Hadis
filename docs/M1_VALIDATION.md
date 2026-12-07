# Hadis M1 最小工作台进度与验收

M1 从 `origin/main` 的 M0 合并提交 `2148644dfcf0da399a8d028aa71c896cfbf4fbec8d252ace7ab1aae515ec3245` 开始，包含 M0-6 `6ee10d8`。开工时工作树干净。历史证据与延期范围继续见 [M0 验收记录](M0_VALIDATION.md#pr-3-macos-acceptance) 和 [M0 合并候选](https://github.com/SYL-melody/Hadis/actions/runs/47685489396)。

## 当前工作项

| 记录 | 当前值 |
|---|---|
| 工作项 | M1-2，P02 聊天工作台与工具审批 |
| 分支与 HEAD | `codex/m1-workbench`，`2148644`，M1 本地开发 |
| 规格 | [PRD 流程验收](PRD.md#4-跨页面流程验收) · [进程边界](ARCHITECTURE.md#1-架构决定) · [身份契约](ARCHITECTURE.md#assistant-identity) |
| 验收基线 | macOS 15.6 arm64，Node 24.23.0，npm 11.21.3，Electron 45.6.1 |
| 待补测 | M0 的 Windows x64 新候选 P-A11、DPAPI 与安装态实测仍未验证。M1 双平台安装待本阶段候选 |
| 下一步 | 接入 Pi 原生队列与临时会话，完成写入审批和撤销，复跑 P-A02、P-A03 和 P-A11 |
| 更新 | 2026-12-07（Asia/Shanghai） |

## 实施顺序

| 工作项 | 关联 | 独立验收 | 状态 |
|---|---|---|---|
| M1-1 工作区和首次启动 | P01、H01–H03 | 选取与恢复最近目录、重定位和移出、独立读与披露授权、安全配置导入预览、未连接时保留草稿 | macOS arm64 本地通过 |
| M1-2 聊天工作台与审批 | P02、F05–F10、F13、F14、F20、H02、H08、P-A02、P-A03 | 流式与最终校正、临时会话、steering/follow-up、重试停止与重连、附件、读写审批和撤销的核心路径 | 进行中 |
| M1-3 基础会话库 | P03、F31、P-A01、P-A11 | 从 Pi JSONL 查找、搜索和恢复归属当前工作区的会话，普通与临时会话跨重启有实测 | 待办 |
| M1-4 模型连接和选择 | P07、F25、H06、P-A01 | 连接 Fake Provider 或配置模型，选择模型与思考级别，凭据状态隔离，恢复和失败保留原配置 | 待办 |
| M1 结项 | P-A01 至 P-A03、H08／P-A11 | 核对核心路径和 macOS／Windows 内部安装，逐环境记录实际候选和证据 | 未验证 |

逐项记录检查命令、环境、候选和结果。H08 的接收端依 [P-A11 契约](ARCHITECTURE.md#assistant-identity) 核对两次生效系统提示、项目指令和真实 Pi `read`。P05 的上下文来源界面按 M2 验收。

## M1-1 本地验收

macOS 15.6 arm64 上从 `2148644` 验证 P01 修改，使用锁定工具链。`lint`、`typecheck`、`check:upstream`、`check:config`、`check:traceability` 均通过，`test:unit` 12 项、`test:contracts` 21 项、`test:e2e` 8 项全部通过。首次桌面跑查到测试定位器错误，修正后复跑全套。记录在 `test-results/m1/p01/logs/`。[P01 桌面用例](../tests/e2e/m1-workspace.spec.ts)

主进程 SQLite 维护最近目录及安全设置。重启后可从最近目录重新授权，校验目录身份，支持重定位与移除索引。移除后原工作区文件仍可读。配置导入核对来源和设置修订，仅应用用户选择的白名单字段。测试验证源文件版本变化被拒绝、合成凭据未进入 SQLite、隐去的配置留在原文件。本轮复验 P-A11 七项合约和三项桌面场景，接收端证据在 `test-results/m1/p01/pa11/`。Windows 未验证。
