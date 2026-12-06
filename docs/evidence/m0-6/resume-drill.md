# M0-6 新会话接续演练

2026-12-07，macOS 15.6 arm64。在同一工作树运行一条无旧聊天的只读 Codex CLI 会话，入口仅提供仓库位置、`AGENTS.md` 和进度表。执行命令退出 `0`。事件日志中有一次 `thread.started`、一次 `turn.completed`，五条读取命令均退出 `0`。

```sh
codex exec --ephemeral --ignore-user-config --sandbox read-only --color never --json \
  --output-last-message test-results/m0-6/resume-last-message.md \
  -C /Users/sylmelody/.codex/worktrees/5463/Hadis \
  '按仓库接续流程做一次只读核对。只使用仓库文件和 Git 元数据，从 AGENTS.md 和 docs/M0_VALIDATION.md 开始。用简短中文报告当前工作项、分支及 HEAD、已有改动、已验证事项、未验证事项和下一条动作，并给出仓库内来源。保持工作树和 Git 状态，无需重跑测试。' \
  > test-results/m0-6/resume-events.jsonl 2> test-results/m0-6/resume-stderr.log
```

| 核对内容 | 新会话检出的状态 |
|---|---|
| 当前任务与规格 | M0-6 CI、追踪和新会话接续，H07／H08、P-A11 与六项 M0 退出条件 |
| Git 状态 | `codex/m0-5-macos-packaging`，`HEAD` 为 M0-5 本地提交 `6d411507eb013a98729a39a03d3bfe23bb624fcde68296136d4225aee246a6d8`。原有 M0-6 修改留在工作树，暂存区为空 |
| 已验收 | macOS arm64 本地回归、原安装包冒烟和追踪缺项／跳过任务故障演练 |
| 待验收 | 最新候选 GitHub Actions、Windows x64 合约和桌面的 P-A11、DPAPI、两种待测架构的安装态，以及 M0-3 真实 Shell 隔离和文件替换外部竞争 |
| 下一步 | 记录本次接续演练，停在 M0-6 复核点。维护者复核后，在获准的 PR 上补跑 `required-checks`，核对实际候选 SHA 及证据 |

新会话从仓库读出的状态与 Git、[工作项记录](../../M0_VALIDATION.md#current-work-item)和[合并检查约定](../../ARCHITECTURE.md#merge-gates)相符。原始输出留在 `test-results/m0-6/resume-last-message.md` 和 `test-results/m0-6/resume-events.jsonl`。
