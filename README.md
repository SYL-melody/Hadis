# Hadis

Hadis 是一个本地优先的 AI Agent 桌面客户端。你可以在选定的工作区中对话、读取获准的文件、审核编辑，并在重启后继续已保存的会话。

Hadis 将 [Pi Coding Agent SDK](https://github.com/earendil-works/pi/releases/tag/v1.8.0) 1.8.0 嵌入独立的 Agent Engine。Pi 负责 Agent 循环、模型调用、工具、扩展和 JSONL 会话。Hadis 提供 Electron 桌面界面，管理工作区授权、工具审批和凭据存储。固定版本和源码提交见 [上游与工具链锁](pi-upstream.lock.json)。

## 当前进度

`main` 已包含 M0-1 至 M0-4 的开发原型。当前可从源码体验流式对话、停止、JSONL v3 会话恢复、工作区资源重载、受控文件编辑和获准的本地 MCP 测试服务。受控 Shell 在当前原型中关闭。独立安装、内置 CLI／PTY 和完整的追踪检查留待 M0-5、M0-6。

| 验证范围 | 结果 |
|---|---|
| M0-4 本地验收 | macOS 15.6 arm64 已通过，覆盖原生 MCP、合成 OAuth、Keychain 封存与重启解封、跨进程刷新互斥及安全存储不可用时的关闭路径。[验收证据](docs/M0_VALIDATION.md#m0-4-evidence) |
| H08／P-A11 GitHub Actions | M0-4 PR 的 `macos-15`（arm64）和 `windows-2025`（x64）作业均通过。两组作业覆盖 P-A11.1 至 P-A11.7 合约，以及从桌面触发的新建、恢复和重载。[CI 运行](https://github.com/SYL-melody/Hadis/actions/runs/47676541545) |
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

要创建对话会话，先单独启动本地测试模型服务。`HADIS_MODEL_URL` 使用 `http://127.0.0.1:<端口>/v1`，端口需显式指定。服务应在 `/v1/chat/completions` 接收 POST 请求，并为 `hadis-test` 返回兼容 OpenAI Chat Completions 的 SSE 流。将示例中的 `8000` 换成服务的实际端口。[本地模型适配](packages/pi-adapter/local-model.ts)

macOS（zsh 或 Bash）

```sh
HADIS_MODEL_URL=http://127.0.0.1:8000/v1 npm start
```

Windows（PowerShell）

```powershell
$env:HADIS_MODEL_URL = 'http://127.0.0.1:8000/v1'
npm start
```

窗口打开后选择工作区，按需授权读取文件或发送工作区指令，然后新建会话。也可以运行 `npm run test:e2e`，让测试自动启动本地 Fake Provider 并验证桌面交互。[桌面测试](tests/e2e/pa11.spec.ts)

## 常用检查

| 命令 | 用途 |
|---|---|
| `npm run lint`、`npm run typecheck` | 检查代码规范和 TypeScript 类型。 |
| `npm run test:unit` | 运行权限、加密存储等单元测试。 |
| `npm run test:contracts` | 验证 P-A11 请求与回传、受控编辑及 MCP 合约。 |
| `npm run test:e2e` | 构建应用并运行 Electron 桌面端到端测试。 |
| `npm run test:mcp-platform` | 使用合成凭据验证原生 Electron 系统安全存储。 |
| `npm run check:upstream`、`npm run check:config` | 核对锁定的引擎、工具链与五份配置 schema。 |

## 项目文档

- [产品规格与里程碑](docs/PRD.md)
- [技术架构与交付流程](docs/ARCHITECTURE.md)
- [Pi 功能对照](docs/FEATURE_MATRIX.md) · [配置映射](docs/CONFIG_MAPPING.md)
- [M0 进度与验收](docs/M0_VALIDATION.md)
- [仓库开发指引](AGENTS.md)
