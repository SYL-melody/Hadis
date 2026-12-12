# Hadis

Hadis 是一个本地优先的 AI Agent 桌面客户端。你可以在选定的工作区中对话、读取获准的文件、审核编辑，并在重启后继续已保存的会话。

Hadis 将 [Pi Coding Agent SDK](https://github.com/earendil-works/pi/releases/tag/v1.8.0) 1.8.0 嵌入独立的 Agent Engine。Pi 负责 Agent 循环、模型调用、工具、扩展和 JSONL 会话。Hadis 提供 Electron 桌面界面，管理工作区授权、工具审批和凭据存储。固定版本和源码提交见 [上游与工具链锁](pi-upstream.lock.json)。

## 当前进度

[M1 工作台](docs/M1_VALIDATION.md)、[M2 会话与配置](docs/M2_VALIDATION.md) 和 M3 扩展与全模式已合入主线。各平台的实际结果见 [M3 验收记录](docs/M3_VALIDATION.md) 和 [覆盖审计](docs/M3_AUDIT.md)。下表保留 M0 的历史结果。

[PR #8](https://github.com/SYL-melody/Hadis/pull/8) 的 [macOS arm64 验收](https://github.com/SYL-melody/Hadis/actions/runs/48979522607) 已通过。[M3.5 — Hadis UI/UX 全面重构与品牌统一](docs/M3_5_VALIDATION.md#current-work-item)的计划已经获准，[PR #9](https://github.com/SYL-melody/Hadis/pull/9) 仍受 Windows 检查阻塞。本分支保留[现状审计](docs/evidence/m3-5/audit/README.md)和独立的[设计评审页与打开方法](design/m3-5/README.md)。A 1.0「纸白与松绿」已获用户明确确认，M3.5-2B 基础组件已通过本机验收，等待用户查看。正式工作台尚未迁移。用 `npm run preview:ui` 生成[离线组件预览](docs/M3_5_COMPONENTS.md)。

M3.5 开发期仅在本机 macOS arm64 复验源码和独立 DMG。Intel macOS、Windows x64、DPAPI 和远程 CI 在本阶段均为「未验证」。原 M3-5 仍是 P14 高级运行与自动化。M4 公开首发和 M5 后续平台的范围及验收条件不变。

在 macOS 上选择工作区后，从「高级运行」新建 Print、JSON、RPC 或 Pi TUI 运行。可配置模型、工作目录、会话、资源、工具及输入，查看命令预览，再确认启动。兼容模式使用当前系统账户，能够执行扩展和 Shell 或访问网络。请核对每次审批显示的目录和参数。RPC 可刷新命令、响应弹窗和恢复持久会话。独立用户 CLI 安装到所选目录的 `hadis-pi/pi`，内置 Pi 仍随应用更新。

| 验证范围 | 结果 |
|---|---|
| M0-4 本地验收 | macOS 15.6 arm64 已通过，覆盖原生 MCP、合成 OAuth、Keychain 封存与重启解封、跨进程刷新互斥及安全存储不可用时的关闭路径。[验收证据](docs/M0_VALIDATION.md#m0-4-evidence) |
| H08／P-A11 GitHub Actions | M0-4 PR 的 `macos-15`（arm64）和 `windows-2025`（x64）作业均通过。两组作业覆盖 P-A11.1 至 P-A11.7 合约，以及从桌面触发的新建、恢复和重载。[CI 运行](https://github.com/SYL-melody/Hadis/actions/runs/47676541545) |
| M0-6 合并候选 | macOS arm64 的 P-A11 和两种 macOS 架构的安装检查通过。Windows x64 延期项目仍按 M0 验收记录补测。[PR #3 CI](https://github.com/SYL-melody/Hadis/actions/runs/47685489396) |
| Windows x64 平台凭据 | 原生 MCP 与 DPAPI 封存、解封的目标机验收仍未验证。[补测方式](docs/M0_VALIDATION.md#m0-4-evidence) |

## 开发环境

开发使用 Node.js `24.23.0` 和 npm `11.21.3`。项目锁定 Electron `45.6.1`。[工具链与配置基线](docs/M0_VALIDATION.md#m0-1-工具链与配置基线)

## 安装与启动

在终端中克隆仓库并安装、构建。

```sh
git clone https://github.com/SYL-melody/Hadis.git
cd Hadis
npm ci
node node_modules/electron/install.js
npm run build
```

用 `npm start` 打开 Hadis。启动一个兼容 OpenAI Chat Completions SSE 的本地服务后，在「模型连接」填写 `http://127.0.0.1:<端口>/v1` 与服务提供的模型 ID，选择「测试并保存」。批准后 Hadis 发送一条合成测试消息。打开工作区并按需授权读取和披露项目指令，就可新建或继续会话。[本地模型适配](packages/pi-adapter/local-model.ts)

开发时可通过 `HADIS_MODEL_URL` 直接加载使用 `hadis-test` 的测试配置。将示例中的 `8000` 换成服务的实际端口。

macOS（zsh 或 Bash）

```sh
HADIS_MODEL_URL=http://127.0.0.1:8000/v1 npm start
```

Windows（PowerShell）

```powershell
$env:HADIS_MODEL_URL = 'http://127.0.0.1:8000/v1'
npm start
```

运行 `npm run test:e2e` 会自动启动本地 Fake Provider，覆盖工作台、模型配置和 P-A11 身份回归。[桌面测试](tests/e2e)

## 常用检查

| 命令 | 用途 |
|---|---|
| `npm run lint`、`npm run typecheck` | 检查代码规范和 TypeScript 类型。 |
| `npm run test:unit` | 运行权限、加密存储等单元测试。 |
| `npm run test:contracts` | 验证 P-A11 请求与回传、受控编辑及 MCP 合约。 |
| `npm run test:e2e` | 构建应用并运行 Electron 桌面端到端测试。 |
| `npm run test:mcp-platform` | 使用合成凭据验证原生 Electron 系统安全存储。 |
| `npm run check:upstream`、`npm run check:config` | 核对锁定的引擎、工具链与五份配置 schema。 |
| `npm run check:traceability` | 核对需求、用例、证据与验收命令。 |

## 项目文档

- [产品规格与里程碑](docs/PRD.md)
- [技术架构与交付流程](docs/ARCHITECTURE.md)
- [Pi 功能对照](docs/FEATURE_MATRIX.md) · [配置映射](docs/CONFIG_MAPPING.md)
- [M0 进度与验收](docs/M0_VALIDATION.md)
- [M1 进度与验收](docs/M1_VALIDATION.md)
- [M2 进度与验收](docs/M2_VALIDATION.md)
- [M3 进度与验收](docs/M3_VALIDATION.md)
- [M3.5 计划及验收](docs/M3_5_VALIDATION.md) · [入口追踪](docs/M3_5_UI_TRACE.md) · [视觉与测试证据](docs/evidence/m3-5/README.md)
- [仓库开发指引](AGENTS.md)
