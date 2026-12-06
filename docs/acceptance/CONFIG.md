# 配置和环境变量验收台账

类型、作用域、缺省、校验及预计应用时点见 [配置映射](../CONFIG_MAPPING.md#scope-application)。同一行覆盖多个合法路径、别名或分支时，在结果中逐个登记。期望测试通过包括实际应用，以及原生自动管理/兼容只读项按锁版应有的表现。

[M1 基础项](#m1) · [M2 全量项](#m2)

<a name="m1"></a>

## M1 基础工作台

<a name="config-m1-01"></a>

### [M1-01](../tasks/M1.md#m1-01)

#### 凭据与资源

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-r-trust"></a>[CFG-R-TRUST](../CONFIG_MAPPING.md#resource-fields) | `trust.json` `{canonical-path}` | `T-CFG-R-TRUST` | 待验收 | — |

<a name="config-m1-05"></a>

### [M1-05](../tasks/M1.md#m1-05)

#### 凭据与资源

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-r-auth-provider"></a>[CFG-R-AUTH-PROVIDER](../CONFIG_MAPPING.md#resource-fields) | `auth.json` `{provider}` | `T-CFG-R-AUTH-PROVIDER` | 待验收 | — |
| <a name="cfg-r-auth-type"></a>[CFG-R-AUTH-TYPE](../CONFIG_MAPPING.md#resource-fields) | `{provider}.type` | `T-CFG-R-AUTH-TYPE` | 待验收 | — |
| <a name="cfg-r-auth-key"></a>[CFG-R-AUTH-KEY](../CONFIG_MAPPING.md#resource-fields) | `{provider}.key` | `T-CFG-R-AUTH-KEY` | 待验收 | — |

<a name="config-m1-06"></a>

### [M1-06](../tasks/M1.md#m1-06)

#### 环境变量

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="t-cfg-env-pi_coding_agent_dir"></a>[T-CFG-ENV-PI_CODING_AGENT_DIR](../CONFIG_MAPPING.md#env-fields) | `PI_CODING_AGENT_DIR` | `T-CFG-ENV-PI_CODING_AGENT_DIR` | 待验收 | — |
| <a name="t-cfg-env-pi_coding_agent_session_dir"></a>[T-CFG-ENV-PI_CODING_AGENT_SESSION_DIR](../CONFIG_MAPPING.md#env-fields) | `PI_CODING_AGENT_SESSION_DIR` | `T-CFG-ENV-PI_CODING_AGENT_SESSION_DIR` | 待验收 | — |

<a name="config-m1-07"></a>

### [M1-07](../tasks/M1.md#m1-07)

#### settings.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-s-default-provider"></a>[CFG-S-DEFAULT-PROVIDER](../CONFIG_MAPPING.md#settings-fields) | `defaultProvider` | `T-CFG-S-DEFAULT-PROVIDER` | 待验收 | — |
| <a name="cfg-s-default-model"></a>[CFG-S-DEFAULT-MODEL](../CONFIG_MAPPING.md#settings-fields) | `defaultModel` | `T-CFG-S-DEFAULT-MODEL` | 待验收 | — |
| <a name="cfg-s-default-thinking-level"></a>[CFG-S-DEFAULT-THINKING-LEVEL](../CONFIG_MAPPING.md#settings-fields) | `defaultThinkingLevel` | `T-CFG-S-DEFAULT-THINKING-LEVEL` | 待验收 | — |
| <a name="cfg-s-steering-mode"></a>[CFG-S-STEERING-MODE](../CONFIG_MAPPING.md#settings-fields) | `steeringMode` | `T-CFG-S-STEERING-MODE` | 待验收 | — |
| <a name="cfg-s-follow-up-mode"></a>[CFG-S-FOLLOW-UP-MODE](../CONFIG_MAPPING.md#settings-fields) | `followUpMode` | `T-CFG-S-FOLLOW-UP-MODE` | 待验收 | — |
| <a name="cfg-s-default-project-trust"></a>[CFG-S-DEFAULT-PROJECT-TRUST](../CONFIG_MAPPING.md#settings-fields) | `defaultProjectTrust` | `T-CFG-S-DEFAULT-PROJECT-TRUST` | 待验收 | — |
| <a name="cfg-s-session-dir"></a>[CFG-S-SESSION-DIR](../CONFIG_MAPPING.md#settings-fields) | `sessionDir` | `T-CFG-S-SESSION-DIR` | 待验收 | — |

<a name="m2"></a>

## M2 兼容功能

<a name="config-m2-01"></a>

### [M2-01](../tasks/M2.md#m2-01)

#### settings.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-s-dollar-schema"></a>[CFG-S-DOLLAR-SCHEMA](../CONFIG_MAPPING.md#settings-fields) | `$schema` | `T-CFG-S-DOLLAR-SCHEMA` | 待验收 | — |
| <a name="cfg-s-transport"></a>[CFG-S-TRANSPORT](../CONFIG_MAPPING.md#settings-fields) | `transport` | `T-CFG-S-TRANSPORT` | 待验收 | — |
| <a name="cfg-s-retry"></a>[CFG-S-RETRY](../CONFIG_MAPPING.md#settings-fields) | `retry` | `T-CFG-S-RETRY` | 待验收 | — |
| <a name="cfg-s-retry-enabled"></a>[CFG-S-RETRY-ENABLED](../CONFIG_MAPPING.md#settings-fields) | `retry.enabled` | `T-CFG-S-RETRY-ENABLED` | 待验收 | — |
| <a name="cfg-s-retry-max-retries"></a>[CFG-S-RETRY-MAX-RETRIES](../CONFIG_MAPPING.md#settings-fields) | `retry.maxRetries` | `T-CFG-S-RETRY-MAX-RETRIES` | 待验收 | — |
| <a name="cfg-s-retry-base-delay-ms"></a>[CFG-S-RETRY-BASE-DELAY-MS](../CONFIG_MAPPING.md#settings-fields) | `retry.baseDelayMs` | `T-CFG-S-RETRY-BASE-DELAY-MS` | 待验收 | — |
| <a name="cfg-s-retry-max-agent-delay-ms"></a>[CFG-S-RETRY-MAX-AGENT-DELAY-MS](../CONFIG_MAPPING.md#settings-fields) | `retry.maxAgentDelayMs` | `T-CFG-S-RETRY-MAX-AGENT-DELAY-MS` | 待验收 | — |
| <a name="cfg-s-retry-provider"></a>[CFG-S-RETRY-PROVIDER](../CONFIG_MAPPING.md#settings-fields) | `retry.provider` | `T-CFG-S-RETRY-PROVIDER` | 待验收 | — |
| <a name="cfg-s-retry-provider-timeout-ms"></a>[CFG-S-RETRY-PROVIDER-TIMEOUT-MS](../CONFIG_MAPPING.md#settings-fields) | `retry.provider.timeoutMs` | `T-CFG-S-RETRY-PROVIDER-TIMEOUT-MS` | 待验收 | — |
| <a name="cfg-s-retry-provider-max-retries"></a>[CFG-S-RETRY-PROVIDER-MAX-RETRIES](../CONFIG_MAPPING.md#settings-fields) | `retry.provider.maxRetries` | `T-CFG-S-RETRY-PROVIDER-MAX-RETRIES` | 待验收 | — |
| <a name="cfg-s-retry-provider-max-retry-delay-ms"></a>[CFG-S-RETRY-PROVIDER-MAX-RETRY-DELAY-MS](../CONFIG_MAPPING.md#settings-fields) | `retry.provider.maxRetryDelayMs` | `T-CFG-S-RETRY-PROVIDER-MAX-RETRY-DELAY-MS` | 待验收 | — |
| <a name="cfg-s-retry-max-delay-ms"></a>[CFG-S-RETRY-MAX-DELAY-MS](../CONFIG_MAPPING.md#settings-fields) | `retry.maxDelayMs` | `T-CFG-S-RETRY-MAX-DELAY-MS` | 待验收 | — |
| <a name="cfg-s-quiet-startup"></a>[CFG-S-QUIET-STARTUP](../CONFIG_MAPPING.md#settings-fields) | `quietStartup` | `T-CFG-S-QUIET-STARTUP` | 待验收 | — |
| <a name="cfg-s-images"></a>[CFG-S-IMAGES](../CONFIG_MAPPING.md#settings-fields) | `images` | `T-CFG-S-IMAGES` | 待验收 | — |
| <a name="cfg-s-images-auto-resize"></a>[CFG-S-IMAGES-AUTO-RESIZE](../CONFIG_MAPPING.md#settings-fields) | `images.autoResize` | `T-CFG-S-IMAGES-AUTO-RESIZE` | 待验收 | — |
| <a name="cfg-s-images-block-images"></a>[CFG-S-IMAGES-BLOCK-IMAGES](../CONFIG_MAPPING.md#settings-fields) | `images.blockImages` | `T-CFG-S-IMAGES-BLOCK-IMAGES` | 待验收 | — |
| <a name="cfg-s-http-proxy"></a>[CFG-S-HTTP-PROXY](../CONFIG_MAPPING.md#settings-fields) | `httpProxy` | `T-CFG-S-HTTP-PROXY` | 待验收 | — |
| <a name="cfg-s-http-idle-timeout-ms"></a>[CFG-S-HTTP-IDLE-TIMEOUT-MS](../CONFIG_MAPPING.md#settings-fields) | `httpIdleTimeoutMs` | `T-CFG-S-HTTP-IDLE-TIMEOUT-MS` | 待验收 | — |
| <a name="cfg-s-websocket-connect-timeout-ms"></a>[CFG-S-WEBSOCKET-CONNECT-TIMEOUT-MS](../CONFIG_MAPPING.md#settings-fields) | `websocketConnectTimeoutMs` | `T-CFG-S-WEBSOCKET-CONNECT-TIMEOUT-MS` | 待验收 | — |
| <a name="cfg-s-queue-mode"></a>[CFG-S-QUEUE-MODE](../CONFIG_MAPPING.md#settings-fields) | `queueMode` | `T-CFG-S-QUEUE-MODE` | 待验收 | — |
| <a name="cfg-s-websockets"></a>[CFG-S-WEBSOCKETS](../CONFIG_MAPPING.md#settings-fields) | `websockets` | `T-CFG-S-WEBSOCKETS` | 待验收 | — |
| <a name="cfg-s-show-cache-miss-notices"></a>[CFG-S-SHOW-CACHE-MISS-NOTICES](../CONFIG_MAPPING.md#settings-fields) | `showCacheMissNotices` | `T-CFG-S-SHOW-CACHE-MISS-NOTICES` | 待验收 | — |

#### 环境变量

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="t-cfg-env-http_proxy"></a>[T-CFG-ENV-HTTP_PROXY](../CONFIG_MAPPING.md#env-fields) | `HTTP_PROXY` | `T-CFG-ENV-HTTP_PROXY` | 待验收 | — |
| <a name="t-cfg-env-https_proxy"></a>[T-CFG-ENV-HTTPS_PROXY](../CONFIG_MAPPING.md#env-fields) | `HTTPS_PROXY` | `T-CFG-ENV-HTTPS_PROXY` | 待验收 | — |

<a name="config-m2-02"></a>

### [M2-02](../tasks/M2.md#m2-02)

#### settings.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-s-model-thinking-levels"></a>[CFG-S-MODEL-THINKING-LEVELS](../CONFIG_MAPPING.md#settings-fields) | `modelThinkingLevels` | `T-CFG-S-MODEL-THINKING-LEVELS` | 待验收 | — |
| <a name="cfg-s-model-thinking-levels-key"></a>[CFG-S-MODEL-THINKING-LEVELS-KEY](../CONFIG_MAPPING.md#settings-fields) | `modelThinkingLevels.{*}` | `T-CFG-S-MODEL-THINKING-LEVELS-KEY` | 待验收 | — |
| <a name="cfg-s-enabled-models"></a>[CFG-S-ENABLED-MODELS](../CONFIG_MAPPING.md#settings-fields) | `enabledModels` | `T-CFG-S-ENABLED-MODELS` | 待验收 | — |
| <a name="cfg-s-enabled-models-item"></a>[CFG-S-ENABLED-MODELS-ITEM](../CONFIG_MAPPING.md#settings-fields) | `enabledModels[]` | `T-CFG-S-ENABLED-MODELS-ITEM` | 待验收 | — |
| <a name="cfg-s-thinking-budgets"></a>[CFG-S-THINKING-BUDGETS](../CONFIG_MAPPING.md#settings-fields) | `thinkingBudgets` | `T-CFG-S-THINKING-BUDGETS` | 待验收 | — |
| <a name="cfg-s-thinking-budgets-minimal"></a>[CFG-S-THINKING-BUDGETS-MINIMAL](../CONFIG_MAPPING.md#settings-fields) | `thinkingBudgets.minimal` | `T-CFG-S-THINKING-BUDGETS-MINIMAL` | 待验收 | — |
| <a name="cfg-s-thinking-budgets-low"></a>[CFG-S-THINKING-BUDGETS-LOW](../CONFIG_MAPPING.md#settings-fields) | `thinkingBudgets.low` | `T-CFG-S-THINKING-BUDGETS-LOW` | 待验收 | — |
| <a name="cfg-s-thinking-budgets-medium"></a>[CFG-S-THINKING-BUDGETS-MEDIUM](../CONFIG_MAPPING.md#settings-fields) | `thinkingBudgets.medium` | `T-CFG-S-THINKING-BUDGETS-MEDIUM` | 待验收 | — |
| <a name="cfg-s-thinking-budgets-high"></a>[CFG-S-THINKING-BUDGETS-HIGH](../CONFIG_MAPPING.md#settings-fields) | `thinkingBudgets.high` | `T-CFG-S-THINKING-BUDGETS-HIGH` | 待验收 | — |
| <a name="cfg-s-cache-warming"></a>[CFG-S-CACHE-WARMING](../CONFIG_MAPPING.md#settings-fields) | `cacheWarming` | `T-CFG-S-CACHE-WARMING` | 待验收 | — |

#### models.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-mp-dollar-schema"></a>[CFG-MP-DOLLAR-SCHEMA](../CONFIG_MAPPING.md#models-fields) | `$schema` | `T-CFG-MP-DOLLAR-SCHEMA` | 待验收 | — |
| <a name="cfg-mp-providers"></a>[CFG-MP-PROVIDERS](../CONFIG_MAPPING.md#models-fields) | `providers` | `T-CFG-MP-PROVIDERS` | 待验收 | — |
| <a name="cfg-mp-providers-key"></a>[CFG-MP-PROVIDERS-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}` | `T-CFG-MP-PROVIDERS-KEY` | 待验收 | — |
| <a name="cfg-mp-providers-key-name"></a>[CFG-MP-PROVIDERS-KEY-NAME](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.name` | `T-CFG-MP-PROVIDERS-KEY-NAME` | 待验收 | — |
| <a name="cfg-mp-providers-key-base-url"></a>[CFG-MP-PROVIDERS-KEY-BASE-URL](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.baseUrl` | `T-CFG-MP-PROVIDERS-KEY-BASE-URL` | 待验收 | — |
| <a name="cfg-mp-providers-key-api-key"></a>[CFG-MP-PROVIDERS-KEY-API-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.apiKey` | `T-CFG-MP-PROVIDERS-KEY-API-KEY` | 待验收 | — |
| <a name="cfg-mp-providers-key-api"></a>[CFG-MP-PROVIDERS-KEY-API](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.api` | `T-CFG-MP-PROVIDERS-KEY-API` | 待验收 | — |
| <a name="cfg-mp-providers-key-oauth"></a>[CFG-MP-PROVIDERS-KEY-OAUTH](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.oauth` | `T-CFG-MP-PROVIDERS-KEY-OAUTH` | 待验收 | — |
| <a name="cfg-mp-providers-key-headers"></a>[CFG-MP-PROVIDERS-KEY-HEADERS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.headers` | `T-CFG-MP-PROVIDERS-KEY-HEADERS` | 待验收 | — |
| <a name="cfg-mp-providers-key-headers-key"></a>[CFG-MP-PROVIDERS-KEY-HEADERS-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.headers.{*}` | `T-CFG-MP-PROVIDERS-KEY-HEADERS-KEY` | 待验收 | — |
| <a name="cfg-mp-providers-key-auth-header"></a>[CFG-MP-PROVIDERS-KEY-AUTH-HEADER](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.authHeader` | `T-CFG-MP-PROVIDERS-KEY-AUTH-HEADER` | 待验收 | — |
| <a name="cfg-mp-providers-key-models"></a>[CFG-MP-PROVIDERS-KEY-MODELS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models` | `T-CFG-MP-PROVIDERS-KEY-MODELS` | 待验收 | — |
| <a name="cfg-mp-providers-key-model-overrides"></a>[CFG-MP-PROVIDERS-KEY-MODEL-OVERRIDES](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.modelOverrides` | `T-CFG-MP-PROVIDERS-KEY-MODEL-OVERRIDES` | 待验收 | — |
| <a name="cfg-mi-root"></a>[CFG-MI-ROOT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[]` / `providers.{*}.modelOverrides.{*}` | `T-CFG-MI-ROOT` | 待验收 | — |
| <a name="cfg-mi-id"></a>[CFG-MI-ID](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].id` | `T-CFG-MI-ID` | 待验收 | — |
| <a name="cfg-mi-name"></a>[CFG-MI-NAME](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].name` / `providers.{*}.modelOverrides.{*}.name` | `T-CFG-MI-NAME` | 待验收 | — |
| <a name="cfg-mi-api"></a>[CFG-MI-API](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].api` | `T-CFG-MI-API` | 待验收 | — |
| <a name="cfg-mi-base-url"></a>[CFG-MI-BASE-URL](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].baseUrl` | `T-CFG-MI-BASE-URL` | 待验收 | — |
| <a name="cfg-mi-reasoning"></a>[CFG-MI-REASONING](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].reasoning` / `providers.{*}.modelOverrides.{*}.reasoning` | `T-CFG-MI-REASONING` | 待验收 | — |
| <a name="cfg-mi-thinking-level-map"></a>[CFG-MI-THINKING-LEVEL-MAP](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].thinkingLevelMap` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap` | `T-CFG-MI-THINKING-LEVEL-MAP` | 待验收 | — |
| <a name="cfg-mi-thinking-level-map-off"></a>[CFG-MI-THINKING-LEVEL-MAP-OFF](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].thinkingLevelMap.off` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.off` | `T-CFG-MI-THINKING-LEVEL-MAP-OFF` | 待验收 | — |
| <a name="cfg-mi-thinking-level-map-minimal"></a>[CFG-MI-THINKING-LEVEL-MAP-MINIMAL](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].thinkingLevelMap.minimal` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.minimal` | `T-CFG-MI-THINKING-LEVEL-MAP-MINIMAL` | 待验收 | — |
| <a name="cfg-mi-thinking-level-map-low"></a>[CFG-MI-THINKING-LEVEL-MAP-LOW](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].thinkingLevelMap.low` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.low` | `T-CFG-MI-THINKING-LEVEL-MAP-LOW` | 待验收 | — |
| <a name="cfg-mi-thinking-level-map-medium"></a>[CFG-MI-THINKING-LEVEL-MAP-MEDIUM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].thinkingLevelMap.medium` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.medium` | `T-CFG-MI-THINKING-LEVEL-MAP-MEDIUM` | 待验收 | — |
| <a name="cfg-mi-thinking-level-map-high"></a>[CFG-MI-THINKING-LEVEL-MAP-HIGH](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].thinkingLevelMap.high` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.high` | `T-CFG-MI-THINKING-LEVEL-MAP-HIGH` | 待验收 | — |
| <a name="cfg-mi-thinking-level-map-xhigh"></a>[CFG-MI-THINKING-LEVEL-MAP-XHIGH](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].thinkingLevelMap.xhigh` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.xhigh` | `T-CFG-MI-THINKING-LEVEL-MAP-XHIGH` | 待验收 | — |
| <a name="cfg-mi-thinking-level-map-max"></a>[CFG-MI-THINKING-LEVEL-MAP-MAX](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].thinkingLevelMap.max` / `providers.{*}.modelOverrides.{*}.thinkingLevelMap.max` | `T-CFG-MI-THINKING-LEVEL-MAP-MAX` | 待验收 | — |
| <a name="cfg-mi-input"></a>[CFG-MI-INPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].input` / `providers.{*}.modelOverrides.{*}.input` | `T-CFG-MI-INPUT` | 待验收 | — |
| <a name="cfg-mi-input-item"></a>[CFG-MI-INPUT-ITEM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].input[]` / `providers.{*}.modelOverrides.{*}.input[]` | `T-CFG-MI-INPUT-ITEM` | 待验收 | — |
| <a name="cfg-mi-input-limits"></a>[CFG-MI-INPUT-LIMITS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].inputLimits` / `providers.{*}.modelOverrides.{*}.inputLimits` | `T-CFG-MI-INPUT-LIMITS` | 待验收 | — |
| <a name="cfg-mi-input-limits-max-request-bytes"></a>[CFG-MI-INPUT-LIMITS-MAX-REQUEST-BYTES](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].inputLimits.maxRequestBytes` / `providers.{*}.modelOverrides.{*}.inputLimits.maxRequestBytes` | `T-CFG-MI-INPUT-LIMITS-MAX-REQUEST-BYTES` | 待验收 | — |
| <a name="cfg-mi-input-limits-images"></a>[CFG-MI-INPUT-LIMITS-IMAGES](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].inputLimits.images` / `providers.{*}.modelOverrides.{*}.inputLimits.images` | `T-CFG-MI-INPUT-LIMITS-IMAGES` | 待验收 | — |
| <a name="cfg-mi-input-limits-images-resize"></a>[CFG-MI-INPUT-LIMITS-IMAGES-RESIZE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].inputLimits.images.resize` / `providers.{*}.modelOverrides.{*}.inputLimits.images.resize` | `T-CFG-MI-INPUT-LIMITS-IMAGES-RESIZE` | 待验收 | — |
| <a name="cfg-mi-input-limits-images-resize-max-width"></a>[CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-WIDTH](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].inputLimits.images.resize.maxWidth` / `providers.{*}.modelOverrides.{*}.inputLimits.images.resize.maxWidth` | `T-CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-WIDTH` | 待验收 | — |
| <a name="cfg-mi-input-limits-images-resize-max-height"></a>[CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-HEIGHT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].inputLimits.images.resize.maxHeight` / `providers.{*}.modelOverrides.{*}.inputLimits.images.resize.maxHeight` | `T-CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-HEIGHT` | 待验收 | — |
| <a name="cfg-mi-input-limits-images-resize-max-bytes"></a>[CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-BYTES](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].inputLimits.images.resize.maxBytes` / `providers.{*}.modelOverrides.{*}.inputLimits.images.resize.maxBytes` | `T-CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-MAX-BYTES` | 待验收 | — |
| <a name="cfg-mi-input-limits-images-resize-jpeg-quality"></a>[CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-JPEG-QUALITY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].inputLimits.images.resize.jpegQuality` / `providers.{*}.modelOverrides.{*}.inputLimits.images.resize.jpegQuality` | `T-CFG-MI-INPUT-LIMITS-IMAGES-RESIZE-JPEG-QUALITY` | 待验收 | — |
| <a name="cfg-mi-input-limits-images-max-per-message"></a>[CFG-MI-INPUT-LIMITS-IMAGES-MAX-PER-MESSAGE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].inputLimits.images.maxPerMessage` / `providers.{*}.modelOverrides.{*}.inputLimits.images.maxPerMessage` | `T-CFG-MI-INPUT-LIMITS-IMAGES-MAX-PER-MESSAGE` | 待验收 | — |
| <a name="cfg-mi-input-limits-images-max-per-request"></a>[CFG-MI-INPUT-LIMITS-IMAGES-MAX-PER-REQUEST](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].inputLimits.images.maxPerRequest` / `providers.{*}.modelOverrides.{*}.inputLimits.images.maxPerRequest` | `T-CFG-MI-INPUT-LIMITS-IMAGES-MAX-PER-REQUEST` | 待验收 | — |
| <a name="cfg-mi-cost"></a>[CFG-MI-COST](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost` / `providers.{*}.modelOverrides.{*}.cost` | `T-CFG-MI-COST` | 待验收 | — |
| <a name="cfg-mi-cost-input"></a>[CFG-MI-COST-INPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.input` / `providers.{*}.modelOverrides.{*}.cost.input` | `T-CFG-MI-COST-INPUT` | 待验收 | — |
| <a name="cfg-mi-cost-output"></a>[CFG-MI-COST-OUTPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.output` / `providers.{*}.modelOverrides.{*}.cost.output` | `T-CFG-MI-COST-OUTPUT` | 待验收 | — |
| <a name="cfg-mi-cost-cache-read"></a>[CFG-MI-COST-CACHE-READ](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.cacheRead` / `providers.{*}.modelOverrides.{*}.cost.cacheRead` | `T-CFG-MI-COST-CACHE-READ` | 待验收 | — |
| <a name="cfg-mi-cost-cache-write"></a>[CFG-MI-COST-CACHE-WRITE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.cacheWrite` / `providers.{*}.modelOverrides.{*}.cost.cacheWrite` | `T-CFG-MI-COST-CACHE-WRITE` | 待验收 | — |
| <a name="cfg-mi-cost-image-output"></a>[CFG-MI-COST-IMAGE-OUTPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.imageOutput` / `providers.{*}.modelOverrides.{*}.cost.imageOutput` | `T-CFG-MI-COST-IMAGE-OUTPUT` | 待验收 | — |
| <a name="cfg-mi-cost-tiers"></a>[CFG-MI-COST-TIERS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.tiers` / `providers.{*}.modelOverrides.{*}.cost.tiers` | `T-CFG-MI-COST-TIERS` | 待验收 | — |
| <a name="cfg-mi-cost-tiers-item"></a>[CFG-MI-COST-TIERS-ITEM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.tiers[]` / `providers.{*}.modelOverrides.{*}.cost.tiers[]` | `T-CFG-MI-COST-TIERS-ITEM` | 待验收 | — |
| <a name="cfg-mi-cost-tiers-item-input-tokens-above"></a>[CFG-MI-COST-TIERS-ITEM-INPUT-TOKENS-ABOVE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.tiers[].inputTokensAbove` / `providers.{*}.modelOverrides.{*}.cost.tiers[].inputTokensAbove` | `T-CFG-MI-COST-TIERS-ITEM-INPUT-TOKENS-ABOVE` | 待验收 | — |
| <a name="cfg-mi-cost-tiers-item-input"></a>[CFG-MI-COST-TIERS-ITEM-INPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.tiers[].input` / `providers.{*}.modelOverrides.{*}.cost.tiers[].input` | `T-CFG-MI-COST-TIERS-ITEM-INPUT` | 待验收 | — |
| <a name="cfg-mi-cost-tiers-item-output"></a>[CFG-MI-COST-TIERS-ITEM-OUTPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.tiers[].output` / `providers.{*}.modelOverrides.{*}.cost.tiers[].output` | `T-CFG-MI-COST-TIERS-ITEM-OUTPUT` | 待验收 | — |
| <a name="cfg-mi-cost-tiers-item-cache-read"></a>[CFG-MI-COST-TIERS-ITEM-CACHE-READ](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.tiers[].cacheRead` / `providers.{*}.modelOverrides.{*}.cost.tiers[].cacheRead` | `T-CFG-MI-COST-TIERS-ITEM-CACHE-READ` | 待验收 | — |
| <a name="cfg-mi-cost-tiers-item-cache-write"></a>[CFG-MI-COST-TIERS-ITEM-CACHE-WRITE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].cost.tiers[].cacheWrite` / `providers.{*}.modelOverrides.{*}.cost.tiers[].cacheWrite` | `T-CFG-MI-COST-TIERS-ITEM-CACHE-WRITE` | 待验收 | — |
| <a name="cfg-mi-prompt-cache"></a>[CFG-MI-PROMPT-CACHE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].promptCache` / `providers.{*}.modelOverrides.{*}.promptCache` | `T-CFG-MI-PROMPT-CACHE` | 待验收 | — |
| <a name="cfg-mi-prompt-cache-short"></a>[CFG-MI-PROMPT-CACHE-SHORT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].promptCache.short` / `providers.{*}.modelOverrides.{*}.promptCache.short` | `T-CFG-MI-PROMPT-CACHE-SHORT` | 待验收 | — |
| <a name="cfg-mi-prompt-cache-long"></a>[CFG-MI-PROMPT-CACHE-LONG](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].promptCache.long` / `providers.{*}.modelOverrides.{*}.promptCache.long` | `T-CFG-MI-PROMPT-CACHE-LONG` | 待验收 | — |
| <a name="cfg-mi-context-window"></a>[CFG-MI-CONTEXT-WINDOW](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].contextWindow` / `providers.{*}.modelOverrides.{*}.contextWindow` | `T-CFG-MI-CONTEXT-WINDOW` | 待验收 | — |
| <a name="cfg-mi-max-tokens"></a>[CFG-MI-MAX-TOKENS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].maxTokens` / `providers.{*}.modelOverrides.{*}.maxTokens` | `T-CFG-MI-MAX-TOKENS` | 待验收 | — |
| <a name="cfg-mi-sampling-params"></a>[CFG-MI-SAMPLING-PARAMS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParams` / `providers.{*}.modelOverrides.{*}.samplingParams` | `T-CFG-MI-SAMPLING-PARAMS` | 待验收 | — |
| <a name="cfg-mi-sampling-params-key"></a>[CFG-MI-SAMPLING-PARAMS-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParams.{*}` / `providers.{*}.modelOverrides.{*}.samplingParams.{*}` | `T-CFG-MI-SAMPLING-PARAMS-KEY` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-off"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-OFF](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.off` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.off` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-OFF` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-off-key"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-OFF-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.off.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.off.{*}` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-OFF-KEY` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-minimal"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MINIMAL](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.minimal` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.minimal` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MINIMAL` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-minimal-key"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MINIMAL-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.minimal.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.minimal.{*}` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MINIMAL-KEY` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-low"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-LOW](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.low` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.low` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-LOW` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-low-key"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-LOW-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.low.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.low.{*}` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-LOW-KEY` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-medium"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MEDIUM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.medium` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.medium` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MEDIUM` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-medium-key"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MEDIUM-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.medium.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.medium.{*}` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MEDIUM-KEY` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-high"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-HIGH](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.high` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.high` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-HIGH` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-high-key"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-HIGH-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.high.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.high.{*}` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-HIGH-KEY` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-xhigh"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-XHIGH](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.xhigh` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.xhigh` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-XHIGH` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-xhigh-key"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-XHIGH-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.xhigh.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.xhigh.{*}` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-XHIGH-KEY` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-max"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MAX](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.max` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.max` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MAX` | 待验收 | — |
| <a name="cfg-mi-sampling-params-by-thinking-level-max-key"></a>[CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MAX-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].samplingParamsByThinkingLevel.max.{*}` / `providers.{*}.modelOverrides.{*}.samplingParamsByThinkingLevel.max.{*}` | `T-CFG-MI-SAMPLING-PARAMS-BY-THINKING-LEVEL-MAX-KEY` | 待验收 | — |
| <a name="cfg-mi-headers"></a>[CFG-MI-HEADERS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].headers` / `providers.{*}.modelOverrides.{*}.headers` | `T-CFG-MI-HEADERS` | 待验收 | — |
| <a name="cfg-mi-headers-key"></a>[CFG-MI-HEADERS-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.models[].headers.{*}` / `providers.{*}.modelOverrides.{*}.headers.{*}` | `T-CFG-MI-HEADERS-KEY` | 待验收 | — |
| <a name="cfg-mc-root"></a>[CFG-MC-ROOT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat` / `providers.{*}.models[].compat` / `providers.{*}.modelOverrides.{*}.compat` | `T-CFG-MC-ROOT` | 待验收 | — |
| <a name="cfg-mc-supports-store"></a>[CFG-MC-SUPPORTS-STORE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsStore` / `providers.{*}.models[].compat.supportsStore` / `providers.{*}.modelOverrides.{*}.compat.supportsStore` | `T-CFG-MC-SUPPORTS-STORE` | 待验收 | — |
| <a name="cfg-mc-supports-developer-role"></a>[CFG-MC-SUPPORTS-DEVELOPER-ROLE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsDeveloperRole` / `providers.{*}.models[].compat.supportsDeveloperRole` / `providers.{*}.modelOverrides.{*}.compat.supportsDeveloperRole` | `T-CFG-MC-SUPPORTS-DEVELOPER-ROLE` | 待验收 | — |
| <a name="cfg-mc-supports-reasoning-effort"></a>[CFG-MC-SUPPORTS-REASONING-EFFORT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsReasoningEffort` / `providers.{*}.models[].compat.supportsReasoningEffort` / `providers.{*}.modelOverrides.{*}.compat.supportsReasoningEffort` | `T-CFG-MC-SUPPORTS-REASONING-EFFORT` | 待验收 | — |
| <a name="cfg-mc-supports-usage-in-streaming"></a>[CFG-MC-SUPPORTS-USAGE-IN-STREAMING](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsUsageInStreaming` / `providers.{*}.models[].compat.supportsUsageInStreaming` / `providers.{*}.modelOverrides.{*}.compat.supportsUsageInStreaming` | `T-CFG-MC-SUPPORTS-USAGE-IN-STREAMING` | 待验收 | — |
| <a name="cfg-mc-supports-finish-reason"></a>[CFG-MC-SUPPORTS-FINISH-REASON](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsFinishReason` / `providers.{*}.models[].compat.supportsFinishReason` / `providers.{*}.modelOverrides.{*}.compat.supportsFinishReason` | `T-CFG-MC-SUPPORTS-FINISH-REASON` | 待验收 | — |
| <a name="cfg-mc-max-tokens-field"></a>[CFG-MC-MAX-TOKENS-FIELD](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.maxTokensField` / `providers.{*}.models[].compat.maxTokensField` / `providers.{*}.modelOverrides.{*}.compat.maxTokensField` | `T-CFG-MC-MAX-TOKENS-FIELD` | 待验收 | — |
| <a name="cfg-mc-requires-tool-result-name"></a>[CFG-MC-REQUIRES-TOOL-RESULT-NAME](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.requiresToolResultName` / `providers.{*}.models[].compat.requiresToolResultName` / `providers.{*}.modelOverrides.{*}.compat.requiresToolResultName` | `T-CFG-MC-REQUIRES-TOOL-RESULT-NAME` | 待验收 | — |
| <a name="cfg-mc-requires-assistant-after-tool-result"></a>[CFG-MC-REQUIRES-ASSISTANT-AFTER-TOOL-RESULT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.requiresAssistantAfterToolResult` / `providers.{*}.models[].compat.requiresAssistantAfterToolResult` / `providers.{*}.modelOverrides.{*}.compat.requiresAssistantAfterToolResult` | `T-CFG-MC-REQUIRES-ASSISTANT-AFTER-TOOL-RESULT` | 待验收 | — |
| <a name="cfg-mc-requires-non-null-assistant-content"></a>[CFG-MC-REQUIRES-NON-NULL-ASSISTANT-CONTENT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.requiresNonNullAssistantContent` / `providers.{*}.models[].compat.requiresNonNullAssistantContent` / `providers.{*}.modelOverrides.{*}.compat.requiresNonNullAssistantContent` | `T-CFG-MC-REQUIRES-NON-NULL-ASSISTANT-CONTENT` | 待验收 | — |
| <a name="cfg-mc-requires-tools-with-tool-history"></a>[CFG-MC-REQUIRES-TOOLS-WITH-TOOL-HISTORY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.requiresToolsWithToolHistory` / `providers.{*}.models[].compat.requiresToolsWithToolHistory` / `providers.{*}.modelOverrides.{*}.compat.requiresToolsWithToolHistory` | `T-CFG-MC-REQUIRES-TOOLS-WITH-TOOL-HISTORY` | 待验收 | — |
| <a name="cfg-mc-requires-thinking-as-text"></a>[CFG-MC-REQUIRES-THINKING-AS-TEXT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.requiresThinkingAsText` / `providers.{*}.models[].compat.requiresThinkingAsText` / `providers.{*}.modelOverrides.{*}.compat.requiresThinkingAsText` | `T-CFG-MC-REQUIRES-THINKING-AS-TEXT` | 待验收 | — |
| <a name="cfg-mc-requires-reasoning-content-on-assistant-messages"></a>[CFG-MC-REQUIRES-REASONING-CONTENT-ON-ASSISTANT-MESSAGES](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.requiresReasoningContentOnAssistantMessages` / `providers.{*}.models[].compat.requiresReasoningContentOnAssistantMessages` / `providers.{*}.modelOverrides.{*}.compat.requiresReasoningContentOnAssistantMessages` | `T-CFG-MC-REQUIRES-REASONING-CONTENT-ON-ASSISTANT-MESSAGES` | 待验收 | — |
| <a name="cfg-mc-thinking-format"></a>[CFG-MC-THINKING-FORMAT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.thinkingFormat` / `providers.{*}.models[].compat.thinkingFormat` / `providers.{*}.modelOverrides.{*}.compat.thinkingFormat` | `T-CFG-MC-THINKING-FORMAT` | 待验收 | — |
| <a name="cfg-mc-chat-template-kwargs"></a>[CFG-MC-CHAT-TEMPLATE-KWARGS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.chatTemplateKwargs` / `providers.{*}.models[].compat.chatTemplateKwargs` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateKwargs` | `T-CFG-MC-CHAT-TEMPLATE-KWARGS` | 待验收 | — |
| <a name="cfg-mc-chat-template-kwargs-key"></a>[CFG-MC-CHAT-TEMPLATE-KWARGS-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.chatTemplateKwargs.{*}` / `providers.{*}.models[].compat.chatTemplateKwargs.{*}` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateKwargs.{*}` | `T-CFG-MC-CHAT-TEMPLATE-KWARGS-KEY` | 待验收 | — |
| <a name="cfg-mc-chat-template-kwargs-key-dollar-var"></a>[CFG-MC-CHAT-TEMPLATE-KWARGS-KEY-DOLLAR-VAR](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.chatTemplateKwargs.{*}.$var` / `providers.{*}.models[].compat.chatTemplateKwargs.{*}.$var` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateKwargs.{*}.$var` | `T-CFG-MC-CHAT-TEMPLATE-KWARGS-KEY-DOLLAR-VAR` | 待验收 | — |
| <a name="cfg-mc-chat-template-kwargs-key-omit-when-off"></a>[CFG-MC-CHAT-TEMPLATE-KWARGS-KEY-OMIT-WHEN-OFF](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.chatTemplateKwargs.{*}.omitWhenOff` / `providers.{*}.models[].compat.chatTemplateKwargs.{*}.omitWhenOff` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateKwargs.{*}.omitWhenOff` | `T-CFG-MC-CHAT-TEMPLATE-KWARGS-KEY-OMIT-WHEN-OFF` | 待验收 | — |
| <a name="cfg-mc-chat-template-args"></a>[CFG-MC-CHAT-TEMPLATE-ARGS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.chatTemplateArgs` / `providers.{*}.models[].compat.chatTemplateArgs` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateArgs` | `T-CFG-MC-CHAT-TEMPLATE-ARGS` | 待验收 | — |
| <a name="cfg-mc-chat-template-args-key"></a>[CFG-MC-CHAT-TEMPLATE-ARGS-KEY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.chatTemplateArgs.{*}` / `providers.{*}.models[].compat.chatTemplateArgs.{*}` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateArgs.{*}` | `T-CFG-MC-CHAT-TEMPLATE-ARGS-KEY` | 待验收 | — |
| <a name="cfg-mc-chat-template-args-key-dollar-var"></a>[CFG-MC-CHAT-TEMPLATE-ARGS-KEY-DOLLAR-VAR](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.chatTemplateArgs.{*}.$var` / `providers.{*}.models[].compat.chatTemplateArgs.{*}.$var` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateArgs.{*}.$var` | `T-CFG-MC-CHAT-TEMPLATE-ARGS-KEY-DOLLAR-VAR` | 待验收 | — |
| <a name="cfg-mc-chat-template-args-key-omit-when-off"></a>[CFG-MC-CHAT-TEMPLATE-ARGS-KEY-OMIT-WHEN-OFF](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.chatTemplateArgs.{*}.omitWhenOff` / `providers.{*}.models[].compat.chatTemplateArgs.{*}.omitWhenOff` / `providers.{*}.modelOverrides.{*}.compat.chatTemplateArgs.{*}.omitWhenOff` | `T-CFG-MC-CHAT-TEMPLATE-ARGS-KEY-OMIT-WHEN-OFF` | 待验收 | — |
| <a name="cfg-mc-open-router-routing"></a>[CFG-MC-OPEN-ROUTER-ROUTING](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting` / `providers.{*}.models[].compat.openRouterRouting` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting` | `T-CFG-MC-OPEN-ROUTER-ROUTING` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-allow-fallbacks"></a>[CFG-MC-OPEN-ROUTER-ROUTING-ALLOW-FALLBACKS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.allow_fallbacks` / `providers.{*}.models[].compat.openRouterRouting.allow_fallbacks` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.allow_fallbacks` | `T-CFG-MC-OPEN-ROUTER-ROUTING-ALLOW-FALLBACKS` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-require-parameters"></a>[CFG-MC-OPEN-ROUTER-ROUTING-REQUIRE-PARAMETERS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.require_parameters` / `providers.{*}.models[].compat.openRouterRouting.require_parameters` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.require_parameters` | `T-CFG-MC-OPEN-ROUTER-ROUTING-REQUIRE-PARAMETERS` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-data-collection"></a>[CFG-MC-OPEN-ROUTER-ROUTING-DATA-COLLECTION](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.data_collection` / `providers.{*}.models[].compat.openRouterRouting.data_collection` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.data_collection` | `T-CFG-MC-OPEN-ROUTER-ROUTING-DATA-COLLECTION` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-zdr"></a>[CFG-MC-OPEN-ROUTER-ROUTING-ZDR](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.zdr` / `providers.{*}.models[].compat.openRouterRouting.zdr` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.zdr` | `T-CFG-MC-OPEN-ROUTER-ROUTING-ZDR` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-enforce-distillable-text"></a>[CFG-MC-OPEN-ROUTER-ROUTING-ENFORCE-DISTILLABLE-TEXT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.enforce_distillable_text` / `providers.{*}.models[].compat.openRouterRouting.enforce_distillable_text` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.enforce_distillable_text` | `T-CFG-MC-OPEN-ROUTER-ROUTING-ENFORCE-DISTILLABLE-TEXT` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-order"></a>[CFG-MC-OPEN-ROUTER-ROUTING-ORDER](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.order` / `providers.{*}.models[].compat.openRouterRouting.order` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.order` | `T-CFG-MC-OPEN-ROUTER-ROUTING-ORDER` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-order-item"></a>[CFG-MC-OPEN-ROUTER-ROUTING-ORDER-ITEM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.order[]` / `providers.{*}.models[].compat.openRouterRouting.order[]` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.order[]` | `T-CFG-MC-OPEN-ROUTER-ROUTING-ORDER-ITEM` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-only"></a>[CFG-MC-OPEN-ROUTER-ROUTING-ONLY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.only` / `providers.{*}.models[].compat.openRouterRouting.only` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.only` | `T-CFG-MC-OPEN-ROUTER-ROUTING-ONLY` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-only-item"></a>[CFG-MC-OPEN-ROUTER-ROUTING-ONLY-ITEM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.only[]` / `providers.{*}.models[].compat.openRouterRouting.only[]` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.only[]` | `T-CFG-MC-OPEN-ROUTER-ROUTING-ONLY-ITEM` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-ignore"></a>[CFG-MC-OPEN-ROUTER-ROUTING-IGNORE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.ignore` / `providers.{*}.models[].compat.openRouterRouting.ignore` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.ignore` | `T-CFG-MC-OPEN-ROUTER-ROUTING-IGNORE` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-ignore-item"></a>[CFG-MC-OPEN-ROUTER-ROUTING-IGNORE-ITEM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.ignore[]` / `providers.{*}.models[].compat.openRouterRouting.ignore[]` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.ignore[]` | `T-CFG-MC-OPEN-ROUTER-ROUTING-IGNORE-ITEM` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-quantizations"></a>[CFG-MC-OPEN-ROUTER-ROUTING-QUANTIZATIONS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.quantizations` / `providers.{*}.models[].compat.openRouterRouting.quantizations` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.quantizations` | `T-CFG-MC-OPEN-ROUTER-ROUTING-QUANTIZATIONS` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-quantizations-item"></a>[CFG-MC-OPEN-ROUTER-ROUTING-QUANTIZATIONS-ITEM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.quantizations[]` / `providers.{*}.models[].compat.openRouterRouting.quantizations[]` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.quantizations[]` | `T-CFG-MC-OPEN-ROUTER-ROUTING-QUANTIZATIONS-ITEM` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-sort"></a>[CFG-MC-OPEN-ROUTER-ROUTING-SORT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.sort` / `providers.{*}.models[].compat.openRouterRouting.sort` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.sort` | `T-CFG-MC-OPEN-ROUTER-ROUTING-SORT` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-sort-by"></a>[CFG-MC-OPEN-ROUTER-ROUTING-SORT-BY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.sort.by` / `providers.{*}.models[].compat.openRouterRouting.sort.by` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.sort.by` | `T-CFG-MC-OPEN-ROUTER-ROUTING-SORT-BY` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-sort-partition"></a>[CFG-MC-OPEN-ROUTER-ROUTING-SORT-PARTITION](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.sort.partition` / `providers.{*}.models[].compat.openRouterRouting.sort.partition` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.sort.partition` | `T-CFG-MC-OPEN-ROUTER-ROUTING-SORT-PARTITION` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-max-price"></a>[CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.max_price` / `providers.{*}.models[].compat.openRouterRouting.max_price` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price` | `T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-max-price-prompt"></a>[CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-PROMPT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.max_price.prompt` / `providers.{*}.models[].compat.openRouterRouting.max_price.prompt` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price.prompt` | `T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-PROMPT` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-max-price-completion"></a>[CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-COMPLETION](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.max_price.completion` / `providers.{*}.models[].compat.openRouterRouting.max_price.completion` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price.completion` | `T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-COMPLETION` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-max-price-image"></a>[CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-IMAGE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.max_price.image` / `providers.{*}.models[].compat.openRouterRouting.max_price.image` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price.image` | `T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-IMAGE` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-max-price-audio"></a>[CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-AUDIO](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.max_price.audio` / `providers.{*}.models[].compat.openRouterRouting.max_price.audio` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price.audio` | `T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-AUDIO` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-max-price-request"></a>[CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-REQUEST](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.max_price.request` / `providers.{*}.models[].compat.openRouterRouting.max_price.request` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.max_price.request` | `T-CFG-MC-OPEN-ROUTER-ROUTING-MAX-PRICE-REQUEST` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-preferred-min-throughput"></a>[CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.preferred_min_throughput` / `providers.{*}.models[].compat.openRouterRouting.preferred_min_throughput` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_min_throughput` | `T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-preferred-min-throughput-p50"></a>[CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P50](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.preferred_min_throughput.p50` / `providers.{*}.models[].compat.openRouterRouting.preferred_min_throughput.p50` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_min_throughput.p50` | `T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P50` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-preferred-min-throughput-p75"></a>[CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P75](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.preferred_min_throughput.p75` / `providers.{*}.models[].compat.openRouterRouting.preferred_min_throughput.p75` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_min_throughput.p75` | `T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P75` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-preferred-min-throughput-p90"></a>[CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P90](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.preferred_min_throughput.p90` / `providers.{*}.models[].compat.openRouterRouting.preferred_min_throughput.p90` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_min_throughput.p90` | `T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P90` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-preferred-min-throughput-p99"></a>[CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P99](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.preferred_min_throughput.p99` / `providers.{*}.models[].compat.openRouterRouting.preferred_min_throughput.p99` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_min_throughput.p99` | `T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MIN-THROUGHPUT-P99` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-preferred-max-latency"></a>[CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.preferred_max_latency` / `providers.{*}.models[].compat.openRouterRouting.preferred_max_latency` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_max_latency` | `T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-preferred-max-latency-p50"></a>[CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P50](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.preferred_max_latency.p50` / `providers.{*}.models[].compat.openRouterRouting.preferred_max_latency.p50` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_max_latency.p50` | `T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P50` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-preferred-max-latency-p75"></a>[CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P75](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.preferred_max_latency.p75` / `providers.{*}.models[].compat.openRouterRouting.preferred_max_latency.p75` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_max_latency.p75` | `T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P75` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-preferred-max-latency-p90"></a>[CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P90](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.preferred_max_latency.p90` / `providers.{*}.models[].compat.openRouterRouting.preferred_max_latency.p90` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_max_latency.p90` | `T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P90` | 待验收 | — |
| <a name="cfg-mc-open-router-routing-preferred-max-latency-p99"></a>[CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P99](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.openRouterRouting.preferred_max_latency.p99` / `providers.{*}.models[].compat.openRouterRouting.preferred_max_latency.p99` / `providers.{*}.modelOverrides.{*}.compat.openRouterRouting.preferred_max_latency.p99` | `T-CFG-MC-OPEN-ROUTER-ROUTING-PREFERRED-MAX-LATENCY-P99` | 待验收 | — |
| <a name="cfg-mc-vercel-gateway-routing"></a>[CFG-MC-VERCEL-GATEWAY-ROUTING](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.vercelGatewayRouting` / `providers.{*}.models[].compat.vercelGatewayRouting` / `providers.{*}.modelOverrides.{*}.compat.vercelGatewayRouting` | `T-CFG-MC-VERCEL-GATEWAY-ROUTING` | 待验收 | — |
| <a name="cfg-mc-vercel-gateway-routing-only"></a>[CFG-MC-VERCEL-GATEWAY-ROUTING-ONLY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.vercelGatewayRouting.only` / `providers.{*}.models[].compat.vercelGatewayRouting.only` / `providers.{*}.modelOverrides.{*}.compat.vercelGatewayRouting.only` | `T-CFG-MC-VERCEL-GATEWAY-ROUTING-ONLY` | 待验收 | — |
| <a name="cfg-mc-vercel-gateway-routing-only-item"></a>[CFG-MC-VERCEL-GATEWAY-ROUTING-ONLY-ITEM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.vercelGatewayRouting.only[]` / `providers.{*}.models[].compat.vercelGatewayRouting.only[]` / `providers.{*}.modelOverrides.{*}.compat.vercelGatewayRouting.only[]` | `T-CFG-MC-VERCEL-GATEWAY-ROUTING-ONLY-ITEM` | 待验收 | — |
| <a name="cfg-mc-vercel-gateway-routing-order"></a>[CFG-MC-VERCEL-GATEWAY-ROUTING-ORDER](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.vercelGatewayRouting.order` / `providers.{*}.models[].compat.vercelGatewayRouting.order` / `providers.{*}.modelOverrides.{*}.compat.vercelGatewayRouting.order` | `T-CFG-MC-VERCEL-GATEWAY-ROUTING-ORDER` | 待验收 | — |
| <a name="cfg-mc-vercel-gateway-routing-order-item"></a>[CFG-MC-VERCEL-GATEWAY-ROUTING-ORDER-ITEM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.vercelGatewayRouting.order[]` / `providers.{*}.models[].compat.vercelGatewayRouting.order[]` / `providers.{*}.modelOverrides.{*}.compat.vercelGatewayRouting.order[]` | `T-CFG-MC-VERCEL-GATEWAY-ROUTING-ORDER-ITEM` | 待验收 | — |
| <a name="cfg-mc-zai-tool-stream"></a>[CFG-MC-ZAI-TOOL-STREAM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.zaiToolStream` / `providers.{*}.models[].compat.zaiToolStream` / `providers.{*}.modelOverrides.{*}.compat.zaiToolStream` | `T-CFG-MC-ZAI-TOOL-STREAM` | 待验收 | — |
| <a name="cfg-mc-thinking-token-budget-field"></a>[CFG-MC-THINKING-TOKEN-BUDGET-FIELD](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.thinkingTokenBudgetField` / `providers.{*}.models[].compat.thinkingTokenBudgetField` / `providers.{*}.modelOverrides.{*}.compat.thinkingTokenBudgetField` | `T-CFG-MC-THINKING-TOKEN-BUDGET-FIELD` | 待验收 | — |
| <a name="cfg-mc-supports-thinking-token-budget"></a>[CFG-MC-SUPPORTS-THINKING-TOKEN-BUDGET](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsThinkingTokenBudget` / `providers.{*}.models[].compat.supportsThinkingTokenBudget` / `providers.{*}.modelOverrides.{*}.compat.supportsThinkingTokenBudget` | `T-CFG-MC-SUPPORTS-THINKING-TOKEN-BUDGET` | 待验收 | — |
| <a name="cfg-mc-supports-open-aigrammar-tools"></a>[CFG-MC-SUPPORTS-OPEN-AIGRAMMAR-TOOLS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsOpenAIGrammarTools` / `providers.{*}.models[].compat.supportsOpenAIGrammarTools` / `providers.{*}.modelOverrides.{*}.compat.supportsOpenAIGrammarTools` | `T-CFG-MC-SUPPORTS-OPEN-AIGRAMMAR-TOOLS` | 待验收 | — |
| <a name="cfg-mc-supports-mid-convo-system-messages"></a>[CFG-MC-SUPPORTS-MID-CONVO-SYSTEM-MESSAGES](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsMidConvoSystemMessages` / `providers.{*}.models[].compat.supportsMidConvoSystemMessages` / `providers.{*}.modelOverrides.{*}.compat.supportsMidConvoSystemMessages` | `T-CFG-MC-SUPPORTS-MID-CONVO-SYSTEM-MESSAGES` | 待验收 | — |
| <a name="cfg-mc-supports-mid-convo-tool-additions"></a>[CFG-MC-SUPPORTS-MID-CONVO-TOOL-ADDITIONS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsMidConvoToolAdditions` / `providers.{*}.models[].compat.supportsMidConvoToolAdditions` / `providers.{*}.modelOverrides.{*}.compat.supportsMidConvoToolAdditions` | `T-CFG-MC-SUPPORTS-MID-CONVO-TOOL-ADDITIONS` | 待验收 | — |
| <a name="cfg-mc-supports-strict-mode"></a>[CFG-MC-SUPPORTS-STRICT-MODE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsStrictMode` / `providers.{*}.models[].compat.supportsStrictMode` / `providers.{*}.modelOverrides.{*}.compat.supportsStrictMode` | `T-CFG-MC-SUPPORTS-STRICT-MODE` | 待验收 | — |
| <a name="cfg-mc-cache-control-format"></a>[CFG-MC-CACHE-CONTROL-FORMAT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.cacheControlFormat` / `providers.{*}.models[].compat.cacheControlFormat` / `providers.{*}.modelOverrides.{*}.compat.cacheControlFormat` | `T-CFG-MC-CACHE-CONTROL-FORMAT` | 待验收 | — |
| <a name="cfg-mc-send-session-affinity-headers"></a>[CFG-MC-SEND-SESSION-AFFINITY-HEADERS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.sendSessionAffinityHeaders` / `providers.{*}.models[].compat.sendSessionAffinityHeaders` / `providers.{*}.modelOverrides.{*}.compat.sendSessionAffinityHeaders` | `T-CFG-MC-SEND-SESSION-AFFINITY-HEADERS` | 待验收 | — |
| <a name="cfg-mc-session-affinity-format"></a>[CFG-MC-SESSION-AFFINITY-FORMAT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.sessionAffinityFormat` / `providers.{*}.models[].compat.sessionAffinityFormat` / `providers.{*}.modelOverrides.{*}.compat.sessionAffinityFormat` | `T-CFG-MC-SESSION-AFFINITY-FORMAT` | 待验收 | — |
| <a name="cfg-mc-prompt-cache-key-mode"></a>[CFG-MC-PROMPT-CACHE-KEY-MODE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.promptCacheKeyMode` / `providers.{*}.models[].compat.promptCacheKeyMode` / `providers.{*}.modelOverrides.{*}.compat.promptCacheKeyMode` | `T-CFG-MC-PROMPT-CACHE-KEY-MODE` | 待验收 | — |
| <a name="cfg-mc-supports-long-cache-retention"></a>[CFG-MC-SUPPORTS-LONG-CACHE-RETENTION](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsLongCacheRetention` / `providers.{*}.models[].compat.supportsLongCacheRetention` / `providers.{*}.modelOverrides.{*}.compat.supportsLongCacheRetention` | `T-CFG-MC-SUPPORTS-LONG-CACHE-RETENTION` | 待验收 | — |
| <a name="cfg-mc-vllm-priority"></a>[CFG-MC-VLLM-PRIORITY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.vllmPriority` / `providers.{*}.models[].compat.vllmPriority` / `providers.{*}.modelOverrides.{*}.compat.vllmPriority` | `T-CFG-MC-VLLM-PRIORITY` | 待验收 | — |
| <a name="cfg-mc-supports-additional-tools"></a>[CFG-MC-SUPPORTS-ADDITIONAL-TOOLS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsAdditionalTools` / `providers.{*}.models[].compat.supportsAdditionalTools` / `providers.{*}.modelOverrides.{*}.compat.supportsAdditionalTools` | `T-CFG-MC-SUPPORTS-ADDITIONAL-TOOLS` | 待验收 | — |
| <a name="cfg-mc-supports-tool-search"></a>[CFG-MC-SUPPORTS-TOOL-SEARCH](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsToolSearch` / `providers.{*}.models[].compat.supportsToolSearch` / `providers.{*}.modelOverrides.{*}.compat.supportsToolSearch` | `T-CFG-MC-SUPPORTS-TOOL-SEARCH` | 待验收 | — |
| <a name="cfg-mc-supports-explicit-prompt-cache-mode"></a>[CFG-MC-SUPPORTS-EXPLICIT-PROMPT-CACHE-MODE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsExplicitPromptCacheMode` / `providers.{*}.models[].compat.supportsExplicitPromptCacheMode` / `providers.{*}.modelOverrides.{*}.compat.supportsExplicitPromptCacheMode` | `T-CFG-MC-SUPPORTS-EXPLICIT-PROMPT-CACHE-MODE` | 待验收 | — |
| <a name="cfg-mc-supports-mid-convo-effort"></a>[CFG-MC-SUPPORTS-MID-CONVO-EFFORT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsMidConvoEffort` / `providers.{*}.models[].compat.supportsMidConvoEffort` / `providers.{*}.modelOverrides.{*}.compat.supportsMidConvoEffort` | `T-CFG-MC-SUPPORTS-MID-CONVO-EFFORT` | 待验收 | — |
| <a name="cfg-mc-supports-max-output-tokens"></a>[CFG-MC-SUPPORTS-MAX-OUTPUT-TOKENS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsMaxOutputTokens` / `providers.{*}.models[].compat.supportsMaxOutputTokens` / `providers.{*}.modelOverrides.{*}.compat.supportsMaxOutputTokens` | `T-CFG-MC-SUPPORTS-MAX-OUTPUT-TOKENS` | 待验收 | — |
| <a name="cfg-mc-supports-eager-tool-input-streaming"></a>[CFG-MC-SUPPORTS-EAGER-TOOL-INPUT-STREAMING](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsEagerToolInputStreaming` / `providers.{*}.models[].compat.supportsEagerToolInputStreaming` / `providers.{*}.modelOverrides.{*}.compat.supportsEagerToolInputStreaming` | `T-CFG-MC-SUPPORTS-EAGER-TOOL-INPUT-STREAMING` | 待验收 | — |
| <a name="cfg-mc-supports-cache-control-on-tools"></a>[CFG-MC-SUPPORTS-CACHE-CONTROL-ON-TOOLS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsCacheControlOnTools` / `providers.{*}.models[].compat.supportsCacheControlOnTools` / `providers.{*}.modelOverrides.{*}.compat.supportsCacheControlOnTools` | `T-CFG-MC-SUPPORTS-CACHE-CONTROL-ON-TOOLS` | 待验收 | — |
| <a name="cfg-mc-supports-temperature"></a>[CFG-MC-SUPPORTS-TEMPERATURE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsTemperature` / `providers.{*}.models[].compat.supportsTemperature` / `providers.{*}.modelOverrides.{*}.compat.supportsTemperature` | `T-CFG-MC-SUPPORTS-TEMPERATURE` | 待验收 | — |
| <a name="cfg-mc-force-adaptive-thinking"></a>[CFG-MC-FORCE-ADAPTIVE-THINKING](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.forceAdaptiveThinking` / `providers.{*}.models[].compat.forceAdaptiveThinking` / `providers.{*}.modelOverrides.{*}.compat.forceAdaptiveThinking` | `T-CFG-MC-FORCE-ADAPTIVE-THINKING` | 待验收 | — |
| <a name="cfg-mc-allow-empty-signature"></a>[CFG-MC-ALLOW-EMPTY-SIGNATURE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowEmptySignature` / `providers.{*}.models[].compat.allowEmptySignature` / `providers.{*}.modelOverrides.{*}.compat.allowEmptySignature` | `T-CFG-MC-ALLOW-EMPTY-SIGNATURE` | 待验收 | — |
| <a name="cfg-mc-supports-strict-tools"></a>[CFG-MC-SUPPORTS-STRICT-TOOLS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsStrictTools` / `providers.{*}.models[].compat.supportsStrictTools` / `providers.{*}.modelOverrides.{*}.compat.supportsStrictTools` | `T-CFG-MC-SUPPORTS-STRICT-TOOLS` | 待验收 | — |
| <a name="cfg-mc-supports-mid-convo-tool-changes"></a>[CFG-MC-SUPPORTS-MID-CONVO-TOOL-CHANGES](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsMidConvoToolChanges` / `providers.{*}.models[].compat.supportsMidConvoToolChanges` / `providers.{*}.modelOverrides.{*}.compat.supportsMidConvoToolChanges` | `T-CFG-MC-SUPPORTS-MID-CONVO-TOOL-CHANGES` | 待验收 | — |
| <a name="cfg-mc-supports-message-threads"></a>[CFG-MC-SUPPORTS-MESSAGE-THREADS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsMessageThreads` / `providers.{*}.models[].compat.supportsMessageThreads` / `providers.{*}.modelOverrides.{*}.compat.supportsMessageThreads` | `T-CFG-MC-SUPPORTS-MESSAGE-THREADS` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels` / `providers.{*}.models[].compat.allowedFallbackModels` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[]` / `providers.{*}.models[].compat.allowedFallbackModels[]` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[]` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-provider"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-PROVIDER](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].provider` / `providers.{*}.models[].compat.allowedFallbackModels[].provider` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].provider` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-PROVIDER` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-model"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-MODEL](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].model` / `providers.{*}.models[].compat.allowedFallbackModels[].model` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].model` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-MODEL` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost` / `providers.{*}.models[].compat.allowedFallbackModels[].cost` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-input"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-INPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.input` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.input` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.input` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-INPUT` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-output"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-OUTPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.output` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.output` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.output` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-OUTPUT` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-cache-read"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-CACHE-READ](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.cacheRead` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.cacheRead` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.cacheRead` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-CACHE-READ` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-cache-write"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-CACHE-WRITE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.cacheWrite` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.cacheWrite` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.cacheWrite` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-CACHE-WRITE` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-image-output"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-IMAGE-OUTPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.imageOutput` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.imageOutput` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.imageOutput` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-IMAGE-OUTPUT` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-tiers"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.tiers` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-tiers-item"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[]` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[]` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[]` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-tiers-item-input-tokens-above"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-INPUT-TOKENS-ABOVE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[].inputTokensAbove` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[].inputTokensAbove` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[].inputTokensAbove` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-INPUT-TOKENS-ABOVE` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-tiers-item-input"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-INPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[].input` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[].input` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[].input` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-INPUT` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-tiers-item-output"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-OUTPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[].output` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[].output` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[].output` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-OUTPUT` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-tiers-item-cache-read"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-CACHE-READ](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[].cacheRead` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[].cacheRead` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[].cacheRead` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-CACHE-READ` | 待验收 | — |
| <a name="cfg-mc-allowed-fallback-models-item-cost-tiers-item-cache-write"></a>[CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-CACHE-WRITE](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.allowedFallbackModels[].cost.tiers[].cacheWrite` / `providers.{*}.models[].compat.allowedFallbackModels[].cost.tiers[].cacheWrite` / `providers.{*}.modelOverrides.{*}.compat.allowedFallbackModels[].cost.tiers[].cacheWrite` | `T-CFG-MC-ALLOWED-FALLBACK-MODELS-ITEM-COST-TIERS-ITEM-CACHE-WRITE` | 待验收 | — |
| <a name="cfg-mc-supports-reasoning-replay"></a>[CFG-MC-SUPPORTS-REASONING-REPLAY](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.supportsReasoningReplay` / `providers.{*}.models[].compat.supportsReasoningReplay` / `providers.{*}.modelOverrides.{*}.compat.supportsReasoningReplay` | `T-CFG-MC-SUPPORTS-REASONING-REPLAY` | 待验收 | — |
| <a name="cfg-mc-image-input"></a>[CFG-MC-IMAGE-INPUT](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.imageInput` / `providers.{*}.models[].compat.imageInput` / `providers.{*}.modelOverrides.{*}.compat.imageInput` | `T-CFG-MC-IMAGE-INPUT` | 待验收 | — |
| <a name="cfg-mc-send-image-opt-in-header"></a>[CFG-MC-SEND-IMAGE-OPT-IN-HEADER](../CONFIG_MAPPING.md#models-fields) | `providers.{*}.compat.sendImageOptInHeader` / `providers.{*}.models[].compat.sendImageOptInHeader` / `providers.{*}.modelOverrides.{*}.compat.sendImageOptInHeader` | `T-CFG-MC-SEND-IMAGE-OPT-IN-HEADER` | 待验收 | — |

#### 凭据与资源

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-r-model-store"></a>[CFG-R-MODEL-STORE](../CONFIG_MAPPING.md#resource-fields) | `models-store.json` | `T-CFG-R-MODEL-STORE` | 待验收 | — |

#### 运行期配置

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-rt-vm-provider"></a>[CFG-RT-VM-PROVIDER](../CONFIG_MAPPING.md#runtime-fields) | 虚拟模型 `provider` | `T-CFG-RT-VM-PROVIDER` | 待验收 | — |
| <a name="cfg-rt-vm-id"></a>[CFG-RT-VM-ID](../CONFIG_MAPPING.md#runtime-fields) | 虚拟模型 `id` | `T-CFG-RT-VM-ID` | 待验收 | — |
| <a name="cfg-rt-vm-name"></a>[CFG-RT-VM-NAME](../CONFIG_MAPPING.md#runtime-fields) | 虚拟模型 `name` | `T-CFG-RT-VM-NAME` | 待验收 | — |
| <a name="cfg-rt-vm-thinking"></a>[CFG-RT-VM-THINKING](../CONFIG_MAPPING.md#runtime-fields) | 虚拟模型 `thinkingLevels` | `T-CFG-RT-VM-THINKING` | 待验收 | — |
| <a name="cfg-rt-vm-window"></a>[CFG-RT-VM-WINDOW](../CONFIG_MAPPING.md#runtime-fields) | 虚拟模型 `contextWindow` | `T-CFG-RT-VM-WINDOW` | 待验收 | — |
| <a name="cfg-rt-vm-max"></a>[CFG-RT-VM-MAX](../CONFIG_MAPPING.md#runtime-fields) | 虚拟模型 `maxTokens` | `T-CFG-RT-VM-MAX` | 待验收 | — |
| <a name="cfg-rt-vm-input"></a>[CFG-RT-VM-INPUT](../CONFIG_MAPPING.md#runtime-fields) | 虚拟模型 `input` | `T-CFG-RT-VM-INPUT` | 待验收 | — |
| <a name="cfg-rt-vm-route"></a>[CFG-RT-VM-ROUTE](../CONFIG_MAPPING.md#runtime-fields) | 虚拟模型 `route` | `T-CFG-RT-VM-ROUTE` | 待验收 | — |
| <a name="cfg-rt-model-type"></a>[CFG-RT-MODEL-TYPE](../CONFIG_MAPPING.md#runtime-fields) | 扩展模型 `type`、Image `output`、Classifier `contextWindow` | `T-CFG-RT-MODEL-TYPE` | 待验收 | — |

#### CLI 参数

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-l-provider"></a>[CFG-L-PROVIDER](../CONFIG_MAPPING.md#cli-fields) | `--provider` | `T-CFG-L-PROVIDER` | 待验收 | — |
| <a name="cfg-l-model"></a>[CFG-L-MODEL](../CONFIG_MAPPING.md#cli-fields) | `--model` | `T-CFG-L-MODEL` | 待验收 | — |
| <a name="cfg-l-apikey"></a>[CFG-L-APIKEY](../CONFIG_MAPPING.md#cli-fields) | `--api-key` | `T-CFG-L-APIKEY` | 待验收 | — |
| <a name="cfg-l-thinking"></a>[CFG-L-THINKING](../CONFIG_MAPPING.md#cli-fields) | `--thinking` | `T-CFG-L-THINKING` | 待验收 | — |
| <a name="cfg-l-models"></a>[CFG-L-MODELS](../CONFIG_MAPPING.md#cli-fields) | `--models` | `T-CFG-L-MODELS` | 待验收 | — |
| <a name="cfg-l-list-models"></a>[CFG-L-LIST-MODELS](../CONFIG_MAPPING.md#cli-fields) | `--list-models [search]` | `T-CFG-L-LIST-MODELS` | 待验收 | — |
| <a name="cfg-l-auth-provider"></a>[CFG-L-AUTH-PROVIDER](../CONFIG_MAPPING.md#cli-fields) | login/logout `<provider>`、检查/打印 `--provider` | `T-CFG-L-AUTH-PROVIDER` | 待验收 | — |
| <a name="cfg-l-auth-model"></a>[CFG-L-AUTH-MODEL](../CONFIG_MAPPING.md#cli-fields) | auth check/print `--model` | `T-CFG-L-AUTH-MODEL` | 待验收 | — |
| <a name="cfg-l-auth-apikey"></a>[CFG-L-AUTH-APIKEY](../CONFIG_MAPPING.md#cli-fields) | auth login `--api-key` | `T-CFG-L-AUTH-APIKEY` | 待验收 | — |
| <a name="cfg-l-auth-no-browser"></a>[CFG-L-AUTH-NO-BROWSER](../CONFIG_MAPPING.md#cli-fields) | auth login `--no-browser` | `T-CFG-L-AUTH-NO-BROWSER` | 待验收 | — |
| <a name="cfg-l-auth-json"></a>[CFG-L-AUTH-JSON](../CONFIG_MAPPING.md#cli-fields) | auth check `--json` | `T-CFG-L-AUTH-JSON` | 待验收 | — |
| <a name="cfg-l-auth-no-refresh"></a>[CFG-L-AUTH-NO-REFRESH](../CONFIG_MAPPING.md#cli-fields) | auth check `--no-refresh` | `T-CFG-L-AUTH-NO-REFRESH` | 待验收 | — |

#### 环境变量

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="t-cfg-env-pi_cache_retention"></a>[T-CFG-ENV-PI_CACHE_RETENTION](../CONFIG_MAPPING.md#env-fields) | `PI_CACHE_RETENTION` | `T-CFG-ENV-PI_CACHE_RETENTION` | 待验收 | — |
| <a name="t-cfg-env-llama_base_url"></a>[T-CFG-ENV-LLAMA_BASE_URL](../CONFIG_MAPPING.md#env-fields) | `LLAMA_BASE_URL` | `T-CFG-ENV-LLAMA_BASE_URL` | 待验收 | — |
| <a name="t-cfg-env-llama_api_key"></a>[T-CFG-ENV-LLAMA_API_KEY](../CONFIG_MAPPING.md#env-fields) | `LLAMA_API_KEY` | `T-CFG-ENV-LLAMA_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-hf_token_path"></a>[T-CFG-ENV-HF_TOKEN_PATH](../CONFIG_MAPPING.md#env-fields) | `HF_TOKEN_PATH` | `T-CFG-ENV-HF_TOKEN_PATH` | 待验收 | — |
| <a name="t-cfg-env-hf_home"></a>[T-CFG-ENV-HF_HOME](../CONFIG_MAPPING.md#env-fields) | `HF_HOME` | `T-CFG-ENV-HF_HOME` | 待验收 | — |
| <a name="t-cfg-env-xdg_cache_home"></a>[T-CFG-ENV-XDG_CACHE_HOME](../CONFIG_MAPPING.md#env-fields) | `XDG_CACHE_HOME` | `T-CFG-ENV-XDG_CACHE_HOME` | 待验收 | — |
| <a name="t-cfg-env-anthropic_federation_rule_id"></a>[T-CFG-ENV-ANTHROPIC_FEDERATION_RULE_ID](../CONFIG_MAPPING.md#env-fields) | `ANTHROPIC_FEDERATION_RULE_ID` | `T-CFG-ENV-ANTHROPIC_FEDERATION_RULE_ID` | 待验收 | — |
| <a name="t-cfg-env-anthropic_organization_id"></a>[T-CFG-ENV-ANTHROPIC_ORGANIZATION_ID](../CONFIG_MAPPING.md#env-fields) | `ANTHROPIC_ORGANIZATION_ID` | `T-CFG-ENV-ANTHROPIC_ORGANIZATION_ID` | 待验收 | — |
| <a name="t-cfg-env-anthropic_identity_token_file"></a>[T-CFG-ENV-ANTHROPIC_IDENTITY_TOKEN_FILE](../CONFIG_MAPPING.md#env-fields) | `ANTHROPIC_IDENTITY_TOKEN_FILE` | `T-CFG-ENV-ANTHROPIC_IDENTITY_TOKEN_FILE` | 待验收 | — |
| <a name="t-cfg-env-anthropic_service_account_id"></a>[T-CFG-ENV-ANTHROPIC_SERVICE_ACCOUNT_ID](../CONFIG_MAPPING.md#env-fields) | `ANTHROPIC_SERVICE_ACCOUNT_ID` | `T-CFG-ENV-ANTHROPIC_SERVICE_ACCOUNT_ID` | 待验收 | — |
| <a name="t-cfg-env-anthropic_workspace_id"></a>[T-CFG-ENV-ANTHROPIC_WORKSPACE_ID](../CONFIG_MAPPING.md#env-fields) | `ANTHROPIC_WORKSPACE_ID` | `T-CFG-ENV-ANTHROPIC_WORKSPACE_ID` | 待验收 | — |
| <a name="t-cfg-env-azure_openai_base_url"></a>[T-CFG-ENV-AZURE_OPENAI_BASE_URL](../CONFIG_MAPPING.md#env-fields) | `AZURE_OPENAI_BASE_URL` | `T-CFG-ENV-AZURE_OPENAI_BASE_URL` | 待验收 | — |
| <a name="t-cfg-env-azure_openai_resource_name"></a>[T-CFG-ENV-AZURE_OPENAI_RESOURCE_NAME](../CONFIG_MAPPING.md#env-fields) | `AZURE_OPENAI_RESOURCE_NAME` | `T-CFG-ENV-AZURE_OPENAI_RESOURCE_NAME` | 待验收 | — |
| <a name="t-cfg-env-azure_openai_deployment_name_map"></a>[T-CFG-ENV-AZURE_OPENAI_DEPLOYMENT_NAME_MAP](../CONFIG_MAPPING.md#env-fields) | `AZURE_OPENAI_DEPLOYMENT_NAME_MAP` | `T-CFG-ENV-AZURE_OPENAI_DEPLOYMENT_NAME_MAP` | 待验收 | — |
| <a name="t-cfg-env-azure_openai_api_version"></a>[T-CFG-ENV-AZURE_OPENAI_API_VERSION](../CONFIG_MAPPING.md#env-fields) | `AZURE_OPENAI_API_VERSION` | `T-CFG-ENV-AZURE_OPENAI_API_VERSION` | 待验收 | — |
| <a name="t-cfg-env-aws_profile"></a>[T-CFG-ENV-AWS_PROFILE](../CONFIG_MAPPING.md#env-fields) | `AWS_PROFILE` | `T-CFG-ENV-AWS_PROFILE` | 待验收 | — |
| <a name="t-cfg-env-aws_region"></a>[T-CFG-ENV-AWS_REGION](../CONFIG_MAPPING.md#env-fields) | `AWS_REGION` | `T-CFG-ENV-AWS_REGION` | 待验收 | — |
| <a name="t-cfg-env-aws_default_region"></a>[T-CFG-ENV-AWS_DEFAULT_REGION](../CONFIG_MAPPING.md#env-fields) | `AWS_DEFAULT_REGION` | `T-CFG-ENV-AWS_DEFAULT_REGION` | 待验收 | — |
| <a name="t-cfg-env-aws-container-family"></a>[T-CFG-ENV-AWS-CONTAINER-FAMILY](../CONFIG_MAPPING.md#env-fields) | `AWS_CONTAINER_CREDENTIALS_*` | `T-CFG-ENV-AWS-CONTAINER-FAMILY` | 待验收 | — |
| <a name="t-cfg-env-aws_web_identity_token_file"></a>[T-CFG-ENV-AWS_WEB_IDENTITY_TOKEN_FILE](../CONFIG_MAPPING.md#env-fields) | `AWS_WEB_IDENTITY_TOKEN_FILE` | `T-CFG-ENV-AWS_WEB_IDENTITY_TOKEN_FILE` | 待验收 | — |
| <a name="t-cfg-env-cloudflare_account_id"></a>[T-CFG-ENV-CLOUDFLARE_ACCOUNT_ID](../CONFIG_MAPPING.md#env-fields) | `CLOUDFLARE_ACCOUNT_ID` | `T-CFG-ENV-CLOUDFLARE_ACCOUNT_ID` | 待验收 | — |
| <a name="t-cfg-env-cloudflare_gateway_id"></a>[T-CFG-ENV-CLOUDFLARE_GATEWAY_ID](../CONFIG_MAPPING.md#env-fields) | `CLOUDFLARE_GATEWAY_ID` | `T-CFG-ENV-CLOUDFLARE_GATEWAY_ID` | 待验收 | — |
| <a name="t-cfg-env-google_cloud_project"></a>[T-CFG-ENV-GOOGLE_CLOUD_PROJECT](../CONFIG_MAPPING.md#env-fields) | `GOOGLE_CLOUD_PROJECT` | `T-CFG-ENV-GOOGLE_CLOUD_PROJECT` | 待验收 | — |
| <a name="t-cfg-env-gcloud_project"></a>[T-CFG-ENV-GCLOUD_PROJECT](../CONFIG_MAPPING.md#env-fields) | `GCLOUD_PROJECT` | `T-CFG-ENV-GCLOUD_PROJECT` | 待验收 | — |
| <a name="t-cfg-env-google_cloud_location"></a>[T-CFG-ENV-GOOGLE_CLOUD_LOCATION](../CONFIG_MAPPING.md#env-fields) | `GOOGLE_CLOUD_LOCATION` | `T-CFG-ENV-GOOGLE_CLOUD_LOCATION` | 待验收 | — |
| <a name="t-cfg-env-google_application_credentials"></a>[T-CFG-ENV-GOOGLE_APPLICATION_CREDENTIALS](../CONFIG_MAPPING.md#env-fields) | `GOOGLE_APPLICATION_CREDENTIALS` | `T-CFG-ENV-GOOGLE_APPLICATION_CREDENTIALS` | 待验收 | — |

#### Provider 环境凭据

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="t-cfg-env-anthropic_api_key"></a>[T-CFG-ENV-ANTHROPIC_API_KEY](../CONFIG_MAPPING.md#provider-env) | `ANTHROPIC_API_KEY` | `T-CFG-ENV-ANTHROPIC_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-ant_ling_api_key"></a>[T-CFG-ENV-ANT_LING_API_KEY](../CONFIG_MAPPING.md#provider-env) | `ANT_LING_API_KEY` | `T-CFG-ENV-ANT_LING_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-openai_api_key"></a>[T-CFG-ENV-OPENAI_API_KEY](../CONFIG_MAPPING.md#provider-env) | `OPENAI_API_KEY` | `T-CFG-ENV-OPENAI_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-deepseek_api_key"></a>[T-CFG-ENV-DEEPSEEK_API_KEY](../CONFIG_MAPPING.md#provider-env) | `DEEPSEEK_API_KEY` | `T-CFG-ENV-DEEPSEEK_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-nvidia_api_key"></a>[T-CFG-ENV-NVIDIA_API_KEY](../CONFIG_MAPPING.md#provider-env) | `NVIDIA_API_KEY` | `T-CFG-ENV-NVIDIA_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-gemini_api_key"></a>[T-CFG-ENV-GEMINI_API_KEY](../CONFIG_MAPPING.md#provider-env) | `GEMINI_API_KEY` | `T-CFG-ENV-GEMINI_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-copilot_github_token"></a>[T-CFG-ENV-COPILOT_GITHUB_TOKEN](../CONFIG_MAPPING.md#provider-env) | `COPILOT_GITHUB_TOKEN` | `T-CFG-ENV-COPILOT_GITHUB_TOKEN` | 待验收 | — |
| <a name="t-cfg-env-mistral_api_key"></a>[T-CFG-ENV-MISTRAL_API_KEY](../CONFIG_MAPPING.md#provider-env) | `MISTRAL_API_KEY` | `T-CFG-ENV-MISTRAL_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-groq_api_key"></a>[T-CFG-ENV-GROQ_API_KEY](../CONFIG_MAPPING.md#provider-env) | `GROQ_API_KEY` | `T-CFG-ENV-GROQ_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-cerebras_api_key"></a>[T-CFG-ENV-CEREBRAS_API_KEY](../CONFIG_MAPPING.md#provider-env) | `CEREBRAS_API_KEY` | `T-CFG-ENV-CEREBRAS_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-xai_api_key"></a>[T-CFG-ENV-XAI_API_KEY](../CONFIG_MAPPING.md#provider-env) | `XAI_API_KEY` | `T-CFG-ENV-XAI_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-openrouter_api_key"></a>[T-CFG-ENV-OPENROUTER_API_KEY](../CONFIG_MAPPING.md#provider-env) | `OPENROUTER_API_KEY` | `T-CFG-ENV-OPENROUTER_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-ai_gateway_api_key"></a>[T-CFG-ENV-AI_GATEWAY_API_KEY](../CONFIG_MAPPING.md#provider-env) | `AI_GATEWAY_API_KEY` | `T-CFG-ENV-AI_GATEWAY_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-zai_api_key"></a>[T-CFG-ENV-ZAI_API_KEY](../CONFIG_MAPPING.md#provider-env) | `ZAI_API_KEY` | `T-CFG-ENV-ZAI_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-zai_coding_cn_api_key"></a>[T-CFG-ENV-ZAI_CODING_CN_API_KEY](../CONFIG_MAPPING.md#provider-env) | `ZAI_CODING_CN_API_KEY` | `T-CFG-ENV-ZAI_CODING_CN_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-opencode_api_key"></a>[T-CFG-ENV-OPENCODE_API_KEY](../CONFIG_MAPPING.md#provider-env) | `OPENCODE_API_KEY` | `T-CFG-ENV-OPENCODE_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-radius_api_key"></a>[T-CFG-ENV-RADIUS_API_KEY](../CONFIG_MAPPING.md#provider-env) | `RADIUS_API_KEY` | `T-CFG-ENV-RADIUS_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-typesafe_api_key"></a>[T-CFG-ENV-TYPESAFE_API_KEY](../CONFIG_MAPPING.md#provider-env) | `TYPESAFE_API_KEY` | `T-CFG-ENV-TYPESAFE_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-hf_token"></a>[T-CFG-ENV-HF_TOKEN](../CONFIG_MAPPING.md#provider-env) | `HF_TOKEN` | `T-CFG-ENV-HF_TOKEN` | 待验收 | — |
| <a name="t-cfg-env-fireworks_api_key"></a>[T-CFG-ENV-FIREWORKS_API_KEY](../CONFIG_MAPPING.md#provider-env) | `FIREWORKS_API_KEY` | `T-CFG-ENV-FIREWORKS_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-together_api_key"></a>[T-CFG-ENV-TOGETHER_API_KEY](../CONFIG_MAPPING.md#provider-env) | `TOGETHER_API_KEY` | `T-CFG-ENV-TOGETHER_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-baseten_api_key"></a>[T-CFG-ENV-BASETEN_API_KEY](../CONFIG_MAPPING.md#provider-env) | `BASETEN_API_KEY` | `T-CFG-ENV-BASETEN_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-kimi_api_key"></a>[T-CFG-ENV-KIMI_API_KEY](../CONFIG_MAPPING.md#provider-env) | `KIMI_API_KEY` | `T-CFG-ENV-KIMI_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-meta_api_key"></a>[T-CFG-ENV-META_API_KEY](../CONFIG_MAPPING.md#provider-env) | `META_API_KEY` | `T-CFG-ENV-META_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-minimax_api_key"></a>[T-CFG-ENV-MINIMAX_API_KEY](../CONFIG_MAPPING.md#provider-env) | `MINIMAX_API_KEY` | `T-CFG-ENV-MINIMAX_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-minimax_cn_api_key"></a>[T-CFG-ENV-MINIMAX_CN_API_KEY](../CONFIG_MAPPING.md#provider-env) | `MINIMAX_CN_API_KEY` | `T-CFG-ENV-MINIMAX_CN_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-moonshot_api_key"></a>[T-CFG-ENV-MOONSHOT_API_KEY](../CONFIG_MAPPING.md#provider-env) | `MOONSHOT_API_KEY` | `T-CFG-ENV-MOONSHOT_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-qwen_token_plan_team_api_key"></a>[T-CFG-ENV-QWEN_TOKEN_PLAN_TEAM_API_KEY](../CONFIG_MAPPING.md#provider-env) | `QWEN_TOKEN_PLAN_TEAM_API_KEY` | `T-CFG-ENV-QWEN_TOKEN_PLAN_TEAM_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-qwen_token_plan_team_cn_api_key"></a>[T-CFG-ENV-QWEN_TOKEN_PLAN_TEAM_CN_API_KEY](../CONFIG_MAPPING.md#provider-env) | `QWEN_TOKEN_PLAN_TEAM_CN_API_KEY` | `T-CFG-ENV-QWEN_TOKEN_PLAN_TEAM_CN_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-qwen_token_plan_individual_api_key"></a>[T-CFG-ENV-QWEN_TOKEN_PLAN_INDIVIDUAL_API_KEY](../CONFIG_MAPPING.md#provider-env) | `QWEN_TOKEN_PLAN_INDIVIDUAL_API_KEY` | `T-CFG-ENV-QWEN_TOKEN_PLAN_INDIVIDUAL_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-qwen_token_plan_individual_cn_api_key"></a>[T-CFG-ENV-QWEN_TOKEN_PLAN_INDIVIDUAL_CN_API_KEY](../CONFIG_MAPPING.md#provider-env) | `QWEN_TOKEN_PLAN_INDIVIDUAL_CN_API_KEY` | `T-CFG-ENV-QWEN_TOKEN_PLAN_INDIVIDUAL_CN_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-xiaomi_api_key"></a>[T-CFG-ENV-XIAOMI_API_KEY](../CONFIG_MAPPING.md#provider-env) | `XIAOMI_API_KEY` | `T-CFG-ENV-XIAOMI_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-xiaomi_token_plan_cn_api_key"></a>[T-CFG-ENV-XIAOMI_TOKEN_PLAN_CN_API_KEY](../CONFIG_MAPPING.md#provider-env) | `XIAOMI_TOKEN_PLAN_CN_API_KEY` | `T-CFG-ENV-XIAOMI_TOKEN_PLAN_CN_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-xiaomi_token_plan_ams_api_key"></a>[T-CFG-ENV-XIAOMI_TOKEN_PLAN_AMS_API_KEY](../CONFIG_MAPPING.md#provider-env) | `XIAOMI_TOKEN_PLAN_AMS_API_KEY` | `T-CFG-ENV-XIAOMI_TOKEN_PLAN_AMS_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-xiaomi_token_plan_sgp_api_key"></a>[T-CFG-ENV-XIAOMI_TOKEN_PLAN_SGP_API_KEY](../CONFIG_MAPPING.md#provider-env) | `XIAOMI_TOKEN_PLAN_SGP_API_KEY` | `T-CFG-ENV-XIAOMI_TOKEN_PLAN_SGP_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-anthropic_oauth_token"></a>[T-CFG-ENV-ANTHROPIC_OAUTH_TOKEN](../CONFIG_MAPPING.md#provider-env) | `ANTHROPIC_OAUTH_TOKEN` | `T-CFG-ENV-ANTHROPIC_OAUTH_TOKEN` | 待验收 | — |
| <a name="t-cfg-env-anthropic_auth_token"></a>[T-CFG-ENV-ANTHROPIC_AUTH_TOKEN](../CONFIG_MAPPING.md#provider-env) | `ANTHROPIC_AUTH_TOKEN` | `T-CFG-ENV-ANTHROPIC_AUTH_TOKEN` | 待验收 | — |
| <a name="t-cfg-env-azure_openai_api_key"></a>[T-CFG-ENV-AZURE_OPENAI_API_KEY](../CONFIG_MAPPING.md#provider-env) | `AZURE_OPENAI_API_KEY` | `T-CFG-ENV-AZURE_OPENAI_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-aws_access_key_id"></a>[T-CFG-ENV-AWS_ACCESS_KEY_ID](../CONFIG_MAPPING.md#provider-env) | `AWS_ACCESS_KEY_ID` | `T-CFG-ENV-AWS_ACCESS_KEY_ID` | 待验收 | — |
| <a name="t-cfg-env-aws_secret_access_key"></a>[T-CFG-ENV-AWS_SECRET_ACCESS_KEY](../CONFIG_MAPPING.md#provider-env) | `AWS_SECRET_ACCESS_KEY` | `T-CFG-ENV-AWS_SECRET_ACCESS_KEY` | 待验收 | — |
| <a name="t-cfg-env-aws_session_token"></a>[T-CFG-ENV-AWS_SESSION_TOKEN](../CONFIG_MAPPING.md#provider-env) | `AWS_SESSION_TOKEN` | `T-CFG-ENV-AWS_SESSION_TOKEN` | 待验收 | — |
| <a name="t-cfg-env-aws_bearer_token_bedrock"></a>[T-CFG-ENV-AWS_BEARER_TOKEN_BEDROCK](../CONFIG_MAPPING.md#provider-env) | `AWS_BEARER_TOKEN_BEDROCK` | `T-CFG-ENV-AWS_BEARER_TOKEN_BEDROCK` | 待验收 | — |
| <a name="t-cfg-env-cloudflare_api_key"></a>[T-CFG-ENV-CLOUDFLARE_API_KEY](../CONFIG_MAPPING.md#provider-env) | `CLOUDFLARE_API_KEY` | `T-CFG-ENV-CLOUDFLARE_API_KEY` | 待验收 | — |
| <a name="t-cfg-env-google_cloud_api_key"></a>[T-CFG-ENV-GOOGLE_CLOUD_API_KEY](../CONFIG_MAPPING.md#provider-env) | `GOOGLE_CLOUD_API_KEY` | `T-CFG-ENV-GOOGLE_CLOUD_API_KEY` | 待验收 | — |

<a name="config-m2-03"></a>

### [M2-03](../tasks/M2.md#m2-03)

#### settings.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-s-compaction"></a>[CFG-S-COMPACTION](../CONFIG_MAPPING.md#settings-fields) | `compaction` | `T-CFG-S-COMPACTION` | 待验收 | — |
| <a name="cfg-s-compaction-enabled"></a>[CFG-S-COMPACTION-ENABLED](../CONFIG_MAPPING.md#settings-fields) | `compaction.enabled` | `T-CFG-S-COMPACTION-ENABLED` | 待验收 | — |
| <a name="cfg-s-compaction-reserve-tokens"></a>[CFG-S-COMPACTION-RESERVE-TOKENS](../CONFIG_MAPPING.md#settings-fields) | `compaction.reserveTokens` | `T-CFG-S-COMPACTION-RESERVE-TOKENS` | 待验收 | — |
| <a name="cfg-s-compaction-keep-recent-tokens"></a>[CFG-S-COMPACTION-KEEP-RECENT-TOKENS](../CONFIG_MAPPING.md#settings-fields) | `compaction.keepRecentTokens` | `T-CFG-S-COMPACTION-KEEP-RECENT-TOKENS` | 待验收 | — |
| <a name="cfg-s-compaction-model-overrides"></a>[CFG-S-COMPACTION-MODEL-OVERRIDES](../CONFIG_MAPPING.md#settings-fields) | `compaction.modelOverrides` | `T-CFG-S-COMPACTION-MODEL-OVERRIDES` | 待验收 | — |
| <a name="cfg-s-compaction-model-overrides-key"></a>[CFG-S-COMPACTION-MODEL-OVERRIDES-KEY](../CONFIG_MAPPING.md#settings-fields) | `compaction.modelOverrides.{*}` | `T-CFG-S-COMPACTION-MODEL-OVERRIDES-KEY` | 待验收 | — |
| <a name="cfg-s-compaction-model-overrides-key-reserve-tokens"></a>[CFG-S-COMPACTION-MODEL-OVERRIDES-KEY-RESERVE-TOKENS](../CONFIG_MAPPING.md#settings-fields) | `compaction.modelOverrides.{*}.reserveTokens` | `T-CFG-S-COMPACTION-MODEL-OVERRIDES-KEY-RESERVE-TOKENS` | 待验收 | — |
| <a name="cfg-s-compaction-model-overrides-key-keep-recent-tokens"></a>[CFG-S-COMPACTION-MODEL-OVERRIDES-KEY-KEEP-RECENT-TOKENS](../CONFIG_MAPPING.md#settings-fields) | `compaction.modelOverrides.{*}.keepRecentTokens` | `T-CFG-S-COMPACTION-MODEL-OVERRIDES-KEY-KEEP-RECENT-TOKENS` | 待验收 | — |
| <a name="cfg-s-branch-summary"></a>[CFG-S-BRANCH-SUMMARY](../CONFIG_MAPPING.md#settings-fields) | `branchSummary` | `T-CFG-S-BRANCH-SUMMARY` | 待验收 | — |
| <a name="cfg-s-branch-summary-reserve-tokens"></a>[CFG-S-BRANCH-SUMMARY-RESERVE-TOKENS](../CONFIG_MAPPING.md#settings-fields) | `branchSummary.reserveTokens` | `T-CFG-S-BRANCH-SUMMARY-RESERVE-TOKENS` | 待验收 | — |
| <a name="cfg-s-branch-summary-skip-prompt"></a>[CFG-S-BRANCH-SUMMARY-SKIP-PROMPT](../CONFIG_MAPPING.md#settings-fields) | `branchSummary.skipPrompt` | `T-CFG-S-BRANCH-SUMMARY-SKIP-PROMPT` | 待验收 | — |
| <a name="cfg-s-tree-filter-mode"></a>[CFG-S-TREE-FILTER-MODE](../CONFIG_MAPPING.md#settings-fields) | `treeFilterMode` | `T-CFG-S-TREE-FILTER-MODE` | 待验收 | — |
| <a name="cfg-s-notices"></a>[CFG-S-NOTICES](../CONFIG_MAPPING.md#settings-fields) | `notices` | `T-CFG-S-NOTICES` | 待验收 | — |
| <a name="cfg-s-notices-cache-misses"></a>[CFG-S-NOTICES-CACHE-MISSES](../CONFIG_MAPPING.md#settings-fields) | `notices.cacheMisses` | `T-CFG-S-NOTICES-CACHE-MISSES` | 待验收 | — |
| <a name="cfg-s-notices-cache-warming"></a>[CFG-S-NOTICES-CACHE-WARMING](../CONFIG_MAPPING.md#settings-fields) | `notices.cacheWarming` | `T-CFG-S-NOTICES-CACHE-WARMING` | 待验收 | — |
| <a name="cfg-s-notices-compaction-costs"></a>[CFG-S-NOTICES-COMPACTION-COSTS](../CONFIG_MAPPING.md#settings-fields) | `notices.compactionCosts` | `T-CFG-S-NOTICES-COMPACTION-COSTS` | 待验收 | — |
| <a name="cfg-s-notices-reasoning-drops"></a>[CFG-S-NOTICES-REASONING-DROPS](../CONFIG_MAPPING.md#settings-fields) | `notices.reasoningDrops` | `T-CFG-S-NOTICES-REASONING-DROPS` | 待验收 | — |

#### CLI 参数

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-l-export"></a>[CFG-L-EXPORT](../CONFIG_MAPPING.md#cli-fields) | `--export <input> [output]` | `T-CFG-L-EXPORT` | 待验收 | — |
| <a name="cfg-l-continue"></a>[CFG-L-CONTINUE](../CONFIG_MAPPING.md#cli-fields) | `--continue`、`-c` | `T-CFG-L-CONTINUE` | 待验收 | — |
| <a name="cfg-l-resume"></a>[CFG-L-RESUME](../CONFIG_MAPPING.md#cli-fields) | `--resume`、`-r` | `T-CFG-L-RESUME` | 待验收 | — |
| <a name="cfg-l-session"></a>[CFG-L-SESSION](../CONFIG_MAPPING.md#cli-fields) | `--session` | `T-CFG-L-SESSION` | 待验收 | — |
| <a name="cfg-l-session-id"></a>[CFG-L-SESSION-ID](../CONFIG_MAPPING.md#cli-fields) | `--session-id` | `T-CFG-L-SESSION-ID` | 待验收 | — |
| <a name="cfg-l-fork"></a>[CFG-L-FORK](../CONFIG_MAPPING.md#cli-fields) | `--fork` | `T-CFG-L-FORK` | 待验收 | — |
| <a name="cfg-l-session-dir"></a>[CFG-L-SESSION-DIR](../CONFIG_MAPPING.md#cli-fields) | `--session-dir` | `T-CFG-L-SESSION-DIR` | 待验收 | — |
| <a name="cfg-l-no-session"></a>[CFG-L-NO-SESSION](../CONFIG_MAPPING.md#cli-fields) | `--no-session` | `T-CFG-L-NO-SESSION` | 待验收 | — |
| <a name="cfg-l-name"></a>[CFG-L-NAME](../CONFIG_MAPPING.md#cli-fields) | `--name`、`-n` | `T-CFG-L-NAME` | 待验收 | — |

<a name="config-m2-05"></a>

### [M2-05](../tasks/M2.md#m2-05)

#### settings.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-s-external-editor"></a>[CFG-S-EXTERNAL-EDITOR](../CONFIG_MAPPING.md#settings-fields) | `externalEditor` | `T-CFG-S-EXTERNAL-EDITOR` | 待验收 | — |
| <a name="cfg-s-shell-path"></a>[CFG-S-SHELL-PATH](../CONFIG_MAPPING.md#settings-fields) | `shellPath` | `T-CFG-S-SHELL-PATH` | 待验收 | — |
| <a name="cfg-s-shell-command-prefix"></a>[CFG-S-SHELL-COMMAND-PREFIX](../CONFIG_MAPPING.md#settings-fields) | `shellCommandPrefix` | `T-CFG-S-SHELL-COMMAND-PREFIX` | 待验收 | — |
| <a name="cfg-s-terminal"></a>[CFG-S-TERMINAL](../CONFIG_MAPPING.md#settings-fields) | `terminal` | `T-CFG-S-TERMINAL` | 待验收 | — |
| <a name="cfg-s-terminal-show-images"></a>[CFG-S-TERMINAL-SHOW-IMAGES](../CONFIG_MAPPING.md#settings-fields) | `terminal.showImages` | `T-CFG-S-TERMINAL-SHOW-IMAGES` | 待验收 | — |
| <a name="cfg-s-terminal-image-width-cells"></a>[CFG-S-TERMINAL-IMAGE-WIDTH-CELLS](../CONFIG_MAPPING.md#settings-fields) | `terminal.imageWidthCells` | `T-CFG-S-TERMINAL-IMAGE-WIDTH-CELLS` | 待验收 | — |
| <a name="cfg-s-terminal-clear-on-shrink"></a>[CFG-S-TERMINAL-CLEAR-ON-SHRINK](../CONFIG_MAPPING.md#settings-fields) | `terminal.clearOnShrink` | `T-CFG-S-TERMINAL-CLEAR-ON-SHRINK` | 待验收 | — |
| <a name="cfg-s-terminal-show-terminal-progress"></a>[CFG-S-TERMINAL-SHOW-TERMINAL-PROGRESS](../CONFIG_MAPPING.md#settings-fields) | `terminal.showTerminalProgress` | `T-CFG-S-TERMINAL-SHOW-TERMINAL-PROGRESS` | 待验收 | — |
| <a name="cfg-s-terminal-hyperlinks"></a>[CFG-S-TERMINAL-HYPERLINKS](../CONFIG_MAPPING.md#settings-fields) | `terminal.hyperlinks` | `T-CFG-S-TERMINAL-HYPERLINKS` | 待验收 | — |
| <a name="cfg-s-terminal-images"></a>[CFG-S-TERMINAL-IMAGES](../CONFIG_MAPPING.md#settings-fields) | `terminal.images` | `T-CFG-S-TERMINAL-IMAGES` | 待验收 | — |
| <a name="cfg-s-terminal-true-color"></a>[CFG-S-TERMINAL-TRUE-COLOR](../CONFIG_MAPPING.md#settings-fields) | `terminal.trueColor` | `T-CFG-S-TERMINAL-TRUE-COLOR` | 待验收 | — |
| <a name="cfg-s-default-tools"></a>[CFG-S-DEFAULT-TOOLS](../CONFIG_MAPPING.md#settings-fields) | `defaultTools` | `T-CFG-S-DEFAULT-TOOLS` | 待验收 | — |
| <a name="cfg-s-default-tools-item"></a>[CFG-S-DEFAULT-TOOLS-ITEM](../CONFIG_MAPPING.md#settings-fields) | `defaultTools[]` | `T-CFG-S-DEFAULT-TOOLS-ITEM` | 待验收 | — |
| <a name="cfg-s-show-hardware-cursor"></a>[CFG-S-SHOW-HARDWARE-CURSOR](../CONFIG_MAPPING.md#settings-fields) | `showHardwareCursor` | `T-CFG-S-SHOW-HARDWARE-CURSOR` | 待验收 | — |
| <a name="cfg-s-tui-mode"></a>[CFG-S-TUI-MODE](../CONFIG_MAPPING.md#settings-fields) | `tuiMode` | `T-CFG-S-TUI-MODE` | 待验收 | — |
| <a name="cfg-s-fullscreen-exit-output"></a>[CFG-S-FULLSCREEN-EXIT-OUTPUT](../CONFIG_MAPPING.md#settings-fields) | `fullscreenExitOutput` | `T-CFG-S-FULLSCREEN-EXIT-OUTPUT` | 待验收 | — |
| <a name="cfg-s-fullscreen-scrollbar"></a>[CFG-S-FULLSCREEN-SCROLLBAR](../CONFIG_MAPPING.md#settings-fields) | `fullscreenScrollbar` | `T-CFG-S-FULLSCREEN-SCROLLBAR` | 待验收 | — |
| <a name="cfg-s-fullscreen-copy-on-select"></a>[CFG-S-FULLSCREEN-COPY-ON-SELECT](../CONFIG_MAPPING.md#settings-fields) | `fullscreenCopyOnSelect` | `T-CFG-S-FULLSCREEN-COPY-ON-SELECT` | 待验收 | — |
| <a name="cfg-s-fullscreen-wheel-scroll-lines"></a>[CFG-S-FULLSCREEN-WHEEL-SCROLL-LINES](../CONFIG_MAPPING.md#settings-fields) | `fullscreenWheelScrollLines` | `T-CFG-S-FULLSCREEN-WHEEL-SCROLL-LINES` | 待验收 | — |

#### CLI 参数

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-l-tools"></a>[CFG-L-TOOLS](../CONFIG_MAPPING.md#cli-fields) | `--tools`、`-t` | `T-CFG-L-TOOLS` | 待验收 | — |
| <a name="cfg-l-exclude-tools"></a>[CFG-L-EXCLUDE-TOOLS](../CONFIG_MAPPING.md#cli-fields) | `--exclude-tools`、`-xt` | `T-CFG-L-EXCLUDE-TOOLS` | 待验收 | — |
| <a name="cfg-l-no-builtin-tools"></a>[CFG-L-NO-BUILTIN-TOOLS](../CONFIG_MAPPING.md#cli-fields) | `--no-builtin-tools`、`-nbt` | `T-CFG-L-NO-BUILTIN-TOOLS` | 待验收 | — |
| <a name="cfg-l-no-tools"></a>[CFG-L-NO-TOOLS](../CONFIG_MAPPING.md#cli-fields) | `--no-tools`、`-nt` | `T-CFG-L-NO-TOOLS` | 待验收 | — |
| <a name="cfg-l-tui"></a>[CFG-L-TUI](../CONFIG_MAPPING.md#cli-fields) | `--tui-mode` | `T-CFG-L-TUI` | 待验收 | — |
| <a name="cfg-l-verbose"></a>[CFG-L-VERBOSE](../CONFIG_MAPPING.md#cli-fields) | `--verbose` | `T-CFG-L-VERBOSE` | 待验收 | — |

#### 环境变量

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="t-cfg-env-pi_clear_on_shrink"></a>[T-CFG-ENV-PI_CLEAR_ON_SHRINK](../CONFIG_MAPPING.md#env-fields) | `PI_CLEAR_ON_SHRINK` | `T-CFG-ENV-PI_CLEAR_ON_SHRINK` | 待验收 | — |
| <a name="t-cfg-env-pi_hardware_cursor"></a>[T-CFG-ENV-PI_HARDWARE_CURSOR](../CONFIG_MAPPING.md#env-fields) | `PI_HARDWARE_CURSOR` | `T-CFG-ENV-PI_HARDWARE_CURSOR` | 待验收 | — |
| <a name="t-cfg-env-pi_clipboard_osc52"></a>[T-CFG-ENV-PI_CLIPBOARD_OSC52](../CONFIG_MAPPING.md#env-fields) | `PI_CLIPBOARD_OSC52` | `T-CFG-ENV-PI_CLIPBOARD_OSC52` | 待验收 | — |
| <a name="t-cfg-env-pi_hyperlinks"></a>[T-CFG-ENV-PI_HYPERLINKS](../CONFIG_MAPPING.md#env-fields) | `PI_HYPERLINKS` | `T-CFG-ENV-PI_HYPERLINKS` | 待验收 | — |
| <a name="t-cfg-env-pi_program_status"></a>[T-CFG-ENV-PI_PROGRAM_STATUS](../CONFIG_MAPPING.md#env-fields) | `PI_PROGRAM_STATUS` | `T-CFG-ENV-PI_PROGRAM_STATUS` | 待验收 | — |
| <a name="t-cfg-env-osc7577_token"></a>[T-CFG-ENV-OSC7577_TOKEN](../CONFIG_MAPPING.md#env-fields) | `OSC7577_TOKEN` | `T-CFG-ENV-OSC7577_TOKEN` | 待验收 | — |
| <a name="t-cfg-env-pi_image_protocol"></a>[T-CFG-ENV-PI_IMAGE_PROTOCOL](../CONFIG_MAPPING.md#env-fields) | `PI_IMAGE_PROTOCOL` | `T-CFG-ENV-PI_IMAGE_PROTOCOL` | 待验收 | — |
| <a name="t-cfg-env-pi_true_color"></a>[T-CFG-ENV-PI_TRUE_COLOR](../CONFIG_MAPPING.md#env-fields) | `PI_TRUE_COLOR` | `T-CFG-ENV-PI_TRUE_COLOR` | 待验收 | — |
| <a name="t-cfg-env-pi_tui_esc_timeout"></a>[T-CFG-ENV-PI_TUI_ESC_TIMEOUT](../CONFIG_MAPPING.md#env-fields) | `PI_TUI_ESC_TIMEOUT` | `T-CFG-ENV-PI_TUI_ESC_TIMEOUT` | 待验收 | — |
| <a name="t-cfg-env-visual"></a>[T-CFG-ENV-VISUAL](../CONFIG_MAPPING.md#env-fields) | `VISUAL` | `T-CFG-ENV-VISUAL` | 待验收 | — |
| <a name="t-cfg-env-editor"></a>[T-CFG-ENV-EDITOR](../CONFIG_MAPPING.md#env-fields) | `EDITOR` | `T-CFG-ENV-EDITOR` | 待验收 | — |
| <a name="t-cfg-env-pi_session_id"></a>[T-CFG-ENV-PI_SESSION_ID](../CONFIG_MAPPING.md#env-fields) | `PI_SESSION_ID` | `T-CFG-ENV-PI_SESSION_ID` | 待验收 | — |
| <a name="t-cfg-env-pi_session_file"></a>[T-CFG-ENV-PI_SESSION_FILE](../CONFIG_MAPPING.md#env-fields) | `PI_SESSION_FILE` | `T-CFG-ENV-PI_SESSION_FILE` | 待验收 | — |
| <a name="t-cfg-env-pi_provider"></a>[T-CFG-ENV-PI_PROVIDER](../CONFIG_MAPPING.md#env-fields) | `PI_PROVIDER` | `T-CFG-ENV-PI_PROVIDER` | 待验收 | — |
| <a name="t-cfg-env-pi_model"></a>[T-CFG-ENV-PI_MODEL](../CONFIG_MAPPING.md#env-fields) | `PI_MODEL` | `T-CFG-ENV-PI_MODEL` | 待验收 | — |
| <a name="t-cfg-env-pi_reasoning_level"></a>[T-CFG-ENV-PI_REASONING_LEVEL](../CONFIG_MAPPING.md#env-fields) | `PI_REASONING_LEVEL` | `T-CFG-ENV-PI_REASONING_LEVEL` | 待验收 | — |
| <a name="t-cfg-env-pi_bash_command"></a>[T-CFG-ENV-PI_BASH_COMMAND](../CONFIG_MAPPING.md#env-fields) | `PI_BASH_COMMAND` | `T-CFG-ENV-PI_BASH_COMMAND` | 待验收 | — |

#### Provider 环境凭据

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="t-cfg-env-terminal-detection"></a>[T-CFG-ENV-TERMINAL-DETECTION](../CONFIG_MAPPING.md#provider-env) | 宿主终端环境探测和变量来源 | `T-CFG-ENV-TERMINAL-DETECTION` | 待验收 | — |

<a name="config-m2-06"></a>

### [M2-06](../tasks/M2.md#m2-06)

#### settings.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-s-theme"></a>[CFG-S-THEME](../CONFIG_MAPPING.md#settings-fields) | `theme` | `T-CFG-S-THEME` | 待验收 | — |
| <a name="cfg-s-hide-thinking-block"></a>[CFG-S-HIDE-THINKING-BLOCK](../CONFIG_MAPPING.md#settings-fields) | `hideThinkingBlock` | `T-CFG-S-HIDE-THINKING-BLOCK` | 待验收 | — |
| <a name="cfg-s-skills"></a>[CFG-S-SKILLS](../CONFIG_MAPPING.md#settings-fields) | `skills` | `T-CFG-S-SKILLS` | 待验收 | — |
| <a name="cfg-s-skills-item"></a>[CFG-S-SKILLS-ITEM](../CONFIG_MAPPING.md#settings-fields) | `skills[]` | `T-CFG-S-SKILLS-ITEM` | 待验收 | — |
| <a name="cfg-s-skills-enable-skill-commands"></a>[CFG-S-SKILLS-ENABLE-SKILL-COMMANDS](../CONFIG_MAPPING.md#settings-fields) | `skills.enableSkillCommands` | `T-CFG-S-SKILLS-ENABLE-SKILL-COMMANDS` | 待验收 | — |
| <a name="cfg-s-skills-custom-directories"></a>[CFG-S-SKILLS-CUSTOM-DIRECTORIES](../CONFIG_MAPPING.md#settings-fields) | `skills.customDirectories` | `T-CFG-S-SKILLS-CUSTOM-DIRECTORIES` | 待验收 | — |
| <a name="cfg-s-skills-custom-directories-item"></a>[CFG-S-SKILLS-CUSTOM-DIRECTORIES-ITEM](../CONFIG_MAPPING.md#settings-fields) | `skills.customDirectories[]` | `T-CFG-S-SKILLS-CUSTOM-DIRECTORIES-ITEM` | 待验收 | — |
| <a name="cfg-s-prompts"></a>[CFG-S-PROMPTS](../CONFIG_MAPPING.md#settings-fields) | `prompts` | `T-CFG-S-PROMPTS` | 待验收 | — |
| <a name="cfg-s-prompts-item"></a>[CFG-S-PROMPTS-ITEM](../CONFIG_MAPPING.md#settings-fields) | `prompts[]` | `T-CFG-S-PROMPTS-ITEM` | 待验收 | — |
| <a name="cfg-s-themes"></a>[CFG-S-THEMES](../CONFIG_MAPPING.md#settings-fields) | `themes` | `T-CFG-S-THEMES` | 待验收 | — |
| <a name="cfg-s-themes-item"></a>[CFG-S-THEMES-ITEM](../CONFIG_MAPPING.md#settings-fields) | `themes[]` | `T-CFG-S-THEMES-ITEM` | 待验收 | — |
| <a name="cfg-s-enable-skill-commands"></a>[CFG-S-ENABLE-SKILL-COMMANDS](../CONFIG_MAPPING.md#settings-fields) | `enableSkillCommands` | `T-CFG-S-ENABLE-SKILL-COMMANDS` | 待验收 | — |
| <a name="cfg-s-double-escape-action"></a>[CFG-S-DOUBLE-ESCAPE-ACTION](../CONFIG_MAPPING.md#settings-fields) | `doubleEscapeAction` | `T-CFG-S-DOUBLE-ESCAPE-ACTION` | 待验收 | — |
| <a name="cfg-s-editor-padding-x"></a>[CFG-S-EDITOR-PADDING-X](../CONFIG_MAPPING.md#settings-fields) | `editorPaddingX` | `T-CFG-S-EDITOR-PADDING-X` | 待验收 | — |
| <a name="cfg-s-output-pad"></a>[CFG-S-OUTPUT-PAD](../CONFIG_MAPPING.md#settings-fields) | `outputPad` | `T-CFG-S-OUTPUT-PAD` | 待验收 | — |
| <a name="cfg-s-autocomplete-max-visible"></a>[CFG-S-AUTOCOMPLETE-MAX-VISIBLE](../CONFIG_MAPPING.md#settings-fields) | `autocompleteMaxVisible` | `T-CFG-S-AUTOCOMPLETE-MAX-VISIBLE` | 待验收 | — |
| <a name="cfg-s-markdown"></a>[CFG-S-MARKDOWN](../CONFIG_MAPPING.md#settings-fields) | `markdown` | `T-CFG-S-MARKDOWN` | 待验收 | — |
| <a name="cfg-s-markdown-code-block-indent"></a>[CFG-S-MARKDOWN-CODE-BLOCK-INDENT](../CONFIG_MAPPING.md#settings-fields) | `markdown.codeBlockIndent` | `T-CFG-S-MARKDOWN-CODE-BLOCK-INDENT` | 待验收 | — |
| <a name="cfg-s-markdown-mermaid"></a>[CFG-S-MARKDOWN-MERMAID](../CONFIG_MAPPING.md#settings-fields) | `markdown.mermaid` | `T-CFG-S-MARKDOWN-MERMAID` | 待验收 | — |

#### 快捷键

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-key-dollar-schema"></a>[CFG-KEY-DOLLAR-SCHEMA](../CONFIG_MAPPING.md#keyboard-fields) | `$schema` | `T-CFG-KEY-DOLLAR-SCHEMA` | 待验收 | — |
| <a name="cfg-key-tui-editor-cursor-up"></a>[CFG-KEY-TUI-EDITOR-CURSOR-UP](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.cursorUp` | `T-CFG-KEY-TUI-EDITOR-CURSOR-UP` | 待验收 | — |
| <a name="cfg-key-tui-editor-cursor-down"></a>[CFG-KEY-TUI-EDITOR-CURSOR-DOWN](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.cursorDown` | `T-CFG-KEY-TUI-EDITOR-CURSOR-DOWN` | 待验收 | — |
| <a name="cfg-key-tui-editor-history-previous"></a>[CFG-KEY-TUI-EDITOR-HISTORY-PREVIOUS](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.historyPrevious` | `T-CFG-KEY-TUI-EDITOR-HISTORY-PREVIOUS` | 待验收 | — |
| <a name="cfg-key-tui-editor-history-next"></a>[CFG-KEY-TUI-EDITOR-HISTORY-NEXT](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.historyNext` | `T-CFG-KEY-TUI-EDITOR-HISTORY-NEXT` | 待验收 | — |
| <a name="cfg-key-tui-editor-cursor-left"></a>[CFG-KEY-TUI-EDITOR-CURSOR-LEFT](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.cursorLeft` | `T-CFG-KEY-TUI-EDITOR-CURSOR-LEFT` | 待验收 | — |
| <a name="cfg-key-tui-editor-cursor-right"></a>[CFG-KEY-TUI-EDITOR-CURSOR-RIGHT](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.cursorRight` | `T-CFG-KEY-TUI-EDITOR-CURSOR-RIGHT` | 待验收 | — |
| <a name="cfg-key-tui-editor-cursor-word-left"></a>[CFG-KEY-TUI-EDITOR-CURSOR-WORD-LEFT](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.cursorWordLeft` | `T-CFG-KEY-TUI-EDITOR-CURSOR-WORD-LEFT` | 待验收 | — |
| <a name="cfg-key-tui-editor-cursor-word-right"></a>[CFG-KEY-TUI-EDITOR-CURSOR-WORD-RIGHT](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.cursorWordRight` | `T-CFG-KEY-TUI-EDITOR-CURSOR-WORD-RIGHT` | 待验收 | — |
| <a name="cfg-key-tui-editor-cursor-line-start"></a>[CFG-KEY-TUI-EDITOR-CURSOR-LINE-START](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.cursorLineStart` | `T-CFG-KEY-TUI-EDITOR-CURSOR-LINE-START` | 待验收 | — |
| <a name="cfg-key-tui-editor-cursor-line-end"></a>[CFG-KEY-TUI-EDITOR-CURSOR-LINE-END](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.cursorLineEnd` | `T-CFG-KEY-TUI-EDITOR-CURSOR-LINE-END` | 待验收 | — |
| <a name="cfg-key-tui-editor-jump-forward"></a>[CFG-KEY-TUI-EDITOR-JUMP-FORWARD](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.jumpForward` | `T-CFG-KEY-TUI-EDITOR-JUMP-FORWARD` | 待验收 | — |
| <a name="cfg-key-tui-editor-jump-backward"></a>[CFG-KEY-TUI-EDITOR-JUMP-BACKWARD](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.jumpBackward` | `T-CFG-KEY-TUI-EDITOR-JUMP-BACKWARD` | 待验收 | — |
| <a name="cfg-key-tui-editor-page-up"></a>[CFG-KEY-TUI-EDITOR-PAGE-UP](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.pageUp` | `T-CFG-KEY-TUI-EDITOR-PAGE-UP` | 待验收 | — |
| <a name="cfg-key-tui-editor-page-down"></a>[CFG-KEY-TUI-EDITOR-PAGE-DOWN](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.pageDown` | `T-CFG-KEY-TUI-EDITOR-PAGE-DOWN` | 待验收 | — |
| <a name="cfg-key-tui-editor-delete-char-backward"></a>[CFG-KEY-TUI-EDITOR-DELETE-CHAR-BACKWARD](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.deleteCharBackward` | `T-CFG-KEY-TUI-EDITOR-DELETE-CHAR-BACKWARD` | 待验收 | — |
| <a name="cfg-key-tui-editor-delete-char-forward"></a>[CFG-KEY-TUI-EDITOR-DELETE-CHAR-FORWARD](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.deleteCharForward` | `T-CFG-KEY-TUI-EDITOR-DELETE-CHAR-FORWARD` | 待验收 | — |
| <a name="cfg-key-tui-editor-delete-word-backward"></a>[CFG-KEY-TUI-EDITOR-DELETE-WORD-BACKWARD](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.deleteWordBackward` | `T-CFG-KEY-TUI-EDITOR-DELETE-WORD-BACKWARD` | 待验收 | — |
| <a name="cfg-key-tui-editor-delete-word-forward"></a>[CFG-KEY-TUI-EDITOR-DELETE-WORD-FORWARD](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.deleteWordForward` | `T-CFG-KEY-TUI-EDITOR-DELETE-WORD-FORWARD` | 待验收 | — |
| <a name="cfg-key-tui-editor-delete-to-line-start"></a>[CFG-KEY-TUI-EDITOR-DELETE-TO-LINE-START](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.deleteToLineStart` | `T-CFG-KEY-TUI-EDITOR-DELETE-TO-LINE-START` | 待验收 | — |
| <a name="cfg-key-tui-editor-delete-to-line-end"></a>[CFG-KEY-TUI-EDITOR-DELETE-TO-LINE-END](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.deleteToLineEnd` | `T-CFG-KEY-TUI-EDITOR-DELETE-TO-LINE-END` | 待验收 | — |
| <a name="cfg-key-tui-editor-yank"></a>[CFG-KEY-TUI-EDITOR-YANK](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.yank` | `T-CFG-KEY-TUI-EDITOR-YANK` | 待验收 | — |
| <a name="cfg-key-tui-editor-yank-pop"></a>[CFG-KEY-TUI-EDITOR-YANK-POP](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.yankPop` | `T-CFG-KEY-TUI-EDITOR-YANK-POP` | 待验收 | — |
| <a name="cfg-key-tui-editor-undo"></a>[CFG-KEY-TUI-EDITOR-UNDO](../CONFIG_MAPPING.md#keyboard-fields) | `tui.editor.undo` | `T-CFG-KEY-TUI-EDITOR-UNDO` | 待验收 | — |
| <a name="cfg-key-tui-input-new-line"></a>[CFG-KEY-TUI-INPUT-NEW-LINE](../CONFIG_MAPPING.md#keyboard-fields) | `tui.input.newLine` | `T-CFG-KEY-TUI-INPUT-NEW-LINE` | 待验收 | — |
| <a name="cfg-key-tui-input-submit"></a>[CFG-KEY-TUI-INPUT-SUBMIT](../CONFIG_MAPPING.md#keyboard-fields) | `tui.input.submit` | `T-CFG-KEY-TUI-INPUT-SUBMIT` | 待验收 | — |
| <a name="cfg-key-tui-input-tab"></a>[CFG-KEY-TUI-INPUT-TAB](../CONFIG_MAPPING.md#keyboard-fields) | `tui.input.tab` | `T-CFG-KEY-TUI-INPUT-TAB` | 待验收 | — |
| <a name="cfg-key-tui-input-copy"></a>[CFG-KEY-TUI-INPUT-COPY](../CONFIG_MAPPING.md#keyboard-fields) | `tui.input.copy` | `T-CFG-KEY-TUI-INPUT-COPY` | 待验收 | — |
| <a name="cfg-key-tui-select-up"></a>[CFG-KEY-TUI-SELECT-UP](../CONFIG_MAPPING.md#keyboard-fields) | `tui.select.up` | `T-CFG-KEY-TUI-SELECT-UP` | 待验收 | — |
| <a name="cfg-key-tui-select-down"></a>[CFG-KEY-TUI-SELECT-DOWN](../CONFIG_MAPPING.md#keyboard-fields) | `tui.select.down` | `T-CFG-KEY-TUI-SELECT-DOWN` | 待验收 | — |
| <a name="cfg-key-tui-select-page-up"></a>[CFG-KEY-TUI-SELECT-PAGE-UP](../CONFIG_MAPPING.md#keyboard-fields) | `tui.select.pageUp` | `T-CFG-KEY-TUI-SELECT-PAGE-UP` | 待验收 | — |
| <a name="cfg-key-tui-select-page-down"></a>[CFG-KEY-TUI-SELECT-PAGE-DOWN](../CONFIG_MAPPING.md#keyboard-fields) | `tui.select.pageDown` | `T-CFG-KEY-TUI-SELECT-PAGE-DOWN` | 待验收 | — |
| <a name="cfg-key-tui-select-confirm"></a>[CFG-KEY-TUI-SELECT-CONFIRM](../CONFIG_MAPPING.md#keyboard-fields) | `tui.select.confirm` | `T-CFG-KEY-TUI-SELECT-CONFIRM` | 待验收 | — |
| <a name="cfg-key-tui-select-cancel"></a>[CFG-KEY-TUI-SELECT-CANCEL](../CONFIG_MAPPING.md#keyboard-fields) | `tui.select.cancel` | `T-CFG-KEY-TUI-SELECT-CANCEL` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-page-up"></a>[CFG-KEY-TUI-ALT-SCREEN-PAGE-UP](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.pageUp` | `T-CFG-KEY-TUI-ALT-SCREEN-PAGE-UP` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-page-down"></a>[CFG-KEY-TUI-ALT-SCREEN-PAGE-DOWN](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.pageDown` | `T-CFG-KEY-TUI-ALT-SCREEN-PAGE-DOWN` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-half-page-up"></a>[CFG-KEY-TUI-ALT-SCREEN-HALF-PAGE-UP](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.halfPageUp` | `T-CFG-KEY-TUI-ALT-SCREEN-HALF-PAGE-UP` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-half-page-down"></a>[CFG-KEY-TUI-ALT-SCREEN-HALF-PAGE-DOWN](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.halfPageDown` | `T-CFG-KEY-TUI-ALT-SCREEN-HALF-PAGE-DOWN` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-line-up"></a>[CFG-KEY-TUI-ALT-SCREEN-LINE-UP](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.lineUp` | `T-CFG-KEY-TUI-ALT-SCREEN-LINE-UP` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-line-down"></a>[CFG-KEY-TUI-ALT-SCREEN-LINE-DOWN](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.lineDown` | `T-CFG-KEY-TUI-ALT-SCREEN-LINE-DOWN` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-previous-prompt"></a>[CFG-KEY-TUI-ALT-SCREEN-PREVIOUS-PROMPT](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.previousPrompt` | `T-CFG-KEY-TUI-ALT-SCREEN-PREVIOUS-PROMPT` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-next-prompt"></a>[CFG-KEY-TUI-ALT-SCREEN-NEXT-PROMPT](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.nextPrompt` | `T-CFG-KEY-TUI-ALT-SCREEN-NEXT-PROMPT` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-search"></a>[CFG-KEY-TUI-ALT-SCREEN-SEARCH](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.search` | `T-CFG-KEY-TUI-ALT-SCREEN-SEARCH` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-search-next"></a>[CFG-KEY-TUI-ALT-SCREEN-SEARCH-NEXT](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.searchNext` | `T-CFG-KEY-TUI-ALT-SCREEN-SEARCH-NEXT` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-search-previous"></a>[CFG-KEY-TUI-ALT-SCREEN-SEARCH-PREVIOUS](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.searchPrevious` | `T-CFG-KEY-TUI-ALT-SCREEN-SEARCH-PREVIOUS` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-search-close"></a>[CFG-KEY-TUI-ALT-SCREEN-SEARCH-CLOSE](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.searchClose` | `T-CFG-KEY-TUI-ALT-SCREEN-SEARCH-CLOSE` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-top"></a>[CFG-KEY-TUI-ALT-SCREEN-TOP](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.top` | `T-CFG-KEY-TUI-ALT-SCREEN-TOP` | 待验收 | — |
| <a name="cfg-key-tui-alt-screen-bottom"></a>[CFG-KEY-TUI-ALT-SCREEN-BOTTOM](../CONFIG_MAPPING.md#keyboard-fields) | `tui.altScreen.bottom` | `T-CFG-KEY-TUI-ALT-SCREEN-BOTTOM` | 待验收 | — |
| <a name="cfg-key-app-interrupt"></a>[CFG-KEY-APP-INTERRUPT](../CONFIG_MAPPING.md#keyboard-fields) | `app.interrupt` | `T-CFG-KEY-APP-INTERRUPT` | 待验收 | — |
| <a name="cfg-key-app-clear"></a>[CFG-KEY-APP-CLEAR](../CONFIG_MAPPING.md#keyboard-fields) | `app.clear` | `T-CFG-KEY-APP-CLEAR` | 待验收 | — |
| <a name="cfg-key-app-exit"></a>[CFG-KEY-APP-EXIT](../CONFIG_MAPPING.md#keyboard-fields) | `app.exit` | `T-CFG-KEY-APP-EXIT` | 待验收 | — |
| <a name="cfg-key-app-suspend"></a>[CFG-KEY-APP-SUSPEND](../CONFIG_MAPPING.md#keyboard-fields) | `app.suspend` | `T-CFG-KEY-APP-SUSPEND` | 待验收 | — |
| <a name="cfg-key-app-thinking-cycle"></a>[CFG-KEY-APP-THINKING-CYCLE](../CONFIG_MAPPING.md#keyboard-fields) | `app.thinking.cycle` | `T-CFG-KEY-APP-THINKING-CYCLE` | 待验收 | — |
| <a name="cfg-key-app-thinking-save"></a>[CFG-KEY-APP-THINKING-SAVE](../CONFIG_MAPPING.md#keyboard-fields) | `app.thinking.save` | `T-CFG-KEY-APP-THINKING-SAVE` | 待验收 | — |
| <a name="cfg-key-app-model-cycle-forward"></a>[CFG-KEY-APP-MODEL-CYCLE-FORWARD](../CONFIG_MAPPING.md#keyboard-fields) | `app.model.cycleForward` | `T-CFG-KEY-APP-MODEL-CYCLE-FORWARD` | 待验收 | — |
| <a name="cfg-key-app-model-cycle-backward"></a>[CFG-KEY-APP-MODEL-CYCLE-BACKWARD](../CONFIG_MAPPING.md#keyboard-fields) | `app.model.cycleBackward` | `T-CFG-KEY-APP-MODEL-CYCLE-BACKWARD` | 待验收 | — |
| <a name="cfg-key-app-model-select"></a>[CFG-KEY-APP-MODEL-SELECT](../CONFIG_MAPPING.md#keyboard-fields) | `app.model.select` | `T-CFG-KEY-APP-MODEL-SELECT` | 待验收 | — |
| <a name="cfg-key-app-tools-expand"></a>[CFG-KEY-APP-TOOLS-EXPAND](../CONFIG_MAPPING.md#keyboard-fields) | `app.tools.expand` | `T-CFG-KEY-APP-TOOLS-EXPAND` | 待验收 | — |
| <a name="cfg-key-app-thinking-toggle"></a>[CFG-KEY-APP-THINKING-TOGGLE](../CONFIG_MAPPING.md#keyboard-fields) | `app.thinking.toggle` | `T-CFG-KEY-APP-THINKING-TOGGLE` | 待验收 | — |
| <a name="cfg-key-app-session-toggle-named-filter"></a>[CFG-KEY-APP-SESSION-TOGGLE-NAMED-FILTER](../CONFIG_MAPPING.md#keyboard-fields) | `app.session.toggleNamedFilter` | `T-CFG-KEY-APP-SESSION-TOGGLE-NAMED-FILTER` | 待验收 | — |
| <a name="cfg-key-app-editor-external"></a>[CFG-KEY-APP-EDITOR-EXTERNAL](../CONFIG_MAPPING.md#keyboard-fields) | `app.editor.external` | `T-CFG-KEY-APP-EDITOR-EXTERNAL` | 待验收 | — |
| <a name="cfg-key-app-message-copy"></a>[CFG-KEY-APP-MESSAGE-COPY](../CONFIG_MAPPING.md#keyboard-fields) | `app.message.copy` | `T-CFG-KEY-APP-MESSAGE-COPY` | 待验收 | — |
| <a name="cfg-key-app-message-follow-up"></a>[CFG-KEY-APP-MESSAGE-FOLLOW-UP](../CONFIG_MAPPING.md#keyboard-fields) | `app.message.followUp` | `T-CFG-KEY-APP-MESSAGE-FOLLOW-UP` | 待验收 | — |
| <a name="cfg-key-app-message-dequeue"></a>[CFG-KEY-APP-MESSAGE-DEQUEUE](../CONFIG_MAPPING.md#keyboard-fields) | `app.message.dequeue` | `T-CFG-KEY-APP-MESSAGE-DEQUEUE` | 待验收 | — |
| <a name="cfg-key-app-clipboard-paste-image"></a>[CFG-KEY-APP-CLIPBOARD-PASTE-IMAGE](../CONFIG_MAPPING.md#keyboard-fields) | `app.clipboard.pasteImage` | `T-CFG-KEY-APP-CLIPBOARD-PASTE-IMAGE` | 待验收 | — |
| <a name="cfg-key-app-session-new"></a>[CFG-KEY-APP-SESSION-NEW](../CONFIG_MAPPING.md#keyboard-fields) | `app.session.new` | `T-CFG-KEY-APP-SESSION-NEW` | 待验收 | — |
| <a name="cfg-key-app-session-tree"></a>[CFG-KEY-APP-SESSION-TREE](../CONFIG_MAPPING.md#keyboard-fields) | `app.session.tree` | `T-CFG-KEY-APP-SESSION-TREE` | 待验收 | — |
| <a name="cfg-key-app-session-fork"></a>[CFG-KEY-APP-SESSION-FORK](../CONFIG_MAPPING.md#keyboard-fields) | `app.session.fork` | `T-CFG-KEY-APP-SESSION-FORK` | 待验收 | — |
| <a name="cfg-key-app-session-resume"></a>[CFG-KEY-APP-SESSION-RESUME](../CONFIG_MAPPING.md#keyboard-fields) | `app.session.resume` | `T-CFG-KEY-APP-SESSION-RESUME` | 待验收 | — |
| <a name="cfg-key-app-tree-fold-or-up"></a>[CFG-KEY-APP-TREE-FOLD-OR-UP](../CONFIG_MAPPING.md#keyboard-fields) | `app.tree.foldOrUp` | `T-CFG-KEY-APP-TREE-FOLD-OR-UP` | 待验收 | — |
| <a name="cfg-key-app-tree-unfold-or-down"></a>[CFG-KEY-APP-TREE-UNFOLD-OR-DOWN](../CONFIG_MAPPING.md#keyboard-fields) | `app.tree.unfoldOrDown` | `T-CFG-KEY-APP-TREE-UNFOLD-OR-DOWN` | 待验收 | — |
| <a name="cfg-key-app-tree-edit-label"></a>[CFG-KEY-APP-TREE-EDIT-LABEL](../CONFIG_MAPPING.md#keyboard-fields) | `app.tree.editLabel` | `T-CFG-KEY-APP-TREE-EDIT-LABEL` | 待验收 | — |
| <a name="cfg-key-app-tree-toggle-label-timestamp"></a>[CFG-KEY-APP-TREE-TOGGLE-LABEL-TIMESTAMP](../CONFIG_MAPPING.md#keyboard-fields) | `app.tree.toggleLabelTimestamp` | `T-CFG-KEY-APP-TREE-TOGGLE-LABEL-TIMESTAMP` | 待验收 | — |
| <a name="cfg-key-app-session-toggle-path"></a>[CFG-KEY-APP-SESSION-TOGGLE-PATH](../CONFIG_MAPPING.md#keyboard-fields) | `app.session.togglePath` | `T-CFG-KEY-APP-SESSION-TOGGLE-PATH` | 待验收 | — |
| <a name="cfg-key-app-session-toggle-sort"></a>[CFG-KEY-APP-SESSION-TOGGLE-SORT](../CONFIG_MAPPING.md#keyboard-fields) | `app.session.toggleSort` | `T-CFG-KEY-APP-SESSION-TOGGLE-SORT` | 待验收 | — |
| <a name="cfg-key-app-session-rename"></a>[CFG-KEY-APP-SESSION-RENAME](../CONFIG_MAPPING.md#keyboard-fields) | `app.session.rename` | `T-CFG-KEY-APP-SESSION-RENAME` | 待验收 | — |
| <a name="cfg-key-app-session-delete"></a>[CFG-KEY-APP-SESSION-DELETE](../CONFIG_MAPPING.md#keyboard-fields) | `app.session.delete` | `T-CFG-KEY-APP-SESSION-DELETE` | 待验收 | — |
| <a name="cfg-key-app-session-delete-noninvasive"></a>[CFG-KEY-APP-SESSION-DELETE-NONINVASIVE](../CONFIG_MAPPING.md#keyboard-fields) | `app.session.deleteNoninvasive` | `T-CFG-KEY-APP-SESSION-DELETE-NONINVASIVE` | 待验收 | — |
| <a name="cfg-key-app-models-save"></a>[CFG-KEY-APP-MODELS-SAVE](../CONFIG_MAPPING.md#keyboard-fields) | `app.models.save` | `T-CFG-KEY-APP-MODELS-SAVE` | 待验收 | — |
| <a name="cfg-key-app-models-enable-all"></a>[CFG-KEY-APP-MODELS-ENABLE-ALL](../CONFIG_MAPPING.md#keyboard-fields) | `app.models.enableAll` | `T-CFG-KEY-APP-MODELS-ENABLE-ALL` | 待验收 | — |
| <a name="cfg-key-app-models-clear-all"></a>[CFG-KEY-APP-MODELS-CLEAR-ALL](../CONFIG_MAPPING.md#keyboard-fields) | `app.models.clearAll` | `T-CFG-KEY-APP-MODELS-CLEAR-ALL` | 待验收 | — |
| <a name="cfg-key-app-models-toggle-provider"></a>[CFG-KEY-APP-MODELS-TOGGLE-PROVIDER](../CONFIG_MAPPING.md#keyboard-fields) | `app.models.toggleProvider` | `T-CFG-KEY-APP-MODELS-TOGGLE-PROVIDER` | 待验收 | — |
| <a name="cfg-key-app-models-reorder-up"></a>[CFG-KEY-APP-MODELS-REORDER-UP](../CONFIG_MAPPING.md#keyboard-fields) | `app.models.reorderUp` | `T-CFG-KEY-APP-MODELS-REORDER-UP` | 待验收 | — |
| <a name="cfg-key-app-models-reorder-down"></a>[CFG-KEY-APP-MODELS-REORDER-DOWN](../CONFIG_MAPPING.md#keyboard-fields) | `app.models.reorderDown` | `T-CFG-KEY-APP-MODELS-REORDER-DOWN` | 待验收 | — |
| <a name="cfg-key-app-tree-filter-default"></a>[CFG-KEY-APP-TREE-FILTER-DEFAULT](../CONFIG_MAPPING.md#keyboard-fields) | `app.tree.filter.default` | `T-CFG-KEY-APP-TREE-FILTER-DEFAULT` | 待验收 | — |
| <a name="cfg-key-app-tree-filter-no-tools"></a>[CFG-KEY-APP-TREE-FILTER-NO-TOOLS](../CONFIG_MAPPING.md#keyboard-fields) | `app.tree.filter.noTools` | `T-CFG-KEY-APP-TREE-FILTER-NO-TOOLS` | 待验收 | — |
| <a name="cfg-key-app-tree-filter-user-only"></a>[CFG-KEY-APP-TREE-FILTER-USER-ONLY](../CONFIG_MAPPING.md#keyboard-fields) | `app.tree.filter.userOnly` | `T-CFG-KEY-APP-TREE-FILTER-USER-ONLY` | 待验收 | — |
| <a name="cfg-key-app-tree-filter-labeled-only"></a>[CFG-KEY-APP-TREE-FILTER-LABELED-ONLY](../CONFIG_MAPPING.md#keyboard-fields) | `app.tree.filter.labeledOnly` | `T-CFG-KEY-APP-TREE-FILTER-LABELED-ONLY` | 待验收 | — |
| <a name="cfg-key-app-tree-filter-all"></a>[CFG-KEY-APP-TREE-FILTER-ALL](../CONFIG_MAPPING.md#keyboard-fields) | `app.tree.filter.all` | `T-CFG-KEY-APP-TREE-FILTER-ALL` | 待验收 | — |
| <a name="cfg-key-app-tree-filter-cycle-forward"></a>[CFG-KEY-APP-TREE-FILTER-CYCLE-FORWARD](../CONFIG_MAPPING.md#keyboard-fields) | `app.tree.filter.cycleForward` | `T-CFG-KEY-APP-TREE-FILTER-CYCLE-FORWARD` | 待验收 | — |
| <a name="cfg-key-app-tree-filter-cycle-backward"></a>[CFG-KEY-APP-TREE-FILTER-CYCLE-BACKWARD](../CONFIG_MAPPING.md#keyboard-fields) | `app.tree.filter.cycleBackward` | `T-CFG-KEY-APP-TREE-FILTER-CYCLE-BACKWARD` | 待验收 | — |
| <a name="cfg-key-key"></a>[CFG-KEY-KEY](../CONFIG_MAPPING.md#keyboard-fields) | `{*}` | `T-CFG-KEY-KEY` | 待验收 | — |

#### Pi 主题

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-theme-dollar-schema"></a>[CFG-THEME-DOLLAR-SCHEMA](../CONFIG_MAPPING.md#theme-fields) | `$schema` | `T-CFG-THEME-DOLLAR-SCHEMA` | 待验收 | — |
| <a name="cfg-theme-name"></a>[CFG-THEME-NAME](../CONFIG_MAPPING.md#theme-fields) | `name` | `T-CFG-THEME-NAME` | 待验收 | — |
| <a name="cfg-theme-appearance"></a>[CFG-THEME-APPEARANCE](../CONFIG_MAPPING.md#theme-fields) | `appearance` | `T-CFG-THEME-APPEARANCE` | 待验收 | — |
| <a name="cfg-theme-vars"></a>[CFG-THEME-VARS](../CONFIG_MAPPING.md#theme-fields) | `vars` | `T-CFG-THEME-VARS` | 待验收 | — |
| <a name="cfg-theme-vars-key"></a>[CFG-THEME-VARS-KEY](../CONFIG_MAPPING.md#theme-fields) | `vars.{*}` | `T-CFG-THEME-VARS-KEY` | 待验收 | — |
| <a name="cfg-theme-colors"></a>[CFG-THEME-COLORS](../CONFIG_MAPPING.md#theme-fields) | `colors` | `T-CFG-THEME-COLORS` | 待验收 | — |
| <a name="cfg-theme-colors-accent"></a>[CFG-THEME-COLORS-ACCENT](../CONFIG_MAPPING.md#theme-fields) | `colors.accent` | `T-CFG-THEME-COLORS-ACCENT` | 待验收 | — |
| <a name="cfg-theme-colors-border"></a>[CFG-THEME-COLORS-BORDER](../CONFIG_MAPPING.md#theme-fields) | `colors.border` | `T-CFG-THEME-COLORS-BORDER` | 待验收 | — |
| <a name="cfg-theme-colors-border-accent"></a>[CFG-THEME-COLORS-BORDER-ACCENT](../CONFIG_MAPPING.md#theme-fields) | `colors.borderAccent` | `T-CFG-THEME-COLORS-BORDER-ACCENT` | 待验收 | — |
| <a name="cfg-theme-colors-border-muted"></a>[CFG-THEME-COLORS-BORDER-MUTED](../CONFIG_MAPPING.md#theme-fields) | `colors.borderMuted` | `T-CFG-THEME-COLORS-BORDER-MUTED` | 待验收 | — |
| <a name="cfg-theme-colors-success"></a>[CFG-THEME-COLORS-SUCCESS](../CONFIG_MAPPING.md#theme-fields) | `colors.success` | `T-CFG-THEME-COLORS-SUCCESS` | 待验收 | — |
| <a name="cfg-theme-colors-error"></a>[CFG-THEME-COLORS-ERROR](../CONFIG_MAPPING.md#theme-fields) | `colors.error` | `T-CFG-THEME-COLORS-ERROR` | 待验收 | — |
| <a name="cfg-theme-colors-warning"></a>[CFG-THEME-COLORS-WARNING](../CONFIG_MAPPING.md#theme-fields) | `colors.warning` | `T-CFG-THEME-COLORS-WARNING` | 待验收 | — |
| <a name="cfg-theme-colors-muted"></a>[CFG-THEME-COLORS-MUTED](../CONFIG_MAPPING.md#theme-fields) | `colors.muted` | `T-CFG-THEME-COLORS-MUTED` | 待验收 | — |
| <a name="cfg-theme-colors-dim"></a>[CFG-THEME-COLORS-DIM](../CONFIG_MAPPING.md#theme-fields) | `colors.dim` | `T-CFG-THEME-COLORS-DIM` | 待验收 | — |
| <a name="cfg-theme-colors-text"></a>[CFG-THEME-COLORS-TEXT](../CONFIG_MAPPING.md#theme-fields) | `colors.text` | `T-CFG-THEME-COLORS-TEXT` | 待验收 | — |
| <a name="cfg-theme-colors-thinking-text"></a>[CFG-THEME-COLORS-THINKING-TEXT](../CONFIG_MAPPING.md#theme-fields) | `colors.thinkingText` | `T-CFG-THEME-COLORS-THINKING-TEXT` | 待验收 | — |
| <a name="cfg-theme-colors-scrollbar-track"></a>[CFG-THEME-COLORS-SCROLLBAR-TRACK](../CONFIG_MAPPING.md#theme-fields) | `colors.scrollbarTrack` | `T-CFG-THEME-COLORS-SCROLLBAR-TRACK` | 待验收 | — |
| <a name="cfg-theme-colors-scrollbar-thumb"></a>[CFG-THEME-COLORS-SCROLLBAR-THUMB](../CONFIG_MAPPING.md#theme-fields) | `colors.scrollbarThumb` | `T-CFG-THEME-COLORS-SCROLLBAR-THUMB` | 待验收 | — |
| <a name="cfg-theme-colors-selected-bg"></a>[CFG-THEME-COLORS-SELECTED-BG](../CONFIG_MAPPING.md#theme-fields) | `colors.selectedBg` | `T-CFG-THEME-COLORS-SELECTED-BG` | 待验收 | — |
| <a name="cfg-theme-colors-search-match-bg"></a>[CFG-THEME-COLORS-SEARCH-MATCH-BG](../CONFIG_MAPPING.md#theme-fields) | `colors.searchMatchBg` | `T-CFG-THEME-COLORS-SEARCH-MATCH-BG` | 待验收 | — |
| <a name="cfg-theme-colors-search-match-text"></a>[CFG-THEME-COLORS-SEARCH-MATCH-TEXT](../CONFIG_MAPPING.md#theme-fields) | `colors.searchMatchText` | `T-CFG-THEME-COLORS-SEARCH-MATCH-TEXT` | 待验收 | — |
| <a name="cfg-theme-colors-user-message-bg"></a>[CFG-THEME-COLORS-USER-MESSAGE-BG](../CONFIG_MAPPING.md#theme-fields) | `colors.userMessageBg` | `T-CFG-THEME-COLORS-USER-MESSAGE-BG` | 待验收 | — |
| <a name="cfg-theme-colors-user-message-text"></a>[CFG-THEME-COLORS-USER-MESSAGE-TEXT](../CONFIG_MAPPING.md#theme-fields) | `colors.userMessageText` | `T-CFG-THEME-COLORS-USER-MESSAGE-TEXT` | 待验收 | — |
| <a name="cfg-theme-colors-custom-message-bg"></a>[CFG-THEME-COLORS-CUSTOM-MESSAGE-BG](../CONFIG_MAPPING.md#theme-fields) | `colors.customMessageBg` | `T-CFG-THEME-COLORS-CUSTOM-MESSAGE-BG` | 待验收 | — |
| <a name="cfg-theme-colors-custom-message-text"></a>[CFG-THEME-COLORS-CUSTOM-MESSAGE-TEXT](../CONFIG_MAPPING.md#theme-fields) | `colors.customMessageText` | `T-CFG-THEME-COLORS-CUSTOM-MESSAGE-TEXT` | 待验收 | — |
| <a name="cfg-theme-colors-custom-message-label"></a>[CFG-THEME-COLORS-CUSTOM-MESSAGE-LABEL](../CONFIG_MAPPING.md#theme-fields) | `colors.customMessageLabel` | `T-CFG-THEME-COLORS-CUSTOM-MESSAGE-LABEL` | 待验收 | — |
| <a name="cfg-theme-colors-tool-pending-bg"></a>[CFG-THEME-COLORS-TOOL-PENDING-BG](../CONFIG_MAPPING.md#theme-fields) | `colors.toolPendingBg` | `T-CFG-THEME-COLORS-TOOL-PENDING-BG` | 待验收 | — |
| <a name="cfg-theme-colors-tool-success-bg"></a>[CFG-THEME-COLORS-TOOL-SUCCESS-BG](../CONFIG_MAPPING.md#theme-fields) | `colors.toolSuccessBg` | `T-CFG-THEME-COLORS-TOOL-SUCCESS-BG` | 待验收 | — |
| <a name="cfg-theme-colors-tool-error-bg"></a>[CFG-THEME-COLORS-TOOL-ERROR-BG](../CONFIG_MAPPING.md#theme-fields) | `colors.toolErrorBg` | `T-CFG-THEME-COLORS-TOOL-ERROR-BG` | 待验收 | — |
| <a name="cfg-theme-colors-tool-title"></a>[CFG-THEME-COLORS-TOOL-TITLE](../CONFIG_MAPPING.md#theme-fields) | `colors.toolTitle` | `T-CFG-THEME-COLORS-TOOL-TITLE` | 待验收 | — |
| <a name="cfg-theme-colors-tool-output"></a>[CFG-THEME-COLORS-TOOL-OUTPUT](../CONFIG_MAPPING.md#theme-fields) | `colors.toolOutput` | `T-CFG-THEME-COLORS-TOOL-OUTPUT` | 待验收 | — |
| <a name="cfg-theme-colors-md-heading"></a>[CFG-THEME-COLORS-MD-HEADING](../CONFIG_MAPPING.md#theme-fields) | `colors.mdHeading` | `T-CFG-THEME-COLORS-MD-HEADING` | 待验收 | — |
| <a name="cfg-theme-colors-md-link"></a>[CFG-THEME-COLORS-MD-LINK](../CONFIG_MAPPING.md#theme-fields) | `colors.mdLink` | `T-CFG-THEME-COLORS-MD-LINK` | 待验收 | — |
| <a name="cfg-theme-colors-md-link-url"></a>[CFG-THEME-COLORS-MD-LINK-URL](../CONFIG_MAPPING.md#theme-fields) | `colors.mdLinkUrl` | `T-CFG-THEME-COLORS-MD-LINK-URL` | 待验收 | — |
| <a name="cfg-theme-colors-md-code"></a>[CFG-THEME-COLORS-MD-CODE](../CONFIG_MAPPING.md#theme-fields) | `colors.mdCode` | `T-CFG-THEME-COLORS-MD-CODE` | 待验收 | — |
| <a name="cfg-theme-colors-md-code-block"></a>[CFG-THEME-COLORS-MD-CODE-BLOCK](../CONFIG_MAPPING.md#theme-fields) | `colors.mdCodeBlock` | `T-CFG-THEME-COLORS-MD-CODE-BLOCK` | 待验收 | — |
| <a name="cfg-theme-colors-md-code-block-border"></a>[CFG-THEME-COLORS-MD-CODE-BLOCK-BORDER](../CONFIG_MAPPING.md#theme-fields) | `colors.mdCodeBlockBorder` | `T-CFG-THEME-COLORS-MD-CODE-BLOCK-BORDER` | 待验收 | — |
| <a name="cfg-theme-colors-md-quote"></a>[CFG-THEME-COLORS-MD-QUOTE](../CONFIG_MAPPING.md#theme-fields) | `colors.mdQuote` | `T-CFG-THEME-COLORS-MD-QUOTE` | 待验收 | — |
| <a name="cfg-theme-colors-md-quote-border"></a>[CFG-THEME-COLORS-MD-QUOTE-BORDER](../CONFIG_MAPPING.md#theme-fields) | `colors.mdQuoteBorder` | `T-CFG-THEME-COLORS-MD-QUOTE-BORDER` | 待验收 | — |
| <a name="cfg-theme-colors-md-hr"></a>[CFG-THEME-COLORS-MD-HR](../CONFIG_MAPPING.md#theme-fields) | `colors.mdHr` | `T-CFG-THEME-COLORS-MD-HR` | 待验收 | — |
| <a name="cfg-theme-colors-md-list-bullet"></a>[CFG-THEME-COLORS-MD-LIST-BULLET](../CONFIG_MAPPING.md#theme-fields) | `colors.mdListBullet` | `T-CFG-THEME-COLORS-MD-LIST-BULLET` | 待验收 | — |
| <a name="cfg-theme-colors-tool-diff-added"></a>[CFG-THEME-COLORS-TOOL-DIFF-ADDED](../CONFIG_MAPPING.md#theme-fields) | `colors.toolDiffAdded` | `T-CFG-THEME-COLORS-TOOL-DIFF-ADDED` | 待验收 | — |
| <a name="cfg-theme-colors-tool-diff-removed"></a>[CFG-THEME-COLORS-TOOL-DIFF-REMOVED](../CONFIG_MAPPING.md#theme-fields) | `colors.toolDiffRemoved` | `T-CFG-THEME-COLORS-TOOL-DIFF-REMOVED` | 待验收 | — |
| <a name="cfg-theme-colors-tool-diff-context"></a>[CFG-THEME-COLORS-TOOL-DIFF-CONTEXT](../CONFIG_MAPPING.md#theme-fields) | `colors.toolDiffContext` | `T-CFG-THEME-COLORS-TOOL-DIFF-CONTEXT` | 待验收 | — |
| <a name="cfg-theme-colors-syntax-comment"></a>[CFG-THEME-COLORS-SYNTAX-COMMENT](../CONFIG_MAPPING.md#theme-fields) | `colors.syntaxComment` | `T-CFG-THEME-COLORS-SYNTAX-COMMENT` | 待验收 | — |
| <a name="cfg-theme-colors-syntax-keyword"></a>[CFG-THEME-COLORS-SYNTAX-KEYWORD](../CONFIG_MAPPING.md#theme-fields) | `colors.syntaxKeyword` | `T-CFG-THEME-COLORS-SYNTAX-KEYWORD` | 待验收 | — |
| <a name="cfg-theme-colors-syntax-function"></a>[CFG-THEME-COLORS-SYNTAX-FUNCTION](../CONFIG_MAPPING.md#theme-fields) | `colors.syntaxFunction` | `T-CFG-THEME-COLORS-SYNTAX-FUNCTION` | 待验收 | — |
| <a name="cfg-theme-colors-syntax-variable"></a>[CFG-THEME-COLORS-SYNTAX-VARIABLE](../CONFIG_MAPPING.md#theme-fields) | `colors.syntaxVariable` | `T-CFG-THEME-COLORS-SYNTAX-VARIABLE` | 待验收 | — |
| <a name="cfg-theme-colors-syntax-string"></a>[CFG-THEME-COLORS-SYNTAX-STRING](../CONFIG_MAPPING.md#theme-fields) | `colors.syntaxString` | `T-CFG-THEME-COLORS-SYNTAX-STRING` | 待验收 | — |
| <a name="cfg-theme-colors-syntax-number"></a>[CFG-THEME-COLORS-SYNTAX-NUMBER](../CONFIG_MAPPING.md#theme-fields) | `colors.syntaxNumber` | `T-CFG-THEME-COLORS-SYNTAX-NUMBER` | 待验收 | — |
| <a name="cfg-theme-colors-syntax-type"></a>[CFG-THEME-COLORS-SYNTAX-TYPE](../CONFIG_MAPPING.md#theme-fields) | `colors.syntaxType` | `T-CFG-THEME-COLORS-SYNTAX-TYPE` | 待验收 | — |
| <a name="cfg-theme-colors-syntax-operator"></a>[CFG-THEME-COLORS-SYNTAX-OPERATOR](../CONFIG_MAPPING.md#theme-fields) | `colors.syntaxOperator` | `T-CFG-THEME-COLORS-SYNTAX-OPERATOR` | 待验收 | — |
| <a name="cfg-theme-colors-syntax-punctuation"></a>[CFG-THEME-COLORS-SYNTAX-PUNCTUATION](../CONFIG_MAPPING.md#theme-fields) | `colors.syntaxPunctuation` | `T-CFG-THEME-COLORS-SYNTAX-PUNCTUATION` | 待验收 | — |
| <a name="cfg-theme-colors-thinking-off"></a>[CFG-THEME-COLORS-THINKING-OFF](../CONFIG_MAPPING.md#theme-fields) | `colors.thinkingOff` | `T-CFG-THEME-COLORS-THINKING-OFF` | 待验收 | — |
| <a name="cfg-theme-colors-thinking-minimal"></a>[CFG-THEME-COLORS-THINKING-MINIMAL](../CONFIG_MAPPING.md#theme-fields) | `colors.thinkingMinimal` | `T-CFG-THEME-COLORS-THINKING-MINIMAL` | 待验收 | — |
| <a name="cfg-theme-colors-thinking-low"></a>[CFG-THEME-COLORS-THINKING-LOW](../CONFIG_MAPPING.md#theme-fields) | `colors.thinkingLow` | `T-CFG-THEME-COLORS-THINKING-LOW` | 待验收 | — |
| <a name="cfg-theme-colors-thinking-medium"></a>[CFG-THEME-COLORS-THINKING-MEDIUM](../CONFIG_MAPPING.md#theme-fields) | `colors.thinkingMedium` | `T-CFG-THEME-COLORS-THINKING-MEDIUM` | 待验收 | — |
| <a name="cfg-theme-colors-thinking-high"></a>[CFG-THEME-COLORS-THINKING-HIGH](../CONFIG_MAPPING.md#theme-fields) | `colors.thinkingHigh` | `T-CFG-THEME-COLORS-THINKING-HIGH` | 待验收 | — |
| <a name="cfg-theme-colors-thinking-xhigh"></a>[CFG-THEME-COLORS-THINKING-XHIGH](../CONFIG_MAPPING.md#theme-fields) | `colors.thinkingXhigh` | `T-CFG-THEME-COLORS-THINKING-XHIGH` | 待验收 | — |
| <a name="cfg-theme-colors-thinking-max"></a>[CFG-THEME-COLORS-THINKING-MAX](../CONFIG_MAPPING.md#theme-fields) | `colors.thinkingMax` | `T-CFG-THEME-COLORS-THINKING-MAX` | 待验收 | — |
| <a name="cfg-theme-colors-bash-mode"></a>[CFG-THEME-COLORS-BASH-MODE](../CONFIG_MAPPING.md#theme-fields) | `colors.bashMode` | `T-CFG-THEME-COLORS-BASH-MODE` | 待验收 | — |
| <a name="cfg-theme-export"></a>[CFG-THEME-EXPORT](../CONFIG_MAPPING.md#theme-fields) | `export` | `T-CFG-THEME-EXPORT` | 待验收 | — |
| <a name="cfg-theme-export-page-bg"></a>[CFG-THEME-EXPORT-PAGE-BG](../CONFIG_MAPPING.md#theme-fields) | `export.pageBg` | `T-CFG-THEME-EXPORT-PAGE-BG` | 待验收 | — |
| <a name="cfg-theme-export-card-bg"></a>[CFG-THEME-EXPORT-CARD-BG](../CONFIG_MAPPING.md#theme-fields) | `export.cardBg` | `T-CFG-THEME-EXPORT-CARD-BG` | 待验收 | — |
| <a name="cfg-theme-export-info-bg"></a>[CFG-THEME-EXPORT-INFO-BG](../CONFIG_MAPPING.md#theme-fields) | `export.infoBg` | `T-CFG-THEME-EXPORT-INFO-BG` | 待验收 | — |

#### 凭据与资源

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-r-agents-override"></a>[CFG-R-AGENTS-OVERRIDE](../CONFIG_MAPPING.md#resource-fields) | `AGENTS.override.md` | `T-CFG-R-AGENTS-OVERRIDE` | 待验收 | — |
| <a name="cfg-r-agents"></a>[CFG-R-AGENTS](../CONFIG_MAPPING.md#resource-fields) | `AGENTS.md` | `T-CFG-R-AGENTS` | 待验收 | — |
| <a name="cfg-r-agents-case"></a>[CFG-R-AGENTS-CASE](../CONFIG_MAPPING.md#resource-fields) | `AGENTS.MD` | `T-CFG-R-AGENTS-CASE` | 待验收 | — |
| <a name="cfg-r-claude"></a>[CFG-R-CLAUDE](../CONFIG_MAPPING.md#resource-fields) | `CLAUDE.md` | `T-CFG-R-CLAUDE` | 待验收 | — |
| <a name="cfg-r-claude-case"></a>[CFG-R-CLAUDE-CASE](../CONFIG_MAPPING.md#resource-fields) | `CLAUDE.MD` | `T-CFG-R-CLAUDE-CASE` | 待验收 | — |
| <a name="cfg-r-system"></a>[CFG-R-SYSTEM](../CONFIG_MAPPING.md#resource-fields) | `SYSTEM.md` | `T-CFG-R-SYSTEM` | 待验收 | — |
| <a name="cfg-r-append"></a>[CFG-R-APPEND](../CONFIG_MAPPING.md#resource-fields) | `APPEND_SYSTEM.md` | `T-CFG-R-APPEND` | 待验收 | — |
| <a name="cfg-r-skill-name"></a>[CFG-R-SKILL-NAME](../CONFIG_MAPPING.md#resource-fields) | `SKILL.md` `name` | `T-CFG-R-SKILL-NAME` | 待验收 | — |
| <a name="cfg-r-skill-desc"></a>[CFG-R-SKILL-DESC](../CONFIG_MAPPING.md#resource-fields) | `description` | `T-CFG-R-SKILL-DESC` | 待验收 | — |
| <a name="cfg-r-skill-disable"></a>[CFG-R-SKILL-DISABLE](../CONFIG_MAPPING.md#resource-fields) | `disable-model-invocation` | `T-CFG-R-SKILL-DISABLE` | 待验收 | — |
| <a name="cfg-r-skill-license"></a>[CFG-R-SKILL-LICENSE](../CONFIG_MAPPING.md#resource-fields) | `license` | `T-CFG-R-SKILL-LICENSE` | 待验收 | — |
| <a name="cfg-r-skill-compat"></a>[CFG-R-SKILL-COMPAT](../CONFIG_MAPPING.md#resource-fields) | `compatibility` | `T-CFG-R-SKILL-COMPAT` | 待验收 | — |
| <a name="cfg-r-skill-meta"></a>[CFG-R-SKILL-META](../CONFIG_MAPPING.md#resource-fields) | `metadata` / `metadata.{*}` | `T-CFG-R-SKILL-META` | 待验收 | — |
| <a name="cfg-r-skill-tools"></a>[CFG-R-SKILL-TOOLS](../CONFIG_MAPPING.md#resource-fields) | `allowed-tools` | `T-CFG-R-SKILL-TOOLS` | 待验收 | — |
| <a name="cfg-r-skill-body"></a>[CFG-R-SKILL-BODY](../CONFIG_MAPPING.md#resource-fields) | `SKILL.md` 正文/支持文件 | `T-CFG-R-SKILL-BODY` | 待验收 | — |
| <a name="cfg-r-prompt-desc"></a>[CFG-R-PROMPT-DESC](../CONFIG_MAPPING.md#resource-fields) | 模板 frontmatter `description` | `T-CFG-R-PROMPT-DESC` | 待验收 | — |
| <a name="cfg-r-prompt-args"></a>[CFG-R-PROMPT-ARGS](../CONFIG_MAPPING.md#resource-fields) | 模板 frontmatter `argument-hint` | `T-CFG-R-PROMPT-ARGS` | 待验收 | — |
| <a name="cfg-r-prompt-body"></a>[CFG-R-PROMPT-BODY](../CONFIG_MAPPING.md#resource-fields) | 模板文件名/Markdown 正文 | `T-CFG-R-PROMPT-BODY` | 待验收 | — |

#### CLI 参数

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-l-skill"></a>[CFG-L-SKILL](../CONFIG_MAPPING.md#cli-fields) | `--skill` | `T-CFG-L-SKILL` | 待验收 | — |
| <a name="cfg-l-no-skills"></a>[CFG-L-NO-SKILLS](../CONFIG_MAPPING.md#cli-fields) | `--no-skills`、`-ns` | `T-CFG-L-NO-SKILLS` | 待验收 | — |
| <a name="cfg-l-prompt-template"></a>[CFG-L-PROMPT-TEMPLATE](../CONFIG_MAPPING.md#cli-fields) | `--prompt-template` | `T-CFG-L-PROMPT-TEMPLATE` | 待验收 | — |
| <a name="cfg-l-no-prompt-templates"></a>[CFG-L-NO-PROMPT-TEMPLATES](../CONFIG_MAPPING.md#cli-fields) | `--no-prompt-templates`、`-np` | `T-CFG-L-NO-PROMPT-TEMPLATES` | 待验收 | — |
| <a name="cfg-l-theme"></a>[CFG-L-THEME](../CONFIG_MAPPING.md#cli-fields) | `--theme` | `T-CFG-L-THEME` | 待验收 | — |
| <a name="cfg-l-use-theme"></a>[CFG-L-USE-THEME](../CONFIG_MAPPING.md#cli-fields) | `--use-theme` | `T-CFG-L-USE-THEME` | 待验收 | — |
| <a name="cfg-l-no-themes"></a>[CFG-L-NO-THEMES](../CONFIG_MAPPING.md#cli-fields) | `--no-themes` | `T-CFG-L-NO-THEMES` | 待验收 | — |
| <a name="cfg-l-no-context"></a>[CFG-L-NO-CONTEXT](../CONFIG_MAPPING.md#cli-fields) | `--no-context-files`、`-nc` | `T-CFG-L-NO-CONTEXT` | 待验收 | — |
| <a name="cfg-l-system"></a>[CFG-L-SYSTEM](../CONFIG_MAPPING.md#cli-fields) | `--system-prompt` | `T-CFG-L-SYSTEM` | 待验收 | — |
| <a name="cfg-l-append"></a>[CFG-L-APPEND](../CONFIG_MAPPING.md#cli-fields) | `--append-system-prompt` | `T-CFG-L-APPEND` | 待验收 | — |

<a name="config-m2-07"></a>

### [M2-07](../tasks/M2.md#m2-07)

#### settings.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-s-last-changelog-version"></a>[CFG-S-LAST-CHANGELOG-VERSION](../CONFIG_MAPPING.md#settings-fields) | `lastChangelogVersion` | `T-CFG-S-LAST-CHANGELOG-VERSION` | 待验收 | — |
| <a name="cfg-s-extension-changelog-versions"></a>[CFG-S-EXTENSION-CHANGELOG-VERSIONS](../CONFIG_MAPPING.md#settings-fields) | `extensionChangelogVersions` | `T-CFG-S-EXTENSION-CHANGELOG-VERSIONS` | 待验收 | — |
| <a name="cfg-s-extension-changelog-versions-key"></a>[CFG-S-EXTENSION-CHANGELOG-VERSIONS-KEY](../CONFIG_MAPPING.md#settings-fields) | `extensionChangelogVersions.{*}` | `T-CFG-S-EXTENSION-CHANGELOG-VERSIONS-KEY` | 待验收 | — |
| <a name="cfg-s-npm-command"></a>[CFG-S-NPM-COMMAND](../CONFIG_MAPPING.md#settings-fields) | `npmCommand` | `T-CFG-S-NPM-COMMAND` | 待验收 | — |
| <a name="cfg-s-npm-command-item"></a>[CFG-S-NPM-COMMAND-ITEM](../CONFIG_MAPPING.md#settings-fields) | `npmCommand[]` | `T-CFG-S-NPM-COMMAND-ITEM` | 待验收 | — |
| <a name="cfg-s-self-update-command"></a>[CFG-S-SELF-UPDATE-COMMAND](../CONFIG_MAPPING.md#settings-fields) | `selfUpdateCommand` | `T-CFG-S-SELF-UPDATE-COMMAND` | 待验收 | — |
| <a name="cfg-s-self-update-command-item"></a>[CFG-S-SELF-UPDATE-COMMAND-ITEM](../CONFIG_MAPPING.md#settings-fields) | `selfUpdateCommand[]` | `T-CFG-S-SELF-UPDATE-COMMAND-ITEM` | 待验收 | — |
| <a name="cfg-s-collapse-changelog"></a>[CFG-S-COLLAPSE-CHANGELOG](../CONFIG_MAPPING.md#settings-fields) | `collapseChangelog` | `T-CFG-S-COLLAPSE-CHANGELOG` | 待验收 | — |
| <a name="cfg-s-packages"></a>[CFG-S-PACKAGES](../CONFIG_MAPPING.md#settings-fields) | `packages` | `T-CFG-S-PACKAGES` | 待验收 | — |
| <a name="cfg-s-packages-item"></a>[CFG-S-PACKAGES-ITEM](../CONFIG_MAPPING.md#settings-fields) | `packages[]` | `T-CFG-S-PACKAGES-ITEM` | 待验收 | — |
| <a name="cfg-s-packages-item-source"></a>[CFG-S-PACKAGES-ITEM-SOURCE](../CONFIG_MAPPING.md#settings-fields) | `packages[].source` | `T-CFG-S-PACKAGES-ITEM-SOURCE` | 待验收 | — |
| <a name="cfg-s-packages-item-autoload"></a>[CFG-S-PACKAGES-ITEM-AUTOLOAD](../CONFIG_MAPPING.md#settings-fields) | `packages[].autoload` | `T-CFG-S-PACKAGES-ITEM-AUTOLOAD` | 待验收 | — |
| <a name="cfg-s-packages-item-extensions"></a>[CFG-S-PACKAGES-ITEM-EXTENSIONS](../CONFIG_MAPPING.md#settings-fields) | `packages[].extensions` | `T-CFG-S-PACKAGES-ITEM-EXTENSIONS` | 待验收 | — |
| <a name="cfg-s-packages-item-extensions-item"></a>[CFG-S-PACKAGES-ITEM-EXTENSIONS-ITEM](../CONFIG_MAPPING.md#settings-fields) | `packages[].extensions[]` | `T-CFG-S-PACKAGES-ITEM-EXTENSIONS-ITEM` | 待验收 | — |
| <a name="cfg-s-packages-item-skills"></a>[CFG-S-PACKAGES-ITEM-SKILLS](../CONFIG_MAPPING.md#settings-fields) | `packages[].skills` | `T-CFG-S-PACKAGES-ITEM-SKILLS` | 待验收 | — |
| <a name="cfg-s-packages-item-skills-item"></a>[CFG-S-PACKAGES-ITEM-SKILLS-ITEM](../CONFIG_MAPPING.md#settings-fields) | `packages[].skills[]` | `T-CFG-S-PACKAGES-ITEM-SKILLS-ITEM` | 待验收 | — |
| <a name="cfg-s-packages-item-prompts"></a>[CFG-S-PACKAGES-ITEM-PROMPTS](../CONFIG_MAPPING.md#settings-fields) | `packages[].prompts` | `T-CFG-S-PACKAGES-ITEM-PROMPTS` | 待验收 | — |
| <a name="cfg-s-packages-item-prompts-item"></a>[CFG-S-PACKAGES-ITEM-PROMPTS-ITEM](../CONFIG_MAPPING.md#settings-fields) | `packages[].prompts[]` | `T-CFG-S-PACKAGES-ITEM-PROMPTS-ITEM` | 待验收 | — |
| <a name="cfg-s-packages-item-themes"></a>[CFG-S-PACKAGES-ITEM-THEMES](../CONFIG_MAPPING.md#settings-fields) | `packages[].themes` | `T-CFG-S-PACKAGES-ITEM-THEMES` | 待验收 | — |
| <a name="cfg-s-packages-item-themes-item"></a>[CFG-S-PACKAGES-ITEM-THEMES-ITEM](../CONFIG_MAPPING.md#settings-fields) | `packages[].themes[]` | `T-CFG-S-PACKAGES-ITEM-THEMES-ITEM` | 待验收 | — |

#### 凭据与资源

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-r-manifest-pi"></a>[CFG-R-MANIFEST-PI](../CONFIG_MAPPING.md#resource-fields) | `package.json` `pi` | `T-CFG-R-MANIFEST-PI` | 待验收 | — |
| <a name="cfg-r-manifest-ext"></a>[CFG-R-MANIFEST-EXT](../CONFIG_MAPPING.md#resource-fields) | `pi.extensions` / `[]` | `T-CFG-R-MANIFEST-EXT` | 待验收 | — |
| <a name="cfg-r-manifest-skill"></a>[CFG-R-MANIFEST-SKILL](../CONFIG_MAPPING.md#resource-fields) | `pi.skills` / `[]` | `T-CFG-R-MANIFEST-SKILL` | 待验收 | — |
| <a name="cfg-r-manifest-prompt"></a>[CFG-R-MANIFEST-PROMPT](../CONFIG_MAPPING.md#resource-fields) | `pi.prompts` / `[]` | `T-CFG-R-MANIFEST-PROMPT` | 待验收 | — |
| <a name="cfg-r-manifest-theme"></a>[CFG-R-MANIFEST-THEME](../CONFIG_MAPPING.md#resource-fields) | `pi.themes` / `[]` | `T-CFG-R-MANIFEST-THEME` | 待验收 | — |
| <a name="cfg-r-manifest-log"></a>[CFG-R-MANIFEST-LOG](../CONFIG_MAPPING.md#resource-fields) | `pi.changelogPath` | `T-CFG-R-MANIFEST-LOG` | 待验收 | — |
| <a name="cfg-r-manifest-version"></a>[CFG-R-MANIFEST-VERSION](../CONFIG_MAPPING.md#resource-fields) | `version` | `T-CFG-R-MANIFEST-VERSION` | 待验收 | — |
| <a name="cfg-r-manifest-deps"></a>[CFG-R-MANIFEST-DEPS](../CONFIG_MAPPING.md#resource-fields) | `dependencies`、`peerDependencies` | `T-CFG-R-MANIFEST-DEPS` | 待验收 | — |

#### CLI 参数

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-l-version"></a>[CFG-L-VERSION](../CONFIG_MAPPING.md#cli-fields) | `--version`、`-v` | `T-CFG-L-VERSION` | 待验收 | — |
| <a name="cfg-l-pkg-source"></a>[CFG-L-PKG-SOURCE](../CONFIG_MAPPING.md#cli-fields) | install/remove/uninstall/update 的 `<source>` 及 update `[target]` | `T-CFG-L-PKG-SOURCE` | 待验收 | — |
| <a name="cfg-l-pkg-local"></a>[CFG-L-PKG-LOCAL](../CONFIG_MAPPING.md#cli-fields) | install/remove/uninstall/config `--local`、`-l` | `T-CFG-L-PKG-LOCAL` | 待验收 | — |
| <a name="cfg-l-pkg-self"></a>[CFG-L-PKG-SELF](../CONFIG_MAPPING.md#cli-fields) | update `--self`、`self`、`pi` | `T-CFG-L-PKG-SELF` | 待验收 | — |
| <a name="cfg-l-pkg-extensions"></a>[CFG-L-PKG-EXTENSIONS](../CONFIG_MAPPING.md#cli-fields) | update `--extensions` | `T-CFG-L-PKG-EXTENSIONS` | 待验收 | — |
| <a name="cfg-l-pkg-models"></a>[CFG-L-PKG-MODELS](../CONFIG_MAPPING.md#cli-fields) | update `--models` | `T-CFG-L-PKG-MODELS` | 待验收 | — |
| <a name="cfg-l-pkg-all"></a>[CFG-L-PKG-ALL](../CONFIG_MAPPING.md#cli-fields) | update `--all` | `T-CFG-L-PKG-ALL` | 待验收 | — |
| <a name="cfg-l-pkg-extension"></a>[CFG-L-PKG-EXTENSION](../CONFIG_MAPPING.md#cli-fields) | update `--extension <source>` | `T-CFG-L-PKG-EXTENSION` | 待验收 | — |
| <a name="cfg-l-pkg-force"></a>[CFG-L-PKG-FORCE](../CONFIG_MAPPING.md#cli-fields) | update `--force` | `T-CFG-L-PKG-FORCE` | 待验收 | — |

#### 环境变量

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="t-cfg-env-pi_package_dir"></a>[T-CFG-ENV-PI_PACKAGE_DIR](../CONFIG_MAPPING.md#env-fields) | `PI_PACKAGE_DIR` | `T-CFG-ENV-PI_PACKAGE_DIR` | 待验收 | — |
| <a name="t-cfg-env-pi_skip_version_check"></a>[T-CFG-ENV-PI_SKIP_VERSION_CHECK](../CONFIG_MAPPING.md#env-fields) | `PI_SKIP_VERSION_CHECK` | `T-CFG-ENV-PI_SKIP_VERSION_CHECK` | 待验收 | — |
| <a name="t-cfg-env-pi_self_update_command"></a>[T-CFG-ENV-PI_SELF_UPDATE_COMMAND](../CONFIG_MAPPING.md#env-fields) | `PI_SELF_UPDATE_COMMAND` | `T-CFG-ENV-PI_SELF_UPDATE_COMMAND` | 待验收 | — |

<a name="config-m2-08"></a>

### [M2-08](../tasks/M2.md#m2-08)

#### settings.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-s-extensions"></a>[CFG-S-EXTENSIONS](../CONFIG_MAPPING.md#settings-fields) | `extensions` | `T-CFG-S-EXTENSIONS` | 待验收 | — |
| <a name="cfg-s-extensions-item"></a>[CFG-S-EXTENSIONS-ITEM](../CONFIG_MAPPING.md#settings-fields) | `extensions[]` | `T-CFG-S-EXTENSIONS-ITEM` | 待验收 | — |

#### 凭据与资源

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-r-ext-config"></a>[CFG-R-EXT-CONFIG](../CONFIG_MAPPING.md#resource-fields) | 扩展自有 schema/配置文件 | `T-CFG-R-EXT-CONFIG` | 待验收 | — |

#### 运行期配置

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-rt-flag"></a>[CFG-RT-FLAG](../CONFIG_MAPPING.md#runtime-fields) | 扩展 `registerFlag` 的 `name/type/default/description` | `T-CFG-RT-FLAG` | 待验收 | — |

#### CLI 参数

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-l-extension"></a>[CFG-L-EXTENSION](../CONFIG_MAPPING.md#cli-fields) | `--extension`、`-e` | `T-CFG-L-EXTENSION` | 待验收 | — |
| <a name="cfg-l-no-extensions"></a>[CFG-L-NO-EXTENSIONS](../CONFIG_MAPPING.md#cli-fields) | `--no-extensions`、`-ne` | `T-CFG-L-NO-EXTENSIONS` | 待验收 | — |
| <a name="cfg-l-ext-flags"></a>[CFG-L-EXT-FLAGS](../CONFIG_MAPPING.md#cli-fields) | 扩展注册的 `--<flag>` | `T-CFG-L-EXT-FLAGS` | 待验收 | — |

<a name="config-m2-09"></a>

### [M2-09](../tasks/M2.md#m2-09)

#### mcp.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-mcp-root-dollar-schema"></a>[CFG-MCP-ROOT-DOLLAR-SCHEMA](../CONFIG_MAPPING.md#mcp-fields) | `$schema` | `T-CFG-MCP-ROOT-DOLLAR-SCHEMA` | 待验收 | — |
| <a name="cfg-mcp-root-mcp-servers"></a>[CFG-MCP-ROOT-MCP-SERVERS](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers` | `T-CFG-MCP-ROOT-MCP-SERVERS` | 待验收 | — |
| <a name="cfg-mcp-root-mcp-servers-key"></a>[CFG-MCP-ROOT-MCP-SERVERS-KEY](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}` | `T-CFG-MCP-ROOT-MCP-SERVERS-KEY` | 待验收 | — |
| <a name="cfg-mcp-root-auto-enable-codemode"></a>[CFG-MCP-ROOT-AUTO-ENABLE-CODEMODE](../CONFIG_MAPPING.md#mcp-fields) | `autoEnableCodemode` | `T-CFG-MCP-ROOT-AUTO-ENABLE-CODEMODE` | 待验收 | — |
| <a name="cfg-mcp-stdio-type"></a>[CFG-MCP-STDIO-TYPE](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.type` | `T-CFG-MCP-STDIO-TYPE` | 待验收 | — |
| <a name="cfg-mcp-stdio-command"></a>[CFG-MCP-STDIO-COMMAND](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.command` | `T-CFG-MCP-STDIO-COMMAND` | 待验收 | — |
| <a name="cfg-mcp-stdio-args"></a>[CFG-MCP-STDIO-ARGS](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.args` | `T-CFG-MCP-STDIO-ARGS` | 待验收 | — |
| <a name="cfg-mcp-stdio-args-item"></a>[CFG-MCP-STDIO-ARGS-ITEM](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.args[]` | `T-CFG-MCP-STDIO-ARGS-ITEM` | 待验收 | — |
| <a name="cfg-mcp-stdio-env"></a>[CFG-MCP-STDIO-ENV](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.env` | `T-CFG-MCP-STDIO-ENV` | 待验收 | — |
| <a name="cfg-mcp-stdio-env-key"></a>[CFG-MCP-STDIO-ENV-KEY](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.env.{*}` | `T-CFG-MCP-STDIO-ENV-KEY` | 待验收 | — |
| <a name="cfg-mcp-stdio-cwd"></a>[CFG-MCP-STDIO-CWD](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.cwd` | `T-CFG-MCP-STDIO-CWD` | 待验收 | — |
| <a name="cfg-mcp-stdio-description"></a>[CFG-MCP-STDIO-DESCRIPTION](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.description` | `T-CFG-MCP-STDIO-DESCRIPTION` | 待验收 | — |
| <a name="cfg-mcp-stdio-enabled"></a>[CFG-MCP-STDIO-ENABLED](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.enabled` | `T-CFG-MCP-STDIO-ENABLED` | 待验收 | — |
| <a name="cfg-mcp-stdio-timeout"></a>[CFG-MCP-STDIO-TIMEOUT](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.timeout` | `T-CFG-MCP-STDIO-TIMEOUT` | 待验收 | — |
| <a name="cfg-mcp-stdio-protocol"></a>[CFG-MCP-STDIO-PROTOCOL](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.protocol` | `T-CFG-MCP-STDIO-PROTOCOL` | 待验收 | — |
| <a name="cfg-mcp-stdio-exposure"></a>[CFG-MCP-STDIO-EXPOSURE](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.exposure` | `T-CFG-MCP-STDIO-EXPOSURE` | 待验收 | — |
| <a name="cfg-mcp-stdio-tool-exposure"></a>[CFG-MCP-STDIO-TOOL-EXPOSURE](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.toolExposure` | `T-CFG-MCP-STDIO-TOOL-EXPOSURE` | 待验收 | — |
| <a name="cfg-mcp-stdio-tool-exposure-key"></a>[CFG-MCP-STDIO-TOOL-EXPOSURE-KEY](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.toolExposure.{*}` | `T-CFG-MCP-STDIO-TOOL-EXPOSURE-KEY` | 待验收 | — |
| <a name="cfg-mcp-http-type"></a>[CFG-MCP-HTTP-TYPE](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.type` | `T-CFG-MCP-HTTP-TYPE` | 待验收 | — |
| <a name="cfg-mcp-http-url"></a>[CFG-MCP-HTTP-URL](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.url` | `T-CFG-MCP-HTTP-URL` | 待验收 | — |
| <a name="cfg-mcp-http-headers"></a>[CFG-MCP-HTTP-HEADERS](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.headers` | `T-CFG-MCP-HTTP-HEADERS` | 待验收 | — |
| <a name="cfg-mcp-http-headers-key"></a>[CFG-MCP-HTTP-HEADERS-KEY](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.headers.{*}` | `T-CFG-MCP-HTTP-HEADERS-KEY` | 待验收 | — |
| <a name="cfg-mcp-http-oauth"></a>[CFG-MCP-HTTP-OAUTH](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.oauth` | `T-CFG-MCP-HTTP-OAUTH` | 待验收 | — |
| <a name="cfg-mcp-http-oauth-client-id"></a>[CFG-MCP-HTTP-OAUTH-CLIENT-ID](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.oauth.clientId` | `T-CFG-MCP-HTTP-OAUTH-CLIENT-ID` | 待验收 | — |
| <a name="cfg-mcp-http-oauth-client-secret"></a>[CFG-MCP-HTTP-OAUTH-CLIENT-SECRET](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.oauth.clientSecret` | `T-CFG-MCP-HTTP-OAUTH-CLIENT-SECRET` | 待验收 | — |
| <a name="cfg-mcp-http-oauth-callback-port"></a>[CFG-MCP-HTTP-OAUTH-CALLBACK-PORT](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.oauth.callbackPort` | `T-CFG-MCP-HTTP-OAUTH-CALLBACK-PORT` | 待验收 | — |
| <a name="cfg-mcp-http-oauth-callback-url"></a>[CFG-MCP-HTTP-OAUTH-CALLBACK-URL](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.oauth.callbackUrl` | `T-CFG-MCP-HTTP-OAUTH-CALLBACK-URL` | 待验收 | — |
| <a name="cfg-mcp-http-oauth-scope"></a>[CFG-MCP-HTTP-OAUTH-SCOPE](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.oauth.scope` | `T-CFG-MCP-HTTP-OAUTH-SCOPE` | 待验收 | — |
| <a name="cfg-mcp-http-oauth-client-name"></a>[CFG-MCP-HTTP-OAUTH-CLIENT-NAME](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.oauth.clientName` | `T-CFG-MCP-HTTP-OAUTH-CLIENT-NAME` | 待验收 | — |
| <a name="cfg-mcp-http-oauth-client-registration"></a>[CFG-MCP-HTTP-OAUTH-CLIENT-REGISTRATION](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.oauth.clientRegistration` | `T-CFG-MCP-HTTP-OAUTH-CLIENT-REGISTRATION` | 待验收 | — |
| <a name="cfg-mcp-http-oauth-auth-server-metadata-url"></a>[CFG-MCP-HTTP-OAUTH-AUTH-SERVER-METADATA-URL](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.oauth.authServerMetadataUrl` | `T-CFG-MCP-HTTP-OAUTH-AUTH-SERVER-METADATA-URL` | 待验收 | — |
| <a name="cfg-mcp-http-auth"></a>[CFG-MCP-HTTP-AUTH](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.auth` | `T-CFG-MCP-HTTP-AUTH` | 待验收 | — |
| <a name="cfg-mcp-http-auth-provider"></a>[CFG-MCP-HTTP-AUTH-PROVIDER](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.auth.provider` | `T-CFG-MCP-HTTP-AUTH-PROVIDER` | 待验收 | — |
| <a name="cfg-mcp-http-description"></a>[CFG-MCP-HTTP-DESCRIPTION](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.description` | `T-CFG-MCP-HTTP-DESCRIPTION` | 待验收 | — |
| <a name="cfg-mcp-http-enabled"></a>[CFG-MCP-HTTP-ENABLED](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.enabled` | `T-CFG-MCP-HTTP-ENABLED` | 待验收 | — |
| <a name="cfg-mcp-http-timeout"></a>[CFG-MCP-HTTP-TIMEOUT](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.timeout` | `T-CFG-MCP-HTTP-TIMEOUT` | 待验收 | — |
| <a name="cfg-mcp-http-protocol"></a>[CFG-MCP-HTTP-PROTOCOL](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.protocol` | `T-CFG-MCP-HTTP-PROTOCOL` | 待验收 | — |
| <a name="cfg-mcp-http-exposure"></a>[CFG-MCP-HTTP-EXPOSURE](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.exposure` | `T-CFG-MCP-HTTP-EXPOSURE` | 待验收 | — |
| <a name="cfg-mcp-http-tool-exposure"></a>[CFG-MCP-HTTP-TOOL-EXPOSURE](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.toolExposure` | `T-CFG-MCP-HTTP-TOOL-EXPOSURE` | 待验收 | — |
| <a name="cfg-mcp-http-tool-exposure-key"></a>[CFG-MCP-HTTP-TOOL-EXPOSURE-KEY](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.toolExposure.{*}` | `T-CFG-MCP-HTTP-TOOL-EXPOSURE-KEY` | 待验收 | — |
| <a name="cfg-mcp-override-enabled"></a>[CFG-MCP-OVERRIDE-ENABLED](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.enabled` | `T-CFG-MCP-OVERRIDE-ENABLED` | 待验收 | — |
| <a name="cfg-mcp-override-exposure"></a>[CFG-MCP-OVERRIDE-EXPOSURE](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.exposure` | `T-CFG-MCP-OVERRIDE-EXPOSURE` | 待验收 | — |
| <a name="cfg-mcp-override-tool-exposure"></a>[CFG-MCP-OVERRIDE-TOOL-EXPOSURE](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.toolExposure` | `T-CFG-MCP-OVERRIDE-TOOL-EXPOSURE` | 待验收 | — |
| <a name="cfg-mcp-override-tool-exposure-key"></a>[CFG-MCP-OVERRIDE-TOOL-EXPOSURE-KEY](../CONFIG_MAPPING.md#mcp-fields) | `mcpServers.{*}.toolExposure.{*}` | `T-CFG-MCP-OVERRIDE-TOOL-EXPOSURE-KEY` | 待验收 | — |

#### 凭据与资源

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-r-mcp-auth"></a>[CFG-R-MCP-AUTH](../CONFIG_MAPPING.md#resource-fields) | `mcp-auth.json` | `T-CFG-R-MCP-AUTH` | 待验收 | — |

#### CLI 参数

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-l-no-mcp"></a>[CFG-L-NO-MCP](../CONFIG_MAPPING.md#cli-fields) | `--no-mcp` | `T-CFG-L-NO-MCP` | 待验收 | — |
| <a name="cfg-l-mcp-server"></a>[CFG-L-MCP-SERVER](../CONFIG_MAPPING.md#cli-fields) | mcp add/remove/login/logout 的 `<server>` | `T-CFG-L-MCP-SERVER` | 待验收 | — |
| <a name="cfg-l-mcp-stdio"></a>[CFG-L-MCP-STDIO](../CONFIG_MAPPING.md#cli-fields) | mcp add `-- <command> [args...]` | `T-CFG-L-MCP-STDIO` | 待验收 | — |
| <a name="cfg-l-mcp-local"></a>[CFG-L-MCP-LOCAL](../CONFIG_MAPPING.md#cli-fields) | mcp add/remove/login/logout `--local`、`-l` | `T-CFG-L-MCP-LOCAL` | 待验收 | — |
| <a name="cfg-l-mcp-url"></a>[CFG-L-MCP-URL](../CONFIG_MAPPING.md#cli-fields) | mcp add `--url` | `T-CFG-L-MCP-URL` | 待验收 | — |
| <a name="cfg-l-mcp-env"></a>[CFG-L-MCP-ENV](../CONFIG_MAPPING.md#cli-fields) | mcp add `--env` | `T-CFG-L-MCP-ENV` | 待验收 | — |
| <a name="cfg-l-mcp-cwd"></a>[CFG-L-MCP-CWD](../CONFIG_MAPPING.md#cli-fields) | mcp add `--cwd` | `T-CFG-L-MCP-CWD` | 待验收 | — |
| <a name="cfg-l-mcp-header"></a>[CFG-L-MCP-HEADER](../CONFIG_MAPPING.md#cli-fields) | mcp add `--header` | `T-CFG-L-MCP-HEADER` | 待验收 | — |
| <a name="cfg-l-mcp-bearer"></a>[CFG-L-MCP-BEARER](../CONFIG_MAPPING.md#cli-fields) | mcp add `--bearer-token-env-var` | `T-CFG-L-MCP-BEARER` | 待验收 | — |
| <a name="cfg-l-mcp-client-id"></a>[CFG-L-MCP-CLIENT-ID](../CONFIG_MAPPING.md#cli-fields) | mcp add `--oauth-client-id` | `T-CFG-L-MCP-CLIENT-ID` | 待验收 | — |
| <a name="cfg-l-mcp-client-secret"></a>[CFG-L-MCP-CLIENT-SECRET](../CONFIG_MAPPING.md#cli-fields) | mcp add `--oauth-client-secret` | `T-CFG-L-MCP-CLIENT-SECRET` | 待验收 | — |
| <a name="cfg-l-mcp-callback-port"></a>[CFG-L-MCP-CALLBACK-PORT](../CONFIG_MAPPING.md#cli-fields) | mcp add `--oauth-callback-port` | `T-CFG-L-MCP-CALLBACK-PORT` | 待验收 | — |
| <a name="cfg-l-mcp-client-name"></a>[CFG-L-MCP-CLIENT-NAME](../CONFIG_MAPPING.md#cli-fields) | mcp add `--oauth-client-name` | `T-CFG-L-MCP-CLIENT-NAME` | 待验收 | — |
| <a name="cfg-l-mcp-registration"></a>[CFG-L-MCP-REGISTRATION](../CONFIG_MAPPING.md#cli-fields) | mcp add `--oauth-client-registration` | `T-CFG-L-MCP-REGISTRATION` | 待验收 | — |
| <a name="cfg-l-mcp-exposure"></a>[CFG-L-MCP-EXPOSURE](../CONFIG_MAPPING.md#cli-fields) | mcp add `--exposure` | `T-CFG-L-MCP-EXPOSURE` | 待验收 | — |
| <a name="cfg-l-mcp-description"></a>[CFG-L-MCP-DESCRIPTION](../CONFIG_MAPPING.md#cli-fields) | mcp add `--description` | `T-CFG-L-MCP-DESCRIPTION` | 待验收 | — |
| <a name="cfg-l-mcp-json"></a>[CFG-L-MCP-JSON](../CONFIG_MAPPING.md#cli-fields) | mcp list `--json` | `T-CFG-L-MCP-JSON` | 待验收 | — |
| <a name="cfg-l-mcp-timeout"></a>[CFG-L-MCP-TIMEOUT](../CONFIG_MAPPING.md#cli-fields) | mcp login `--timeout` | `T-CFG-L-MCP-TIMEOUT` | 待验收 | — |

<a name="config-m2-10"></a>

### [M2-10](../tasks/M2.md#m2-10)

#### settings.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-s-codemode"></a>[CFG-S-CODEMODE](../CONFIG_MAPPING.md#settings-fields) | `codemode` | `T-CFG-S-CODEMODE` | 待验收 | — |
| <a name="cfg-s-codemode-mode"></a>[CFG-S-CODEMODE-MODE](../CONFIG_MAPPING.md#settings-fields) | `codemode.mode` | `T-CFG-S-CODEMODE-MODE` | 待验收 | — |
| <a name="cfg-s-codemode-inline-budget"></a>[CFG-S-CODEMODE-INLINE-BUDGET](../CONFIG_MAPPING.md#settings-fields) | `codemode.inlineBudget` | `T-CFG-S-CODEMODE-INLINE-BUDGET` | 待验收 | — |

#### 运行期配置

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-rt-code-output"></a>[CFG-RT-CODE-OUTPUT](../CONFIG_MAPPING.md#runtime-fields) | Codemode `@options.max_output_tokens` | `T-CFG-RT-CODE-OUTPUT` | 待验收 | — |
| <a name="cfg-rt-code-timeout"></a>[CFG-RT-CODE-TIMEOUT](../CONFIG_MAPPING.md#runtime-fields) | Codemode `@options.timeout_ms` | `T-CFG-RT-CODE-TIMEOUT` | 待验收 | — |

#### 环境变量

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="t-cfg-env-pi_codemode_max_workers"></a>[T-CFG-ENV-PI_CODEMODE_MAX_WORKERS](../CONFIG_MAPPING.md#env-fields) | `PI_CODEMODE_MAX_WORKERS` | `T-CFG-ENV-PI_CODEMODE_MAX_WORKERS` | 待验收 | — |

<a name="config-m2-11"></a>

### [M2-11](../tasks/M2.md#m2-11)

#### CLI 参数

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-l-message"></a>[CFG-L-MESSAGE](../CONFIG_MAPPING.md#cli-fields) | 位置参数 `messages...` | `T-CFG-L-MESSAGE` | 待验收 | — |
| <a name="cfg-l-attach"></a>[CFG-L-ATTACH](../CONFIG_MAPPING.md#cli-fields) | `@files...` | `T-CFG-L-ATTACH` | 待验收 | — |
| <a name="cfg-l-stdin"></a>[CFG-L-STDIN](../CONFIG_MAPPING.md#cli-fields) | 管道 stdin | `T-CFG-L-STDIN` | 待验收 | — |
| <a name="cfg-l-end"></a>[CFG-L-END](../CONFIG_MAPPING.md#cli-fields) | `--` | `T-CFG-L-END` | 待验收 | — |
| <a name="cfg-l-print"></a>[CFG-L-PRINT](../CONFIG_MAPPING.md#cli-fields) | `--print`、`-p` | `T-CFG-L-PRINT` | 待验收 | — |
| <a name="cfg-l-mode"></a>[CFG-L-MODE](../CONFIG_MAPPING.md#cli-fields) | `--mode` | `T-CFG-L-MODE` | 待验收 | — |
| <a name="cfg-l-agent-dir"></a>[CFG-L-AGENT-DIR](../CONFIG_MAPPING.md#cli-fields) | `--agent-dir` | `T-CFG-L-AGENT-DIR` | 待验收 | — |
| <a name="cfg-l-offline"></a>[CFG-L-OFFLINE](../CONFIG_MAPPING.md#cli-fields) | `--offline` | `T-CFG-L-OFFLINE` | 待验收 | — |
| <a name="cfg-l-help"></a>[CFG-L-HELP](../CONFIG_MAPPING.md#cli-fields) | `--help`、`-h`、子命令帮助 | `T-CFG-L-HELP` | 待验收 | — |

#### 环境变量

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="t-cfg-env-pi_offline"></a>[T-CFG-ENV-PI_OFFLINE](../CONFIG_MAPPING.md#env-fields) | `PI_OFFLINE` | `T-CFG-ENV-PI_OFFLINE` | 待验收 | — |
| <a name="t-cfg-env-ai_agent"></a>[T-CFG-ENV-AI_AGENT](../CONFIG_MAPPING.md#env-fields) | `AI_AGENT` | `T-CFG-ENV-AI_AGENT` | 待验收 | — |
| <a name="t-cfg-env-pi_coding_agent"></a>[T-CFG-ENV-PI_CODING_AGENT](../CONFIG_MAPPING.md#env-fields) | `PI_CODING_AGENT` | `T-CFG-ENV-PI_CODING_AGENT` | 待验收 | — |

#### Provider 环境凭据

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="t-cfg-env-custom"></a>[T-CFG-ENV-CUSTOM](../CONFIG_MAPPING.md#provider-env) | 高级环境任意键、保留键及注入范围 | `T-CFG-ENV-CUSTOM` | 待验收 | — |

<a name="config-m2-12"></a>

### [M2-12](../tasks/M2.md#m2-12)

#### settings.json

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-s-session-share-destination"></a>[CFG-S-SESSION-SHARE-DESTINATION](../CONFIG_MAPPING.md#settings-fields) | `sessionShareDestination` | `T-CFG-S-SESSION-SHARE-DESTINATION` | 待验收 | — |
| <a name="cfg-s-enable-analytics"></a>[CFG-S-ENABLE-ANALYTICS](../CONFIG_MAPPING.md#settings-fields) | `enableAnalytics` | `T-CFG-S-ENABLE-ANALYTICS` | 待验收 | — |
| <a name="cfg-s-tracking-id"></a>[CFG-S-TRACKING-ID](../CONFIG_MAPPING.md#settings-fields) | `trackingId` | `T-CFG-S-TRACKING-ID` | 待验收 | — |
| <a name="cfg-s-device-id"></a>[CFG-S-DEVICE-ID](../CONFIG_MAPPING.md#settings-fields) | `deviceId` | `T-CFG-S-DEVICE-ID` | 待验收 | — |
| <a name="cfg-s-warnings"></a>[CFG-S-WARNINGS](../CONFIG_MAPPING.md#settings-fields) | `warnings` | `T-CFG-S-WARNINGS` | 待验收 | — |
| <a name="cfg-s-warnings-anthropic-extra-usage"></a>[CFG-S-WARNINGS-ANTHROPIC-EXTRA-USAGE](../CONFIG_MAPPING.md#settings-fields) | `warnings.anthropicExtraUsage` | `T-CFG-S-WARNINGS-ANTHROPIC-EXTRA-USAGE` | 待验收 | — |

#### 凭据与资源

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-r-auth-env"></a>[CFG-R-AUTH-ENV](../CONFIG_MAPPING.md#resource-fields) | `{provider}.env` 与 `.{*}` | `T-CFG-R-AUTH-ENV` | 待验收 | — |
| <a name="cfg-r-auth-access"></a>[CFG-R-AUTH-ACCESS](../CONFIG_MAPPING.md#resource-fields) | OAuth `access` | `T-CFG-R-AUTH-ACCESS` | 待验收 | — |
| <a name="cfg-r-auth-refresh"></a>[CFG-R-AUTH-REFRESH](../CONFIG_MAPPING.md#resource-fields) | OAuth `refresh` | `T-CFG-R-AUTH-REFRESH` | 待验收 | — |
| <a name="cfg-r-auth-expires"></a>[CFG-R-AUTH-EXPIRES](../CONFIG_MAPPING.md#resource-fields) | OAuth `expires` | `T-CFG-R-AUTH-EXPIRES` | 待验收 | — |
| <a name="cfg-r-auth-extra"></a>[CFG-R-AUTH-EXTRA](../CONFIG_MAPPING.md#resource-fields) | OAuth `{*}` 服务商附带元数据 | `T-CFG-R-AUTH-EXTRA` | 待验收 | — |

#### CLI 参数

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="cfg-l-approve"></a>[CFG-L-APPROVE](../CONFIG_MAPPING.md#cli-fields) | `--approve`、`-a` | `T-CFG-L-APPROVE` | 待验收 | — |
| <a name="cfg-l-no-approve"></a>[CFG-L-NO-APPROVE](../CONFIG_MAPPING.md#cli-fields) | `--no-approve`、`-na` | `T-CFG-L-NO-APPROVE` | 待验收 | — |
| <a name="cfg-l-auth-credentials"></a>[CFG-L-AUTH-CREDENTIALS](../CONFIG_MAPPING.md#cli-fields) | auth check `--credentials` | `T-CFG-L-AUTH-CREDENTIALS` | 待验收 | — |
| <a name="cfg-l-auth-expiry"></a>[CFG-L-AUTH-EXPIRY](../CONFIG_MAPPING.md#cli-fields) | auth print-bearer-token `--min-expiry` | `T-CFG-L-AUTH-EXPIRY` | 待验收 | — |

#### 环境变量

| 配置 ID 或环境变量用例 | 字段/入口 | 测试 ID | 状态 | 证据 |
| --- | --- | --- | --- | --- |
| <a name="t-cfg-env-pi_share_viewer_url"></a>[T-CFG-ENV-PI_SHARE_VIEWER_URL](../CONFIG_MAPPING.md#env-fields) | `PI_SHARE_VIEWER_URL` | `T-CFG-ENV-PI_SHARE_VIEWER_URL` | 待验收 | — |
| <a name="t-cfg-env-pi_radius_gateway"></a>[T-CFG-ENV-PI_RADIUS_GATEWAY](../CONFIG_MAPPING.md#env-fields) | `PI_RADIUS_GATEWAY` | `T-CFG-ENV-PI_RADIUS_GATEWAY` | 待验收 | — |
| <a name="t-cfg-env-pi_oauth_callback_host"></a>[T-CFG-ENV-PI_OAUTH_CALLBACK_HOST](../CONFIG_MAPPING.md#env-fields) | `PI_OAUTH_CALLBACK_HOST` | `T-CFG-ENV-PI_OAUTH_CALLBACK_HOST` | 待验收 | — |
