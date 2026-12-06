# Hadis

Hadis 的项目定位是**开发 Pi Agent 的完整图形化工作台**。本仓库交接基线包含规格、任务、验收台账与 Codex 提示词。M0–M3 均待执行，产品测试待验证。

## 引擎与桌面应用如何分工

Hadis 计划在独立 Agent Worker 中嵌入并运行锁定版本的 Pi 官方 SDK。对话循环、模型请求、消息队列、工具执行管线、会话树、资源发现、扩展及内建 MCP/Codemode 采用 Pi 实现，按需要显式装配。Hadis 实现 Electron/React 工作台、配置表单与事务、权限交互、进程监督、日志与恢复、文件视图，以及与原生 Pi 的会话交接。依赖原版终端组件的路径由应用启动相同锁版的真实 Pi CLI/TUI；stdio RPC 作为官方兼容接口。 [架构与进程](docs/ARCHITECTURE.md#processes)

Pi Coding Agent 基线为 `earendil-works/pi` 的 `v1.8.0`（`867444aa64f64a5dd69efe74a620530fa5fd37ea`）。M0 需要实测 SDK/CLI、运行时和已安装产物。 [固定上游基线](docs/ARCHITECTURE.md#upstream-baseline)

## 规格

| 文档 | 用途 |
| --- | --- |
| [PRD](docs/PRD.md) | 项目范围、用户操作、异常状态、需求 ID 和发布验收 |
| [ARCHITECTURE](docs/ARCHITECTURE.md) | 进程与事件、会话数据边界、配置事务、权限与测试 |
| [FEATURE_MATRIX](docs/FEATURE_MATRIX.md) | Pi 原生能力与 Hadis 增强的逐项功能、路径及验收 |
| [CONFIG_MAPPING](docs/CONFIG_MAPPING.md) | 上游配置来源、作用域、GUI 映射和生效测试 |

## 如何交接

1. 将 ZIP 根目录内容放入 Hadis Git 仓库。把 `AGENTS.md` 放在仓库根目录，四份规格保留在同一个 `docs/` 目录。仓库已有同名说明文件时，审阅后合并相应章节。
2. 合入文档并记录本次规格基线对应的提交。用 Codex 打开仓库根目录，在新会话中指定一个任务 ID，按 [AGENTS.md](AGENTS.md) 查阅相关规格。
3. 从 [M0-00](docs/tasks/M0.md#m0-00) 开始工程准备。按[阶段提示词](docs/prompts/README.md)派工，先运行独立探针，再依阶段落地。
4. 在[验收台账](docs/acceptance/README.md)登记任务证据。产品验收状态由实际测试更新，发布判断依据 [M3 发布签收](docs/tasks/M3.md#m3-04)。

- [开发任务索引](docs/tasks/README.md)
- [验收台账目录](docs/acceptance/README.md)
- [Codex 提示词索引](docs/prompts/README.md)
