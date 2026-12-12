import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { setTimeout as delay } from "node:timers/promises";

interface Options {
  protocol?: "2025-11-25" | "2026-07-28";
  authorizationServer?: string;
  callbackStateMismatch?: boolean;
  streamable?: boolean;
  registration?: "cimd" | "dcr";
  expectedHeader?: string;
}

function reply(res: ServerResponse, body: object, status = 200): void {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

async function read(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    assert.ok(size < 32 * 1024, "MCP fixture request is too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function startFakeMcp(options: Options = {}) {
  const protocol = options.protocol ?? "2025-11-25";
  let origin = "";
  const expectedClient = options.registration === "cimd" ? "https://pi.dev/oauth/client.json" : "hadis-local-fixture";
  const calls: { id: string | number; name: string; tokenGeneration: number }[] = [];
  const methods: string[] = [];
  const cancelled: (number | string)[] = [];
  const disconnected: (number | string)[] = [];
  const errors: string[] = [];
  const secrets: string[] = [];
  const routes: string[] = [];
  const code = randomUUID();
  secrets.push(code);
  let grant: { challenge: string; redirect: string } | undefined;
  let generation = 0;
  let authorizeCount = 0;
  let exchanges = 0;
  let refreshes = 0;
  let refreshActive = 0;
  let maxRefreshActive = 0;
  let rejected = 0;
  let accessToken = "";
  let refreshToken = "";
  let rejectUntilRefresh = false;
  let challenged = 0;
  const bothRejected = Promise.withResolvers<void>();
  const unblockWait = Promise.withResolvers<void>();

  function issue(res: ServerResponse) {
    generation += 1;
    accessToken = ["HADIS_SYNTHETIC_ACCESS", randomUUID()].join("_");
    refreshToken = ["HADIS_SYNTHETIC_REFRESH", randomUUID()].join("_");
    secrets.push(accessToken, refreshToken);
    reply(res, { access_token: accessToken, refresh_token: refreshToken, token_type: "Bearer", expires_in: 3600, scope: "fixture:read" });
  }

  async function receive(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url ?? "/", origin);
    routes.push([req.method, url.pathname].join(" "));
    if (options.streamable && url.pathname === "/mcp" && req.method === "GET") {
      res.writeHead(405,{ allow:"POST" }).end();
      return;
    }
    if (req.method === "GET") {
      if (url.pathname === "/.well-known/oauth-protected-resource/mcp") {
        return reply(res, { resource: `${origin}/mcp`, authorization_servers: [options.authorizationServer ?? origin] });
      }
      if (url.pathname === "/.well-known/oauth-authorization-server") {
        return reply(res, {
          issuer: origin,
          ...(options.registration ? {
            registration_endpoint:origin + "/register", token_endpoint_auth_methods_supported:["none"],
            authorization_response_iss_parameter_supported:true, client_id_metadata_document_supported:options.registration === "cimd",
          } : {}),
          authorization_endpoint: `${origin}/authorize`,
          token_endpoint: `${origin}/token`,
          response_types_supported: ["code"],
          code_challenge_methods_supported: ["S256"],
        });
      }
      if (url.pathname === "/authorize") {
        assert.equal(url.searchParams.get("client_id"),expectedClient);
        assert.equal(url.searchParams.get("scope"), "fixture:read");
        assert.equal(url.searchParams.get("code_challenge_method"), "S256");
        const challenge = url.searchParams.get("code_challenge");
        const state = url.searchParams.get("state");
        const redirect = new URL(url.searchParams.get("redirect_uri") ?? "");
        assert.ok(challenge && state);
        assert.equal(redirect.protocol, "http:");
        assert.equal(redirect.hostname, "127.0.0.1");
        assert.equal(redirect.pathname, "/callback");
        assert.ok(redirect.port);
        authorizeCount += 1;
        secrets.push(state, challenge);
        grant = { challenge, redirect: redirect.href };
        redirect.search = new URLSearchParams({ code, state: options.callbackStateMismatch ? "incorrect" : state, iss: origin }).toString();
        res.writeHead(302, { location: redirect.href }).end();
        return;
      }
    }
    if (options.registration === "dcr" && req.method === "POST" && url.pathname === "/register") {
      const registration = JSON.parse(await read(req));
      assert.equal(registration.client_name,"pi");
      assert.ok(registration.redirect_uris[0].startsWith("http://127.0.0.1:"));
      return reply(res,{ ...registration,client_id:expectedClient },201);
    }
    if (req.method === "POST" && url.pathname === "/token") {
      const form = new URLSearchParams(await read(req));
      assert.equal(form.get("client_id"),expectedClient);
      if (form.get("grant_type") === "authorization_code") {
        assert.ok(grant && form.get("code") === code && form.get("redirect_uri") === grant.redirect);
        const verifier = form.get("code_verifier");
        assert.ok(verifier?.length);
        assert.ok(createHash("sha256").update(verifier).digest("base64url") === grant.challenge, "PKCE S256 check failed");
        secrets.push(verifier);
        grant = undefined;
        exchanges += 1;
        return issue(res);
      }
      assert.equal(form.get("grant_type"), "refresh_token");
      refreshes += 1;
      refreshActive += 1;
      maxRefreshActive = Math.max(maxRefreshActive, refreshActive);
      try {
        const valid = form.get("refresh_token") === refreshToken;
        await delay(70);
        if (!valid || refreshes !== generation) return reply(res, { error: "invalid_grant" }, 400);
        rejectUntilRefresh = false;
        return issue(res);
      } finally {
        refreshActive -= 1;
      }
    }
    assert.equal(url.pathname, "/mcp");
    assert.equal(req.method, "POST");
    const request = JSON.parse(await read(req));
    assert.equal(request.jsonrpc, "2.0");
    if (options.expectedHeader) {
      assert.ok(req.headers.authorization === options.expectedHeader, "Unexpected test authorization header.");
    } else if (!accessToken || req.headers.authorization !== `Bearer ${accessToken}` || rejectUntilRefresh) {
      if (!options.streamable) assert.ok(typeof req.headers.authorization === "string", "expected the transport to supply OAuth");
      rejected += 1;
      if (rejectUntilRefresh) {
        if (++challenged === 2) bothRejected.resolve();
        await Promise.race([bothRejected.promise, delay(3_000, undefined, { ref: false })]);
      }
      res.writeHead(401, { "www-authenticate": "Bearer error=invalid_token" }).end();
      return;
    }
    methods.push(request.method);
    const serverInfo = { name: "Hadis fixture", version: "1.0" };
    const respond = (result: object) => reply(res, { jsonrpc: "2.0", id: request.id, result });
    switch (request.method) {
      case "initialize": return respond({ protocolVersion: protocol, capabilities: { tools: {} }, serverInfo });
      case "server/discover": return respond({ supportedVersions: [protocol], capabilities: { tools: {} }, serverInfo });
      case "notifications/initialized": res.writeHead(202).end(); return;
      case "notifications/cancelled": cancelled.push(request.params.requestId); res.writeHead(202).end(); return;
      case "tools/list":
        return respond({ tools: [
          { name: "echo", description: "Echo synthetic text.", inputSchema: {
            type: "object", properties: { text: { type: "string" } }, required: ["text"],
          } },
          ...["wait", "unapproved"].map((name) => ({ name, inputSchema: { type: "object", properties: {} } })),
        ] });
      case "tools/call": {
        const { name, arguments: args } = request.params;
        assert.ok(name === "echo" || name === "wait", "MCP received a tool outside the approval");
        calls.push({ id: request.id, name, tokenGeneration: generation });
        if (name === "echo") return respond({ content: [{ type: "text", text: args.text }] });
        res.once("close", () => { if (!res.writableFinished) disconnected.push(request.id); });
        await unblockWait.promise;
        if (!res.destroyed) return respond({ content: [{ type: "text", text: "LATE_MCP_FIXTURE_RESULT" }] });
        return;
      }
      default: throw new Error("Unexpected MCP method");
    }
  }

  const server = createServer((req, res) => {
    void receive(req, res).catch((error: unknown) => {
      errors.push(error instanceof Error ? error.message : "Unexpected fixture error");
      if (!res.headersSent) res.writeHead(400);
      res.end();
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  origin = `http://127.0.0.1:${address.port}`;
  return {
    endpoint: `${origin}/mcp`,
    methods, calls, routes, cancelled, disconnected, secrets,
    counts: () => ({ authorizeCount, exchanges, refreshes, maxRefreshActive, rejected }),
    rejectNextTwo: () => { rejectUntilRefresh = true; },
    releaseWait: () => unblockWait.resolve(),
    assertHealthy: () => assert.deepEqual(errors, []),
    async close() {
      unblockWait.resolve();
      bothRejected.resolve();
      await new Promise<void>((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
        server.closeAllConnections();
      });
    },
  };
}

export type FakeMcp = Awaited<ReturnType<typeof startFakeMcp>>;
