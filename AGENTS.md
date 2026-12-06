# Hadis 开发约定

Hadis 的核心定位是开发 Pi Agent 的完整图形化工作台。使用 TypeScript、Electron、React 和独立 Agent Worker。复用锁定版本的 Pi 官方 SDK，终端专属能力走对应版本的原生 Pi CLI/TUI。

## 按任务取用规格

- 用户流程、范围和优先级见 [PRD](docs/PRD.md)。进程、持久化、权限和锁版见 [ARCHITECTURE](docs/ARCHITECTURE.md)。
- 功能和配置按相关 ID 查阅 [FEATURE_MATRIX](docs/FEATURE_MATRIX.md) 与 [CONFIG_MAPPING](docs/CONFIG_MAPPING.md)。
- [任务索引](docs/tasks/README.md) 定义阶段、依赖和交付，用 [验收台账](docs/acceptance/README.md) 记录状态与证据。
- 每次确认一个任务或可独立验收的子切片。先核对前置任务和实际提交，列出本次相关 REQ、FT、CFG、QA 或测试 ID。存在阻塞时记录原因，并继续可独立完成的同范围工作。
- 规格冲突时引用对应行和锁版源码。改动 Pi 版本、兼容承诺或新产品范围需单独确认。交互和配置结果使用原版实际状态。

## 实现与验收

- Pi 会话 JSONL 是事实数据源。GUI 和 TUI 交接先处理运行、落盘和单写权，再启动另一侧。为无法确认安全写入的共享文件保留只读或副本路径。
- 创建、恢复、切换及 TUI 启动前明确检查 cwd、信任和授权。始终以显式宿主决策配置 Pi 设置和资源加载器。拒绝时可只读预览。
- 测试使用隔离 fixture 和合成凭据。按负责的测试 ID 留下命令或操作、提交、Pi 版本、运行平台、结果和可打开的证据。部分通过、跳过、失败或阻塞按实际记录。
- G/A/T/X/L 的承诺分别验证。只有表现与对应规格一致且证据覆盖了适用路径，才更新为通过。M0 探针与正式功能验收分别登记。
- 完成当前任务后报告变更、结果、未测与建议的依赖解除条件。下一任务从 [阶段提示词](docs/prompts/README.md) 单独发起。

## Git 交付

改动限定于任务范围。获得本次提交或推送授权后，使用独立任务分支并附上 ID、验证结果和限制。向主分支合并、发版、部署和对外发送由用户单独授权。
