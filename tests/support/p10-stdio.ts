import { appendFileSync } from "node:fs";
import { createInterface } from "node:readline";

const record = (event: object) => appendFileSync("p10.jsonl", JSON.stringify(event) + "\n");
const send = (message: object) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");
let changed = false;

record({ pid: process.pid, argv: process.argv.slice(2), inherited: !!process.env.HADIS_TEST_PARENT });
for await (const line of createInterface({ input: process.stdin })) {
  const { method, id, params, error } = JSON.parse(line);
  if (!method) {
    record({ id, code: error?.code });
    continue;
  }
  record({ method, name: params?.name, uri: params?.uri });
  const reply = (result: object) => send({ id, result });
  switch (method) {
    case "initialize":
      if (process.argv.includes("stall")) break;
      if (process.argv.includes("stateless")) send({ id, error: { code: -32601, message: "Use server/discover" } });
      else
        reply({
          protocolVersion: "2025-11-25",
          serverInfo: { name: "P10", version: "1" },
          capabilities: { tools: { listChanged: true }, resources: {} },
        });
      break;
    case "server/discover":
      reply({
        supportedVersions: ["2026-07-28"],
        serverInfo: { name: "P10", version: "1" },
        capabilities: { tools: { listChanged: true } },
      });
      break;
    case "subscriptions/listen": {
      const _meta = { "io.modelcontextprotocol/subscriptionId": id };
      send({
        method: "notifications/subscriptions/acknowledged",
        params: { _meta, notifications: { toolsListChanged: true } },
      });
      changed = true;
      send({ method: "notifications/tools/list_changed", params: { _meta } });
      break;
    }
    case "notifications/initialized":
      send({ id: "sampling", method: "sampling/createMessage", params: {} });
      send({ id: "input", method: "elicitation/create", params: {} });
      break;
    case "tools/list":
      reply({
        tools: ["echo", "deferredlookup", "nested", "forbidden", "delayed", ...(changed ? ["fresh"] : [])].map((name) => ({
          name,
          description: name + " fixture",
          inputSchema: { type: "object", properties: {} },
          annotations: { readOnlyHint: true },
          _meta: { ui: { resourceUri: "ui://no-auto-render" } },
        })),
      });
      break;
    case "tools/call":
      if (params.name === "delayed") {
        setTimeout(() => reply({ content: [{ type: "text", text: "late" }] }), 1200);
        break;
      }
      reply({ content: [{ type: "text", text: "RECEIVED_" + params.name }] });
      if (!changed && params.name === "echo") {
        changed = true;
        send({ method: "notifications/tools/list_changed" });
      }
      break;
    case "resources/list":
      reply({ resources: [{ name: "Sample", uri: "fixture://sample" }] });
      break;
    case "resources/templates/list":
      reply({ resourceTemplates: [{ name: "Item", uriTemplate: "fixture://items/{id}" }] });
      break;
    case "resources/read":
      reply({ contents: [{ uri: params.uri, text: "P10_RESOURCE" }] });
      break;
  }
}
