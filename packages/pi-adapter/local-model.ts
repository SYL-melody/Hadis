import { InMemoryCredentialStore } from "@earendil-works/pi-ai";
import { openAICompletionsApi } from "@earendil-works/pi-ai/compat";
import { ModelRuntime } from "@earendil-works/pi-coding-agent";
import { localModelEndpoint, localModelId, localModelKey, localProviderId } from "../contracts/local-model.js";

export { localModelEndpoint } from "../contracts/local-model.js";

export async function createLocalModel(endpoint: string) {
  const url = localModelEndpoint(endpoint);
  const completionUrl = new URL("/v1/chat/completions", url).href;
  const localFetch: typeof fetch = (input, init) => {
    const target = input instanceof Request ? input.url : String(input);
    if (target !== completionUrl) throw new Error("Model request is outside the configured endpoint.");
    return fetch(input, { ...init, redirect: "error" });
  };
  const runtime = await ModelRuntime.create({
    credentials: new InMemoryCredentialStore(),
    modelsPath: null,
    refreshOnCreate: false,
    allowModelNetwork: false,
  });
  runtime.registerProvider(localProviderId, {
    baseUrl: url.href,
    api: "openai-completions",
    apiKey: localModelKey,
    streamSimple: (model, context, options) =>
      openAICompletionsApi().streamSimple(model, context, { ...options, fetch: localFetch }),
    models: [
      {
        id: localModelId,
        name: "Local test model",
        reasoning: false,
        compat: { supportsMidConvoSystemMessages: false, supportsUsageInStreaming: false },
        input: ["text"],
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
        contextWindow: 32768,
        maxTokens: 2048,
      },
    ],
  });
  const model = runtime.getModel(localProviderId, localModelId);
  if (!model) throw new Error("The local test model could not be registered.");
  return { runtime, model };
}
