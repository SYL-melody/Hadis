import { InMemoryCredentialStore } from "@earendil-works/pi-ai";
import { openAICompletionsApi } from "@earendil-works/pi-ai/compat";
import { ModelRuntime } from "@earendil-works/pi-coding-agent";

const providerId = "hadis-local";
const modelId = "hadis-test";

export function localModelEndpoint(value: string): URL {
  const url = new URL(value);
  if (
    url.protocol !== "http:" ||
    url.hostname !== "127.0.0.1" ||
    !url.port ||
    url.pathname !== "/v1" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("Use a loopback model endpoint at http://127.0.0.1:<port>/v1.");
  }
  return url;
}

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
  runtime.registerProvider(providerId, {
    baseUrl: url.href,
    api: "openai-completions",
    apiKey: "hadis-synthetic-key",
    streamSimple: (model, context, options) =>
      openAICompletionsApi().streamSimple(model, context, { ...options, fetch: localFetch }),
    models: [
      {
        id: modelId,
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
  const model = runtime.getModel(providerId, modelId);
  if (!model) throw new Error("The local test model could not be registered.");
  return { runtime, model };
}
