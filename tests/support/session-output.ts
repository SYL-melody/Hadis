import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { createReadToolDefinition, SessionManager } from "@earendil-works/pi-coding-agent";
import { expect, type Page } from "@playwright/test";
import { localModelId, localProviderId } from "../../packages/contracts/local-model.js";

const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0,
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } };
const marker = { live: "P13_SELECTED_REPLY", sibling: "P13_PRIVATE_SIBLING", tool: "P13_PRIVATE_TOOL_RESULT",
  config: "P13_SYNTHETIC_CONFIG_SECRET", olderSystem: "P13_HISTORIC_SYSTEM" };
function fixtureTree(root: string) {
  const manager = SessionManager.inMemory(root);
  manager.appendModelChange(localProviderId, localModelId);
  manager.appendThinkingLevelChange("off");
  const { name, description, parameters } = createReadToolDefinition(root);
  manager.appendMessage({ role: "system", content: marker.olderSystem, timestamp: 1, toolsAdded: [{ name, description, parameters }] });
  function answer(text: string) {
    return manager.appendMessage({ role: "assistant", content: [{ type: "text", text }], api: "openai-completions", provider: localProviderId,
      model: localModelId, stopReason: "stop", usage, timestamp: Date.now() });
  }
  manager.appendMessage({ role: "user", content: "P13 shared conversation", timestamp: 2 });
  const shared = answer("P13 shared response");
  manager.appendMessage({ role: "user", content: "P13 selected branch", timestamp: 3 });
  const selected = answer(marker.live);
  manager.branch(shared);
  manager.appendMessage({ role: "user", content: marker.sibling, timestamp: 4 });
  const call = "call_p13_private";
  manager.appendMessage({ role: "assistant", content: [{ type: "toolCall", id: call, name, arguments: { path: "sample.txt" } }],
    api: "openai-completions", provider: localProviderId, model: localModelId, stopReason: "toolUse", usage, timestamp: 5 });
  manager.appendMessage({ role: "toolResult", toolCallId: call, toolName: name, content: [{ type: "text", text: marker.tool }],
    isError: false, details: { test: true }, timestamp: 6 });
  const saved = answer("P13 saved sibling reply");
  manager.appendCustomEntry("export-fixture", { preserved: true });
  return { selected, saved, leaf: manager.getLeafId(),
    text: `${[manager.getHeader(), ...manager.getEntries()].map((entry) => JSON.stringify(entry)).join("\n")}\n` };
}

async function owned(page: Page, appData: string) {
  const id = await page.getByTestId("status").getAttribute("data-session-id");
  expect(id).toBeTruthy();
  const dir = join(appData, "m0-2", "sessions");
  const path = (await readdir(dir, { recursive: true })).find((entry) => entry.endsWith(`${id}.jsonl`));
  expect(path).toBeTruthy();
  return { id, path: join(dir, path ?? "") };
}

function payload(html: Buffer) {
  const encoded = /<script id="session-data" type="application\/json">([^<]+)<\/script>/.exec(html.toString("utf8"))?.[1];
  expect(encoded).toBeTruthy();
  return JSON.parse(Buffer.from(encoded ?? "", "base64").toString("utf8"));
}

export { fixtureTree, marker, owned, payload };
