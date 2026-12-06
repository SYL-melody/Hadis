# 功能验收台账

判定路径、失败和验收细节见 [功能矩阵](../FEATURE_MATRIX.md)。本表以任务为单位定位功能和测试，状态由实际证据更新。阶段签收集中在 [GATES](GATES.md)。

[M1 基础项](#m1) · [M2 兼容项](#m2) · [M3 发布相关功能](#m3) · [P2 后续](#p2)

<a name="m1"></a>

## M1 基础工作台

<a name="features-m1-01"></a>

### [M1-01](../tasks/M1.md#m1-01)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-cfg-trust"></a>[FT-CFG-TRUST](../FEATURE_MATRIX.md#features-config) | Pi trust 与受限资源发现 | [REQ-SEC-01](../PRD.md#req-sec-01) | P0 | G+X | `T-FT-CFG-TRUST` | 待验收 | — |
| <a name="ft-hadis-perm"></a>[FT-HADIS-PERM](../FEATURE_MATRIX.md#features-hadis) | 审批、凭据保护、审计和隔离 | [REQ-SEC-01](../PRD.md#req-sec-01) | P0 | G | `T-FT-HADIS-PERM` | 待验收 | — |

<a name="features-m1-02"></a>

### [M1-02](../tasks/M1.md#m1-02)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-chat-prompt"></a>[FT-CHAT-PROMPT](../FEATURE_MATRIX.md#features-dialogue) | 正常对话与启动提示 | [REQ-CHAT-01](../PRD.md#req-chat-01) | P0 | G+X | `T-FT-CHAT-PROMPT` | 待验收 | — |
| <a name="ft-chat-stream"></a>[FT-CHAT-STREAM](../FEATURE_MATRIX.md#features-dialogue) | 流式文本、推理、代码和工具输出 | [REQ-CHAT-01](../PRD.md#req-chat-01) | P0 | G | `T-FT-CHAT-STREAM` | 待验收 | — |
| <a name="ft-chat-file"></a>[FT-CHAT-FILE](../FEATURE_MATRIX.md#features-dialogue) | 引用文件、路径补全、CLI `@path` | [REQ-CHAT-01](../PRD.md#req-chat-01) | P0 | G+X | `T-FT-CHAT-FILE` | 待验收 | — |
| <a name="ft-chat-image"></a>[FT-CHAT-IMAGE](../FEATURE_MATRIX.md#features-dialogue) | 图片拖入、粘贴、缩放、阻止发送 | [REQ-CHAT-01](../PRD.md#req-chat-01) | P0 | G | `T-FT-CHAT-IMAGE` | 待验收 | — |
| <a name="ft-ev-turn"></a>[FT-EV-TURN](../FEATURE_MATRIX.md#features-events) | `turn_start/turn_end` | [REQ-CHAT-01](../PRD.md#req-chat-01) | P0 | G+X | `T-FT-EV-TURN` | 待验收 | — |
| <a name="ft-ev-message"></a>[FT-EV-MESSAGE](../FEATURE_MATRIX.md#features-events) | `message_start/message_update/message_end` | [REQ-CHAT-01](../PRD.md#req-chat-01) | P0 | G+X | `T-FT-EV-MESSAGE` | 待验收 | — |

<a name="features-m1-03"></a>

### [M1-03](../tasks/M1.md#m1-03)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-chat-steer"></a>[FT-CHAT-STEER](../FEATURE_MATRIX.md#features-dialogue) | Steering | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | G+X | `T-FT-CHAT-STEER` | 待验收 | — |
| <a name="ft-chat-follow"></a>[FT-CHAT-FOLLOW](../FEATURE_MATRIX.md#features-dialogue) | Follow-up | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | G+X | `T-FT-CHAT-FOLLOW` | 待验收 | — |
| <a name="ft-chat-abort"></a>[FT-CHAT-ABORT](../FEATURE_MATRIX.md#features-dialogue) | 取消与运行态 | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | G+X | `T-FT-CHAT-ABORT` | 待验收 | — |
| <a name="ft-chat-retry"></a>[FT-CHAT-RETRY](../FEATURE_MATRIX.md#features-dialogue) | Agent 重试、服务商重试与恢复 | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | G+X | `T-FT-CHAT-RETRY` | 待验收 | — |
| <a name="ft-sdk-prompt"></a>[FT-SDK-PROMPT](../FEATURE_MATRIX.md#features-automation) | `prompt/steer/followUp/subscribe/abort/dispose` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | X | `T-FT-SDK-PROMPT` | 待验收 | — |
| <a name="ft-ev-agent"></a>[FT-EV-AGENT](../FEATURE_MATRIX.md#features-events) | `agent_start/agent_end/agent_settled` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | G+X | `T-FT-EV-AGENT` | 待验收 | — |
| <a name="ft-ev-queue"></a>[FT-EV-QUEUE](../FEATURE_MATRIX.md#features-events) | `queue_update` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | G+X | `T-FT-EV-QUEUE` | 待验收 | — |

<a name="features-m1-04"></a>

### [M1-04](../tasks/M1.md#m1-04)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-tool-read"></a>[FT-TOOL-READ](../FEATURE_MATRIX.md#features-tools) | `read` | [REQ-TOOL-01](../PRD.md#req-tool-01) | P0 | G+X | `T-FT-TOOL-READ` | 待验收 | — |
| <a name="ft-tool-write"></a>[FT-TOOL-WRITE](../FEATURE_MATRIX.md#features-tools) | `write` | [REQ-TOOL-01](../PRD.md#req-tool-01) | P0 | G+X | `T-FT-TOOL-WRITE` | 待验收 | — |
| <a name="ft-tool-edit"></a>[FT-TOOL-EDIT](../FEATURE_MATRIX.md#features-tools) | `edit` | [REQ-TOOL-01](../PRD.md#req-tool-01) | P0 | G+X | `T-FT-TOOL-EDIT` | 待验收 | — |
| <a name="ft-tool-bash"></a>[FT-TOOL-BASH](../FEATURE_MATRIX.md#features-tools) | `bash` | [REQ-TOOL-01](../PRD.md#req-tool-01) | P0 | G+X | `T-FT-TOOL-BASH` | 待验收 | — |

<a name="features-m1-05"></a>

### [M1-05](../tasks/M1.md#m1-05)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-model-catalog"></a>[FT-MODEL-CATALOG](../FEATURE_MATRIX.md#features-models) | Pi 模型清单、可用性和动态 Provider | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | G+X | `T-FT-MODEL-CATALOG` | 待验收 | — |
| <a name="ft-model-select"></a>[FT-MODEL-SELECT](../FEATURE_MATRIX.md#features-models) | 模型切换、默认与轮换 | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | G | `T-FT-MODEL-SELECT` | 待验收 | — |
| <a name="ft-model-key"></a>[FT-MODEL-KEY](../FEATURE_MATRIX.md#features-models) | API key、过程键与凭据来源 | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | G | `T-FT-MODEL-KEY` | 待验收 | — |
| <a name="ft-model-oauth"></a>[FT-MODEL-OAUTH](../FEATURE_MATRIX.md#features-models) | Provider OAuth、设备码、浏览器/回调/粘贴 | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | G+T | `T-FT-MODEL-OAUTH` | 待验收 | — |
| <a name="ft-sl-model"></a>[FT-SL-MODEL](../FEATURE_MATRIX.md#features-slash) | `/model [provider/model]` | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | G | `T-FT-SL-MODEL` | 待验收 | — |
| <a name="ft-sl-thinking"></a>[FT-SL-THINKING](../FEATURE_MATRIX.md#features-slash) | `/thinking [level]` | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | G | `T-FT-SL-THINKING` | 待验收 | — |
| <a name="ft-sl-login"></a>[FT-SL-LOGIN](../FEATURE_MATRIX.md#features-slash) | `/login [provider]` | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | G+T | `T-FT-SL-LOGIN` | 待验收 | — |
| <a name="ft-sl-logout"></a>[FT-SL-LOGOUT](../FEATURE_MATRIX.md#features-slash) | `/logout` | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | G+T | `T-FT-SL-LOGOUT` | 待验收 | — |
| <a name="ft-sdk-model"></a>[FT-SDK-MODEL](../FEATURE_MATRIX.md#features-automation) | `ModelRuntime`、`model/thinkingLevel/scopedModels` | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | X | `T-FT-SDK-MODEL` | 待验收 | — |

<a name="features-m1-06"></a>

### [M1-06](../tasks/M1.md#m1-06)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-ses-jsonl"></a>[FT-SES-JSONL](../FEATURE_MATRIX.md#features-session) | 持久化树、v1/v2→v3、active leaf | [REQ-SES-01](../PRD.md#req-ses-01) | P0 | G+X | `T-FT-SES-JSONL` | 待验收 | — |
| <a name="ft-ses-selector"></a>[FT-SES-SELECTOR](../FEATURE_MATRIX.md#features-session) | 选择会话、跨目录、标题排序和删除 | [REQ-SES-01](../PRD.md#req-ses-01) | P0 | G+T | `T-FT-SES-SELECTOR` | 待验收 | — |
| <a name="ft-tool-tui-handoff"></a>[FT-TOOL-TUI-HANDOFF](../FEATURE_MATRIX.md#features-tools) | 固定版本 Pi TUI 最小入口及单会话交接 | [REQ-TERM-02](../PRD.md#req-term-02) | P0 | G+T | `T-FT-TOOL-TUI-HANDOFF` | 待验收 | — |
| <a name="ft-sl-new"></a>[FT-SL-NEW](../FEATURE_MATRIX.md#features-slash) | `/new` | [REQ-SES-01](../PRD.md#req-ses-01) | P0 | G | `T-FT-SL-NEW` | 待验收 | — |
| <a name="ft-sl-resume"></a>[FT-SL-RESUME](../FEATURE_MATRIX.md#features-slash) | `/resume` | [REQ-SES-01](../PRD.md#req-ses-01) | P0 | G | `T-FT-SL-RESUME` | 待验收 | — |
| <a name="ft-sl-name"></a>[FT-SL-NAME](../FEATURE_MATRIX.md#features-slash) | `/name [name]` | [REQ-SES-01](../PRD.md#req-ses-01) | P0 | G | `T-FT-SL-NAME` | 待验收 | — |
| <a name="ft-sl-session"></a>[FT-SL-SESSION](../FEATURE_MATRIX.md#features-slash) | `/session` | [REQ-SES-01](../PRD.md#req-ses-01) | P0 | G | `T-FT-SL-SESSION` | 待验收 | — |
| <a name="ft-sl-tree"></a>[FT-SL-TREE](../FEATURE_MATRIX.md#features-slash) | `/tree` | [REQ-SES-01](../PRD.md#req-ses-01) | P0 | G | `T-FT-SL-TREE` | 待验收 | — |
| <a name="ft-sdk-session"></a>[FT-SDK-SESSION](../FEATURE_MATRIX.md#features-automation) | `createAgentSession/SessionManager/AgentSessionRuntime` | [REQ-SES-01](../PRD.md#req-ses-01) | P0 | X | `T-FT-SDK-SESSION` | 待验收 | — |

<a name="features-m1-07"></a>

### [M1-07](../tasks/M1.md#m1-07)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-cfg-scopes"></a>[FT-CFG-SCOPES](../FEATURE_MATRIX.md#features-config) | 用户/项目/启动/会话配置分层 | [REQ-CFG-01](../PRD.md#req-cfg-01) | P0 | G+A | `T-FT-CFG-SCOPES` | 待验收 | — |
| <a name="ft-cfg-base"></a>[FT-CFG-BASE](../FEATURE_MATRIX.md#features-config) | 固定 schema 的常用配置读写 | [REQ-CFG-01](../PRD.md#req-cfg-01) | P0 | G+A | `T-FT-CFG-BASE` | 待验收 | — |
| <a name="ft-sl-settings"></a>[FT-SL-SETTINGS](../FEATURE_MATRIX.md#features-slash) | `/settings` | [REQ-CFG-01](../PRD.md#req-cfg-01) | P0 | G | `T-FT-SL-SETTINGS` | 待验收 | — |
| <a name="ft-sdk-set-res"></a>[FT-SDK-SET-RES](../FEATURE_MATRIX.md#features-automation) | `SettingsManager/DefaultResourceLoader/ResourceLoader` | [REQ-CFG-01](../PRD.md#req-cfg-01) | P0 | X | `T-FT-SDK-SET-RES` | 待验收 | — |

<a name="features-m1-08"></a>

### [M1-08](../tasks/M1.md#m1-08)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-rpc-prompt"></a>[FT-RPC-PROMPT](../FEATURE_MATRIX.md#features-rpc) | `prompt` | [REQ-CHAT-01](../PRD.md#req-chat-01) | P0 | G+X | `T-FT-RPC-PROMPT` | 待验收 | — |
| <a name="ft-rpc-steer"></a>[FT-RPC-STEER](../FEATURE_MATRIX.md#features-rpc) | `steer` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | G+X | `T-FT-RPC-STEER` | 待验收 | — |
| <a name="ft-rpc-follow-up"></a>[FT-RPC-FOLLOW-UP](../FEATURE_MATRIX.md#features-rpc) | `follow_up` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | G+X | `T-FT-RPC-FOLLOW-UP` | 待验收 | — |
| <a name="ft-rpc-abort"></a>[FT-RPC-ABORT](../FEATURE_MATRIX.md#features-rpc) | `abort` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | G+X | `T-FT-RPC-ABORT` | 待验收 | — |
| <a name="ft-rpc-clear-queue"></a>[FT-RPC-CLEAR-QUEUE](../FEATURE_MATRIX.md#features-rpc) | `clear_queue` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | G+X | `T-FT-RPC-CLEAR-QUEUE` | 待验收 | — |
| <a name="ft-rpc-new-session"></a>[FT-RPC-NEW-SESSION](../FEATURE_MATRIX.md#features-rpc) | `new_session` | [REQ-SES-01](../PRD.md#req-ses-01) | P0 | G+X | `T-FT-RPC-NEW-SESSION` | 待验收 | — |
| <a name="ft-rpc-get-state"></a>[FT-RPC-GET-STATE](../FEATURE_MATRIX.md#features-rpc) | `get_state` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P0 | G+X | `T-FT-RPC-GET-STATE` | 待验收 | — |
| <a name="ft-rpc-set-model"></a>[FT-RPC-SET-MODEL](../FEATURE_MATRIX.md#features-rpc) | `set_model` | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | G+X | `T-FT-RPC-SET-MODEL` | 待验收 | — |
| <a name="ft-rpc-get-available-models"></a>[FT-RPC-GET-AVAILABLE-MODELS](../FEATURE_MATRIX.md#features-rpc) | `get_available_models` | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | G+X | `T-FT-RPC-GET-AVAILABLE-MODELS` | 待验收 | — |
| <a name="ft-rpc-set-thinking-level"></a>[FT-RPC-SET-THINKING-LEVEL](../FEATURE_MATRIX.md#features-rpc) | `set_thinking_level` | [REQ-MOD-01](../PRD.md#req-mod-01) | P0 | G+X | `T-FT-RPC-SET-THINKING-LEVEL` | 待验收 | — |
| <a name="ft-rpc-messages"></a>[FT-RPC-MESSAGES](../FEATURE_MATRIX.md#features-rpc) | `get_messages` | [REQ-CHAT-01](../PRD.md#req-chat-01) | P0 | G+X | `T-FT-RPC-MESSAGES` | 待验收 | — |

<a name="m2"></a>

## M2 兼容功能

<a name="features-m2-01"></a>

### [M2-01](../tasks/M2.md#m2-01)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-cfg-schema"></a>[FT-CFG-SCHEMA](../FEATURE_MATRIX.md#features-config) | 全部固定 schema 可写字段与高级编辑 | [REQ-CFG-03](../PRD.md#req-cfg-03) | P1 | G+A | `T-FT-CFG-SCHEMA` | 待验收 | — |
| <a name="ft-cfg-migrate"></a>[FT-CFG-MIGRATE](../FEATURE_MATRIX.md#features-config) | 旧设置、外部改动和原子写入 | [REQ-CFG-02](../PRD.md#req-cfg-02) | P1 | G+A | `T-FT-CFG-MIGRATE` | 待验收 | — |
| <a name="ft-cfg-import"></a>[FT-CFG-IMPORT](../FEATURE_MATRIX.md#features-config) | 配置导入导出与档案模式 | [REQ-CFG-02](../PRD.md#req-cfg-02) | P1 | G+A | `T-FT-CFG-IMPORT` | 待验收 | — |
| <a name="ft-cfg-net"></a>[FT-CFG-NET](../FEATURE_MATRIX.md#features-config) | 离线、代理与缓存连接配置 | [REQ-CFG-01](../PRD.md#req-cfg-01) | P1 | G+A | `T-FT-CFG-NET` | 待验收 | — |
| <a name="ft-hadis-recovery"></a>[FT-HADIS-RECOVERY](../FEATURE_MATRIX.md#features-hadis) | 崩溃恢复与配置回退 | [REQ-CFG-02](../PRD.md#req-cfg-02) | P1 | G | `T-FT-HADIS-RECOVERY` | 待验收 | — |

<a name="features-m2-02"></a>

### [M2-02](../tasks/M2.md#m2-02)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-model-thinking"></a>[FT-MODEL-THINKING](../FEATURE_MATRIX.md#features-models) | 推理等级、模型覆写、预算 | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G+A | `T-FT-MODEL-THINKING` | 待验收 | — |
| <a name="ft-model-sub"></a>[FT-MODEL-SUB](../FEATURE_MATRIX.md#features-models) | 订阅、区域和 ambient 云凭据 | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G+A | `T-FT-MODEL-SUB` | 待验收 | — |
| <a name="ft-model-config"></a>[FT-MODEL-CONFIG](../FEATURE_MATRIX.md#features-models) | 自定义端点、增补模型、兼容性和覆盖 | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G+A | `T-FT-MODEL-CONFIG` | 待验收 | — |
| <a name="ft-model-refresh"></a>[FT-MODEL-REFRESH](../FEATURE_MATRIX.md#features-models) | 模型刷新与缓存，个性化模型目录 | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G+X | `T-FT-MODEL-REFRESH` | 待验收 | — |
| <a name="ft-model-local"></a>[FT-MODEL-LOCAL](../FEATURE_MATRIX.md#features-models) | 兼容本地模型、llama.cpp Router | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G+A | `T-FT-MODEL-LOCAL` | 待验收 | — |
| <a name="ft-model-route"></a>[FT-MODEL-ROUTE](../FEATURE_MATRIX.md#features-models) | 虚拟模型、自定义路由和分支状态 | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | A+G | `T-FT-MODEL-ROUTE` | 待验收 | — |
| <a name="ft-model-decision"></a>[FT-MODEL-DECISION](../FEATURE_MATRIX.md#features-models) | 决策模型目录和分类能力 | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G+A | `T-FT-MODEL-DECISION` | 待验收 | — |
| <a name="ft-model-image"></a>[FT-MODEL-IMAGE](../FEATURE_MATRIX.md#features-models) | 图像模型与 1.8.0 OpenRouter 迁移 | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G+A | `T-FT-MODEL-IMAGE` | 待验收 | — |
| <a name="ft-model-input"></a>[FT-MODEL-INPUT](../FEATURE_MATRIX.md#features-models) | 输入限制、图片预处理及单价 | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G+A | `T-FT-MODEL-INPUT` | 待验收 | — |
| <a name="ft-ext-provider"></a>[FT-EXT-PROVIDER](../FEATURE_MATRIX.md#features-extensions) | `registerProvider/unregisterProvider`、虚拟路由 | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | A+X | `T-FT-EXT-PROVIDER` | 待验收 | — |
| <a name="ft-sl-scoped-models"></a>[FT-SL-SCOPED-MODELS](../FEATURE_MATRIX.md#features-slash) | `/scoped-models` | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G | `T-FT-SL-SCOPED-MODELS` | 待验收 | — |
| <a name="ft-sl-llama"></a>[FT-SL-LLAMA](../FEATURE_MATRIX.md#features-slash) | `/llama`（builtin:llama.cpp） | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G+T | `T-FT-SL-LLAMA` | 待验收 | — |
| <a name="ft-cli-list-models"></a>[FT-CLI-LIST-MODELS](../FEATURE_MATRIX.md#features-automation) | `pi --list-models [search]` | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G+X | `T-FT-CLI-LIST-MODELS` | 待验收 | — |
| <a name="ft-cli-auth-login"></a>[FT-CLI-AUTH-LOGIN](../FEATURE_MATRIX.md#features-automation) | `pi auth login <provider>` | [REQ-MOD-01](../PRD.md#req-mod-01) | P1 | G+T+X | `T-FT-CLI-AUTH-LOGIN` | 待验收 | — |
| <a name="ft-cli-auth-logout"></a>[FT-CLI-AUTH-LOGOUT](../FEATURE_MATRIX.md#features-automation) | `pi auth logout <provider>` | [REQ-MOD-01](../PRD.md#req-mod-01) | P1 | G+X | `T-FT-CLI-AUTH-LOGOUT` | 待验收 | — |
| <a name="ft-cli-auth-check"></a>[FT-CLI-AUTH-CHECK](../FEATURE_MATRIX.md#features-automation) | `pi auth check` | [REQ-MOD-01](../PRD.md#req-mod-01) | P1 | G+X | `T-FT-CLI-AUTH-CHECK` | 待验收 | — |

<a name="features-m2-03"></a>

### [M2-03](../tasks/M2.md#m2-03)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-chat-replay"></a>[FT-CHAT-REPLAY](../FEATURE_MATRIX.md#features-dialogue) | 切换分支并重发/修改用户消息 | [REQ-CHAT-03](../PRD.md#req-chat-03) | P1 | G | `T-FT-CHAT-REPLAY` | 待验收 | — |
| <a name="ft-ses-ephemeral"></a>[FT-SES-EPHEMERAL](../FEATURE_MATRIX.md#features-session) | 有/无持久化、位置及固定 ID | [REQ-SES-01](../PRD.md#req-ses-01) | P1 | G+X | `T-FT-SES-EPHEMERAL` | 待验收 | — |
| <a name="ft-ses-linked"></a>[FT-SES-LINKED](../FEATURE_MATRIX.md#features-session) | 派生/克隆关系与父会话标记 | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G | `T-FT-SES-LINKED` | 待验收 | — |
| <a name="ft-ses-format"></a>[FT-SES-FORMAT](../FEATURE_MATRIX.md#features-session) | 系统消息增量、自定义条目和版本兼容 | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G+X | `T-FT-SES-FORMAT` | 待验收 | — |
| <a name="ft-ses-io"></a>[FT-SES-IO](../FEATURE_MATRIX.md#features-session) | 会话导入/HTML 导出/JSONL 导出 | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G+X | `T-FT-SES-IO` | 待验收 | — |
| <a name="ft-ctx-status"></a>[FT-CTX-STATUS](../FEATURE_MATRIX.md#features-session) | Token、费用、缓存、上下文使用 | [REQ-CTX-01](../PRD.md#req-ctx-01) | P1 | G | `T-FT-CTX-STATUS` | 待验收 | — |
| <a name="ft-ctx-system"></a>[FT-CTX-SYSTEM](../FEATURE_MATRIX.md#features-session) | 有效系统提示词、来源、上下文角色 | [REQ-CTX-01](../PRD.md#req-ctx-01) | P1 | G+A | `T-FT-CTX-SYSTEM` | 待验收 | — |
| <a name="ft-ctx-compact"></a>[FT-CTX-COMPACT](../FEATURE_MATRIX.md#features-session) | 自动/手动 compaction、溢出及重试 | [REQ-CTX-01](../PRD.md#req-ctx-01) | P1 | G+X | `T-FT-CTX-COMPACT` | 待验收 | — |
| <a name="ft-ctx-branch"></a>[FT-CTX-BRANCH](../FEATURE_MATRIX.md#features-session) | 分支摘要、标签、段折叠、过滤 | [REQ-CTX-01](../PRD.md#req-ctx-01) | P1 | G+T | `T-FT-CTX-BRANCH` | 待验收 | — |
| <a name="ft-sl-fork"></a>[FT-SL-FORK](../FEATURE_MATRIX.md#features-slash) | `/fork` | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G | `T-FT-SL-FORK` | 待验收 | — |
| <a name="ft-sl-clone"></a>[FT-SL-CLONE](../FEATURE_MATRIX.md#features-slash) | `/clone` | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G | `T-FT-SL-CLONE` | 待验收 | — |
| <a name="ft-sl-compact"></a>[FT-SL-COMPACT](../FEATURE_MATRIX.md#features-slash) | `/compact [instructions]` | [REQ-CTX-01](../PRD.md#req-ctx-01) | P1 | G | `T-FT-SL-COMPACT` | 待验收 | — |
| <a name="ft-sl-import"></a>[FT-SL-IMPORT](../FEATURE_MATRIX.md#features-slash) | `/import <path>` | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G | `T-FT-SL-IMPORT` | 待验收 | — |
| <a name="ft-sl-copy"></a>[FT-SL-COPY](../FEATURE_MATRIX.md#features-slash) | `/copy` | [REQ-CHAT-01](../PRD.md#req-chat-01) | P1 | G | `T-FT-SL-COPY` | 待验收 | — |
| <a name="ft-sl-export"></a>[FT-SL-EXPORT](../FEATURE_MATRIX.md#features-slash) | `/export [path]` | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G+X | `T-FT-SL-EXPORT` | 待验收 | — |
| <a name="ft-cli-export"></a>[FT-CLI-EXPORT](../FEATURE_MATRIX.md#features-automation) | `pi --export <input> [output]` | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G+X | `T-FT-CLI-EXPORT` | 待验收 | — |
| <a name="ft-ev-entries"></a>[FT-EV-ENTRIES](../FEATURE_MATRIX.md#features-events) | `entry_appended/session_info_changed/thinking_level_changed` | [REQ-SES-01](../PRD.md#req-ses-01) | P1 | G+X | `T-FT-EV-ENTRIES` | 待验收 | — |
| <a name="ft-ev-compact"></a>[FT-EV-COMPACT](../FEATURE_MATRIX.md#features-events) | `compaction_start/compaction_end` | [REQ-CTX-01](../PRD.md#req-ctx-01) | P1 | G+X | `T-FT-EV-COMPACT` | 待验收 | — |
| <a name="ft-ev-summary-retry"></a>[FT-EV-SUMMARY-RETRY](../FEATURE_MATRIX.md#features-events) | `summarization_retry_scheduled/summarization_retry_attempt_start/summarization_retry_finished` | [REQ-CTX-01](../PRD.md#req-ctx-01) | P1 | G+X | `T-FT-EV-SUMMARY-RETRY` | 待验收 | — |
| <a name="ft-ev-roles"></a>[FT-EV-ROLES](../FEATURE_MATRIX.md#features-events) | 原版消息内容和角色 | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G+X | `T-FT-EV-ROLES` | 待验收 | — |
| <a name="ft-ev-sessions"></a>[FT-EV-SESSIONS](../FEATURE_MATRIX.md#features-events) | 会话条目公开类型及扩展持久化 | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G+X | `T-FT-EV-SESSIONS` | 待验收 | — |

<a name="features-m2-04"></a>

### [M2-04](../tasks/M2.md#m2-04)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-hadis-workspace"></a>[FT-HADIS-WORKSPACE](../FEATURE_MATRIX.md#features-hadis) | 多工作区、文件浏览/编辑与本地索引 | [REQ-WORK-02](../PRD.md#req-work-02) | P1 | G | `T-FT-HADIS-WORKSPACE` | 待验收 | — |
| <a name="ft-hadis-diff"></a>[FT-HADIS-DIFF](../FEATURE_MATRIX.md#features-hadis) | 文件 Diff、Git 状态与可撤销快照 | [REQ-WORK-02](../PRD.md#req-work-02) | P1 | G | `T-FT-HADIS-DIFF` | 待验收 | — |

<a name="features-m2-05"></a>

### [M2-05](../tasks/M2.md#m2-05)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-tool-powershell"></a>[FT-TOOL-POWERSHELL](../FEATURE_MATRIX.md#features-tools) | `powershell` | [REQ-TOOL-01](../PRD.md#req-tool-01) | P1 | G+X | `T-FT-TOOL-POWERSHELL` | 待验收 | — |
| <a name="ft-tool-grep"></a>[FT-TOOL-GREP](../FEATURE_MATRIX.md#features-tools) | `grep` | [REQ-TOOL-01](../PRD.md#req-tool-01) | P1 | G+X | `T-FT-TOOL-GREP` | 待验收 | — |
| <a name="ft-tool-find"></a>[FT-TOOL-FIND](../FEATURE_MATRIX.md#features-tools) | `find` | [REQ-TOOL-01](../PRD.md#req-tool-01) | P1 | G+X | `T-FT-TOOL-FIND` | 待验收 | — |
| <a name="ft-tool-ls"></a>[FT-TOOL-LS](../FEATURE_MATRIX.md#features-tools) | `ls` | [REQ-TOOL-01](../PRD.md#req-tool-01) | P1 | G+X | `T-FT-TOOL-LS` | 待验收 | — |
| <a name="ft-tool-sets"></a>[FT-TOOL-SETS](../FEATURE_MATRIX.md#features-tools) | 工具列表、Schema、启动选集与可达性 | [REQ-TOOL-01](../PRD.md#req-tool-01) | P1 | G+A | `T-FT-TOOL-SETS` | 待验收 | — |
| <a name="ft-tool-user-bash"></a>[FT-TOOL-USER-BASH](../FEATURE_MATRIX.md#features-tools) | 用户输入 `!` / `!!` | [REQ-TERM-01](../PRD.md#req-term-01) | P1 | G+T | `T-FT-TOOL-USER-BASH` | 待验收 | — |
| <a name="ft-tool-terminal"></a>[FT-TOOL-TERMINAL](../FEATURE_MATRIX.md#features-tools) | 普通与全屏 TUI 能力 | [REQ-TERM-01](../PRD.md#req-term-01) | P1 | G+T | `T-FT-TOOL-TERMINAL` | 待验收 | — |
| <a name="ft-tool-term-resume"></a>[FT-TOOL-TERM-RESUME](../FEATURE_MATRIX.md#features-tools) | 终端恢复、状态及挂起 | [REQ-TERM-01](../PRD.md#req-term-01) | P1 | T+L | `T-FT-TOOL-TERM-RESUME` | 待验收 | — |
| <a name="ft-sl-quit"></a>[FT-SL-QUIT](../FEATURE_MATRIX.md#features-slash) | `/quit` | [REQ-TERM-01](../PRD.md#req-term-01) | P1 | G+T | `T-FT-SL-QUIT` | 待验收 | — |
| <a name="ft-sl-armin"></a>[FT-SL-ARMIN](../FEATURE_MATRIX.md#features-slash) | `/arminsayshi`（源码隐藏彩蛋） | [REQ-TERM-01](../PRD.md#req-term-01) | P1 | T | `T-FT-SL-ARMIN` | 待验收 | — |
| <a name="ft-sl-delves"></a>[FT-SL-DELVES](../FEATURE_MATRIX.md#features-slash) | `/dementedelves`（源码隐藏彩蛋） | [REQ-TERM-01](../PRD.md#req-term-01) | P1 | T | `T-FT-SL-DELVES` | 待验收 | — |
| <a name="ft-cli-tui"></a>[FT-CLI-TUI](../FEATURE_MATRIX.md#features-automation) | 直接 `pi` / `--mode text` 的交互模式 | [REQ-TERM-01](../PRD.md#req-term-01) | P1 | T+X | `T-FT-CLI-TUI` | 待验收 | — |
| <a name="ft-cli-startup"></a>[FT-CLI-STARTUP](../FEATURE_MATRIX.md#features-automation) | 原版首次运行向导与配置档选择 | [REQ-WORK-01](../PRD.md#req-work-01) | P1 | G+T | `T-FT-CLI-STARTUP` | 待验收 | — |
| <a name="ft-sdk-tools"></a>[FT-SDK-TOOLS](../FEATURE_MATRIX.md#features-automation) | `tools/noTools/excludeTools/customTools` | [REQ-TOOL-01](../PRD.md#req-tool-01) | P1 | X | `T-FT-SDK-TOOLS` | 待验收 | — |
| <a name="ft-ev-tools"></a>[FT-EV-TOOLS](../FEATURE_MATRIX.md#features-events) | `tool_execution_start/tool_execution_update/tool_execution_end` | [REQ-TOOL-01](../PRD.md#req-tool-01) | P1 | G+X | `T-FT-EV-TOOLS` | 待验收 | — |
| <a name="ft-hadis-term"></a>[FT-HADIS-TERM](../FEATURE_MATRIX.md#features-hadis) | 普通终端、工具日志、嵌入式 Pi TUI 的容器 | [REQ-TERM-01](../PRD.md#req-term-01) | P1 | G+T | `T-FT-HADIS-TERM` | 待验收 | — |

<a name="features-m2-06"></a>

### [M2-06](../tasks/M2.md#m2-06)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-chat-display"></a>[FT-CHAT-DISPLAY](../FEATURE_MATRIX.md#features-dialogue) | 推理折叠、工具展开、Markdown/Mermaid | [REQ-CHAT-01](../PRD.md#req-chat-01) | P1 | G+T | `T-FT-CHAT-DISPLAY` | 待验收 | — |
| <a name="ft-chat-history"></a>[FT-CHAT-HISTORY](../FEATURE_MATRIX.md#features-dialogue) | 编辑器输入历史、外部编辑器、快捷键 | [REQ-CHAT-03](../PRD.md#req-chat-03) | P1 | G+T | `T-FT-CHAT-HISTORY` | 待验收 | — |
| <a name="ft-cfg-modes"></a>[FT-CFG-MODES](../FEATURE_MATRIX.md#features-config) | 主题、键绑定及终端和显示配置 | [REQ-RES-01](../PRD.md#req-res-01) | P1 | G+A+T | `T-FT-CFG-MODES` | 待验收 | — |
| <a name="ft-res-context"></a>[FT-RES-CONTEXT](../FEATURE_MATRIX.md#features-resources) | AGENTS/CLAUDE 发现、同级覆盖 | [REQ-RES-01](../PRD.md#req-res-01) | P1 | G+A | `T-FT-RES-CONTEXT` | 待验收 | — |
| <a name="ft-res-system"></a>[FT-RES-SYSTEM](../FEATURE_MATRIX.md#features-resources) | SYSTEM.md 替换与 APPEND_SYSTEM.md 追加 | [REQ-RES-01](../PRD.md#req-res-01) | P1 | G+A | `T-FT-RES-SYSTEM` | 待验收 | — |
| <a name="ft-res-skill-discovery"></a>[FT-RES-SKILL-DISCOVERY](../FEATURE_MATRIX.md#features-resources) | 技能发现、忽略规则、frontmatter | [REQ-RES-01](../PRD.md#req-res-01) | P1 | G+A | `T-FT-RES-SKILL-DISCOVERY` | 待验收 | — |
| <a name="ft-res-skill-call"></a>[FT-RES-SKILL-CALL](../FEATURE_MATRIX.md#features-resources) | `/skill:name` 显式执行/自动模型发现 | [REQ-RES-01](../PRD.md#req-res-01) | P1 | G | `T-FT-RES-SKILL-CALL` | 待验收 | — |
| <a name="ft-res-prompt"></a>[FT-RES-PROMPT](../FEATURE_MATRIX.md#features-resources) | Markdown Prompt Templates | [REQ-RES-01](../PRD.md#req-res-01) | P1 | G+A | `T-FT-RES-PROMPT` | 待验收 | — |
| <a name="ft-res-theme"></a>[FT-RES-THEME](../FEATURE_MATRIX.md#features-resources) | 发现、切换、创建和预览 Pi 主题 | [REQ-RES-01](../PRD.md#req-res-01) | P1 | G+A+T | `T-FT-RES-THEME` | 待验收 | — |
| <a name="ft-sl-hotkeys"></a>[FT-SL-HOTKEYS](../FEATURE_MATRIX.md#features-slash) | `/hotkeys` | [REQ-RES-01](../PRD.md#req-res-01) | P1 | G+T | `T-FT-SL-HOTKEYS` | 待验收 | — |
| <a name="ft-sl-prompt"></a>[FT-SL-PROMPT](../FEATURE_MATRIX.md#features-slash) | `/<template> [args]` | [REQ-RES-01](../PRD.md#req-res-01) | P1 | G | `T-FT-SL-PROMPT` | 待验收 | — |
| <a name="ft-sl-skill"></a>[FT-SL-SKILL](../FEATURE_MATRIX.md#features-slash) | `/skill:<name> [args]` | [REQ-RES-01](../PRD.md#req-res-01) | P1 | G | `T-FT-SL-SKILL` | 待验收 | — |

<a name="features-m2-07"></a>

### [M2-07](../tasks/M2.md#m2-07)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-res-pkg-source"></a>[FT-RES-PKG-SOURCE](../FEATURE_MATRIX.md#features-resources) | npm/Git/URL/本地路径及版本固定 | [REQ-RES-02](../PRD.md#req-res-02) | P1 | G+A+X | `T-FT-RES-PKG-SOURCE` | 待验收 | — |
| <a name="ft-res-pkg-filter"></a>[FT-RES-PKG-FILTER](../FEATURE_MATRIX.md#features-resources) | 包资源过滤、autoload、项目覆写 | [REQ-RES-02](../PRD.md#req-res-02) | P1 | G+A+X | `T-FT-RES-PKG-FILTER` | 待验收 | — |
| <a name="ft-res-pkg-manifest"></a>[FT-RES-PKG-MANIFEST](../FEATURE_MATRIX.md#features-resources) | 包 manifest、依赖与更新日志 | [REQ-RES-02](../PRD.md#req-res-02) | P1 | G+A | `T-FT-RES-PKG-MANIFEST` | 待验收 | — |
| <a name="ft-res-pkg-update"></a>[FT-RES-PKG-UPDATE](../FEATURE_MATRIX.md#features-resources) | 全局/项目包更新、列出和卸载 | [REQ-RES-02](../PRD.md#req-res-02) | P1 | G+X | `T-FT-RES-PKG-UPDATE` | 待验收 | — |
| <a name="ft-sl-changelog"></a>[FT-SL-CHANGELOG](../FEATURE_MATRIX.md#features-slash) | `/changelog` | [REQ-REL-01](../PRD.md#req-rel-01) | P1 | G+T | `T-FT-SL-CHANGELOG` | 待验收 | — |
| <a name="ft-cli-version"></a>[FT-CLI-VERSION](../FEATURE_MATRIX.md#features-automation) | `pi --version` | [REQ-REL-01](../PRD.md#req-rel-01) | P1 | G+X | `T-FT-CLI-VERSION` | 待验收 | — |
| <a name="ft-cli-install"></a>[FT-CLI-INSTALL](../FEATURE_MATRIX.md#features-automation) | `pi install <source>` | [REQ-RES-02](../PRD.md#req-res-02) | P1 | G+X | `T-FT-CLI-INSTALL` | 待验收 | — |
| <a name="ft-cli-remove"></a>[FT-CLI-REMOVE](../FEATURE_MATRIX.md#features-automation) | `pi remove <source>` | [REQ-RES-02](../PRD.md#req-res-02) | P1 | G+X | `T-FT-CLI-REMOVE` | 待验收 | — |
| <a name="ft-cli-uninstall"></a>[FT-CLI-UNINSTALL](../FEATURE_MATRIX.md#features-automation) | `pi uninstall <source>`（别名） | [REQ-RES-02](../PRD.md#req-res-02) | P1 | G+X | `T-FT-CLI-UNINSTALL` | 待验收 | — |
| <a name="ft-cli-update"></a>[FT-CLI-UPDATE](../FEATURE_MATRIX.md#features-automation) | `pi update`、--self/--extensions/--models/--all/--extension/--force | [REQ-REL-01](../PRD.md#req-rel-01) | P1 | G+A+X | `T-FT-CLI-UPDATE` | 待验收 | — |
| <a name="ft-cli-list"></a>[FT-CLI-LIST](../FEATURE_MATRIX.md#features-automation) | `pi list` | [REQ-RES-02](../PRD.md#req-res-02) | P1 | G+X | `T-FT-CLI-LIST` | 待验收 | — |
| <a name="ft-cli-config"></a>[FT-CLI-CONFIG](../FEATURE_MATRIX.md#features-automation) | `pi config` | [REQ-RES-02](../PRD.md#req-res-02) | P1 | G+T+X | `T-FT-CLI-CONFIG` | 待验收 | — |

<a name="features-m2-08"></a>

### [M2-08](../tasks/M2.md#m2-08)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-chat-command"></a>[FT-CHAT-COMMAND](../FEATURE_MATRIX.md#features-dialogue) | 扩展命令、模板、Skill 补全和分流 | [REQ-CHAT-03](../PRD.md#req-chat-03) | P1 | G | `T-FT-CHAT-COMMAND` | 待验收 | — |
| <a name="ft-res-reload"></a>[FT-RES-RELOAD](../FEATURE_MATRIX.md#features-resources) | Settings、扩展、主题及资源重载 | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G | `T-FT-RES-RELOAD` | 待验收 | — |
| <a name="ft-ext-install"></a>[FT-EXT-INSTALL](../FEATURE_MATRIX.md#features-extensions) | 本地、包、临时路径、内建或 inline 扩展 | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+A | `T-FT-EXT-INSTALL` | 待验收 | — |
| <a name="ft-ext-tool"></a>[FT-EXT-TOOL](../FEATURE_MATRIX.md#features-extensions) | `registerTool`、覆盖原生、schema 和调用嵌套 | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+A | `T-FT-EXT-TOOL` | 待验收 | — |
| <a name="ft-ext-command"></a>[FT-EXT-COMMAND](../FEATURE_MATRIX.md#features-extensions) | `registerCommand/getCommands` 和参数补全 | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+A | `T-FT-EXT-COMMAND` | 待验收 | — |
| <a name="ft-ext-keyflag"></a>[FT-EXT-KEYFLAG](../FEATURE_MATRIX.md#features-extensions) | `registerShortcut/registerFlag/getFlag` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+T | `T-FT-EXT-KEYFLAG` | 待验收 | — |
| <a name="ft-ext-resource"></a>[FT-EXT-RESOURCE](../FEATURE_MATRIX.md#features-extensions) | `project_trust` 与 `resources_discover` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+X | `T-FT-EXT-RESOURCE` | 待验收 | — |
| <a name="ft-ext-session"></a>[FT-EXT-SESSION](../FEATURE_MATRIX.md#features-extensions) | `session_start/session_info_changed/session_before_switch/session_before_fork/session_before_compact/session_compact/session_compact_failed/session_shutdown/session_before_tree/session_tree` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+X | `T-FT-EXT-SESSION` | 待验收 | — |
| <a name="ft-ext-agent"></a>[FT-EXT-AGENT](../FEATURE_MATRIX.md#features-extensions) | `before_agent_start/agent_start/agent_end/agent_before_settle/agent_settled/ui_prompt_start/ui_prompt_end` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+X | `T-FT-EXT-AGENT` | 待验收 | — |
| <a name="ft-ext-messages"></a>[FT-EXT-MESSAGES](../FEATURE_MATRIX.md#features-extensions) | `turn_start/turn_end/message_start/message_update/message_end` 与 `input` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+X | `T-FT-EXT-MESSAGES` | 待验收 | — |
| <a name="ft-ext-request"></a>[FT-EXT-REQUEST](../FEATURE_MATRIX.md#features-extensions) | `context/context_with_system/cache_warming_decision/before_provider_request/before_provider_headers/after_provider_response/provider_stream_event` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+X | `T-FT-EXT-REQUEST` | 待验收 | — |
| <a name="ft-ext-tool-hook"></a>[FT-EXT-TOOL-HOOK](../FEATURE_MATRIX.md#features-extensions) | `tool_call/tool_result/user_bash/tool_execution_start/tool_execution_update/tool_execution_end` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+X | `T-FT-EXT-TOOL-HOOK` | 待验收 | — |
| <a name="ft-ext-model-hook"></a>[FT-EXT-MODEL-HOOK](../FEATURE_MATRIX.md#features-extensions) | `model_select/thinking_level_select/mcp_servers_change` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+X | `T-FT-EXT-MODEL-HOOK` | 待验收 | — |
| <a name="ft-ext-state"></a>[FT-EXT-STATE](../FEATURE_MATRIX.md#features-extensions) | `sendMessage/sendUserMessage/appendEntry/appendUsage` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+X | `T-FT-EXT-STATE` | 待验收 | — |
| <a name="ft-ext-session-api"></a>[FT-EXT-SESSION-API](../FEATURE_MATRIX.md#features-extensions) | ctx 会话管理、等待、压缩、树、reload 和取消 | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+X | `T-FT-EXT-SESSION-API` | 待验收 | — |
| <a name="ft-ext-admin-api"></a>[FT-EXT-ADMIN-API](../FEATURE_MATRIX.md#features-extensions) | 设置读取、工具集合、模型、推理、名称和标签 | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+X | `T-FT-EXT-ADMIN-API` | 待验收 | — |
| <a name="ft-ext-eventbus"></a>[FT-EXT-EVENTBUS](../FEATURE_MATRIX.md#features-extensions) | `pi.events`、`pi.exec` 和自定义状态 | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | A+X | `T-FT-EXT-EVENTBUS` | 待验收 | — |
| <a name="ft-ui-select"></a>[FT-UI-SELECT](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.select` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+X | `T-FT-UI-SELECT` | 待验收 | — |
| <a name="ft-ui-confirm"></a>[FT-UI-CONFIRM](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.confirm` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+X | `T-FT-UI-CONFIRM` | 待验收 | — |
| <a name="ft-ui-input"></a>[FT-UI-INPUT](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.input` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+X | `T-FT-UI-INPUT` | 待验收 | — |
| <a name="ft-ui-editor"></a>[FT-UI-EDITOR](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.editor` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+X | `T-FT-UI-EDITOR` | 待验收 | — |
| <a name="ft-ui-notify"></a>[FT-UI-NOTIFY](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.notify` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+X | `T-FT-UI-NOTIFY` | 待验收 | — |
| <a name="ft-ui-status"></a>[FT-UI-STATUS](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setStatus` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+X | `T-FT-UI-STATUS` | 待验收 | — |
| <a name="ft-ui-working-message"></a>[FT-UI-WORKING-MESSAGE](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setWorkingMessage` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+T | `T-FT-UI-WORKING-MESSAGE` | 待验收 | — |
| <a name="ft-ui-working-visible"></a>[FT-UI-WORKING-VISIBLE](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setWorkingVisible` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+T | `T-FT-UI-WORKING-VISIBLE` | 待验收 | — |
| <a name="ft-ui-working-indicator"></a>[FT-UI-WORKING-INDICATOR](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setWorkingIndicator` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+T | `T-FT-UI-WORKING-INDICATOR` | 待验收 | — |
| <a name="ft-ui-thinking-label"></a>[FT-UI-THINKING-LABEL](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setHiddenThinkingLabel` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+T | `T-FT-UI-THINKING-LABEL` | 待验收 | — |
| <a name="ft-ui-widget-text"></a>[FT-UI-WIDGET-TEXT](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setWidget` 文字数组 | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+X | `T-FT-UI-WIDGET-TEXT` | 待验收 | — |
| <a name="ft-ui-widget-factory"></a>[FT-UI-WIDGET-FACTORY](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setWidget` 组件工厂 | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-WIDGET-FACTORY` | 待验收 | — |
| <a name="ft-ui-header"></a>[FT-UI-HEADER](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setHeader` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-HEADER` | 待验收 | — |
| <a name="ft-ui-footer"></a>[FT-UI-FOOTER](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setFooter` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-FOOTER` | 待验收 | — |
| <a name="ft-ui-title"></a>[FT-UI-TITLE](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setTitle` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+X | `T-FT-UI-TITLE` | 待验收 | — |
| <a name="ft-ui-custom"></a>[FT-UI-CUSTOM](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.custom`、overlay 和组件事件 | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-CUSTOM` | 待验收 | — |
| <a name="ft-ui-raw-input"></a>[FT-UI-RAW-INPUT](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.onTerminalInput` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-RAW-INPUT` | 待验收 | — |
| <a name="ft-ui-paste"></a>[FT-UI-PASTE](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.pasteToEditor` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+T | `T-FT-UI-PASTE` | 待验收 | — |
| <a name="ft-ui-set-text"></a>[FT-UI-SET-TEXT](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setEditorText` / RPC `set_editor_text` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+X | `T-FT-UI-SET-TEXT` | 待验收 | — |
| <a name="ft-ui-get-text"></a>[FT-UI-GET-TEXT](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.getEditorText` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+T | `T-FT-UI-GET-TEXT` | 待验收 | — |
| <a name="ft-ui-autocomplete"></a>[FT-UI-AUTOCOMPLETE](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.addAutocompleteProvider` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-AUTOCOMPLETE` | 待验收 | — |
| <a name="ft-ui-set-editor"></a>[FT-UI-SET-EDITOR](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setEditorComponent` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-SET-EDITOR` | 待验收 | — |
| <a name="ft-ui-get-editor"></a>[FT-UI-GET-EDITOR](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.getEditorComponent` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-GET-EDITOR` | 待验收 | — |
| <a name="ft-ui-theme-current"></a>[FT-UI-THEME-CURRENT](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.theme` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-THEME-CURRENT` | 待验收 | — |
| <a name="ft-ui-theme-list"></a>[FT-UI-THEME-LIST](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.getAllThemes` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+T | `T-FT-UI-THEME-LIST` | 待验收 | — |
| <a name="ft-ui-theme-get"></a>[FT-UI-THEME-GET](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.getTheme` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-THEME-GET` | 待验收 | — |
| <a name="ft-ui-theme-set"></a>[FT-UI-THEME-SET](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setTheme` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-THEME-SET` | 待验收 | — |
| <a name="ft-ui-tools-get"></a>[FT-UI-TOOLS-GET](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.getToolsExpanded` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+T | `T-FT-UI-TOOLS-GET` | 待验收 | — |
| <a name="ft-ui-tools-set"></a>[FT-UI-TOOLS-SET](../FEATURE_MATRIX.md#features-ext-ui) | `ctx.ui.setToolsExpanded` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+T | `T-FT-UI-TOOLS-SET` | 待验收 | — |
| <a name="ft-ui-renderer"></a>[FT-UI-RENDERER](../FEATURE_MATRIX.md#features-ext-ui) | `registerMessageRenderer/registerEntryRenderer/registerToolRenderer` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-RENDERER` | 待验收 | — |
| <a name="ft-ui-md-transform"></a>[FT-UI-MD-TRANSFORM](../FEATURE_MATRIX.md#features-ext-ui) | `registerMarkdownTransformer` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T+L | `T-FT-UI-MD-TRANSFORM` | 待验收 | — |
| <a name="ft-ui-keyhint"></a>[FT-UI-KEYHINT](../FEATURE_MATRIX.md#features-ext-ui) | 扩展工具和消息渲染的 `keyText/keyHint` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | T | `T-FT-UI-KEYHINT` | 待验收 | — |
| <a name="ft-sl-reload"></a>[FT-SL-RELOAD](../FEATURE_MATRIX.md#features-slash) | `/reload` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+T | `T-FT-SL-RELOAD` | 待验收 | — |
| <a name="ft-sl-ext"></a>[FT-SL-EXT](../FEATURE_MATRIX.md#features-slash) | 扩展动态命令 | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+A+T | `T-FT-SL-EXT` | 待验收 | — |
| <a name="ft-sdk-ext"></a>[FT-SDK-EXT](../FEATURE_MATRIX.md#features-automation) | `extensionFactories/bindExtensions` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | X | `T-FT-SDK-EXT` | 待验收 | — |

<a name="features-m2-09"></a>

### [M2-09](../tasks/M2.md#m2-09)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-ext-mcp-server"></a>[FT-EXT-MCP-SERVER](../FEATURE_MATRIX.md#features-extensions) | `registerMcpServer/unregisterMcpServer/getMcpServers` | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+A+X | `T-FT-EXT-MCP-SERVER` | 待验收 | — |
| <a name="ft-mcp-builtin"></a>[FT-MCP-BUILTIN](../FEATURE_MATRIX.md#features-mcp) | 内建 MCP 工厂、按范围发现及替换 | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+A+X | `T-FT-MCP-BUILTIN` | 待验收 | — |
| <a name="ft-mcp-stdio"></a>[FT-MCP-STDIO](../FEATURE_MATRIX.md#features-mcp) | MCP stdio 启动 | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+A | `T-FT-MCP-STDIO` | 待验收 | — |
| <a name="ft-mcp-http"></a>[FT-MCP-HTTP](../FEATURE_MATRIX.md#features-mcp) | Streamable HTTP | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+A | `T-FT-MCP-HTTP` | 待验收 | — |
| <a name="ft-mcp-protocol"></a>[FT-MCP-PROTOCOL](../FEATURE_MATRIX.md#features-mcp) | 有状态与 `2026-07-28` 无状态 | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+X | `T-FT-MCP-PROTOCOL` | 待验收 | — |
| <a name="ft-mcp-oauth"></a>[FT-MCP-OAUTH](../FEATURE_MATRIX.md#features-mcp) | MCP OAuth，CIMD/DCR/预注册与本地回调 | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+A+T | `T-FT-MCP-OAUTH` | 待验收 | — |
| <a name="ft-mcp-auth-token"></a>[FT-MCP-AUTH-TOKEN](../FEATURE_MATRIX.md#features-mcp) | headers/env 与 Provider token `auth.provider` | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+A | `T-FT-MCP-AUTH-TOKEN` | 待验收 | — |
| <a name="ft-mcp-status"></a>[FT-MCP-STATUS](../FEATURE_MATRIX.md#features-mcp) | 服务器状态、启停、重连和日志 | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+T | `T-FT-MCP-STATUS` | 待验收 | — |
| <a name="ft-mcp-exposure"></a>[FT-MCP-EXPOSURE](../FEATURE_MATRIX.md#features-mcp) | codemode、deferred、direct、hidden 及旧别名 | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+A | `T-FT-MCP-EXPOSURE` | 待验收 | — |
| <a name="ft-mcp-list"></a>[FT-MCP-LIST](../FEATURE_MATRIX.md#features-mcp) | 动态工具发现、Schema、namespace 和 annotations | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+X | `T-FT-MCP-LIST` | 待验收 | — |
| <a name="ft-mcp-resources"></a>[FT-MCP-RESOURCES](../FEATURE_MATRIX.md#features-mcp) | `list_mcp_resources/list_mcp_resource_templates/read_mcp_resource` | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+X | `T-FT-MCP-RESOURCES` | 待验收 | — |
| <a name="ft-mcp-boundary"></a>[FT-MCP-BOUNDARY](../FEATURE_MATRIX.md#features-mcp) | MCP Apps、旧 SSE、无状态采样/elicitation 边界 | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | L | `T-FT-MCP-BOUNDARY` | 待验收 | — |
| <a name="ft-mcp-io"></a>[FT-MCP-IO](../FEATURE_MATRIX.md#features-mcp) | 导入导出 `mcp.json`、字段校验与第三方配置迁移 | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+A | `T-FT-MCP-IO` | 待验收 | — |
| <a name="ft-sl-mcp"></a>[FT-SL-MCP](../FEATURE_MATRIX.md#features-slash) | `/mcp` 及 `login/logout/reconnect <server>`（builtin:mcp） | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+T | `T-FT-SL-MCP` | 待验收 | — |
| <a name="ft-cli-mcp-add"></a>[FT-CLI-MCP-ADD](../FEATURE_MATRIX.md#features-automation) | `pi mcp add` | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+A+X | `T-FT-CLI-MCP-ADD` | 待验收 | — |
| <a name="ft-cli-mcp-remove"></a>[FT-CLI-MCP-REMOVE](../FEATURE_MATRIX.md#features-automation) | `pi mcp remove` | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+X | `T-FT-CLI-MCP-REMOVE` | 待验收 | — |
| <a name="ft-cli-mcp-list"></a>[FT-CLI-MCP-LIST](../FEATURE_MATRIX.md#features-automation) | `pi mcp list` | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+X | `T-FT-CLI-MCP-LIST` | 待验收 | — |
| <a name="ft-cli-mcp-login"></a>[FT-CLI-MCP-LOGIN](../FEATURE_MATRIX.md#features-automation) | `pi mcp login <server>` | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+T+X | `T-FT-CLI-MCP-LOGIN` | 待验收 | — |
| <a name="ft-cli-mcp-logout"></a>[FT-CLI-MCP-LOGOUT](../FEATURE_MATRIX.md#features-automation) | `pi mcp logout <server>` | [REQ-MCP-01](../PRD.md#req-mcp-01) | P1 | G+X | `T-FT-CLI-MCP-LOGOUT` | 待验收 | — |

<a name="features-m2-10"></a>

### [M2-10](../tasks/M2.md#m2-10)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-tool-search"></a>[FT-TOOL-SEARCH](../FEATURE_MATRIX.md#features-tools) | `tool_search` | [REQ-CODE-01](../PRD.md#req-code-01) | P1 | G+X | `T-FT-TOOL-SEARCH` | 待验收 | — |
| <a name="ft-code-engine"></a>[FT-CODE-ENGINE](../FEATURE_MATRIX.md#features-codemode) | `codemode` 原生 QuickJS 调用 | [REQ-CODE-01](../PRD.md#req-code-01) | P1 | G+X | `T-FT-CODE-ENGINE` | 待验收 | — |
| <a name="ft-code-expose"></a>[FT-CODE-EXPOSE](../FEATURE_MATRIX.md#features-codemode) | Codemode `on/only`、声明预算、自动激活 | [REQ-CODE-01](../PRD.md#req-code-01) | P1 | G+A | `T-FT-CODE-EXPOSE` | 待验收 | — |
| <a name="ft-code-discover"></a>[FT-CODE-DISCOVER](../FEATURE_MATRIX.md#features-codemode) | `ALL_TOOLS/searchTools/describeTool/describeNamespace` | [REQ-CODE-01](../PRD.md#req-code-01) | P1 | G+A+X | `T-FT-CODE-DISCOVER` | 待验收 | — |
| <a name="ft-code-data"></a>[FT-CODE-DATA](../FEATURE_MATRIX.md#features-codemode) | `text/image/console/return/exit/store/load` | [REQ-CODE-01](../PRD.md#req-code-01) | P1 | G+A+X | `T-FT-CODE-DATA` | 待验收 | — |
| <a name="ft-code-options"></a>[FT-CODE-OPTIONS](../FEATURE_MATRIX.md#features-codemode) | 脚本 `@options`、超时、输出、内存与 Worker 配额 | [REQ-CODE-01](../PRD.md#req-code-01) | P1 | G+A+X | `T-FT-CODE-OPTIONS` | 待验收 | — |
| <a name="ft-code-classify"></a>[FT-CODE-CLASSIFY](../FEATURE_MATRIX.md#features-codemode) | `models.classify`、模型清单与 schema 约束 | [REQ-CODE-01](../PRD.md#req-code-01) | P1 | G+A+X | `T-FT-CODE-CLASSIFY` | 待验收 | — |
| <a name="ft-code-image"></a>[FT-CODE-IMAGE](../FEATURE_MATRIX.md#features-codemode) | `models.generateImages`、图像模型清单与结果 | [REQ-CODE-01](../PRD.md#req-code-01) | P1 | G+A+X | `T-FT-CODE-IMAGE` | 待验收 | — |

<a name="features-m2-11"></a>

### [M2-11](../tasks/M2.md#m2-11)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-cfg-env"></a>[FT-CFG-ENV](../FEATURE_MATRIX.md#features-config) | 环境变量和运行预设 | [REQ-AUTO-01](../PRD.md#req-auto-01) | P1 | G+A | `T-FT-CFG-ENV` | 待验收 | — |
| <a name="ft-cli-print"></a>[FT-CLI-PRINT](../FEATURE_MATRIX.md#features-automation) | `-p/--print`、管道输入与 text 输出 | [REQ-AUTO-01](../PRD.md#req-auto-01) | P1 | G+X | `T-FT-CLI-PRINT` | 待验收 | — |
| <a name="ft-cli-json"></a>[FT-CLI-JSON](../FEATURE_MATRIX.md#features-automation) | `--mode json` | [REQ-AUTO-01](../PRD.md#req-auto-01) | P1 | G+X | `T-FT-CLI-JSON` | 待验收 | — |
| <a name="ft-cli-rpc"></a>[FT-CLI-RPC](../FEATURE_MATRIX.md#features-automation) | `--mode rpc`、`./rpc-entry` 和 RpcClient | [REQ-AUTO-01](../PRD.md#req-auto-01) | P1 | A+X | `T-FT-CLI-RPC` | 待验收 | — |
| <a name="ft-cli-params"></a>[FT-CLI-PARAMS](../FEATURE_MATRIX.md#features-automation) | 顶层 model/session/tools/resources 等启动参数 | [REQ-AUTO-01](../PRD.md#req-auto-01) | P1 | G+A+X | `T-FT-CLI-PARAMS` | 待验收 | — |
| <a name="ft-cli-help"></a>[FT-CLI-HELP](../FEATURE_MATRIX.md#features-automation) | `pi --help`、子命令帮助 | [REQ-AUTO-01](../PRD.md#req-auto-01) | P1 | G+X | `T-FT-CLI-HELP` | 待验收 | — |
| <a name="ft-sdk-quirks"></a>[FT-SDK-QUIRKS](../FEATURE_MATRIX.md#features-automation) | SDK 启动与 CLI 约定补齐 | [REQ-AUTO-01](../PRD.md#req-auto-01) | P1 | G+X | `T-FT-SDK-QUIRKS` | 待验收 | — |
| <a name="ft-rpc-cycle-model"></a>[FT-RPC-CYCLE-MODEL](../FEATURE_MATRIX.md#features-rpc) | `cycle_model` | [REQ-MOD-02](../PRD.md#req-mod-02) | P1 | G+X | `T-FT-RPC-CYCLE-MODEL` | 待验收 | — |
| <a name="ft-rpc-cycle-thinking-level"></a>[FT-RPC-CYCLE-THINKING-LEVEL](../FEATURE_MATRIX.md#features-rpc) | `cycle_thinking_level` | [REQ-MOD-01](../PRD.md#req-mod-01) | P1 | G+X | `T-FT-RPC-CYCLE-THINKING-LEVEL` | 待验收 | — |
| <a name="ft-rpc-get-available-thinking"></a>[FT-RPC-GET-AVAILABLE-THINKING](../FEATURE_MATRIX.md#features-rpc) | `get_available_thinking_levels` | [REQ-MOD-01](../PRD.md#req-mod-01) | P1 | G+X | `T-FT-RPC-GET-AVAILABLE-THINKING` | 待验收 | — |
| <a name="ft-rpc-set-steering-mode"></a>[FT-RPC-SET-STEERING-MODE](../FEATURE_MATRIX.md#features-rpc) | `set_steering_mode` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P1 | G+X | `T-FT-RPC-SET-STEERING-MODE` | 待验收 | — |
| <a name="ft-rpc-set-follow-up-mode"></a>[FT-RPC-SET-FOLLOW-UP-MODE](../FEATURE_MATRIX.md#features-rpc) | `set_follow_up_mode` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P1 | G+X | `T-FT-RPC-SET-FOLLOW-UP-MODE` | 待验收 | — |
| <a name="ft-rpc-compact"></a>[FT-RPC-COMPACT](../FEATURE_MATRIX.md#features-rpc) | `compact` | [REQ-CTX-01](../PRD.md#req-ctx-01) | P1 | G+X | `T-FT-RPC-COMPACT` | 待验收 | — |
| <a name="ft-rpc-set-auto-compaction"></a>[FT-RPC-SET-AUTO-COMPACTION](../FEATURE_MATRIX.md#features-rpc) | `set_auto_compaction` | [REQ-CTX-01](../PRD.md#req-ctx-01) | P1 | G+X | `T-FT-RPC-SET-AUTO-COMPACTION` | 待验收 | — |
| <a name="ft-rpc-set-auto-retry"></a>[FT-RPC-SET-AUTO-RETRY](../FEATURE_MATRIX.md#features-rpc) | `set_auto_retry` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P1 | G+X | `T-FT-RPC-SET-AUTO-RETRY` | 待验收 | — |
| <a name="ft-rpc-abort-retry"></a>[FT-RPC-ABORT-RETRY](../FEATURE_MATRIX.md#features-rpc) | `abort_retry` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P1 | G+X | `T-FT-RPC-ABORT-RETRY` | 待验收 | — |
| <a name="ft-rpc-bash"></a>[FT-RPC-BASH](../FEATURE_MATRIX.md#features-rpc) | `bash` | [REQ-TERM-01](../PRD.md#req-term-01) | P1 | G+X | `T-FT-RPC-BASH` | 待验收 | — |
| <a name="ft-rpc-abort-bash"></a>[FT-RPC-ABORT-BASH](../FEATURE_MATRIX.md#features-rpc) | `abort_bash` | [REQ-TERM-01](../PRD.md#req-term-01) | P1 | G+X | `T-FT-RPC-ABORT-BASH` | 待验收 | — |
| <a name="ft-rpc-get-session-stats"></a>[FT-RPC-GET-SESSION-STATS](../FEATURE_MATRIX.md#features-rpc) | `get_session_stats` | [REQ-CTX-01](../PRD.md#req-ctx-01) | P1 | G+X | `T-FT-RPC-GET-SESSION-STATS` | 待验收 | — |
| <a name="ft-rpc-export-html"></a>[FT-RPC-EXPORT-HTML](../FEATURE_MATRIX.md#features-rpc) | `export_html` | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G+X | `T-FT-RPC-EXPORT-HTML` | 待验收 | — |
| <a name="ft-rpc-switch-session"></a>[FT-RPC-SWITCH-SESSION](../FEATURE_MATRIX.md#features-rpc) | `switch_session` | [REQ-SES-01](../PRD.md#req-ses-01) | P1 | G+X | `T-FT-RPC-SWITCH-SESSION` | 待验收 | — |
| <a name="ft-rpc-fork"></a>[FT-RPC-FORK](../FEATURE_MATRIX.md#features-rpc) | `fork` | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G+X | `T-FT-RPC-FORK` | 待验收 | — |
| <a name="ft-rpc-clone"></a>[FT-RPC-CLONE](../FEATURE_MATRIX.md#features-rpc) | `clone` | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G+X | `T-FT-RPC-CLONE` | 待验收 | — |
| <a name="ft-rpc-get-fork-messages"></a>[FT-RPC-GET-FORK-MESSAGES](../FEATURE_MATRIX.md#features-rpc) | `get_fork_messages` | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G+X | `T-FT-RPC-GET-FORK-MESSAGES` | 待验收 | — |
| <a name="ft-rpc-get-entries"></a>[FT-RPC-GET-ENTRIES](../FEATURE_MATRIX.md#features-rpc) | `get_entries` | [REQ-SES-01](../PRD.md#req-ses-01) | P1 | G+X | `T-FT-RPC-GET-ENTRIES` | 待验收 | — |
| <a name="ft-rpc-get-tree"></a>[FT-RPC-GET-TREE](../FEATURE_MATRIX.md#features-rpc) | `get_tree` | [REQ-SES-01](../PRD.md#req-ses-01) | P1 | G+X | `T-FT-RPC-GET-TREE` | 待验收 | — |
| <a name="ft-rpc-last-text"></a>[FT-RPC-LAST-TEXT](../FEATURE_MATRIX.md#features-rpc) | `get_last_assistant_text` | [REQ-CHAT-01](../PRD.md#req-chat-01) | P1 | G+X | `T-FT-RPC-LAST-TEXT` | 待验收 | — |
| <a name="ft-rpc-set-name"></a>[FT-RPC-SET-NAME](../FEATURE_MATRIX.md#features-rpc) | `set_session_name` | [REQ-SES-01](../PRD.md#req-ses-01) | P1 | G+X | `T-FT-RPC-SET-NAME` | 待验收 | — |
| <a name="ft-rpc-get-commands"></a>[FT-RPC-GET-COMMANDS](../FEATURE_MATRIX.md#features-rpc) | `get_commands` | [REQ-CHAT-03](../PRD.md#req-chat-03) | P1 | G+X | `T-FT-RPC-GET-COMMANDS` | 待验收 | — |
| <a name="ft-rpc-ui-subprotocol"></a>[FT-RPC-UI-SUBPROTOCOL](../FEATURE_MATRIX.md#features-rpc) | `extension_ui_request/extension_ui_response` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+X | `T-FT-RPC-UI-SUBPROTOCOL` | 待验收 | — |
| <a name="ft-rpc-wire-error"></a>[FT-RPC-WIRE-ERROR](../FEATURE_MATRIX.md#features-rpc) | 失败响应、未知命令与 stderr | [REQ-AUTO-01](../PRD.md#req-auto-01) | P1 | A+X | `T-FT-RPC-WIRE-ERROR` | 待验收 | — |
| <a name="ft-ev-header"></a>[FT-EV-HEADER](../FEATURE_MATRIX.md#features-events) | `session` 首条记录及标准 framing | [REQ-AUTO-01](../PRD.md#req-auto-01) | P1 | X | `T-FT-EV-HEADER` | 待验收 | — |
| <a name="ft-ev-retry"></a>[FT-EV-RETRY](../FEATURE_MATRIX.md#features-events) | `auto_retry_start/auto_retry_end` | [REQ-CHAT-02](../PRD.md#req-chat-02) | P1 | G+X | `T-FT-EV-RETRY` | 待验收 | — |
| <a name="ft-ev-rpc-bash"></a>[FT-EV-RPC-BASH](../FEATURE_MATRIX.md#features-events) | `bash_execution_update` | [REQ-TERM-01](../PRD.md#req-term-01) | P1 | G+X | `T-FT-EV-RPC-BASH` | 待验收 | — |
| <a name="ft-ev-rpc-ext"></a>[FT-EV-RPC-EXT](../FEATURE_MATRIX.md#features-events) | `extension_error` | [REQ-EXT-01](../PRD.md#req-ext-01) | P1 | G+X | `T-FT-EV-RPC-EXT` | 待验收 | — |

<a name="features-m2-12"></a>

### [M2-12](../tasks/M2.md#m2-12)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-sl-share"></a>[FT-SL-SHARE](../FEATURE_MATRIX.md#features-slash) | `/share` | [REQ-SES-02](../PRD.md#req-ses-02) | P1 | G+T | `T-FT-SL-SHARE` | 待验收 | — |
| <a name="ft-sl-bug"></a>[FT-SL-BUG](../FEATURE_MATRIX.md#features-slash) | `/bug [description]` | [REQ-SEC-02](../PRD.md#req-sec-02) | P1 | G+T | `T-FT-SL-BUG` | 待验收 | — |
| <a name="ft-sl-trust"></a>[FT-SL-TRUST](../FEATURE_MATRIX.md#features-slash) | `/trust` | [REQ-SEC-01](../PRD.md#req-sec-01) | P1 | G+T | `T-FT-SL-TRUST` | 待验收 | — |
| <a name="ft-sl-debug"></a>[FT-SL-DEBUG](../FEATURE_MATRIX.md#features-slash) | `/debug`（源码和使用指南） | [REQ-SEC-02](../PRD.md#req-sec-02) | P1 | T+G | `T-FT-SL-DEBUG` | 待验收 | — |
| <a name="ft-cli-auth-print-api"></a>[FT-CLI-AUTH-PRINT-API](../FEATURE_MATRIX.md#features-automation) | `pi auth print-api-key` | [REQ-SEC-02](../PRD.md#req-sec-02) | P1 | T+X | `T-FT-CLI-AUTH-PRINT-API` | 待验收 | — |
| <a name="ft-cli-auth-print-bearer"></a>[FT-CLI-AUTH-PRINT-BEARER](../FEATURE_MATRIX.md#features-automation) | `pi auth print-bearer-token` | [REQ-SEC-02](../PRD.md#req-sec-02) | P1 | T+X | `T-FT-CLI-AUTH-PRINT-BEARER` | 待验收 | — |

<a name="m3"></a>

## M3 稳定版

<a name="features-m3-02"></a>

### [M3-02](../tasks/M3.md#m3-02)

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-hadis-lang"></a>[FT-HADIS-LANG](../FEATURE_MATRIX.md#features-hadis) | 简体中文、英文、辅助功能和更新 | [REQ-REL-01](../PRD.md#req-rel-01) | P1 | G | `T-FT-HADIS-LANG` | 待验收 | — |

<a name="p2"></a>

## P2 后续增强

<a name="features-p2"></a>

### 后续

| 功能 ID | 可验证能力 | 关联需求 | 优先级 | 路径 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <a name="ft-hadis-index"></a>[FT-HADIS-INDEX](../FEATURE_MATRIX.md#features-hadis) | 收藏、归档、搜索增强和批量操作 | [REQ-PLUS-01](../PRD.md#req-plus-01) | P2 | G | `T-FT-HADIS-INDEX` | 后续 | — |
