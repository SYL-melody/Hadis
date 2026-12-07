import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";

const wireRequest = z.object({
  model: z.string().min(1),
  stream: z.literal(true),
  reasoning_effort: z.string().optional(),
  messages: z.array(
    z.object({
      role: z.string(),
      content: z.unknown(),
      tool_call_id: z.string().optional(),
    }),
  ),
  tools: z
    .array(
      z.object({
        type: z.string(),
        function: z
          .object({
            name: z.string(),
            parameters: z.record(z.string(), z.unknown()),
            description: z.string().optional(),
          })
          .passthrough(),
      }),
    )
    .optional(),
});

export type WireRequest = z.infer<typeof wireRequest>;
type Step = (res: ServerResponse) => Promise<void> | void;

function writeChunk(res: ServerResponse, delta: object, finish: string | null = null): void {
  if (res.destroyed) return;
  const body = {
    id: "chatcmpl-hadis-fixture",
    object: "chat.completion.chunk",
    created: 1,
    model: "hadis-test",
    choices: [{ index: 0, delta, finish_reason: finish }],
  };
  res.write(`data: ${JSON.stringify(body)}\n\n`);
}

function complete(res: ServerResponse, reason: string): void {
  if (res.destroyed) return;
  writeChunk(res, {}, reason);
  res.end("data: [DONE]\n\n");
}

export async function startFakeProvider() {
  const requests: WireRequest[] = [];
  const errors: unknown[] = [];
  const steps: Step[] = [];

  async function receive(req: IncomingMessage, res: ServerResponse) {
    try {
      assert.equal(req.method, "POST");
      assert.equal(req.url, "/v1/chat/completions");
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        assert.ok(size <= 1024 * 1024, "fixture request is too large");
        chunks.push(chunk);
      }
      const body = wireRequest.parse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      requests.push(body);
      const step = steps.shift();
      assert.ok(step, "unexpected model request");
      await step(res);
    } catch (error) {
      errors.push(error);
      if (!res.headersSent) res.writeHead(400);
      res.end();
    }
  }
  const server = createServer((req, res) => {
    void receive(req, res);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  function stream(res: ServerResponse) {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
    writeChunk(res, { role: "assistant" });
  }

  function planText(text: string, gate?: Promise<void>) {
    steps.push(async (res) => {
      stream(res);
      const split = Math.floor(text.length / 2);
      writeChunk(res, { content: text.slice(0, split) });
      if (gate) await Promise.race([gate, once(res, "close")]);
      else await delay(25);
      writeChunk(res, { content: text.slice(split) });
      complete(res, "stop");
    });
  }

  function planToolCall(name: string, input: object) {
    const id = ["call", randomUUID().replaceAll("-", "")].join("_");
    const position = requests.length;
    steps.push((res) => {
      stream(res);
      writeChunk(res, {
        tool_calls: [
          { index: 0, id, type: "function", function: { name, arguments: JSON.stringify(input) } },
        ],
      });
      complete(res, "tool_calls");
    });
    return { id, position };
  }

  function planTool(name: string, input: object, response = "Hadis processed the fixture.", gate?: Promise<void>) {
    const call = planToolCall(name, input);
    planText(response, gate);
    return { ...call, response };
  }

  return {
    endpoint: ["http://127.0.0.1:", address.port, "/v1"].join(""),
    requests,
    planText,
    planError(status: number, message: string) {
      steps.push((res) => {
        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: { message, type: "fixture_error" } }));
      });
    },
    planToolCall,
    planTool,
    planRead(path: string, response = "Hadis verified the fixture.", gate?: Promise<void>) {
      return { ...planTool("read", { path }, response, gate), path };
    },
    assertDrained() {
      assert.deepEqual(errors, []);
      assert.equal(steps.length, 0, "unconsumed fixture responses");
    },
    async close() {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
        server.closeAllConnections();
      });
    },
  };
}

export type FakeProvider = Awaited<ReturnType<typeof startFakeProvider>>;
export type ReadRound = ReturnType<FakeProvider["planRead"]>;
