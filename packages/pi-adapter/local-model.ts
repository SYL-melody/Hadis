import { InMemoryCredentialStore } from "@earendil-works/pi-ai";
import { openAICompletionsApi } from "@earendil-works/pi-ai/compat";
import { ModelRuntime, resolveModelScopeWithDiagnostics, type ScopedModel } from "@earendil-works/pi-coding-agent";
import { type LocalModelProfile, localModelEndpoint, localModelKey, type ModelChoice } from "../contracts/local-model.js";

export { localModelEndpoint } from "../contracts/local-model.js";

function register(runtime: ModelRuntime, profile: LocalModelProfile) {
  const url = localModelEndpoint(profile.endpoint);
  const completions = new URL("/v1/chat/completions", url).href;
  const localFetch: typeof fetch = (input, init) => {
    const target = input instanceof Request ? input.url : String(input);
    if (target !== completions) throw new Error("Model request is outside the configured endpoint.");
    return fetch(input, { ...init, redirect: "error" });
  };
  runtime.registerProvider(profile.provider, {
    baseUrl: url.href,
    api: "openai-completions",
    apiKey: localModelKey,
    streamSimple: (model, context, options) =>
      openAICompletionsApi().streamSimple(model, context, { ...options, fetch: localFetch }),
    models: [{
      id: profile.modelId,
      name: profile.name,
      reasoning: profile.reasoning,
      compat: { supportsMidConvoSystemMessages: false, supportsUsageInStreaming: false },
      input: profile.images ? ["text", "image"] : ["text"],
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      contextWindow: 32768,
      maxTokens: 2048,
    }],
  });
}

export async function localModelCatalog(profiles: LocalModelProfile[]) {
  const runtime = await ModelRuntime.create({
    credentials: new InMemoryCredentialStore(),
    modelsPath: null,
    refreshOnCreate: false,
    allowModelNetwork: false,
  });
  const registered = new Map<string, LocalModelProfile>();
  function sync(next: LocalModelProfile[]) {
    const changed = new Set<string>();
    for (const [key, previous] of registered) {
      const profile = next.find(({ provider }) => provider === key);
      if (profile && profile.endpoint === previous.endpoint && profile.modelId === previous.modelId &&
          profile.name === previous.name && profile.images === previous.images && profile.reasoning === previous.reasoning) continue;
      runtime.unregisterProvider(key);
      registered.delete(key);
      changed.add(key);
    }
    for (const profile of next) {
      if (registered.has(profile.provider)) continue;
      register(runtime, profile);
      registered.set(profile.provider, profile);
      changed.add(profile.provider);
    }
    return changed;
  }
  function find(choice: ModelChoice) {
    if (registered.get(choice.provider)?.modelId !== choice.modelId) return;
    return runtime.getModel(choice.provider, choice.modelId);
  }
  sync(profiles);
  return {
    runtime, sync, find,
    async scope(patterns: string[]) {
      const resolved = patterns.length ? await resolveModelScopeWithDiagnostics(patterns, runtime) : undefined;
      const eligible = resolved?.scopedModels.filter(({ model }) => find({ provider: model.provider, modelId: model.id }));
      const all = [...registered.values()].flatMap((profile): ScopedModel[] => {
        const model = find(profile);
        return model ? [{ model }] : [];
      });
      return {
        models: eligible?.length ? eligible : all,
        diagnostics: resolved?.diagnostics.map(({ message }) => message) ?? [],
        hasMatches: Boolean(!patterns.length || eligible?.length),
      };
    },
  };
}

export async function probeLocalModel(profile: LocalModelProfile) {
  const catalog = await localModelCatalog([profile]);
  const model = catalog.find(profile);
  if (!model) throw new Error("The configured model could not be registered.");
  const response = await catalog.runtime.completeSimple(model, {
    messages: [{ role: "user", content: "Reply briefly to this Hadis connection test.", timestamp: Date.now() }],
  }, { maxTokens: 32, signal: AbortSignal.timeout(8000), cacheRetention: "none" });
  if (response.stopReason === "error" || response.stopReason === "aborted" ||
      !response.content.some((part) => part.type === "text" && part.text.trim())) {
    throw new Error("The endpoint did not return a usable streaming reply. Check its address and model ID.");
  }
}
