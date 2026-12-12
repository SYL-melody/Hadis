// Frozen, synthetic settings index. Keys and trace IDs only, no profiles or secrets.
const catalog = [
["settings", "$schema", "string", null, "CFG-0001", "只读"],
["settings", "lastChangelogVersion", "string", null, "CFG-0002", "只读"],
["settings", "extensionChangelogVersions", "object", null, "CFG-0003", "只读"],
["settings", "extensionChangelogVersions.*", "string", null, "CFG-0004", "只读"],
["settings", "defaultProvider", "string", null, "CFG-0005", "字段编辑／高级定位"],
["settings", "defaultModel", "string", null, "CFG-0006", "字段编辑／高级定位"],
["settings", "defaultThinkingLevel", "enum", ["off", "minimal", "low", "medium", "high", "xhigh", "max"], "CFG-0007", "单选"],
["settings", "modelThinkingLevels", "object", null, "CFG-0008", "分组或动态行"],
["settings", "modelThinkingLevels.*", "enum", ["off", "minimal", "low", "medium", "high", "xhigh", "max"], "CFG-0009", "单选"],
["settings", "transport", "union", null, "CFG-0010", "分支选择"],
["settings", "sessionShareDestination", "union", null, "CFG-0015", "分支选择"],
["settings", "steeringMode", "union", null, "CFG-0019", "分支选择"],
["settings", "followUpMode", "union", null, "CFG-0022", "分支选择"],
["settings", "theme", "string", null, "CFG-0025", "字段编辑／高级定位"],
["settings", "compaction", "object", null, "CFG-0026", "分组或动态行"],
["settings", "compaction.enabled", "boolean", null, "CFG-0027", "开关"],
["settings", "compaction.reserveTokens", "integer", null, "CFG-0028", "受控详情／脱敏引用"],
["settings", "compaction.keepRecentTokens", "integer", null, "CFG-0029", "受控详情／脱敏引用"],
["settings", "compaction.modelOverrides", "object", null, "CFG-0030", "分组或动态行"],
["settings", "compaction.modelOverrides.*", "object", null, "CFG-0031", "分组或动态行"],
["settings", "compaction.modelOverrides.*.reserveTokens", "integer", null, "CFG-0032", "受控详情／脱敏引用"],
["settings", "compaction.modelOverrides.*.keepRecentTokens", "integer", null, "CFG-0033", "受控详情／脱敏引用"],
["settings", "branchSummary", "object", null, "CFG-0034", "分组或动态行"],
["settings", "branchSummary.reserveTokens", "number", null, "CFG-0035", "受控详情／脱敏引用"],
["settings", "branchSummary.skipPrompt", "boolean", null, "CFG-0036", "开关"],
["settings", "retry", "object", null, "CFG-0037", "分组或动态行"],
["settings", "retry.enabled", "boolean", null, "CFG-0038", "开关"],
["settings", "retry.maxRetries", "number", null, "CFG-0039", "数值"],
["settings", "retry.baseDelayMs", "number", null, "CFG-0040", "数值"],
["settings", "retry.maxAgentDelayMs", "number", null, "CFG-0041", "数值"],
["settings", "retry.provider", "object", null, "CFG-0042", "分组或动态行"],
["settings", "retry.provider.timeoutMs", "number", null, "CFG-0043", "数值"],
["settings", "retry.provider.maxRetries", "number", null, "CFG-0044", "数值"],
["settings", "retry.provider.maxRetryDelayMs", "number", null, "CFG-0045", "数值"],
["settings", "retry.maxDelayMs", "number", null, "CFG-0046", "数值"],
["settings", "hideThinkingBlock", "boolean", null, "CFG-0047", "开关"],
["settings", "externalEditor", "string", null, "CFG-0048", "字段编辑／高级定位"],
["settings", "shellPath", "string", null, "CFG-0049", "字段编辑／高级定位"],
["settings", "quietStartup", "union", null, "CFG-0050", "分支选择"],
["settings", "defaultProjectTrust", "union", null, "CFG-0053", "分支选择"],
["settings", "shellCommandPrefix", "string", null, "CFG-0057", "受控详情／脱敏引用"],
["settings", "npmCommand", "array", null, "CFG-0058", "受控详情／脱敏引用"],
["settings", "npmCommand[]", "string", null, "CFG-0059", "受控详情／脱敏引用"],
["settings", "selfUpdateCommand", "array", null, "CFG-0060", "受控详情／脱敏引用"],
["settings", "selfUpdateCommand[]", "string", null, "CFG-0061", "受控详情／脱敏引用"],
["settings", "collapseChangelog", "boolean", null, "CFG-0062", "开关"],
["settings", "enableAnalytics", "boolean", null, "CFG-0063", "开关"],
["settings", "trackingId", "string", null, "CFG-0064", "受控详情／脱敏引用"],
["settings", "packages", "array", null, "CFG-0065", "列表"],
["settings", "packages[]", "union", null, "CFG-0066", "分支选择"],
["settings", "packages[].source", "string", null, "CFG-0069", "字段编辑／高级定位"],
["settings", "packages[].autoload", "boolean", null, "CFG-0070", "开关"],
["settings", "packages[].extensions", "array", null, "CFG-0071", "列表"],
["settings", "packages[].extensions[]", "string", null, "CFG-0072", "字段编辑／高级定位"],
["settings", "packages[].skills", "array", null, "CFG-0073", "列表"],
["settings", "packages[].skills[]", "string", null, "CFG-0074", "字段编辑／高级定位"],
["settings", "packages[].prompts", "array", null, "CFG-0075", "列表"],
["settings", "packages[].prompts[]", "string", null, "CFG-0076", "字段编辑／高级定位"],
["settings", "packages[].themes", "array", null, "CFG-0077", "列表"],
["settings", "packages[].themes[]", "string", null, "CFG-0078", "字段编辑／高级定位"],
["settings", "extensions", "array", null, "CFG-0079", "列表"],
["settings", "extensions[]", "string", null, "CFG-0080", "字段编辑／高级定位"],
["settings", "deviceId", "string", null, "CFG-0081", "受控详情／脱敏引用"],
["settings", "skills", "union", null, "CFG-0082", "分支选择"],
["settings", "skills[]", "string", null, "CFG-0084", "字段编辑／高级定位"],
["settings", "skills.enableSkillCommands", "boolean", null, "CFG-0086", "受控详情／脱敏引用"],
["settings", "skills.customDirectories", "array", null, "CFG-0087", "列表"],
["settings", "skills.customDirectories[]", "string", null, "CFG-0088", "字段编辑／高级定位"],
["settings", "prompts", "array", null, "CFG-0089", "列表"],
["settings", "prompts[]", "string", null, "CFG-0090", "字段编辑／高级定位"],
["settings", "themes", "array", null, "CFG-0091", "列表"],
["settings", "themes[]", "string", null, "CFG-0092", "字段编辑／高级定位"],
["settings", "enableSkillCommands", "boolean", null, "CFG-0093", "受控详情／脱敏引用"],
["settings", "terminal", "object", null, "CFG-0094", "分组或动态行"],
["settings", "terminal.showImages", "boolean", null, "CFG-0095", "开关"],
["settings", "terminal.imageWidthCells", "number", null, "CFG-0096", "数值"],
["settings", "terminal.clearOnShrink", "boolean", null, "CFG-0097", "开关"],
["settings", "terminal.showTerminalProgress", "boolean", null, "CFG-0098", "开关"],
["settings", "terminal.hyperlinks", "union", null, "CFG-0099", "分支选择"],
["settings", "terminal.images", "union", null, "CFG-0102", "分支选择"],
["settings", "terminal.trueColor", "union", null, "CFG-0107", "分支选择"],
["settings", "images", "object", null, "CFG-0110", "分组或动态行"],
["settings", "images.autoResize", "boolean", null, "CFG-0111", "开关"],
["settings", "images.blockImages", "boolean", null, "CFG-0112", "开关"],
["settings", "enabledModels", "array", null, "CFG-0113", "列表"],
["settings", "enabledModels[]", "string", null, "CFG-0114", "字段编辑／高级定位"],
["settings", "defaultTools", "array", null, "CFG-0115", "列表"],
["settings", "defaultTools[]", "string", null, "CFG-0116", "字段编辑／高级定位"],
["settings", "doubleEscapeAction", "union", null, "CFG-0117", "分支选择"],
["settings", "treeFilterMode", "union", null, "CFG-0121", "分支选择"],
["settings", "thinkingBudgets", "object", null, "CFG-0127", "分组或动态行"],
["settings", "thinkingBudgets.minimal", "number", null, "CFG-0128", "数值"],
["settings", "thinkingBudgets.low", "number", null, "CFG-0129", "数值"],
["settings", "thinkingBudgets.medium", "number", null, "CFG-0130", "数值"],
["settings", "thinkingBudgets.high", "number", null, "CFG-0131", "数值"],
["settings", "editorPaddingX", "number", null, "CFG-0132", "数值"],
["settings", "outputPad", "union", null, "CFG-0133", "分支选择"],
["settings", "autocompleteMaxVisible", "number", null, "CFG-0136", "数值"],
["settings", "showHardwareCursor", "boolean", null, "CFG-0137", "开关"],
["settings", "markdown", "object", null, "CFG-0138", "分组或动态行"],
["settings", "markdown.codeBlockIndent", "string", null, "CFG-0139", "字段编辑／高级定位"],
["settings", "markdown.mermaid", "union", null, "CFG-0140", "分支选择"],
["settings", "warnings", "object", null, "CFG-0144", "分组或动态行"],
["settings", "warnings.anthropicExtraUsage", "boolean", null, "CFG-0145", "开关"],
["settings", "notices", "object", null, "CFG-0146", "分组或动态行"],
["settings", "notices.cacheMisses", "boolean", null, "CFG-0147", "开关"],
["settings", "notices.cacheWarming", "boolean", null, "CFG-0148", "开关"],
["settings", "notices.compactionCosts", "boolean", null, "CFG-0149", "开关"],
["settings", "notices.reasoningDrops", "boolean", null, "CFG-0150", "开关"],
["settings", "codemode", "object", null, "CFG-0151", "分组或动态行"],
["settings", "codemode.mode", "union", null, "CFG-0152", "分支选择"],
["settings", "codemode.inlineBudget", "number", null, "CFG-0155", "数值"],
["settings", "sessionDir", "string", null, "CFG-0156", "字段编辑／高级定位"],
["settings", "httpProxy", "string", null, "CFG-0157", "受控详情／脱敏引用"],
["settings", "httpIdleTimeoutMs", "union", null, "CFG-0158", "分支选择"],
["settings", "cacheWarming", "union", null, "CFG-0161", "分支选择"],
["settings", "websocketConnectTimeoutMs", "union", null, "CFG-0165", "分支选择"],
["settings", "tuiMode", "union", null, "CFG-0168", "分支选择"],
["settings", "fullscreenExitOutput", "union", null, "CFG-0171", "分支选择"],
["settings", "fullscreenScrollbar", "union", null, "CFG-0174", "分支选择"],
["settings", "fullscreenCopyOnSelect", "boolean", null, "CFG-0178", "开关"],
["settings", "fullscreenWheelScrollLines", "union", null, "CFG-0179", "分支选择"],
["settings", "queueMode", "union", null, "CFG-0182", "分支选择"],
["settings", "websockets", "boolean", null, "CFG-0185", "开关"],
["settings", "showCacheMissNotices", "boolean", null, "CFG-0186", "开关"],
["settings", "*", "value", null, "CFG-0187", "字段编辑／高级定位"],
["mcp", "$schema", "string", null, "CFG-0188", "只读"],
["mcp", "mcpServers", "object", null, "CFG-0189", "分组或动态行"],
["mcp", "mcpServers.*", "union", null, "CFG-0190", "分支选择"],
["mcp", "mcpServers.*.type", "const", null, "CFG-0192", "字段编辑／高级定位"],
["mcp", "mcpServers.*.command", "string", null, "CFG-0193", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.args", "array", null, "CFG-0194", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.args[]", "string", null, "CFG-0195", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.env", "object", null, "CFG-0196", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.env.*", "string", null, "CFG-0197", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.cwd", "string", null, "CFG-0198", "字段编辑／高级定位"],
["mcp", "mcpServers.*.description", "string", null, "CFG-0199", "字段编辑／高级定位"],
["mcp", "mcpServers.*.enabled", "boolean", null, "CFG-0200", "开关"],
["mcp", "mcpServers.*.timeout", "number", null, "CFG-0201", "数值"],
["mcp", "mcpServers.*.protocol", "union", null, "CFG-0202", "分支选择"],
["mcp", "mcpServers.*.exposure", "union", null, "CFG-0205", "分支选择"],
["mcp", "mcpServers.*.toolExposure", "object", null, "CFG-0211", "分组或动态行"],
["mcp", "mcpServers.*.toolExposure.*", "union", null, "CFG-0212", "分支选择"],
["mcp", "mcpServers.*.url", "string", null, "CFG-0222", "字段编辑／高级定位"],
["mcp", "mcpServers.*.headers", "object", null, "CFG-0223", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.headers.*", "string", null, "CFG-0224", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.oauth", "object", null, "CFG-0225", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.oauth.clientId", "string", null, "CFG-0226", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.oauth.clientSecret", "string", null, "CFG-0227", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.oauth.callbackPort", "integer", null, "CFG-0228", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.oauth.callbackUrl", "string", null, "CFG-0229", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.oauth.scope", "string", null, "CFG-0230", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.oauth.clientName", "string", null, "CFG-0231", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.oauth.clientRegistration", "union", null, "CFG-0232", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.oauth.authServerMetadataUrl", "string", null, "CFG-0236", "受控详情／脱敏引用"],
["mcp", "mcpServers.*.auth", "object", null, "CFG-0237", "分组或动态行"],
["mcp", "mcpServers.*.auth.provider", "string", null, "CFG-0238", "受控详情／脱敏引用"],
["mcp", "autoEnableCodemode", "boolean", null, "CFG-0273", "开关"],
["models", "$schema", "string", null, "CFG-0274", "只读"],
["models", "providers", "object", null, "CFG-0275", "分组或动态行"],
["models", "providers.*", "object", null, "CFG-0276", "分组或动态行"],
["models", "providers.*.name", "string", null, "CFG-0277", "字段编辑／高级定位"],
["models", "providers.*.baseUrl", "string", null, "CFG-0278", "字段编辑／高级定位"],
["models", "providers.*.apiKey", "string", null, "CFG-0279", "受控详情／脱敏引用"],
["models", "providers.*.api", "string", null, "CFG-0280", "字段编辑／高级定位"],
["models", "providers.*.oauth", "string", null, "CFG-0281", "受控详情／脱敏引用"],
["models", "providers.*.headers", "object", null, "CFG-0282", "受控详情／脱敏引用"],
["models", "providers.*.headers.*", "string", null, "CFG-0283", "受控详情／脱敏引用"],
["models", "providers.*.compat", "object", null, "CFG-0284", "分组或动态行"],
["models", "providers.*.compat.supportsStore", "boolean", null, "CFG-0285", "开关"],
["models", "providers.*.compat.supportsDeveloperRole", "boolean", null, "CFG-0286", "开关"],
["models", "providers.*.compat.supportsReasoningEffort", "boolean", null, "CFG-0287", "开关"],
["models", "providers.*.compat.supportsUsageInStreaming", "boolean", null, "CFG-0288", "开关"],
["models", "providers.*.compat.supportsFinishReason", "boolean", null, "CFG-0289", "开关"],
["models", "providers.*.compat.maxTokensField", "union", null, "CFG-0290", "受控详情／脱敏引用"],
["models", "providers.*.compat.requiresToolResultName", "boolean", null, "CFG-0293", "开关"],
["models", "providers.*.compat.requiresAssistantAfterToolResult", "boolean", null, "CFG-0294", "开关"],
["models", "providers.*.compat.requiresNonNullAssistantContent", "boolean", null, "CFG-0295", "开关"],
["models", "providers.*.compat.requiresToolsWithToolHistory", "boolean", null, "CFG-0296", "开关"],
["models", "providers.*.compat.requiresThinkingAsText", "boolean", null, "CFG-0297", "开关"],
["models", "providers.*.compat.requiresReasoningContentOnAssistantMessages", "boolean", null, "CFG-0298", "开关"],
["models", "providers.*.compat.thinkingFormat", "union", null, "CFG-0299", "分支选择"],
["models", "providers.*.compat.chatTemplateKwargs", "object", null, "CFG-0311", "受控详情／脱敏引用"],
["models", "providers.*.compat.chatTemplateKwargs.*", "union", null, "CFG-0312", "受控详情／脱敏引用"],
["models", "providers.*.compat.chatTemplateKwargs.*.$var", "union", null, "CFG-0318", "受控详情／脱敏引用"],
["models", "providers.*.compat.chatTemplateKwargs.*.omitWhenOff", "boolean", null, "CFG-0322", "受控详情／脱敏引用"],
["models", "providers.*.compat.chatTemplateArgs", "object", null, "CFG-0323", "受控详情／脱敏引用"],
["models", "providers.*.compat.chatTemplateArgs.*", "union", null, "CFG-0324", "受控详情／脱敏引用"],
["models", "providers.*.compat.chatTemplateArgs.*.$var", "union", null, "CFG-0330", "受控详情／脱敏引用"],
["models", "providers.*.compat.chatTemplateArgs.*.omitWhenOff", "boolean", null, "CFG-0334", "受控详情／脱敏引用"],
["models", "providers.*.compat.openRouterRouting", "object", null, "CFG-0335", "分组或动态行"],
["models", "providers.*.compat.openRouterRouting.allow_fallbacks", "boolean", null, "CFG-0336", "开关"],
["models", "providers.*.compat.openRouterRouting.require_parameters", "boolean", null, "CFG-0337", "开关"],
["models", "providers.*.compat.openRouterRouting.data_collection", "union", null, "CFG-0338", "分支选择"],
["models", "providers.*.compat.openRouterRouting.zdr", "boolean", null, "CFG-0341", "开关"],
["models", "providers.*.compat.openRouterRouting.enforce_distillable_text", "boolean", null, "CFG-0342", "开关"],
["models", "providers.*.compat.openRouterRouting.order", "array", null, "CFG-0343", "列表"],
["models", "providers.*.compat.openRouterRouting.order[]", "string", null, "CFG-0344", "字段编辑／高级定位"],
["models", "providers.*.compat.openRouterRouting.only", "array", null, "CFG-0345", "列表"],
["models", "providers.*.compat.openRouterRouting.only[]", "string", null, "CFG-0346", "字段编辑／高级定位"],
["models", "providers.*.compat.openRouterRouting.ignore", "array", null, "CFG-0347", "列表"],
["models", "providers.*.compat.openRouterRouting.ignore[]", "string", null, "CFG-0348", "字段编辑／高级定位"],
["models", "providers.*.compat.openRouterRouting.quantizations", "array", null, "CFG-0349", "列表"],
["models", "providers.*.compat.openRouterRouting.quantizations[]", "string", null, "CFG-0350", "字段编辑／高级定位"],
["models", "providers.*.compat.openRouterRouting.sort", "union", null, "CFG-0351", "分支选择"],
["models", "providers.*.compat.openRouterRouting.sort.by", "string", null, "CFG-0354", "字段编辑／高级定位"],
["models", "providers.*.compat.openRouterRouting.sort.partition", "union", null, "CFG-0355", "分支选择"],
["models", "providers.*.compat.openRouterRouting.max_price", "object", null, "CFG-0358", "分组或动态行"],
["models", "providers.*.compat.openRouterRouting.max_price.prompt", "union", null, "CFG-0359", "分支选择"],
["models", "providers.*.compat.openRouterRouting.max_price.completion", "union", null, "CFG-0362", "分支选择"],
["models", "providers.*.compat.openRouterRouting.max_price.image", "union", null, "CFG-0365", "分支选择"],
["models", "providers.*.compat.openRouterRouting.max_price.audio", "union", null, "CFG-0368", "分支选择"],
["models", "providers.*.compat.openRouterRouting.max_price.request", "union", null, "CFG-0371", "分支选择"],
["models", "providers.*.compat.openRouterRouting.preferred_min_throughput", "union", null, "CFG-0374", "分支选择"],
["models", "providers.*.compat.openRouterRouting.preferred_min_throughput.p50", "number", null, "CFG-0377", "数值"],
["models", "providers.*.compat.openRouterRouting.preferred_min_throughput.p75", "number", null, "CFG-0378", "数值"],
["models", "providers.*.compat.openRouterRouting.preferred_min_throughput.p90", "number", null, "CFG-0379", "数值"],
["models", "providers.*.compat.openRouterRouting.preferred_min_throughput.p99", "number", null, "CFG-0380", "数值"],
["models", "providers.*.compat.openRouterRouting.preferred_max_latency", "union", null, "CFG-0381", "分支选择"],
["models", "providers.*.compat.openRouterRouting.preferred_max_latency.p50", "number", null, "CFG-0384", "数值"],
["models", "providers.*.compat.openRouterRouting.preferred_max_latency.p75", "number", null, "CFG-0385", "数值"],
["models", "providers.*.compat.openRouterRouting.preferred_max_latency.p90", "number", null, "CFG-0386", "数值"],
["models", "providers.*.compat.openRouterRouting.preferred_max_latency.p99", "number", null, "CFG-0387", "数值"],
["models", "providers.*.compat.vercelGatewayRouting", "object", null, "CFG-0388", "分组或动态行"],
["models", "providers.*.compat.vercelGatewayRouting.only", "array", null, "CFG-0389", "列表"],
["models", "providers.*.compat.vercelGatewayRouting.only[]", "string", null, "CFG-0390", "字段编辑／高级定位"],
["models", "providers.*.compat.vercelGatewayRouting.order", "array", null, "CFG-0391", "列表"],
["models", "providers.*.compat.vercelGatewayRouting.order[]", "string", null, "CFG-0392", "字段编辑／高级定位"],
["models", "providers.*.compat.zaiToolStream", "boolean", null, "CFG-0393", "开关"],
["models", "providers.*.compat.thinkingTokenBudgetField", "union", null, "CFG-0394", "受控详情／脱敏引用"],
["models", "providers.*.compat.supportsThinkingTokenBudget", "boolean", null, "CFG-0398", "受控详情／脱敏引用"],
["models", "providers.*.compat.supportsOpenAIGrammarTools", "boolean", null, "CFG-0399", "开关"],
["models", "providers.*.compat.supportsMidConvoSystemMessages", "boolean", null, "CFG-0400", "开关"],
["models", "providers.*.compat.supportsMidConvoToolAdditions", "boolean", null, "CFG-0401", "开关"],
["models", "providers.*.compat.supportsStrictMode", "boolean", null, "CFG-0402", "开关"],
["models", "providers.*.compat.cacheControlFormat", "string", null, "CFG-0403", "字段编辑／高级定位"],
["models", "providers.*.compat.sendSessionAffinityHeaders", "boolean", null, "CFG-0404", "受控详情／脱敏引用"],
["models", "providers.*.compat.sessionAffinityFormat", "union", null, "CFG-0405", "分支选择"],
["models", "providers.*.compat.promptCacheKeyMode", "union", null, "CFG-0409", "分支选择"],
["models", "providers.*.compat.supportsLongCacheRetention", "boolean", null, "CFG-0413", "开关"],
["models", "providers.*.compat.vllmPriority", "number", null, "CFG-0414", "数值"],
["models", "providers.*.compat.supportsAdditionalTools", "boolean", null, "CFG-0415", "开关"],
["models", "providers.*.compat.supportsToolSearch", "boolean", null, "CFG-0416", "开关"],
["models", "providers.*.compat.supportsExplicitPromptCacheMode", "boolean", null, "CFG-0417", "开关"],
["models", "providers.*.compat.supportsMidConvoEffort", "boolean", null, "CFG-0418", "开关"],
["models", "providers.*.compat.supportsMaxOutputTokens", "boolean", null, "CFG-0419", "受控详情／脱敏引用"],
["models", "providers.*.compat.supportsEagerToolInputStreaming", "boolean", null, "CFG-0420", "开关"],
["models", "providers.*.compat.supportsCacheControlOnTools", "boolean", null, "CFG-0421", "开关"],
["models", "providers.*.compat.supportsTemperature", "boolean", null, "CFG-0422", "开关"],
["models", "providers.*.compat.forceAdaptiveThinking", "boolean", null, "CFG-0423", "开关"],
["models", "providers.*.compat.allowEmptySignature", "boolean", null, "CFG-0424", "开关"],
["models", "providers.*.compat.supportsStrictTools", "boolean", null, "CFG-0425", "开关"],
["models", "providers.*.compat.supportsMidConvoToolChanges", "boolean", null, "CFG-0426", "开关"],
["models", "providers.*.compat.supportsMessageThreads", "boolean", null, "CFG-0427", "开关"],
["models", "providers.*.compat.allowedFallbackModels", "array", null, "CFG-0428", "列表"],
["models", "providers.*.compat.allowedFallbackModels[]", "object", null, "CFG-0429", "分组或动态行"],
["models", "providers.*.compat.allowedFallbackModels[].provider", "string", null, "CFG-0430", "字段编辑／高级定位"],
["models", "providers.*.compat.allowedFallbackModels[].model", "string", null, "CFG-0431", "字段编辑／高级定位"],
["models", "providers.*.compat.allowedFallbackModels[].cost", "object", null, "CFG-0432", "分组或动态行"],
["models", "providers.*.compat.allowedFallbackModels[].cost.input", "number", null, "CFG-0433", "数值"],
["models", "providers.*.compat.allowedFallbackModels[].cost.output", "number", null, "CFG-0434", "数值"],
["models", "providers.*.compat.allowedFallbackModels[].cost.cacheRead", "number", null, "CFG-0435", "数值"],
["models", "providers.*.compat.allowedFallbackModels[].cost.cacheWrite", "number", null, "CFG-0436", "数值"],
["models", "providers.*.compat.allowedFallbackModels[].cost.imageOutput", "number", null, "CFG-0437", "数值"],
["models", "providers.*.compat.allowedFallbackModels[].cost.tiers", "array", null, "CFG-0438", "列表"],
["models", "providers.*.compat.allowedFallbackModels[].cost.tiers[]", "object", null, "CFG-0439", "分组或动态行"],
["models", "providers.*.compat.allowedFallbackModels[].cost.tiers[].inputTokensAbove", "number", null, "CFG-0440", "受控详情／脱敏引用"],
["models", "providers.*.compat.allowedFallbackModels[].cost.tiers[].input", "number", null, "CFG-0441", "数值"],
["models", "providers.*.compat.allowedFallbackModels[].cost.tiers[].output", "number", null, "CFG-0442", "数值"],
["models", "providers.*.compat.allowedFallbackModels[].cost.tiers[].cacheRead", "number", null, "CFG-0443", "数值"],
["models", "providers.*.compat.allowedFallbackModels[].cost.tiers[].cacheWrite", "number", null, "CFG-0444", "数值"],
["models", "providers.*.compat.supportsReasoningReplay", "boolean", null, "CFG-0445", "开关"],
["models", "providers.*.compat.imageInput", "union", null, "CFG-0446", "分支选择"],
["models", "providers.*.compat.sendImageOptInHeader", "boolean", null, "CFG-0450", "开关"],
["models", "providers.*.compat.*", "value", null, "CFG-0451", "字段编辑／高级定位"],
["models", "providers.*.authHeader", "boolean", null, "CFG-0452", "开关"],
["models", "providers.*.models", "array", null, "CFG-0453", "列表"],
["models", "providers.*.models[]", "object", null, "CFG-0454", "分组或动态行"],
["models", "providers.*.models[].id", "string", null, "CFG-0455", "字段编辑／高级定位"],
["models", "providers.*.models[].name", "string", null, "CFG-0456", "字段编辑／高级定位"],
["models", "providers.*.models[].api", "string", null, "CFG-0457", "字段编辑／高级定位"],
["models", "providers.*.models[].baseUrl", "string", null, "CFG-0458", "字段编辑／高级定位"],
["models", "providers.*.models[].reasoning", "boolean", null, "CFG-0459", "开关"],
["models", "providers.*.models[].thinkingLevelMap", "object", null, "CFG-0460", "分组或动态行"],
["models", "providers.*.models[].thinkingLevelMap.off", "union", null, "CFG-0461", "分支选择"],
["models", "providers.*.models[].thinkingLevelMap.minimal", "union", null, "CFG-0464", "分支选择"],
["models", "providers.*.models[].thinkingLevelMap.low", "union", null, "CFG-0467", "分支选择"],
["models", "providers.*.models[].thinkingLevelMap.medium", "union", null, "CFG-0470", "分支选择"],
["models", "providers.*.models[].thinkingLevelMap.high", "union", null, "CFG-0473", "分支选择"],
["models", "providers.*.models[].thinkingLevelMap.xhigh", "union", null, "CFG-0476", "分支选择"],
["models", "providers.*.models[].thinkingLevelMap.max", "union", null, "CFG-0479", "分支选择"],
["models", "providers.*.models[].input", "array", null, "CFG-0482", "列表"],
["models", "providers.*.models[].input[]", "enum", ["text", "image"], "CFG-0483", "单选"],
["models", "providers.*.models[].inputLimits", "object", null, "CFG-0484", "分组或动态行"],
["models", "providers.*.models[].inputLimits.maxRequestBytes", "integer", null, "CFG-0485", "数值"],
["models", "providers.*.models[].inputLimits.images", "object", null, "CFG-0486", "分组或动态行"],
["models", "providers.*.models[].inputLimits.images.resize", "object", null, "CFG-0487", "分组或动态行"],
["models", "providers.*.models[].inputLimits.images.resize.maxWidth", "integer", null, "CFG-0488", "数值"],
["models", "providers.*.models[].inputLimits.images.resize.maxHeight", "integer", null, "CFG-0489", "数值"],
["models", "providers.*.models[].inputLimits.images.resize.maxBytes", "integer", null, "CFG-0490", "数值"],
["models", "providers.*.models[].inputLimits.images.resize.jpegQuality", "integer", null, "CFG-0491", "数值"],
["models", "providers.*.models[].inputLimits.images.maxPerMessage", "integer", null, "CFG-0492", "数值"],
["models", "providers.*.models[].inputLimits.images.maxPerRequest", "integer", null, "CFG-0493", "数值"],
["models", "providers.*.models[].cost", "object", null, "CFG-0494", "分组或动态行"],
["models", "providers.*.models[].cost.input", "number", null, "CFG-0495", "数值"],
["models", "providers.*.models[].cost.output", "number", null, "CFG-0496", "数值"],
["models", "providers.*.models[].cost.cacheRead", "number", null, "CFG-0497", "数值"],
["models", "providers.*.models[].cost.cacheWrite", "number", null, "CFG-0498", "数值"],
["models", "providers.*.models[].cost.imageOutput", "number", null, "CFG-0499", "数值"],
["models", "providers.*.models[].cost.tiers", "array", null, "CFG-0500", "列表"],
["models", "providers.*.models[].cost.tiers[]", "object", null, "CFG-0501", "分组或动态行"],
["models", "providers.*.models[].cost.tiers[].inputTokensAbove", "number", null, "CFG-0502", "受控详情／脱敏引用"],
["models", "providers.*.models[].cost.tiers[].input", "number", null, "CFG-0503", "数值"],
["models", "providers.*.models[].cost.tiers[].output", "number", null, "CFG-0504", "数值"],
["models", "providers.*.models[].cost.tiers[].cacheRead", "number", null, "CFG-0505", "数值"],
["models", "providers.*.models[].cost.tiers[].cacheWrite", "number", null, "CFG-0506", "数值"],
["models", "providers.*.models[].promptCache", "object", null, "CFG-0507", "分组或动态行"],
["models", "providers.*.models[].promptCache.short", "number", null, "CFG-0508", "数值"],
["models", "providers.*.models[].promptCache.long", "number", null, "CFG-0509", "数值"],
["models", "providers.*.models[].contextWindow", "number", null, "CFG-0510", "数值"],
["models", "providers.*.models[].maxTokens", "number", null, "CFG-0511", "受控详情／脱敏引用"],
["models", "providers.*.models[].samplingParams", "object", null, "CFG-0512", "分组或动态行"],
["models", "providers.*.models[].samplingParams.*", "value", null, "CFG-0513", "字段编辑／高级定位"],
["models", "providers.*.models[].samplingParamsByThinkingLevel", "object", null, "CFG-0514", "分组或动态行"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.off", "object", null, "CFG-0515", "分组或动态行"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.off.*", "value", null, "CFG-0516", "字段编辑／高级定位"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.minimal", "object", null, "CFG-0517", "分组或动态行"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.minimal.*", "value", null, "CFG-0518", "字段编辑／高级定位"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.low", "object", null, "CFG-0519", "分组或动态行"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.low.*", "value", null, "CFG-0520", "字段编辑／高级定位"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.medium", "object", null, "CFG-0521", "分组或动态行"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.medium.*", "value", null, "CFG-0522", "字段编辑／高级定位"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.high", "object", null, "CFG-0523", "分组或动态行"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.high.*", "value", null, "CFG-0524", "字段编辑／高级定位"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.xhigh", "object", null, "CFG-0525", "分组或动态行"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.xhigh.*", "value", null, "CFG-0526", "字段编辑／高级定位"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.max", "object", null, "CFG-0527", "分组或动态行"],
["models", "providers.*.models[].samplingParamsByThinkingLevel.max.*", "value", null, "CFG-0528", "字段编辑／高级定位"],
["models", "providers.*.models[].headers", "object", null, "CFG-0529", "受控详情／脱敏引用"],
["models", "providers.*.models[].headers.*", "string", null, "CFG-0530", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat", "object", null, "CFG-0531", "分组或动态行"],
["models", "providers.*.models[].compat.supportsStore", "boolean", null, "CFG-0532", "开关"],
["models", "providers.*.models[].compat.supportsDeveloperRole", "boolean", null, "CFG-0533", "开关"],
["models", "providers.*.models[].compat.supportsReasoningEffort", "boolean", null, "CFG-0534", "开关"],
["models", "providers.*.models[].compat.supportsUsageInStreaming", "boolean", null, "CFG-0535", "开关"],
["models", "providers.*.models[].compat.supportsFinishReason", "boolean", null, "CFG-0536", "开关"],
["models", "providers.*.models[].compat.maxTokensField", "union", null, "CFG-0537", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.requiresToolResultName", "boolean", null, "CFG-0540", "开关"],
["models", "providers.*.models[].compat.requiresAssistantAfterToolResult", "boolean", null, "CFG-0541", "开关"],
["models", "providers.*.models[].compat.requiresNonNullAssistantContent", "boolean", null, "CFG-0542", "开关"],
["models", "providers.*.models[].compat.requiresToolsWithToolHistory", "boolean", null, "CFG-0543", "开关"],
["models", "providers.*.models[].compat.requiresThinkingAsText", "boolean", null, "CFG-0544", "开关"],
["models", "providers.*.models[].compat.requiresReasoningContentOnAssistantMessages", "boolean", null, "CFG-0545", "开关"],
["models", "providers.*.models[].compat.thinkingFormat", "union", null, "CFG-0546", "分支选择"],
["models", "providers.*.models[].compat.chatTemplateKwargs", "object", null, "CFG-0558", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.chatTemplateKwargs.*", "union", null, "CFG-0559", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.chatTemplateKwargs.*.$var", "union", null, "CFG-0565", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.chatTemplateKwargs.*.omitWhenOff", "boolean", null, "CFG-0569", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.chatTemplateArgs", "object", null, "CFG-0570", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.chatTemplateArgs.*", "union", null, "CFG-0571", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.chatTemplateArgs.*.$var", "union", null, "CFG-0577", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.chatTemplateArgs.*.omitWhenOff", "boolean", null, "CFG-0581", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.openRouterRouting", "object", null, "CFG-0582", "分组或动态行"],
["models", "providers.*.models[].compat.openRouterRouting.allow_fallbacks", "boolean", null, "CFG-0583", "开关"],
["models", "providers.*.models[].compat.openRouterRouting.require_parameters", "boolean", null, "CFG-0584", "开关"],
["models", "providers.*.models[].compat.openRouterRouting.data_collection", "union", null, "CFG-0585", "分支选择"],
["models", "providers.*.models[].compat.openRouterRouting.zdr", "boolean", null, "CFG-0588", "开关"],
["models", "providers.*.models[].compat.openRouterRouting.enforce_distillable_text", "boolean", null, "CFG-0589", "开关"],
["models", "providers.*.models[].compat.openRouterRouting.order", "array", null, "CFG-0590", "列表"],
["models", "providers.*.models[].compat.openRouterRouting.order[]", "string", null, "CFG-0591", "字段编辑／高级定位"],
["models", "providers.*.models[].compat.openRouterRouting.only", "array", null, "CFG-0592", "列表"],
["models", "providers.*.models[].compat.openRouterRouting.only[]", "string", null, "CFG-0593", "字段编辑／高级定位"],
["models", "providers.*.models[].compat.openRouterRouting.ignore", "array", null, "CFG-0594", "列表"],
["models", "providers.*.models[].compat.openRouterRouting.ignore[]", "string", null, "CFG-0595", "字段编辑／高级定位"],
["models", "providers.*.models[].compat.openRouterRouting.quantizations", "array", null, "CFG-0596", "列表"],
["models", "providers.*.models[].compat.openRouterRouting.quantizations[]", "string", null, "CFG-0597", "字段编辑／高级定位"],
["models", "providers.*.models[].compat.openRouterRouting.sort", "union", null, "CFG-0598", "分支选择"],
["models", "providers.*.models[].compat.openRouterRouting.sort.by", "string", null, "CFG-0601", "字段编辑／高级定位"],
["models", "providers.*.models[].compat.openRouterRouting.sort.partition", "union", null, "CFG-0602", "分支选择"],
["models", "providers.*.models[].compat.openRouterRouting.max_price", "object", null, "CFG-0605", "分组或动态行"],
["models", "providers.*.models[].compat.openRouterRouting.max_price.prompt", "union", null, "CFG-0606", "分支选择"],
["models", "providers.*.models[].compat.openRouterRouting.max_price.completion", "union", null, "CFG-0609", "分支选择"],
["models", "providers.*.models[].compat.openRouterRouting.max_price.image", "union", null, "CFG-0612", "分支选择"],
["models", "providers.*.models[].compat.openRouterRouting.max_price.audio", "union", null, "CFG-0615", "分支选择"],
["models", "providers.*.models[].compat.openRouterRouting.max_price.request", "union", null, "CFG-0618", "分支选择"],
["models", "providers.*.models[].compat.openRouterRouting.preferred_min_throughput", "union", null, "CFG-0621", "分支选择"],
["models", "providers.*.models[].compat.openRouterRouting.preferred_min_throughput.p50", "number", null, "CFG-0624", "数值"],
["models", "providers.*.models[].compat.openRouterRouting.preferred_min_throughput.p75", "number", null, "CFG-0625", "数值"],
["models", "providers.*.models[].compat.openRouterRouting.preferred_min_throughput.p90", "number", null, "CFG-0626", "数值"],
["models", "providers.*.models[].compat.openRouterRouting.preferred_min_throughput.p99", "number", null, "CFG-0627", "数值"],
["models", "providers.*.models[].compat.openRouterRouting.preferred_max_latency", "union", null, "CFG-0628", "分支选择"],
["models", "providers.*.models[].compat.openRouterRouting.preferred_max_latency.p50", "number", null, "CFG-0631", "数值"],
["models", "providers.*.models[].compat.openRouterRouting.preferred_max_latency.p75", "number", null, "CFG-0632", "数值"],
["models", "providers.*.models[].compat.openRouterRouting.preferred_max_latency.p90", "number", null, "CFG-0633", "数值"],
["models", "providers.*.models[].compat.openRouterRouting.preferred_max_latency.p99", "number", null, "CFG-0634", "数值"],
["models", "providers.*.models[].compat.vercelGatewayRouting", "object", null, "CFG-0635", "分组或动态行"],
["models", "providers.*.models[].compat.vercelGatewayRouting.only", "array", null, "CFG-0636", "列表"],
["models", "providers.*.models[].compat.vercelGatewayRouting.only[]", "string", null, "CFG-0637", "字段编辑／高级定位"],
["models", "providers.*.models[].compat.vercelGatewayRouting.order", "array", null, "CFG-0638", "列表"],
["models", "providers.*.models[].compat.vercelGatewayRouting.order[]", "string", null, "CFG-0639", "字段编辑／高级定位"],
["models", "providers.*.models[].compat.zaiToolStream", "boolean", null, "CFG-0640", "开关"],
["models", "providers.*.models[].compat.thinkingTokenBudgetField", "union", null, "CFG-0641", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.supportsThinkingTokenBudget", "boolean", null, "CFG-0645", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.supportsOpenAIGrammarTools", "boolean", null, "CFG-0646", "开关"],
["models", "providers.*.models[].compat.supportsMidConvoSystemMessages", "boolean", null, "CFG-0647", "开关"],
["models", "providers.*.models[].compat.supportsMidConvoToolAdditions", "boolean", null, "CFG-0648", "开关"],
["models", "providers.*.models[].compat.supportsStrictMode", "boolean", null, "CFG-0649", "开关"],
["models", "providers.*.models[].compat.cacheControlFormat", "string", null, "CFG-0650", "字段编辑／高级定位"],
["models", "providers.*.models[].compat.sendSessionAffinityHeaders", "boolean", null, "CFG-0651", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.sessionAffinityFormat", "union", null, "CFG-0652", "分支选择"],
["models", "providers.*.models[].compat.promptCacheKeyMode", "union", null, "CFG-0656", "分支选择"],
["models", "providers.*.models[].compat.supportsLongCacheRetention", "boolean", null, "CFG-0660", "开关"],
["models", "providers.*.models[].compat.vllmPriority", "number", null, "CFG-0661", "数值"],
["models", "providers.*.models[].compat.supportsAdditionalTools", "boolean", null, "CFG-0662", "开关"],
["models", "providers.*.models[].compat.supportsToolSearch", "boolean", null, "CFG-0663", "开关"],
["models", "providers.*.models[].compat.supportsExplicitPromptCacheMode", "boolean", null, "CFG-0664", "开关"],
["models", "providers.*.models[].compat.supportsMidConvoEffort", "boolean", null, "CFG-0665", "开关"],
["models", "providers.*.models[].compat.supportsMaxOutputTokens", "boolean", null, "CFG-0666", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.supportsEagerToolInputStreaming", "boolean", null, "CFG-0667", "开关"],
["models", "providers.*.models[].compat.supportsCacheControlOnTools", "boolean", null, "CFG-0668", "开关"],
["models", "providers.*.models[].compat.supportsTemperature", "boolean", null, "CFG-0669", "开关"],
["models", "providers.*.models[].compat.forceAdaptiveThinking", "boolean", null, "CFG-0670", "开关"],
["models", "providers.*.models[].compat.allowEmptySignature", "boolean", null, "CFG-0671", "开关"],
["models", "providers.*.models[].compat.supportsStrictTools", "boolean", null, "CFG-0672", "开关"],
["models", "providers.*.models[].compat.supportsMidConvoToolChanges", "boolean", null, "CFG-0673", "开关"],
["models", "providers.*.models[].compat.supportsMessageThreads", "boolean", null, "CFG-0674", "开关"],
["models", "providers.*.models[].compat.allowedFallbackModels", "array", null, "CFG-0675", "列表"],
["models", "providers.*.models[].compat.allowedFallbackModels[]", "object", null, "CFG-0676", "分组或动态行"],
["models", "providers.*.models[].compat.allowedFallbackModels[].provider", "string", null, "CFG-0677", "字段编辑／高级定位"],
["models", "providers.*.models[].compat.allowedFallbackModels[].model", "string", null, "CFG-0678", "字段编辑／高级定位"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost", "object", null, "CFG-0679", "分组或动态行"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.input", "number", null, "CFG-0680", "数值"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.output", "number", null, "CFG-0681", "数值"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.cacheRead", "number", null, "CFG-0682", "数值"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.cacheWrite", "number", null, "CFG-0683", "数值"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.imageOutput", "number", null, "CFG-0684", "数值"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.tiers", "array", null, "CFG-0685", "列表"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.tiers[]", "object", null, "CFG-0686", "分组或动态行"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.tiers[].inputTokensAbove", "number", null, "CFG-0687", "受控详情／脱敏引用"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.tiers[].input", "number", null, "CFG-0688", "数值"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.tiers[].output", "number", null, "CFG-0689", "数值"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.tiers[].cacheRead", "number", null, "CFG-0690", "数值"],
["models", "providers.*.models[].compat.allowedFallbackModels[].cost.tiers[].cacheWrite", "number", null, "CFG-0691", "数值"],
["models", "providers.*.models[].compat.supportsReasoningReplay", "boolean", null, "CFG-0692", "开关"],
["models", "providers.*.models[].compat.imageInput", "union", null, "CFG-0693", "分支选择"],
["models", "providers.*.models[].compat.sendImageOptInHeader", "boolean", null, "CFG-0697", "开关"],
["models", "providers.*.models[].compat.*", "value", null, "CFG-0698", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides", "object", null, "CFG-0699", "分组或动态行"],
["models", "providers.*.modelOverrides.*", "object", null, "CFG-0700", "分组或动态行"],
["models", "providers.*.modelOverrides.*.name", "string", null, "CFG-0701", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.reasoning", "boolean", null, "CFG-0702", "开关"],
["models", "providers.*.modelOverrides.*.thinkingLevelMap", "object", null, "CFG-0703", "分组或动态行"],
["models", "providers.*.modelOverrides.*.thinkingLevelMap.off", "union", null, "CFG-0704", "分支选择"],
["models", "providers.*.modelOverrides.*.thinkingLevelMap.minimal", "union", null, "CFG-0707", "分支选择"],
["models", "providers.*.modelOverrides.*.thinkingLevelMap.low", "union", null, "CFG-0710", "分支选择"],
["models", "providers.*.modelOverrides.*.thinkingLevelMap.medium", "union", null, "CFG-0713", "分支选择"],
["models", "providers.*.modelOverrides.*.thinkingLevelMap.high", "union", null, "CFG-0716", "分支选择"],
["models", "providers.*.modelOverrides.*.thinkingLevelMap.xhigh", "union", null, "CFG-0719", "分支选择"],
["models", "providers.*.modelOverrides.*.thinkingLevelMap.max", "union", null, "CFG-0722", "分支选择"],
["models", "providers.*.modelOverrides.*.input", "array", null, "CFG-0725", "列表"],
["models", "providers.*.modelOverrides.*.input[]", "enum", ["text", "image"], "CFG-0726", "单选"],
["models", "providers.*.modelOverrides.*.inputLimits", "object", null, "CFG-0727", "分组或动态行"],
["models", "providers.*.modelOverrides.*.inputLimits.maxRequestBytes", "integer", null, "CFG-0728", "数值"],
["models", "providers.*.modelOverrides.*.inputLimits.images", "object", null, "CFG-0729", "分组或动态行"],
["models", "providers.*.modelOverrides.*.inputLimits.images.resize", "object", null, "CFG-0730", "分组或动态行"],
["models", "providers.*.modelOverrides.*.inputLimits.images.resize.maxWidth", "integer", null, "CFG-0731", "数值"],
["models", "providers.*.modelOverrides.*.inputLimits.images.resize.maxHeight", "integer", null, "CFG-0732", "数值"],
["models", "providers.*.modelOverrides.*.inputLimits.images.resize.maxBytes", "integer", null, "CFG-0733", "数值"],
["models", "providers.*.modelOverrides.*.inputLimits.images.resize.jpegQuality", "integer", null, "CFG-0734", "数值"],
["models", "providers.*.modelOverrides.*.inputLimits.images.maxPerMessage", "integer", null, "CFG-0735", "数值"],
["models", "providers.*.modelOverrides.*.inputLimits.images.maxPerRequest", "integer", null, "CFG-0736", "数值"],
["models", "providers.*.modelOverrides.*.cost", "object", null, "CFG-0737", "分组或动态行"],
["models", "providers.*.modelOverrides.*.cost.input", "number", null, "CFG-0738", "数值"],
["models", "providers.*.modelOverrides.*.cost.output", "number", null, "CFG-0739", "数值"],
["models", "providers.*.modelOverrides.*.cost.cacheRead", "number", null, "CFG-0740", "数值"],
["models", "providers.*.modelOverrides.*.cost.cacheWrite", "number", null, "CFG-0741", "数值"],
["models", "providers.*.modelOverrides.*.cost.imageOutput", "number", null, "CFG-0742", "数值"],
["models", "providers.*.modelOverrides.*.cost.tiers", "array", null, "CFG-0743", "列表"],
["models", "providers.*.modelOverrides.*.cost.tiers[]", "object", null, "CFG-0744", "分组或动态行"],
["models", "providers.*.modelOverrides.*.cost.tiers[].inputTokensAbove", "number", null, "CFG-0745", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.cost.tiers[].input", "number", null, "CFG-0746", "数值"],
["models", "providers.*.modelOverrides.*.cost.tiers[].output", "number", null, "CFG-0747", "数值"],
["models", "providers.*.modelOverrides.*.cost.tiers[].cacheRead", "number", null, "CFG-0748", "数值"],
["models", "providers.*.modelOverrides.*.cost.tiers[].cacheWrite", "number", null, "CFG-0749", "数值"],
["models", "providers.*.modelOverrides.*.promptCache", "object", null, "CFG-0750", "分组或动态行"],
["models", "providers.*.modelOverrides.*.promptCache.short", "number", null, "CFG-0751", "数值"],
["models", "providers.*.modelOverrides.*.promptCache.long", "number", null, "CFG-0752", "数值"],
["models", "providers.*.modelOverrides.*.contextWindow", "number", null, "CFG-0753", "数值"],
["models", "providers.*.modelOverrides.*.maxTokens", "number", null, "CFG-0754", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.samplingParams", "object", null, "CFG-0755", "分组或动态行"],
["models", "providers.*.modelOverrides.*.samplingParams.*", "value", null, "CFG-0756", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel", "object", null, "CFG-0757", "分组或动态行"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.off", "object", null, "CFG-0758", "分组或动态行"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.off.*", "value", null, "CFG-0759", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.minimal", "object", null, "CFG-0760", "分组或动态行"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.minimal.*", "value", null, "CFG-0761", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.low", "object", null, "CFG-0762", "分组或动态行"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.low.*", "value", null, "CFG-0763", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.medium", "object", null, "CFG-0764", "分组或动态行"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.medium.*", "value", null, "CFG-0765", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.high", "object", null, "CFG-0766", "分组或动态行"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.high.*", "value", null, "CFG-0767", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.xhigh", "object", null, "CFG-0768", "分组或动态行"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.xhigh.*", "value", null, "CFG-0769", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.max", "object", null, "CFG-0770", "分组或动态行"],
["models", "providers.*.modelOverrides.*.samplingParamsByThinkingLevel.max.*", "value", null, "CFG-0771", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.headers", "object", null, "CFG-0772", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.headers.*", "string", null, "CFG-0773", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat", "object", null, "CFG-0774", "分组或动态行"],
["models", "providers.*.modelOverrides.*.compat.supportsStore", "boolean", null, "CFG-0775", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsDeveloperRole", "boolean", null, "CFG-0776", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsReasoningEffort", "boolean", null, "CFG-0777", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsUsageInStreaming", "boolean", null, "CFG-0778", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsFinishReason", "boolean", null, "CFG-0779", "开关"],
["models", "providers.*.modelOverrides.*.compat.maxTokensField", "union", null, "CFG-0780", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.requiresToolResultName", "boolean", null, "CFG-0783", "开关"],
["models", "providers.*.modelOverrides.*.compat.requiresAssistantAfterToolResult", "boolean", null, "CFG-0784", "开关"],
["models", "providers.*.modelOverrides.*.compat.requiresNonNullAssistantContent", "boolean", null, "CFG-0785", "开关"],
["models", "providers.*.modelOverrides.*.compat.requiresToolsWithToolHistory", "boolean", null, "CFG-0786", "开关"],
["models", "providers.*.modelOverrides.*.compat.requiresThinkingAsText", "boolean", null, "CFG-0787", "开关"],
["models", "providers.*.modelOverrides.*.compat.requiresReasoningContentOnAssistantMessages", "boolean", null, "CFG-0788", "开关"],
["models", "providers.*.modelOverrides.*.compat.thinkingFormat", "union", null, "CFG-0789", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.chatTemplateKwargs", "object", null, "CFG-0801", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.chatTemplateKwargs.*", "union", null, "CFG-0802", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.chatTemplateKwargs.*.$var", "union", null, "CFG-0808", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.chatTemplateKwargs.*.omitWhenOff", "boolean", null, "CFG-0812", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.chatTemplateArgs", "object", null, "CFG-0813", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.chatTemplateArgs.*", "union", null, "CFG-0814", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.chatTemplateArgs.*.$var", "union", null, "CFG-0820", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.chatTemplateArgs.*.omitWhenOff", "boolean", null, "CFG-0824", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting", "object", null, "CFG-0825", "分组或动态行"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.allow_fallbacks", "boolean", null, "CFG-0826", "开关"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.require_parameters", "boolean", null, "CFG-0827", "开关"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.data_collection", "union", null, "CFG-0828", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.zdr", "boolean", null, "CFG-0831", "开关"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.enforce_distillable_text", "boolean", null, "CFG-0832", "开关"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.order", "array", null, "CFG-0833", "列表"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.order[]", "string", null, "CFG-0834", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.only", "array", null, "CFG-0835", "列表"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.only[]", "string", null, "CFG-0836", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.ignore", "array", null, "CFG-0837", "列表"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.ignore[]", "string", null, "CFG-0838", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.quantizations", "array", null, "CFG-0839", "列表"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.quantizations[]", "string", null, "CFG-0840", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.sort", "union", null, "CFG-0841", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.sort.by", "string", null, "CFG-0844", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.sort.partition", "union", null, "CFG-0845", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.max_price", "object", null, "CFG-0848", "分组或动态行"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.max_price.prompt", "union", null, "CFG-0849", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.max_price.completion", "union", null, "CFG-0852", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.max_price.image", "union", null, "CFG-0855", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.max_price.audio", "union", null, "CFG-0858", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.max_price.request", "union", null, "CFG-0861", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.preferred_min_throughput", "union", null, "CFG-0864", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.preferred_min_throughput.p50", "number", null, "CFG-0867", "数值"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.preferred_min_throughput.p75", "number", null, "CFG-0868", "数值"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.preferred_min_throughput.p90", "number", null, "CFG-0869", "数值"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.preferred_min_throughput.p99", "number", null, "CFG-0870", "数值"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.preferred_max_latency", "union", null, "CFG-0871", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.preferred_max_latency.p50", "number", null, "CFG-0874", "数值"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.preferred_max_latency.p75", "number", null, "CFG-0875", "数值"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.preferred_max_latency.p90", "number", null, "CFG-0876", "数值"],
["models", "providers.*.modelOverrides.*.compat.openRouterRouting.preferred_max_latency.p99", "number", null, "CFG-0877", "数值"],
["models", "providers.*.modelOverrides.*.compat.vercelGatewayRouting", "object", null, "CFG-0878", "分组或动态行"],
["models", "providers.*.modelOverrides.*.compat.vercelGatewayRouting.only", "array", null, "CFG-0879", "列表"],
["models", "providers.*.modelOverrides.*.compat.vercelGatewayRouting.only[]", "string", null, "CFG-0880", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.compat.vercelGatewayRouting.order", "array", null, "CFG-0881", "列表"],
["models", "providers.*.modelOverrides.*.compat.vercelGatewayRouting.order[]", "string", null, "CFG-0882", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.compat.zaiToolStream", "boolean", null, "CFG-0883", "开关"],
["models", "providers.*.modelOverrides.*.compat.thinkingTokenBudgetField", "union", null, "CFG-0884", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.supportsThinkingTokenBudget", "boolean", null, "CFG-0888", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.supportsOpenAIGrammarTools", "boolean", null, "CFG-0889", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsMidConvoSystemMessages", "boolean", null, "CFG-0890", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsMidConvoToolAdditions", "boolean", null, "CFG-0891", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsStrictMode", "boolean", null, "CFG-0892", "开关"],
["models", "providers.*.modelOverrides.*.compat.cacheControlFormat", "string", null, "CFG-0893", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.compat.sendSessionAffinityHeaders", "boolean", null, "CFG-0894", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.sessionAffinityFormat", "union", null, "CFG-0895", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.promptCacheKeyMode", "union", null, "CFG-0899", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.supportsLongCacheRetention", "boolean", null, "CFG-0903", "开关"],
["models", "providers.*.modelOverrides.*.compat.vllmPriority", "number", null, "CFG-0904", "数值"],
["models", "providers.*.modelOverrides.*.compat.supportsAdditionalTools", "boolean", null, "CFG-0905", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsToolSearch", "boolean", null, "CFG-0906", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsExplicitPromptCacheMode", "boolean", null, "CFG-0907", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsMidConvoEffort", "boolean", null, "CFG-0908", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsMaxOutputTokens", "boolean", null, "CFG-0909", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.supportsEagerToolInputStreaming", "boolean", null, "CFG-0910", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsCacheControlOnTools", "boolean", null, "CFG-0911", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsTemperature", "boolean", null, "CFG-0912", "开关"],
["models", "providers.*.modelOverrides.*.compat.forceAdaptiveThinking", "boolean", null, "CFG-0913", "开关"],
["models", "providers.*.modelOverrides.*.compat.allowEmptySignature", "boolean", null, "CFG-0914", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsStrictTools", "boolean", null, "CFG-0915", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsMidConvoToolChanges", "boolean", null, "CFG-0916", "开关"],
["models", "providers.*.modelOverrides.*.compat.supportsMessageThreads", "boolean", null, "CFG-0917", "开关"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels", "array", null, "CFG-0918", "列表"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[]", "object", null, "CFG-0919", "分组或动态行"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].provider", "string", null, "CFG-0920", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].model", "string", null, "CFG-0921", "字段编辑／高级定位"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost", "object", null, "CFG-0922", "分组或动态行"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.input", "number", null, "CFG-0923", "数值"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.output", "number", null, "CFG-0924", "数值"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.cacheRead", "number", null, "CFG-0925", "数值"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.cacheWrite", "number", null, "CFG-0926", "数值"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.imageOutput", "number", null, "CFG-0927", "数值"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.tiers", "array", null, "CFG-0928", "列表"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.tiers[]", "object", null, "CFG-0929", "分组或动态行"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.tiers[].inputTokensAbove", "number", null, "CFG-0930", "受控详情／脱敏引用"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.tiers[].input", "number", null, "CFG-0931", "数值"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.tiers[].output", "number", null, "CFG-0932", "数值"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.tiers[].cacheRead", "number", null, "CFG-0933", "数值"],
["models", "providers.*.modelOverrides.*.compat.allowedFallbackModels[].cost.tiers[].cacheWrite", "number", null, "CFG-0934", "数值"],
["models", "providers.*.modelOverrides.*.compat.supportsReasoningReplay", "boolean", null, "CFG-0935", "开关"],
["models", "providers.*.modelOverrides.*.compat.imageInput", "union", null, "CFG-0936", "分支选择"],
["models", "providers.*.modelOverrides.*.compat.sendImageOptInHeader", "boolean", null, "CFG-0940", "开关"],
["models", "providers.*.modelOverrides.*.compat.*", "value", null, "CFG-0941", "字段编辑／高级定位"],
["keybindings", "$schema", "string", null, "CFG-0942", "只读"],
["keybindings", "tui.editor.cursorUp", "union", null, "CFG-0943", "分支选择"],
["keybindings", "tui.editor.cursorUp[]", "string", null, "CFG-0946", "字段编辑／高级定位"],
["keybindings", "tui.editor.cursorDown", "union", null, "CFG-0947", "分支选择"],
["keybindings", "tui.editor.cursorDown[]", "string", null, "CFG-0950", "字段编辑／高级定位"],
["keybindings", "tui.editor.historyPrevious", "union", null, "CFG-0951", "分支选择"],
["keybindings", "tui.editor.historyPrevious[]", "string", null, "CFG-0954", "字段编辑／高级定位"],
["keybindings", "tui.editor.historyNext", "union", null, "CFG-0955", "分支选择"],
["keybindings", "tui.editor.historyNext[]", "string", null, "CFG-0958", "字段编辑／高级定位"],
["keybindings", "tui.editor.cursorLeft", "union", null, "CFG-0959", "分支选择"],
["keybindings", "tui.editor.cursorLeft[]", "string", null, "CFG-0962", "字段编辑／高级定位"],
["keybindings", "tui.editor.cursorRight", "union", null, "CFG-0963", "分支选择"],
["keybindings", "tui.editor.cursorRight[]", "string", null, "CFG-0966", "字段编辑／高级定位"],
["keybindings", "tui.editor.cursorWordLeft", "union", null, "CFG-0967", "分支选择"],
["keybindings", "tui.editor.cursorWordLeft[]", "string", null, "CFG-0970", "字段编辑／高级定位"],
["keybindings", "tui.editor.cursorWordRight", "union", null, "CFG-0971", "分支选择"],
["keybindings", "tui.editor.cursorWordRight[]", "string", null, "CFG-0974", "字段编辑／高级定位"],
["keybindings", "tui.editor.cursorLineStart", "union", null, "CFG-0975", "分支选择"],
["keybindings", "tui.editor.cursorLineStart[]", "string", null, "CFG-0978", "字段编辑／高级定位"],
["keybindings", "tui.editor.cursorLineEnd", "union", null, "CFG-0979", "分支选择"],
["keybindings", "tui.editor.cursorLineEnd[]", "string", null, "CFG-0982", "字段编辑／高级定位"],
["keybindings", "tui.editor.jumpForward", "union", null, "CFG-0983", "分支选择"],
["keybindings", "tui.editor.jumpForward[]", "string", null, "CFG-0986", "字段编辑／高级定位"],
["keybindings", "tui.editor.jumpBackward", "union", null, "CFG-0987", "分支选择"],
["keybindings", "tui.editor.jumpBackward[]", "string", null, "CFG-0990", "字段编辑／高级定位"],
["keybindings", "tui.editor.pageUp", "union", null, "CFG-0991", "分支选择"],
["keybindings", "tui.editor.pageUp[]", "string", null, "CFG-0994", "字段编辑／高级定位"],
["keybindings", "tui.editor.pageDown", "union", null, "CFG-0995", "分支选择"],
["keybindings", "tui.editor.pageDown[]", "string", null, "CFG-0998", "字段编辑／高级定位"],
["keybindings", "tui.editor.deleteCharBackward", "union", null, "CFG-0999", "分支选择"],
["keybindings", "tui.editor.deleteCharBackward[]", "string", null, "CFG-1002", "字段编辑／高级定位"],
["keybindings", "tui.editor.deleteCharForward", "union", null, "CFG-1003", "分支选择"],
["keybindings", "tui.editor.deleteCharForward[]", "string", null, "CFG-1006", "字段编辑／高级定位"],
["keybindings", "tui.editor.deleteWordBackward", "union", null, "CFG-1007", "分支选择"],
["keybindings", "tui.editor.deleteWordBackward[]", "string", null, "CFG-1010", "字段编辑／高级定位"],
["keybindings", "tui.editor.deleteWordForward", "union", null, "CFG-1011", "分支选择"],
["keybindings", "tui.editor.deleteWordForward[]", "string", null, "CFG-1014", "字段编辑／高级定位"],
["keybindings", "tui.editor.deleteToLineStart", "union", null, "CFG-1015", "分支选择"],
["keybindings", "tui.editor.deleteToLineStart[]", "string", null, "CFG-1018", "字段编辑／高级定位"],
["keybindings", "tui.editor.deleteToLineEnd", "union", null, "CFG-1019", "分支选择"],
["keybindings", "tui.editor.deleteToLineEnd[]", "string", null, "CFG-1022", "字段编辑／高级定位"],
["keybindings", "tui.editor.yank", "union", null, "CFG-1023", "分支选择"],
["keybindings", "tui.editor.yank[]", "string", null, "CFG-1026", "字段编辑／高级定位"],
["keybindings", "tui.editor.yankPop", "union", null, "CFG-1027", "分支选择"],
["keybindings", "tui.editor.yankPop[]", "string", null, "CFG-1030", "字段编辑／高级定位"],
["keybindings", "tui.editor.undo", "union", null, "CFG-1031", "分支选择"],
["keybindings", "tui.editor.undo[]", "string", null, "CFG-1034", "字段编辑／高级定位"],
["keybindings", "tui.input.newLine", "union", null, "CFG-1035", "分支选择"],
["keybindings", "tui.input.newLine[]", "string", null, "CFG-1038", "字段编辑／高级定位"],
["keybindings", "tui.input.submit", "union", null, "CFG-1039", "分支选择"],
["keybindings", "tui.input.submit[]", "string", null, "CFG-1042", "字段编辑／高级定位"],
["keybindings", "tui.input.tab", "union", null, "CFG-1043", "分支选择"],
["keybindings", "tui.input.tab[]", "string", null, "CFG-1046", "字段编辑／高级定位"],
["keybindings", "tui.input.copy", "union", null, "CFG-1047", "分支选择"],
["keybindings", "tui.input.copy[]", "string", null, "CFG-1050", "字段编辑／高级定位"],
["keybindings", "tui.select.up", "union", null, "CFG-1051", "分支选择"],
["keybindings", "tui.select.up[]", "string", null, "CFG-1054", "字段编辑／高级定位"],
["keybindings", "tui.select.down", "union", null, "CFG-1055", "分支选择"],
["keybindings", "tui.select.down[]", "string", null, "CFG-1058", "字段编辑／高级定位"],
["keybindings", "tui.select.pageUp", "union", null, "CFG-1059", "分支选择"],
["keybindings", "tui.select.pageUp[]", "string", null, "CFG-1062", "字段编辑／高级定位"],
["keybindings", "tui.select.pageDown", "union", null, "CFG-1063", "分支选择"],
["keybindings", "tui.select.pageDown[]", "string", null, "CFG-1066", "字段编辑／高级定位"],
["keybindings", "tui.select.confirm", "union", null, "CFG-1067", "分支选择"],
["keybindings", "tui.select.confirm[]", "string", null, "CFG-1070", "字段编辑／高级定位"],
["keybindings", "tui.select.cancel", "union", null, "CFG-1071", "分支选择"],
["keybindings", "tui.select.cancel[]", "string", null, "CFG-1074", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.pageUp", "union", null, "CFG-1075", "分支选择"],
["keybindings", "tui.altScreen.pageUp[]", "string", null, "CFG-1078", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.pageDown", "union", null, "CFG-1079", "分支选择"],
["keybindings", "tui.altScreen.pageDown[]", "string", null, "CFG-1082", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.halfPageUp", "union", null, "CFG-1083", "分支选择"],
["keybindings", "tui.altScreen.halfPageUp[]", "string", null, "CFG-1086", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.halfPageDown", "union", null, "CFG-1087", "分支选择"],
["keybindings", "tui.altScreen.halfPageDown[]", "string", null, "CFG-1090", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.lineUp", "union", null, "CFG-1091", "分支选择"],
["keybindings", "tui.altScreen.lineUp[]", "string", null, "CFG-1094", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.lineDown", "union", null, "CFG-1095", "分支选择"],
["keybindings", "tui.altScreen.lineDown[]", "string", null, "CFG-1098", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.previousPrompt", "union", null, "CFG-1099", "分支选择"],
["keybindings", "tui.altScreen.previousPrompt[]", "string", null, "CFG-1102", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.nextPrompt", "union", null, "CFG-1103", "分支选择"],
["keybindings", "tui.altScreen.nextPrompt[]", "string", null, "CFG-1106", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.search", "union", null, "CFG-1107", "分支选择"],
["keybindings", "tui.altScreen.search[]", "string", null, "CFG-1110", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.searchNext", "union", null, "CFG-1111", "分支选择"],
["keybindings", "tui.altScreen.searchNext[]", "string", null, "CFG-1114", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.searchPrevious", "union", null, "CFG-1115", "分支选择"],
["keybindings", "tui.altScreen.searchPrevious[]", "string", null, "CFG-1118", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.searchClose", "union", null, "CFG-1119", "分支选择"],
["keybindings", "tui.altScreen.searchClose[]", "string", null, "CFG-1122", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.top", "union", null, "CFG-1123", "分支选择"],
["keybindings", "tui.altScreen.top[]", "string", null, "CFG-1126", "字段编辑／高级定位"],
["keybindings", "tui.altScreen.bottom", "union", null, "CFG-1127", "分支选择"],
["keybindings", "tui.altScreen.bottom[]", "string", null, "CFG-1130", "字段编辑／高级定位"],
["keybindings", "app.interrupt", "union", null, "CFG-1131", "分支选择"],
["keybindings", "app.interrupt[]", "string", null, "CFG-1134", "字段编辑／高级定位"],
["keybindings", "app.clear", "union", null, "CFG-1135", "分支选择"],
["keybindings", "app.clear[]", "string", null, "CFG-1138", "字段编辑／高级定位"],
["keybindings", "app.exit", "union", null, "CFG-1139", "分支选择"],
["keybindings", "app.exit[]", "string", null, "CFG-1142", "字段编辑／高级定位"],
["keybindings", "app.suspend", "union", null, "CFG-1143", "分支选择"],
["keybindings", "app.suspend[]", "string", null, "CFG-1146", "字段编辑／高级定位"],
["keybindings", "app.thinking.cycle", "union", null, "CFG-1147", "分支选择"],
["keybindings", "app.thinking.cycle[]", "string", null, "CFG-1150", "字段编辑／高级定位"],
["keybindings", "app.thinking.save", "union", null, "CFG-1151", "分支选择"],
["keybindings", "app.thinking.save[]", "string", null, "CFG-1154", "字段编辑／高级定位"],
["keybindings", "app.model.cycleForward", "union", null, "CFG-1155", "分支选择"],
["keybindings", "app.model.cycleForward[]", "string", null, "CFG-1158", "字段编辑／高级定位"],
["keybindings", "app.model.cycleBackward", "union", null, "CFG-1159", "分支选择"],
["keybindings", "app.model.cycleBackward[]", "string", null, "CFG-1162", "字段编辑／高级定位"],
["keybindings", "app.model.select", "union", null, "CFG-1163", "分支选择"],
["keybindings", "app.model.select[]", "string", null, "CFG-1166", "字段编辑／高级定位"],
["keybindings", "app.tools.expand", "union", null, "CFG-1167", "分支选择"],
["keybindings", "app.tools.expand[]", "string", null, "CFG-1170", "字段编辑／高级定位"],
["keybindings", "app.thinking.toggle", "union", null, "CFG-1171", "分支选择"],
["keybindings", "app.thinking.toggle[]", "string", null, "CFG-1174", "字段编辑／高级定位"],
["keybindings", "app.session.toggleNamedFilter", "union", null, "CFG-1175", "分支选择"],
["keybindings", "app.session.toggleNamedFilter[]", "string", null, "CFG-1178", "字段编辑／高级定位"],
["keybindings", "app.editor.external", "union", null, "CFG-1179", "分支选择"],
["keybindings", "app.editor.external[]", "string", null, "CFG-1182", "字段编辑／高级定位"],
["keybindings", "app.message.copy", "union", null, "CFG-1183", "分支选择"],
["keybindings", "app.message.copy[]", "string", null, "CFG-1186", "字段编辑／高级定位"],
["keybindings", "app.message.followUp", "union", null, "CFG-1187", "分支选择"],
["keybindings", "app.message.followUp[]", "string", null, "CFG-1190", "字段编辑／高级定位"],
["keybindings", "app.message.dequeue", "union", null, "CFG-1191", "分支选择"],
["keybindings", "app.message.dequeue[]", "string", null, "CFG-1194", "字段编辑／高级定位"],
["keybindings", "app.clipboard.pasteImage", "union", null, "CFG-1195", "分支选择"],
["keybindings", "app.clipboard.pasteImage[]", "string", null, "CFG-1198", "字段编辑／高级定位"],
["keybindings", "app.session.new", "union", null, "CFG-1199", "分支选择"],
["keybindings", "app.session.new[]", "string", null, "CFG-1202", "字段编辑／高级定位"],
["keybindings", "app.session.tree", "union", null, "CFG-1203", "分支选择"],
["keybindings", "app.session.tree[]", "string", null, "CFG-1206", "字段编辑／高级定位"],
["keybindings", "app.session.fork", "union", null, "CFG-1207", "分支选择"],
["keybindings", "app.session.fork[]", "string", null, "CFG-1210", "字段编辑／高级定位"],
["keybindings", "app.session.resume", "union", null, "CFG-1211", "分支选择"],
["keybindings", "app.session.resume[]", "string", null, "CFG-1214", "字段编辑／高级定位"],
["keybindings", "app.tree.foldOrUp", "union", null, "CFG-1215", "分支选择"],
["keybindings", "app.tree.foldOrUp[]", "string", null, "CFG-1218", "字段编辑／高级定位"],
["keybindings", "app.tree.unfoldOrDown", "union", null, "CFG-1219", "分支选择"],
["keybindings", "app.tree.unfoldOrDown[]", "string", null, "CFG-1222", "字段编辑／高级定位"],
["keybindings", "app.tree.editLabel", "union", null, "CFG-1223", "分支选择"],
["keybindings", "app.tree.editLabel[]", "string", null, "CFG-1226", "字段编辑／高级定位"],
["keybindings", "app.tree.toggleLabelTimestamp", "union", null, "CFG-1227", "分支选择"],
["keybindings", "app.tree.toggleLabelTimestamp[]", "string", null, "CFG-1230", "字段编辑／高级定位"],
["keybindings", "app.session.togglePath", "union", null, "CFG-1231", "分支选择"],
["keybindings", "app.session.togglePath[]", "string", null, "CFG-1234", "字段编辑／高级定位"],
["keybindings", "app.session.toggleSort", "union", null, "CFG-1235", "分支选择"],
["keybindings", "app.session.toggleSort[]", "string", null, "CFG-1238", "字段编辑／高级定位"],
["keybindings", "app.session.rename", "union", null, "CFG-1239", "分支选择"],
["keybindings", "app.session.rename[]", "string", null, "CFG-1242", "字段编辑／高级定位"],
["keybindings", "app.session.delete", "union", null, "CFG-1243", "分支选择"],
["keybindings", "app.session.delete[]", "string", null, "CFG-1246", "字段编辑／高级定位"],
["keybindings", "app.session.deleteNoninvasive", "union", null, "CFG-1247", "分支选择"],
["keybindings", "app.session.deleteNoninvasive[]", "string", null, "CFG-1250", "字段编辑／高级定位"],
["keybindings", "app.models.save", "union", null, "CFG-1251", "分支选择"],
["keybindings", "app.models.save[]", "string", null, "CFG-1254", "字段编辑／高级定位"],
["keybindings", "app.models.enableAll", "union", null, "CFG-1255", "分支选择"],
["keybindings", "app.models.enableAll[]", "string", null, "CFG-1258", "字段编辑／高级定位"],
["keybindings", "app.models.clearAll", "union", null, "CFG-1259", "分支选择"],
["keybindings", "app.models.clearAll[]", "string", null, "CFG-1262", "字段编辑／高级定位"],
["keybindings", "app.models.toggleProvider", "union", null, "CFG-1263", "分支选择"],
["keybindings", "app.models.toggleProvider[]", "string", null, "CFG-1266", "字段编辑／高级定位"],
["keybindings", "app.models.reorderUp", "union", null, "CFG-1267", "分支选择"],
["keybindings", "app.models.reorderUp[]", "string", null, "CFG-1270", "字段编辑／高级定位"],
["keybindings", "app.models.reorderDown", "union", null, "CFG-1271", "分支选择"],
["keybindings", "app.models.reorderDown[]", "string", null, "CFG-1274", "字段编辑／高级定位"],
["keybindings", "app.tree.filter.default", "union", null, "CFG-1275", "分支选择"],
["keybindings", "app.tree.filter.default[]", "string", null, "CFG-1278", "字段编辑／高级定位"],
["keybindings", "app.tree.filter.noTools", "union", null, "CFG-1279", "分支选择"],
["keybindings", "app.tree.filter.noTools[]", "string", null, "CFG-1282", "字段编辑／高级定位"],
["keybindings", "app.tree.filter.userOnly", "union", null, "CFG-1283", "分支选择"],
["keybindings", "app.tree.filter.userOnly[]", "string", null, "CFG-1286", "字段编辑／高级定位"],
["keybindings", "app.tree.filter.labeledOnly", "union", null, "CFG-1287", "分支选择"],
["keybindings", "app.tree.filter.labeledOnly[]", "string", null, "CFG-1290", "字段编辑／高级定位"],
["keybindings", "app.tree.filter.all", "union", null, "CFG-1291", "分支选择"],
["keybindings", "app.tree.filter.all[]", "string", null, "CFG-1294", "字段编辑／高级定位"],
["keybindings", "app.tree.filter.cycleForward", "union", null, "CFG-1295", "分支选择"],
["keybindings", "app.tree.filter.cycleForward[]", "string", null, "CFG-1298", "字段编辑／高级定位"],
["keybindings", "app.tree.filter.cycleBackward", "union", null, "CFG-1299", "分支选择"],
["keybindings", "app.tree.filter.cycleBackward[]", "string", null, "CFG-1302", "字段编辑／高级定位"],
["keybindings", "*", "union", null, "CFG-1303", "分支选择"],
["keybindings", "*[]", "string", null, "CFG-1306", "字段编辑／高级定位"],
["theme", "$schema", "string", null, "CFG-1307", "只读"],
["theme", "name", "string", null, "CFG-1308", "字段编辑／高级定位"],
["theme", "appearance", "union", null, "CFG-1309", "分支选择"],
["theme", "vars", "object", null, "CFG-1312", "分组或动态行"],
["theme", "vars.*", "union", null, "CFG-1313", "分支选择"],
["theme", "colors", "object", null, "CFG-1316", "分组或动态行"],
["theme", "colors.accent", "union", null, "CFG-1317", "分支选择"],
["theme", "colors.border", "union", null, "CFG-1320", "分支选择"],
["theme", "colors.borderAccent", "union", null, "CFG-1323", "分支选择"],
["theme", "colors.borderMuted", "union", null, "CFG-1326", "分支选择"],
["theme", "colors.success", "union", null, "CFG-1329", "分支选择"],
["theme", "colors.error", "union", null, "CFG-1332", "分支选择"],
["theme", "colors.warning", "union", null, "CFG-1335", "分支选择"],
["theme", "colors.muted", "union", null, "CFG-1338", "分支选择"],
["theme", "colors.dim", "union", null, "CFG-1341", "分支选择"],
["theme", "colors.text", "union", null, "CFG-1344", "分支选择"],
["theme", "colors.thinkingText", "union", null, "CFG-1347", "分支选择"],
["theme", "colors.scrollbarTrack", "union", null, "CFG-1350", "分支选择"],
["theme", "colors.scrollbarThumb", "union", null, "CFG-1353", "分支选择"],
["theme", "colors.selectedBg", "union", null, "CFG-1356", "分支选择"],
["theme", "colors.searchMatchBg", "union", null, "CFG-1359", "分支选择"],
["theme", "colors.searchMatchText", "union", null, "CFG-1362", "分支选择"],
["theme", "colors.userMessageBg", "union", null, "CFG-1365", "分支选择"],
["theme", "colors.userMessageText", "union", null, "CFG-1368", "分支选择"],
["theme", "colors.customMessageBg", "union", null, "CFG-1371", "分支选择"],
["theme", "colors.customMessageText", "union", null, "CFG-1374", "分支选择"],
["theme", "colors.customMessageLabel", "union", null, "CFG-1377", "分支选择"],
["theme", "colors.toolPendingBg", "union", null, "CFG-1380", "分支选择"],
["theme", "colors.toolSuccessBg", "union", null, "CFG-1383", "分支选择"],
["theme", "colors.toolErrorBg", "union", null, "CFG-1386", "分支选择"],
["theme", "colors.toolTitle", "union", null, "CFG-1389", "分支选择"],
["theme", "colors.toolOutput", "union", null, "CFG-1392", "分支选择"],
["theme", "colors.mdHeading", "union", null, "CFG-1395", "分支选择"],
["theme", "colors.mdLink", "union", null, "CFG-1398", "分支选择"],
["theme", "colors.mdLinkUrl", "union", null, "CFG-1401", "分支选择"],
["theme", "colors.mdCode", "union", null, "CFG-1404", "分支选择"],
["theme", "colors.mdCodeBlock", "union", null, "CFG-1407", "分支选择"],
["theme", "colors.mdCodeBlockBorder", "union", null, "CFG-1410", "分支选择"],
["theme", "colors.mdQuote", "union", null, "CFG-1413", "分支选择"],
["theme", "colors.mdQuoteBorder", "union", null, "CFG-1416", "分支选择"],
["theme", "colors.mdHr", "union", null, "CFG-1419", "分支选择"],
["theme", "colors.mdListBullet", "union", null, "CFG-1422", "分支选择"],
["theme", "colors.toolDiffAdded", "union", null, "CFG-1425", "分支选择"],
["theme", "colors.toolDiffRemoved", "union", null, "CFG-1428", "分支选择"],
["theme", "colors.toolDiffContext", "union", null, "CFG-1431", "分支选择"],
["theme", "colors.syntaxComment", "union", null, "CFG-1434", "分支选择"],
["theme", "colors.syntaxKeyword", "union", null, "CFG-1437", "分支选择"],
["theme", "colors.syntaxFunction", "union", null, "CFG-1440", "分支选择"],
["theme", "colors.syntaxVariable", "union", null, "CFG-1443", "分支选择"],
["theme", "colors.syntaxString", "union", null, "CFG-1446", "分支选择"],
["theme", "colors.syntaxNumber", "union", null, "CFG-1449", "分支选择"],
["theme", "colors.syntaxType", "union", null, "CFG-1452", "分支选择"],
["theme", "colors.syntaxOperator", "union", null, "CFG-1455", "分支选择"],
["theme", "colors.syntaxPunctuation", "union", null, "CFG-1458", "分支选择"],
["theme", "colors.thinkingOff", "union", null, "CFG-1461", "分支选择"],
["theme", "colors.thinkingMinimal", "union", null, "CFG-1464", "分支选择"],
["theme", "colors.thinkingLow", "union", null, "CFG-1467", "分支选择"],
["theme", "colors.thinkingMedium", "union", null, "CFG-1470", "分支选择"],
["theme", "colors.thinkingHigh", "union", null, "CFG-1473", "分支选择"],
["theme", "colors.thinkingXhigh", "union", null, "CFG-1476", "分支选择"],
["theme", "colors.thinkingMax", "union", null, "CFG-1479", "分支选择"],
["theme", "colors.bashMode", "union", null, "CFG-1482", "分支选择"],
["theme", "export", "object", null, "CFG-1485", "分组或动态行"],
["theme", "export.pageBg", "union", null, "CFG-1486", "分支选择"],
["theme", "export.cardBg", "union", null, "CFG-1489", "分支选择"],
["theme", "export.infoBg", "union", null, "CFG-1492", "分支选择"],
["extra1", "settings.json", "reference", null, "CFG-1495", "只读"],
["extra1", "models.json", "reference", null, "CFG-1496", "只读"],
["extra1", "mcp.json", "reference", null, "CFG-1497", "只读"],
["extra1", "keybindings.json", "reference", null, "CFG-1498", "只读"],
["extra1", "主题、指令、资源", "reference", null, "CFG-1499", "只读"],
["extra1", "凭据与 trust", "reference", null, "CFG-1500", "只读"],
["extra1", "环境和 CLI", "reference", null, "CFG-1501", "只读"],
["extra4", "auth.json", "reference", null, "CFG-1502", "只读"],
["extra4", "mcp-auth.json", "reference", null, "CFG-1503", "只读"],
["extra4", "trust.json", "reference", null, "CFG-1504", "只读"],
["extra4", "models-store.json", "reference", null, "CFG-1505", "只读"],
["extra4", "用户、祖先、项目指令", "reference", null, "CFG-1506", "只读"],
["extra4", "SYSTEM.md", "reference", null, "CFG-1507", "只读"],
["extra4", "APPEND_SYSTEM.md", "reference", null, "CFG-1508", "只读"],
["extra4", "extensions/", "reference", null, "CFG-1509", "只读"],
["extra4", "skills/", "reference", null, "CFG-1510", "只读"],
["extra4", ".agents/skills", "reference", null, "CFG-1511", "只读"],
["extra4", "prompts/", "reference", null, "CFG-1512", "只读"],
["extra4", "Package package.json", "reference", null, "CFG-1513", "只读"],
["extra4", "package.json", "reference", null, "CFG-1514", "只读"],
["extra4", "themes/*.json", "reference", null, "CFG-1515", "只读"],
["extra5", "初始消息、@path、stdin、--", "reference", null, "CFG-1516", "只读"],
["extra5", "@path", "reference", null, "CFG-1517", "只读"],
["extra5", "--", "reference", null, "CFG-1518", "只读"],
["extra5", "-p/--print", "reference", null, "CFG-1519", "只读"],
["extra5", "--mode text/json/rpc", "reference", null, "CFG-1520", "只读"],
["extra5", "--export <input> [output]", "reference", null, "CFG-1521", "只读"],
["extra5", "--model", "reference", null, "CFG-1522", "只读"],
["extra5", "--provider", "reference", null, "CFG-1523", "只读"],
["extra5", "--models", "reference", null, "CFG-1524", "只读"],
["extra5", "--thinking", "reference", null, "CFG-1525", "只读"],
["extra5", "--list-models", "reference", null, "CFG-1526", "只读"],
["extra5", "--api-key <key>", "reference", null, "CFG-1527", "只读"],
["extra5", "-c/--continue", "reference", null, "CFG-1528", "只读"],
["extra5", "-r/--resume", "reference", null, "CFG-1529", "只读"],
["extra5", "--session", "reference", null, "CFG-1530", "只读"],
["extra5", "--session-id", "reference", null, "CFG-1531", "只读"],
["extra5", "--fork", "reference", null, "CFG-1532", "只读"],
["extra5", "--session-dir", "reference", null, "CFG-1533", "只读"],
["extra5", "--agent-dir", "reference", null, "CFG-1534", "只读"],
["extra5", "--no-session", "reference", null, "CFG-1535", "只读"],
["extra5", "-n/--name", "reference", null, "CFG-1536", "只读"],
["extra5", "-t/--tools", "reference", null, "CFG-1537", "只读"],
["extra5", "-xt/--exclude-tools", "reference", null, "CFG-1538", "只读"],
["extra5", "-nt/--no-tools", "reference", null, "CFG-1539", "只读"],
["extra5", "-nbt/--no-builtin-tools", "reference", null, "CFG-1540", "只读"],
["extra5", "-e/--extension", "reference", null, "CFG-1541", "只读"],
["extra5", "-ne/--no-extensions", "reference", null, "CFG-1542", "只读"],
["extra5", "--no-mcp", "reference", null, "CFG-1543", "只读"],
["extra5", "--skill", "reference", null, "CFG-1544", "只读"],
["extra5", "-ns/--no-skills", "reference", null, "CFG-1545", "只读"],
["extra5", "--prompt-template", "reference", null, "CFG-1546", "只读"],
["extra5", "-np/--no-prompt-templates", "reference", null, "CFG-1547", "只读"],
["extra5", "--theme", "reference", null, "CFG-1548", "只读"],
["extra5", "--use-theme", "reference", null, "CFG-1549", "只读"],
["extra5", "--no-themes", "reference", null, "CFG-1550", "只读"],
["extra5", "--system-prompt", "reference", null, "CFG-1551", "只读"],
["extra5", "--append-system-prompt", "reference", null, "CFG-1552", "只读"],
["extra5", "-nc/--no-context-files", "reference", null, "CFG-1553", "只读"],
["extra5", "-a/--approve", "reference", null, "CFG-1554", "只读"],
["extra5", "-na/--no-approve", "reference", null, "CFG-1555", "只读"],
["extra5", "--offline", "reference", null, "CFG-1556", "只读"],
["extra5", "--tui-mode", "reference", null, "CFG-1557", "只读"],
["extra5", "--verbose", "reference", null, "CFG-1558", "只读"],
["extra5", "-h/--help", "reference", null, "CFG-1559", "只读"],
["extra5", "-v/--version", "reference", null, "CFG-1560", "只读"],
["extra5", "pi install/remove/uninstall/list/config/update", "reference", null, "CFG-1561", "只读"],
["extra5", "pi auth", "reference", null, "CFG-1562", "只读"],
["extra5", "pi mcp", "reference", null, "CFG-1563", "只读"],
["extra5", "PI_CODING_AGENT_DIR", "reference", null, "CFG-1564", "只读"],
["extra5", "PI_CODING_AGENT_SESSION_DIR", "reference", null, "CFG-1565", "只读"],
["extra5", "PI_PACKAGE_DIR", "reference", null, "CFG-1566", "只读"],
["extra5", "PI_OFFLINE", "reference", null, "CFG-1567", "只读"],
["extra5", "PI_SKIP_VERSION_CHECK", "reference", null, "CFG-1568", "只读"],
["extra5", "PI_SELF_UPDATE_COMMAND", "reference", null, "CFG-1569", "只读"],
["extra5", "PI_CODEMODE_MAX_WORKERS", "reference", null, "CFG-1570", "只读"],
["extra5", "PI_CACHE_RETENTION", "reference", null, "CFG-1571", "只读"],
["extra5", "PI_SHARE_VIEWER_URL", "reference", null, "CFG-1572", "只读"],
["extra5", "PI_RADIUS_GATEWAY", "reference", null, "CFG-1573", "只读"],
["extra5", "PI_CLEAR_ON_SHRINK", "reference", null, "CFG-1574", "只读"],
["extra5", "PI_HARDWARE_CURSOR", "reference", null, "CFG-1575", "只读"],
["extra5", "PI_TUI_ESC_TIMEOUT", "reference", null, "CFG-1576", "只读"],
["extra5", "PI_CLIPBOARD_OSC52", "reference", null, "CFG-1577", "只读"],
["extra5", "PI_HYPERLINKS", "reference", null, "CFG-1578", "只读"],
["extra5", "PI_PROGRAM_STATUS", "reference", null, "CFG-1579", "只读"],
["extra5", "PI_IMAGE_PROTOCOL", "reference", null, "CFG-1580", "只读"],
["extra5", "PI_TRUE_COLOR", "reference", null, "CFG-1581", "只读"],
["extra5", "OSC7577_TOKEN", "reference", null, "CFG-1582", "只读"],
["extra5", "VISUAL", "reference", null, "CFG-1583", "只读"],
["extra5", "EDITOR", "reference", null, "CFG-1584", "只读"],
["extra5", "HTTP_PROXY", "reference", null, "CFG-1585", "只读"],
["extra5", "HTTPS_PROXY", "reference", null, "CFG-1586", "只读"],
["extra5", "AI_AGENT", "reference", null, "CFG-1587", "只读"],
["extra5", "PI_CODING_AGENT", "reference", null, "CFG-1588", "只读"],
["extra5", "PI_SESSION_ID", "reference", null, "CFG-1589", "只读"],
["extra5", "PI_SESSION_FILE", "reference", null, "CFG-1590", "只读"],
["extra5", "PI_PROVIDER", "reference", null, "CFG-1591", "只读"],
["extra5", "PI_MODEL", "reference", null, "CFG-1592", "只读"],
["extra5", "PI_REASONING_LEVEL", "reference", null, "CFG-1593", "只读"],
["extra5", "LLAMA_BASE_URL", "reference", null, "CFG-1594", "只读"],
["extra5", "LLAMA_API_KEY", "reference", null, "CFG-1595", "只读"],
["extra5", "HF_TOKEN", "reference", null, "CFG-1596", "只读"],
["extra5", "HF_TOKEN_PATH", "reference", null, "CFG-1597", "只读"],
["extra5", "HF_HOME", "reference", null, "CFG-1598", "只读"],
["extra5", "XDG_CACHE_HOME", "reference", null, "CFG-1599", "只读"],
["extra5", "COLORFGBG", "reference", null, "CFG-1600", "只读"],
["extra5", "通用 key 环境映射", "reference", null, "CFG-1601", "只读"],
["extra5", "常用内置", "reference", null, "CFG-1602", "只读"],
["extra5", "其它内置与兼容服务", "reference", null, "CFG-1603", "只读"],
["extra5", "Qwen、Xiaomi", "reference", null, "CFG-1604", "只读"],
["extra5", "Anthropic", "reference", null, "CFG-1605", "只读"],
["extra5", "Azure", "reference", null, "CFG-1606", "只读"],
["extra5", "AWS Bedrock", "reference", null, "CFG-1607", "只读"],
["extra5", "Cloudflare", "reference", null, "CFG-1608", "只读"],
["extra5", "Google Vertex AI", "reference", null, "CFG-1609", "只读"],
["extra5", "动态扩展及 OAuth/订阅", "reference", null, "CFG-1610", "只读"],
["extra6", "ui.locale", "reference", null, "CFG-1611", "只读"],
["extra6", "ui.appearance", "reference", null, "CFG-1612", "只读"],
["extra6", "ui.fontScale", "reference", null, "CFG-1613", "只读"],
["extra6", "ui.reduceMotion", "reference", null, "CFG-1614", "只读"],
["extra6", "ui.keybindings", "reference", null, "CFG-1615", "只读"],
["extra6", "workspace.profileId", "reference", null, "CFG-1616", "只读"],
["extra6", "workspace.activeMode", "reference", null, "CFG-1617", "只读"],
["extra6", "workspace.permissions", "reference", null, "CFG-1618", "只读"],
["extra6", "workspace.networkRules", "reference", null, "CFG-1619", "只读"],
["extra6", "privacy.indexContent", "reference", null, "CFG-1620", "只读"],
["extra6", "privacy.diagnosticRetentionDays", "reference", null, "CFG-1621", "只读"],
["extra6", "updates.channel", "reference", null, "CFG-1622", "只读"],
["extra6", "credentials.ref", "reference", null, "CFG-1623", "只读"]
];

const branchIds = {
 "CFG-0010": [
  "CFG-0011",
  "CFG-0012",
  "CFG-0013",
  "CFG-0014"
 ],
 "CFG-0015": [
  "CFG-0016",
  "CFG-0017",
  "CFG-0018"
 ],
 "CFG-0019": [
  "CFG-0020",
  "CFG-0021"
 ],
 "CFG-0022": [
  "CFG-0023",
  "CFG-0024"
 ],
 "CFG-0050": [
  "CFG-0051",
  "CFG-0052"
 ],
 "CFG-0053": [
  "CFG-0054",
  "CFG-0055",
  "CFG-0056"
 ],
 "CFG-0066": [
  "CFG-0067",
  "CFG-0068"
 ],
 "CFG-0082": [
  "CFG-0083",
  "CFG-0085"
 ],
 "CFG-0099": [
  "CFG-0100",
  "CFG-0101"
 ],
 "CFG-0102": [
  "CFG-0103",
  "CFG-0104",
  "CFG-0105",
  "CFG-0106"
 ],
 "CFG-0107": [
  "CFG-0108",
  "CFG-0109"
 ],
 "CFG-0117": [
  "CFG-0118",
  "CFG-0119",
  "CFG-0120"
 ],
 "CFG-0121": [
  "CFG-0122",
  "CFG-0123",
  "CFG-0124",
  "CFG-0125",
  "CFG-0126"
 ],
 "CFG-0133": [
  "CFG-0134",
  "CFG-0135"
 ],
 "CFG-0140": [
  "CFG-0141",
  "CFG-0142",
  "CFG-0143"
 ],
 "CFG-0152": [
  "CFG-0153",
  "CFG-0154"
 ],
 "CFG-0158": [
  "CFG-0159",
  "CFG-0160"
 ],
 "CFG-0161": [
  "CFG-0162",
  "CFG-0163",
  "CFG-0164"
 ],
 "CFG-0165": [
  "CFG-0166",
  "CFG-0167"
 ],
 "CFG-0168": [
  "CFG-0169",
  "CFG-0170"
 ],
 "CFG-0171": [
  "CFG-0172",
  "CFG-0173"
 ],
 "CFG-0174": [
  "CFG-0175",
  "CFG-0176",
  "CFG-0177"
 ],
 "CFG-0179": [
  "CFG-0180",
  "CFG-0181"
 ],
 "CFG-0182": [
  "CFG-0183",
  "CFG-0184"
 ],
 "CFG-0190": [
  "CFG-0191",
  "CFG-0218",
  "CFG-0258"
 ],
 "CFG-0192": [
  "CFG-0219",
  "CFG-0220",
  "CFG-0221"
 ],
 "CFG-0199": [
  "CFG-0239"
 ],
 "CFG-0200": [
  "CFG-0240",
  "CFG-0259"
 ],
 "CFG-0201": [
  "CFG-0241"
 ],
 "CFG-0202": [
  "CFG-0203",
  "CFG-0204",
  "CFG-0242",
  "CFG-0243",
  "CFG-0244"
 ],
 "CFG-0205": [
  "CFG-0206",
  "CFG-0207",
  "CFG-0208",
  "CFG-0209",
  "CFG-0210",
  "CFG-0245",
  "CFG-0246",
  "CFG-0247",
  "CFG-0248",
  "CFG-0249",
  "CFG-0250",
  "CFG-0260",
  "CFG-0261",
  "CFG-0262",
  "CFG-0263",
  "CFG-0264",
  "CFG-0265"
 ],
 "CFG-0211": [
  "CFG-0251",
  "CFG-0266"
 ],
 "CFG-0212": [
  "CFG-0213",
  "CFG-0214",
  "CFG-0215",
  "CFG-0216",
  "CFG-0217",
  "CFG-0252",
  "CFG-0253",
  "CFG-0254",
  "CFG-0255",
  "CFG-0256",
  "CFG-0257",
  "CFG-0267",
  "CFG-0268",
  "CFG-0269",
  "CFG-0270",
  "CFG-0271",
  "CFG-0272"
 ],
 "CFG-0232": [
  "CFG-0233",
  "CFG-0234",
  "CFG-0235"
 ],
 "CFG-0290": [
  "CFG-0291",
  "CFG-0292"
 ],
 "CFG-0299": [
  "CFG-0300",
  "CFG-0301",
  "CFG-0302",
  "CFG-0303",
  "CFG-0304",
  "CFG-0305",
  "CFG-0306",
  "CFG-0307",
  "CFG-0308",
  "CFG-0309",
  "CFG-0310"
 ],
 "CFG-0312": [
  "CFG-0313",
  "CFG-0314",
  "CFG-0315",
  "CFG-0316",
  "CFG-0317"
 ],
 "CFG-0318": [
  "CFG-0319",
  "CFG-0320",
  "CFG-0321"
 ],
 "CFG-0324": [
  "CFG-0325",
  "CFG-0326",
  "CFG-0327",
  "CFG-0328",
  "CFG-0329"
 ],
 "CFG-0330": [
  "CFG-0331",
  "CFG-0332",
  "CFG-0333"
 ],
 "CFG-0338": [
  "CFG-0339",
  "CFG-0340"
 ],
 "CFG-0351": [
  "CFG-0352",
  "CFG-0353"
 ],
 "CFG-0355": [
  "CFG-0356",
  "CFG-0357"
 ],
 "CFG-0359": [
  "CFG-0360",
  "CFG-0361"
 ],
 "CFG-0362": [
  "CFG-0363",
  "CFG-0364"
 ],
 "CFG-0365": [
  "CFG-0366",
  "CFG-0367"
 ],
 "CFG-0368": [
  "CFG-0369",
  "CFG-0370"
 ],
 "CFG-0371": [
  "CFG-0372",
  "CFG-0373"
 ],
 "CFG-0374": [
  "CFG-0375",
  "CFG-0376"
 ],
 "CFG-0381": [
  "CFG-0382",
  "CFG-0383"
 ],
 "CFG-0394": [
  "CFG-0395",
  "CFG-0396",
  "CFG-0397"
 ],
 "CFG-0405": [
  "CFG-0406",
  "CFG-0407",
  "CFG-0408"
 ],
 "CFG-0409": [
  "CFG-0410",
  "CFG-0411",
  "CFG-0412"
 ],
 "CFG-0446": [
  "CFG-0447",
  "CFG-0448",
  "CFG-0449"
 ],
 "CFG-0461": [
  "CFG-0462",
  "CFG-0463"
 ],
 "CFG-0464": [
  "CFG-0465",
  "CFG-0466"
 ],
 "CFG-0467": [
  "CFG-0468",
  "CFG-0469"
 ],
 "CFG-0470": [
  "CFG-0471",
  "CFG-0472"
 ],
 "CFG-0473": [
  "CFG-0474",
  "CFG-0475"
 ],
 "CFG-0476": [
  "CFG-0477",
  "CFG-0478"
 ],
 "CFG-0479": [
  "CFG-0480",
  "CFG-0481"
 ],
 "CFG-0537": [
  "CFG-0538",
  "CFG-0539"
 ],
 "CFG-0546": [
  "CFG-0547",
  "CFG-0548",
  "CFG-0549",
  "CFG-0550",
  "CFG-0551",
  "CFG-0552",
  "CFG-0553",
  "CFG-0554",
  "CFG-0555",
  "CFG-0556",
  "CFG-0557"
 ],
 "CFG-0559": [
  "CFG-0560",
  "CFG-0561",
  "CFG-0562",
  "CFG-0563",
  "CFG-0564"
 ],
 "CFG-0565": [
  "CFG-0566",
  "CFG-0567",
  "CFG-0568"
 ],
 "CFG-0571": [
  "CFG-0572",
  "CFG-0573",
  "CFG-0574",
  "CFG-0575",
  "CFG-0576"
 ],
 "CFG-0577": [
  "CFG-0578",
  "CFG-0579",
  "CFG-0580"
 ],
 "CFG-0585": [
  "CFG-0586",
  "CFG-0587"
 ],
 "CFG-0598": [
  "CFG-0599",
  "CFG-0600"
 ],
 "CFG-0602": [
  "CFG-0603",
  "CFG-0604"
 ],
 "CFG-0606": [
  "CFG-0607",
  "CFG-0608"
 ],
 "CFG-0609": [
  "CFG-0610",
  "CFG-0611"
 ],
 "CFG-0612": [
  "CFG-0613",
  "CFG-0614"
 ],
 "CFG-0615": [
  "CFG-0616",
  "CFG-0617"
 ],
 "CFG-0618": [
  "CFG-0619",
  "CFG-0620"
 ],
 "CFG-0621": [
  "CFG-0622",
  "CFG-0623"
 ],
 "CFG-0628": [
  "CFG-0629",
  "CFG-0630"
 ],
 "CFG-0641": [
  "CFG-0642",
  "CFG-0643",
  "CFG-0644"
 ],
 "CFG-0652": [
  "CFG-0653",
  "CFG-0654",
  "CFG-0655"
 ],
 "CFG-0656": [
  "CFG-0657",
  "CFG-0658",
  "CFG-0659"
 ],
 "CFG-0693": [
  "CFG-0694",
  "CFG-0695",
  "CFG-0696"
 ],
 "CFG-0704": [
  "CFG-0705",
  "CFG-0706"
 ],
 "CFG-0707": [
  "CFG-0708",
  "CFG-0709"
 ],
 "CFG-0710": [
  "CFG-0711",
  "CFG-0712"
 ],
 "CFG-0713": [
  "CFG-0714",
  "CFG-0715"
 ],
 "CFG-0716": [
  "CFG-0717",
  "CFG-0718"
 ],
 "CFG-0719": [
  "CFG-0720",
  "CFG-0721"
 ],
 "CFG-0722": [
  "CFG-0723",
  "CFG-0724"
 ],
 "CFG-0780": [
  "CFG-0781",
  "CFG-0782"
 ],
 "CFG-0789": [
  "CFG-0790",
  "CFG-0791",
  "CFG-0792",
  "CFG-0793",
  "CFG-0794",
  "CFG-0795",
  "CFG-0796",
  "CFG-0797",
  "CFG-0798",
  "CFG-0799",
  "CFG-0800"
 ],
 "CFG-0802": [
  "CFG-0803",
  "CFG-0804",
  "CFG-0805",
  "CFG-0806",
  "CFG-0807"
 ],
 "CFG-0808": [
  "CFG-0809",
  "CFG-0810",
  "CFG-0811"
 ],
 "CFG-0814": [
  "CFG-0815",
  "CFG-0816",
  "CFG-0817",
  "CFG-0818",
  "CFG-0819"
 ],
 "CFG-0820": [
  "CFG-0821",
  "CFG-0822",
  "CFG-0823"
 ],
 "CFG-0828": [
  "CFG-0829",
  "CFG-0830"
 ],
 "CFG-0841": [
  "CFG-0842",
  "CFG-0843"
 ],
 "CFG-0845": [
  "CFG-0846",
  "CFG-0847"
 ],
 "CFG-0849": [
  "CFG-0850",
  "CFG-0851"
 ],
 "CFG-0852": [
  "CFG-0853",
  "CFG-0854"
 ],
 "CFG-0855": [
  "CFG-0856",
  "CFG-0857"
 ],
 "CFG-0858": [
  "CFG-0859",
  "CFG-0860"
 ],
 "CFG-0861": [
  "CFG-0862",
  "CFG-0863"
 ],
 "CFG-0864": [
  "CFG-0865",
  "CFG-0866"
 ],
 "CFG-0871": [
  "CFG-0872",
  "CFG-0873"
 ],
 "CFG-0884": [
  "CFG-0885",
  "CFG-0886",
  "CFG-0887"
 ],
 "CFG-0895": [
  "CFG-0896",
  "CFG-0897",
  "CFG-0898"
 ],
 "CFG-0899": [
  "CFG-0900",
  "CFG-0901",
  "CFG-0902"
 ],
 "CFG-0936": [
  "CFG-0937",
  "CFG-0938",
  "CFG-0939"
 ],
 "CFG-0943": [
  "CFG-0944",
  "CFG-0945"
 ],
 "CFG-0947": [
  "CFG-0948",
  "CFG-0949"
 ],
 "CFG-0951": [
  "CFG-0952",
  "CFG-0953"
 ],
 "CFG-0955": [
  "CFG-0956",
  "CFG-0957"
 ],
 "CFG-0959": [
  "CFG-0960",
  "CFG-0961"
 ],
 "CFG-0963": [
  "CFG-0964",
  "CFG-0965"
 ],
 "CFG-0967": [
  "CFG-0968",
  "CFG-0969"
 ],
 "CFG-0971": [
  "CFG-0972",
  "CFG-0973"
 ],
 "CFG-0975": [
  "CFG-0976",
  "CFG-0977"
 ],
 "CFG-0979": [
  "CFG-0980",
  "CFG-0981"
 ],
 "CFG-0983": [
  "CFG-0984",
  "CFG-0985"
 ],
 "CFG-0987": [
  "CFG-0988",
  "CFG-0989"
 ],
 "CFG-0991": [
  "CFG-0992",
  "CFG-0993"
 ],
 "CFG-0995": [
  "CFG-0996",
  "CFG-0997"
 ],
 "CFG-0999": [
  "CFG-1000",
  "CFG-1001"
 ],
 "CFG-1003": [
  "CFG-1004",
  "CFG-1005"
 ],
 "CFG-1007": [
  "CFG-1008",
  "CFG-1009"
 ],
 "CFG-1011": [
  "CFG-1012",
  "CFG-1013"
 ],
 "CFG-1015": [
  "CFG-1016",
  "CFG-1017"
 ],
 "CFG-1019": [
  "CFG-1020",
  "CFG-1021"
 ],
 "CFG-1023": [
  "CFG-1024",
  "CFG-1025"
 ],
 "CFG-1027": [
  "CFG-1028",
  "CFG-1029"
 ],
 "CFG-1031": [
  "CFG-1032",
  "CFG-1033"
 ],
 "CFG-1035": [
  "CFG-1036",
  "CFG-1037"
 ],
 "CFG-1039": [
  "CFG-1040",
  "CFG-1041"
 ],
 "CFG-1043": [
  "CFG-1044",
  "CFG-1045"
 ],
 "CFG-1047": [
  "CFG-1048",
  "CFG-1049"
 ],
 "CFG-1051": [
  "CFG-1052",
  "CFG-1053"
 ],
 "CFG-1055": [
  "CFG-1056",
  "CFG-1057"
 ],
 "CFG-1059": [
  "CFG-1060",
  "CFG-1061"
 ],
 "CFG-1063": [
  "CFG-1064",
  "CFG-1065"
 ],
 "CFG-1067": [
  "CFG-1068",
  "CFG-1069"
 ],
 "CFG-1071": [
  "CFG-1072",
  "CFG-1073"
 ],
 "CFG-1075": [
  "CFG-1076",
  "CFG-1077"
 ],
 "CFG-1079": [
  "CFG-1080",
  "CFG-1081"
 ],
 "CFG-1083": [
  "CFG-1084",
  "CFG-1085"
 ],
 "CFG-1087": [
  "CFG-1088",
  "CFG-1089"
 ],
 "CFG-1091": [
  "CFG-1092",
  "CFG-1093"
 ],
 "CFG-1095": [
  "CFG-1096",
  "CFG-1097"
 ],
 "CFG-1099": [
  "CFG-1100",
  "CFG-1101"
 ],
 "CFG-1103": [
  "CFG-1104",
  "CFG-1105"
 ],
 "CFG-1107": [
  "CFG-1108",
  "CFG-1109"
 ],
 "CFG-1111": [
  "CFG-1112",
  "CFG-1113"
 ],
 "CFG-1115": [
  "CFG-1116",
  "CFG-1117"
 ],
 "CFG-1119": [
  "CFG-1120",
  "CFG-1121"
 ],
 "CFG-1123": [
  "CFG-1124",
  "CFG-1125"
 ],
 "CFG-1127": [
  "CFG-1128",
  "CFG-1129"
 ],
 "CFG-1131": [
  "CFG-1132",
  "CFG-1133"
 ],
 "CFG-1135": [
  "CFG-1136",
  "CFG-1137"
 ],
 "CFG-1139": [
  "CFG-1140",
  "CFG-1141"
 ],
 "CFG-1143": [
  "CFG-1144",
  "CFG-1145"
 ],
 "CFG-1147": [
  "CFG-1148",
  "CFG-1149"
 ],
 "CFG-1151": [
  "CFG-1152",
  "CFG-1153"
 ],
 "CFG-1155": [
  "CFG-1156",
  "CFG-1157"
 ],
 "CFG-1159": [
  "CFG-1160",
  "CFG-1161"
 ],
 "CFG-1163": [
  "CFG-1164",
  "CFG-1165"
 ],
 "CFG-1167": [
  "CFG-1168",
  "CFG-1169"
 ],
 "CFG-1171": [
  "CFG-1172",
  "CFG-1173"
 ],
 "CFG-1175": [
  "CFG-1176",
  "CFG-1177"
 ],
 "CFG-1179": [
  "CFG-1180",
  "CFG-1181"
 ],
 "CFG-1183": [
  "CFG-1184",
  "CFG-1185"
 ],
 "CFG-1187": [
  "CFG-1188",
  "CFG-1189"
 ],
 "CFG-1191": [
  "CFG-1192",
  "CFG-1193"
 ],
 "CFG-1195": [
  "CFG-1196",
  "CFG-1197"
 ],
 "CFG-1199": [
  "CFG-1200",
  "CFG-1201"
 ],
 "CFG-1203": [
  "CFG-1204",
  "CFG-1205"
 ],
 "CFG-1207": [
  "CFG-1208",
  "CFG-1209"
 ],
 "CFG-1211": [
  "CFG-1212",
  "CFG-1213"
 ],
 "CFG-1215": [
  "CFG-1216",
  "CFG-1217"
 ],
 "CFG-1219": [
  "CFG-1220",
  "CFG-1221"
 ],
 "CFG-1223": [
  "CFG-1224",
  "CFG-1225"
 ],
 "CFG-1227": [
  "CFG-1228",
  "CFG-1229"
 ],
 "CFG-1231": [
  "CFG-1232",
  "CFG-1233"
 ],
 "CFG-1235": [
  "CFG-1236",
  "CFG-1237"
 ],
 "CFG-1239": [
  "CFG-1240",
  "CFG-1241"
 ],
 "CFG-1243": [
  "CFG-1244",
  "CFG-1245"
 ],
 "CFG-1247": [
  "CFG-1248",
  "CFG-1249"
 ],
 "CFG-1251": [
  "CFG-1252",
  "CFG-1253"
 ],
 "CFG-1255": [
  "CFG-1256",
  "CFG-1257"
 ],
 "CFG-1259": [
  "CFG-1260",
  "CFG-1261"
 ],
 "CFG-1263": [
  "CFG-1264",
  "CFG-1265"
 ],
 "CFG-1267": [
  "CFG-1268",
  "CFG-1269"
 ],
 "CFG-1271": [
  "CFG-1272",
  "CFG-1273"
 ],
 "CFG-1275": [
  "CFG-1276",
  "CFG-1277"
 ],
 "CFG-1279": [
  "CFG-1280",
  "CFG-1281"
 ],
 "CFG-1283": [
  "CFG-1284",
  "CFG-1285"
 ],
 "CFG-1287": [
  "CFG-1288",
  "CFG-1289"
 ],
 "CFG-1291": [
  "CFG-1292",
  "CFG-1293"
 ],
 "CFG-1295": [
  "CFG-1296",
  "CFG-1297"
 ],
 "CFG-1299": [
  "CFG-1300",
  "CFG-1301"
 ],
 "CFG-1303": [
  "CFG-1304",
  "CFG-1305"
 ],
 "CFG-1309": [
  "CFG-1310",
  "CFG-1311"
 ],
 "CFG-1313": [
  "CFG-1314",
  "CFG-1315"
 ],
 "CFG-1317": [
  "CFG-1318",
  "CFG-1319"
 ],
 "CFG-1320": [
  "CFG-1321",
  "CFG-1322"
 ],
 "CFG-1323": [
  "CFG-1324",
  "CFG-1325"
 ],
 "CFG-1326": [
  "CFG-1327",
  "CFG-1328"
 ],
 "CFG-1329": [
  "CFG-1330",
  "CFG-1331"
 ],
 "CFG-1332": [
  "CFG-1333",
  "CFG-1334"
 ],
 "CFG-1335": [
  "CFG-1336",
  "CFG-1337"
 ],
 "CFG-1338": [
  "CFG-1339",
  "CFG-1340"
 ],
 "CFG-1341": [
  "CFG-1342",
  "CFG-1343"
 ],
 "CFG-1344": [
  "CFG-1345",
  "CFG-1346"
 ],
 "CFG-1347": [
  "CFG-1348",
  "CFG-1349"
 ],
 "CFG-1350": [
  "CFG-1351",
  "CFG-1352"
 ],
 "CFG-1353": [
  "CFG-1354",
  "CFG-1355"
 ],
 "CFG-1356": [
  "CFG-1357",
  "CFG-1358"
 ],
 "CFG-1359": [
  "CFG-1360",
  "CFG-1361"
 ],
 "CFG-1362": [
  "CFG-1363",
  "CFG-1364"
 ],
 "CFG-1365": [
  "CFG-1366",
  "CFG-1367"
 ],
 "CFG-1368": [
  "CFG-1369",
  "CFG-1370"
 ],
 "CFG-1371": [
  "CFG-1372",
  "CFG-1373"
 ],
 "CFG-1374": [
  "CFG-1375",
  "CFG-1376"
 ],
 "CFG-1377": [
  "CFG-1378",
  "CFG-1379"
 ],
 "CFG-1380": [
  "CFG-1381",
  "CFG-1382"
 ],
 "CFG-1383": [
  "CFG-1384",
  "CFG-1385"
 ],
 "CFG-1386": [
  "CFG-1387",
  "CFG-1388"
 ],
 "CFG-1389": [
  "CFG-1390",
  "CFG-1391"
 ],
 "CFG-1392": [
  "CFG-1393",
  "CFG-1394"
 ],
 "CFG-1395": [
  "CFG-1396",
  "CFG-1397"
 ],
 "CFG-1398": [
  "CFG-1399",
  "CFG-1400"
 ],
 "CFG-1401": [
  "CFG-1402",
  "CFG-1403"
 ],
 "CFG-1404": [
  "CFG-1405",
  "CFG-1406"
 ],
 "CFG-1407": [
  "CFG-1408",
  "CFG-1409"
 ],
 "CFG-1410": [
  "CFG-1411",
  "CFG-1412"
 ],
 "CFG-1413": [
  "CFG-1414",
  "CFG-1415"
 ],
 "CFG-1416": [
  "CFG-1417",
  "CFG-1418"
 ],
 "CFG-1419": [
  "CFG-1420",
  "CFG-1421"
 ],
 "CFG-1422": [
  "CFG-1423",
  "CFG-1424"
 ],
 "CFG-1425": [
  "CFG-1426",
  "CFG-1427"
 ],
 "CFG-1428": [
  "CFG-1429",
  "CFG-1430"
 ],
 "CFG-1431": [
  "CFG-1432",
  "CFG-1433"
 ],
 "CFG-1434": [
  "CFG-1435",
  "CFG-1436"
 ],
 "CFG-1437": [
  "CFG-1438",
  "CFG-1439"
 ],
 "CFG-1440": [
  "CFG-1441",
  "CFG-1442"
 ],
 "CFG-1443": [
  "CFG-1444",
  "CFG-1445"
 ],
 "CFG-1446": [
  "CFG-1447",
  "CFG-1448"
 ],
 "CFG-1449": [
  "CFG-1450",
  "CFG-1451"
 ],
 "CFG-1452": [
  "CFG-1453",
  "CFG-1454"
 ],
 "CFG-1455": [
  "CFG-1456",
  "CFG-1457"
 ],
 "CFG-1458": [
  "CFG-1459",
  "CFG-1460"
 ],
 "CFG-1461": [
  "CFG-1462",
  "CFG-1463"
 ],
 "CFG-1464": [
  "CFG-1465",
  "CFG-1466"
 ],
 "CFG-1467": [
  "CFG-1468",
  "CFG-1469"
 ],
 "CFG-1470": [
  "CFG-1471",
  "CFG-1472"
 ],
 "CFG-1473": [
  "CFG-1474",
  "CFG-1475"
 ],
 "CFG-1476": [
  "CFG-1477",
  "CFG-1478"
 ],
 "CFG-1479": [
  "CFG-1480",
  "CFG-1481"
 ],
 "CFG-1482": [
  "CFG-1483",
  "CFG-1484"
 ],
 "CFG-1486": [
  "CFG-1487",
  "CFG-1488"
 ],
 "CFG-1489": [
  "CFG-1490",
  "CFG-1491"
 ],
 "CFG-1492": [
  "CFG-1493",
  "CFG-1494"
 ]
};
