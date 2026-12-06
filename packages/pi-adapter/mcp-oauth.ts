import type { AuthProvider, McpFetch } from "@earendil-works/pi-mcp";
import {
  authorizeMcp, McpOAuthProvider, type McpOAuthServerStore, OAuthCallbackServer,
} from "@earendil-works/pi-mcp/oauth";

const clientId = "hadis-local-fixture";
const scope = "fixture:read";
const timeoutMs = 8_000;
const metadataPaths = new Set([
  "/.well-known/oauth-protected-resource/mcp",
  "/.well-known/oauth-protected-resource",
  "/.well-known/oauth-authorization-server",
]);

export function requireMcpOrigin(input: string | URL, endpoint: URL): URL {
  const url = new URL(input);
  if (url.origin !== endpoint.origin || url.username || url.password || url.hash) {
    throw new Error("MCP request destination is outside the approval.");
  }
  return url;
}

function oauthFetch(endpoint: URL): McpFetch {
  return (input, init) => {
    const url = requireMcpOrigin(input, endpoint);
    const method = init?.method ?? "GET";
    if (url.search || !((method === "GET" && metadataPaths.has(url.pathname)) ||
      (method === "POST" && url.pathname === "/token"))) {
      throw new Error("OAuth metadata or token route is outside the approval.");
    }
    return fetch(url, { ...init, redirect: "error" });
  };
}

function provider(endpoint: URL, redirectUrl: string, store: McpOAuthServerStore, onRedirect: (url: URL) => void) {
  return new McpOAuthProvider({
    serverUrl: endpoint,
    redirectUrl,
    clientId,
    clientMetadata: {
      client_name: "Hadis local MCP fixture",
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
    },
    store,
    onRedirect,
  });
}

// The approved fixture issues an automatic authorization response with no account or browser session.
async function deliverFixtureCallback(endpoint: URL, authorize: URL, callback: URL, state: string, signal: AbortSignal) {
  requireMcpOrigin(authorize, endpoint);
  if (authorize.pathname !== "/authorize" || authorize.searchParams.get("redirect_uri") !== callback.href ||
      authorize.searchParams.get("state") !== state || authorize.searchParams.get("code_challenge_method") !== "S256") {
    throw new Error("The fixture authorization request is invalid.");
  }
  const outcome = await fetch(authorize, { redirect: "manual", signal });
  const location = outcome.headers.get("location");
  void outcome.body?.cancel().catch(() => undefined);
  if (outcome.status !== 302 || !location) throw new Error("The fixture did not produce an OAuth callback.");
  const target = requireMcpOrigin(location, callback);
  if (target.pathname !== callback.pathname || target.searchParams.get("state") !== state ||
      target.searchParams.get("iss") !== endpoint.origin) throw new Error("The OAuth callback is invalid.");
  const reply = await fetch(target, { redirect: "error", signal });
  void reply.body?.cancel().catch(() => undefined);
  if (!reply.ok) throw new Error("The fixture callback was rejected.");
}

export async function signInToMcpFixture(endpoint: URL, store: McpOAuthServerStore): Promise<void> {
  try {
    await store.withRefreshLock(async () => {
      if ((await store.load())?.tokens?.access_token) return;
      const callback = await OAuthCallbackServer.listen({ host: "127.0.0.1", timeoutMs });
      try {
        const signal = AbortSignal.timeout(timeoutMs);
        let authorize: URL | undefined;
        const client = provider(endpoint, callback.redirectUrl, store, (url) => { authorize = url; });
        await store.save({ serverUrl: endpoint.href });
        const options = { serverUrl: endpoint, scope, signal, fetch: oauthFetch(endpoint) };
        if (await authorizeMcp(client, { ...options, skipRefresh: true }) !== "REDIRECT" || !authorize) {
          throw new Error("The fixture did not initiate OAuth authorization.");
        }
        const state = await client.state();
        const redirect = new URL(callback.redirectUrl);
        const [response] = await Promise.all([
          callback.waitForCallback(state, redirect.pathname),
          deliverFixtureCallback(endpoint, authorize, redirect, state, signal),
        ]);
        if ((await store.load())?.oauthState !== response.state || response.iss !== endpoint.origin) {
          throw new Error("OAuth state or issuer did not match the approved fixture.");
        }
        const result = await authorizeMcp(client, {
          ...options, authorizationCode: response.code, authorizationRedirectUrl: callback.redirectUrl, iss: response.iss,
        });
        if (result !== "AUTHORIZED" || !(await client.tokens())?.access_token) {
          throw new Error("The fixture did not issue an access token.");
        }
        await client.invalidateCredentials("verifier");
      } finally {
        await callback.close();
      }
    });
  } catch {
    throw new Error("OAuth sign-in failed for the approved local MCP fixture.");
  }
}

export class McpFixtureAuth implements AuthProvider {
  private inFlight?: Promise<void>;

  constructor(private readonly endpoint: URL, private readonly store: McpOAuthServerStore) {}

  private refresh(rejected: string): Promise<void> {
    this.inFlight ??= this.store.withRefreshLock(async () => {
      const current = await this.store.load();
      if (!current?.tokens?.access_token) throw new Error("No MCP OAuth grant.");
      if (current.tokens.access_token !== rejected) return;
      const client = provider(this.endpoint, "http://127.0.0.1/callback", this.store, () => {
        throw new Error("Interactive OAuth refresh is unavailable.");
      });
      const result = await authorizeMcp(client, {
        serverUrl: this.endpoint, scope, fetch: oauthFetch(this.endpoint),
        signal: AbortSignal.timeout(timeoutMs), refreshOnly: true,
      });
      if (result !== "AUTHORIZED") throw new Error("The MCP grant could not be refreshed.");
    }).catch(() => {
      throw new Error("OAuth refresh failed for the approved local MCP fixture.");
    }).finally(() => { this.inFlight = undefined; });
    return this.inFlight;
  }

  async token(): Promise<string> {
    try {
      const current = await this.store.load();
      const access = current?.tokens?.access_token;
      if (!access) throw new Error("No MCP OAuth grant.");
      if (current.tokensExpireAt !== undefined && current.tokensExpireAt <= Date.now() + 30_000) {
        await this.refresh(access);
      }
      const token = (await this.store.load())?.tokens?.access_token;
      if (!token) throw new Error("No MCP OAuth grant.");
      return token;
    } catch {
      throw new Error("Could not load an approved MCP access token.");
    }
  }

  async onUnauthorized({ response, token }: Parameters<NonNullable<AuthProvider["onUnauthorized"]>>[0]): Promise<void> {
    if (response.status !== 401 || !token) throw new Error("The MCP fixture refused the approved OAuth scope.");
    await this.refresh(token);
  }

  async settle(): Promise<void> {
    await this.inFlight?.catch(() => undefined);
  }
}
