# M0–M3 开发任务索引

以 [PRD 的发布与验收门槛](../PRD.md#release-gates) 为准。这里把阶段拆成能逐步实施的任务，阶段中的依赖顺序是交接建议。首次工程实现、CI 脚本与产品代码均待执行。用户准备好后从 M0-00 开始。

| 阶段 | 做到什么 | 退出依据 |
| --- | --- | --- |
| [M0 架构验证](M0.md) | 锁版、独立 Worker、信任、真实 PTY、原生扩展接入及三个平台的最小打包探针 | [GATE-M0](../acceptance/GATES.md#gate-m0) |
| [M1 基础工作台](M1.md) | P0 基础功能、常用设置、同一会话的最小 TUI 交接和 P0 RPC | [GATE-M1](../acceptance/GATES.md#gate-m1) |
| [M2 兼容功能](M2.md) | P1 兼容功能、全部可写字段、扩展/MCP/Codemode、完整终端与 CLI/协议 | [GATE-M2](../acceptance/GATES.md#gate-m2) |
| [M3 稳定版](M3.md) | 安装签名、升级回退、跨平台/双语/可访问性、持续验收和版本签收 | [GATE-M3](../acceptance/GATES.md#gate-m3) |

## 领任务和交付

1. 在对应阶段找到任务 ID 与前置项。先核对前置证据，尤其是 M0 的运行时选择、三平台基线、权限和签名准备。需要外部账号、CI 主机或跨平台设备的事实验证应按实际可用性登记。
2. 从阶段页定位该任务的[需求](../acceptance/REQUIREMENTS.md)、[功能](../acceptance/FEATURES.md)和[配置](../acceptance/CONFIG.md)责任范围。含多个字段族时可以拆成多个 PR，每个 PR 在任务内明确自己覆盖的 ID。相同 ID 的其他平台或模式留在台账。
3. 实施后将结果、失败/未测条件和日志来源写进台账。一个任务的状态从对应证据推导。按阶段门槛核对再进入下一阶段。
4. P2 增强由产品需求的 `REQ-PLUS-01` 控制，台账显示后续。稳定版发布依照 P0/P1 的合格证据及 [GATE-M3](../acceptance/GATES.md#gate-m3)。
