import { lookup } from "node:dns/promises";
import { request as http } from "node:http";
import { request as https } from "node:https";
import { isIP } from "node:net";
import { Readable } from "node:stream";
import type { AuthProvider, McpFetch } from "@earendil-works/pi-mcp";
import {
  authorizeMcp,
  listenForLoopbackSignIn,
  McpOAuthProvider,
  type McpOAuthServerStore,
  parseWwwAuthenticate,
  type OAuthChallenge,
  waitForLoopbackSignIn,
} from "@earendil-works/pi-mcp/oauth";
import type { ApprovedServer, ServerFields } from "../contracts/mcp-servers.js";
import { createHash } from "node:crypto";
import { endpoint, localHosts } from "./mcp-config.js";

export async function approvedAddresses(config: ServerFields) {
  const addresses: Record<string, string> = {};
  for (const value of [config.url, config.oauth?.authServerMetadataUrl]) {
    if (!value) continue;
    const url = endpoint(value);
    const host = url.hostname.replace(/^\[|\]$/g, "");
    const address = isIP(host) ? host : (await lookup(host, { order: "ipv4first" })).address;
    if (localHosts.has(url.hostname) && !["127.0.0.1", "::1"].includes(address)) throw new Error("Loopback DNS changed.");
    addresses[url.origin] = address;
  }
  return addresses;
}

// Open a direct socket to the exact IP shown in Main. No ambient proxy, cookie jar or automatic redirects.
// Preserve the original Host and TLS server name so certificate checks use the approved service name.
export function pinnedFetch(server: ApprovedServer, check: () => void, oauth = false): McpFetch {
  return async (input, init = {}) => {
    const url = new URL(input);
    const address = server.addresses?.[url.origin];
    const method = init.method ?? "GET";
    if (
      !address ||
      !isIP(address) ||
      url.username ||
      url.password ||
      url.hash ||
      (oauth
        ? !["GET", "POST"].includes(method) || (url.protocol !== "https:" && !localHosts.has(url.hostname))
        : url.href !== new URL(server.config.url ?? "").href || !["POST", "GET", "DELETE"].includes(method))
    )
      throw new Error("MCP destination outside approval.");
    const headers = new Headers(init.headers);
    headers.set("host", url.host);
    headers.set("accept-encoding", "identity");
    const body = init.body instanceof URLSearchParams ? init.body.toString() : init.body;
    if (body != null && typeof body !== "string" && !(body instanceof Uint8Array))
      throw new Error("Unsupported MCP request body.");
    check();
    init.signal?.throwIfAborted();
    return new Promise<Response>((resolve, reject) => {
      const request = url.protocol === "https:" ? https : http;
      const host = url.hostname.replace(/^\[|\]$/g, "");
      const req = request(
        {
          hostname: address,
          servername: isIP(host) ? undefined : host,
          agent: false,
          method,
          port: url.port || undefined,
          path: url.pathname + url.search,
          headers: Object.fromEntries(headers),
          signal: init.signal ?? undefined,
        },
        (res) => {
          const status = res.statusCode ?? 500;
          const responseHeaders = new Headers();
          for (let i = 0; i < res.rawHeaders.length; i += 2)
            responseHeaders.append(res.rawHeaders[i], res.rawHeaders[i + 1]);
          if (status < 200 || (status >= 300 && status < 400)) {
            res.destroy();
            reject(new Error("MCP redirects are disabled."));
            return;
          }
          const empty = [204, 205].includes(status) || (!oauth && status >= 400);
          if (empty) res.resume();
          resolve(
            new Response(empty ? null : (Readable.toWeb(res) as ReadableStream<Uint8Array>), {
              status,
              headers: responseHeaders,
            }),
          );
        },
      );
      req.once("error", reject);
      req.end(body);
    });
  };
}

const documents = {
  baseUrl: "https://pi.dev/oauth",
  listsRedirectUrl(value: string) {
    const url = new URL(value);
    return ["localhost", "127.0.0.1"].includes(url.hostname) && url.pathname === "/callback";
  },
};

export class ManagedOAuth implements AuthProvider {
  private readonly url: URL;
  private readonly fetch: McpFetch;
  private readonly settings;
  private challenge?: OAuthChallenge;
  private refreshing?: Promise<void>;

  constructor(
    private readonly server: ApprovedServer,
    private readonly store: McpOAuthServerStore,
    private readonly signal: AbortSignal,
    private readonly check: () => void,
  ) {
    this.url = endpoint(server.config.url ?? "");
    this.fetch = pinnedFetch(server, check, true);
    const { authServerMetadataUrl, ...settings } = server.config.oauth ?? {};
    this.settings = {
      ...settings,
      authServerMetadataUrl: authServerMetadataUrl ? endpoint(authServerMetadataUrl) : undefined,
    };
  }

  private provider(redirectUrl: string, onRedirect: (url: URL) => void) {
    const { clientId, clientSecret, clientName, clientRegistration: mode = "auto" } = this.settings;
    const cimd = mode === "cimd" || (mode === "auto" && !clientId && !clientName && documents.listsRedirectUrl(redirectUrl));
    return new McpOAuthProvider({
      serverUrl: this.url,
      redirectUrl,
      clientId,
      clientSecret,
      store: this.store,
      onRedirect,
      clientMetadata: { client_name: clientName ?? "pi" },
      // Same public Pi client and server-specific RFC 9700 callbacks as the pinned SDK.
      clientMetadataDocument: cimd
        ? (metadata) => {
            if (
              !metadata?.client_id_metadata_document_supported ||
              !metadata.token_endpoint_auth_methods_supported?.includes("none")
            ) {
              if (mode === "cimd") throw new Error("The authorization server does not support CIMD.");
              return undefined;
            }
            if (metadata.authorization_response_iss_parameter_supported)
              return { url: documents.baseUrl + "/client.json", redirectUrl };
            const id = createHash("sha256").update(this.url.href).digest().subarray(0, 9).toString("base64url");
            return { url: documents.baseUrl + "/" + id + "/client.json", redirectUrl: redirectUrl + "/" + id };
          }
        : undefined,
    });
  }

  private options(signal: AbortSignal) {
    return {
      serverUrl: this.url,
      signal,
      fetch: this.fetch,
      scope: this.settings.scope ?? this.challenge?.scope,
      resourceMetadataUrl: this.challenge?.resourceMetadataUrl,
      authorizationServerMetadataUrl: this.settings.authServerMetadataUrl,
    };
  }

  async login(open: (url: string, signal: AbortSignal) => Promise<void>, timeout = 120_000) {
    const signal = AbortSignal.any([this.signal, AbortSignal.timeout(timeout)]);
    await this.store.withRefreshLock(async () => {
      this.check();
      signal.throwIfAborted();
      const { callback, redirectUrl } = await listenForLoopbackSignIn({
        serverUrl: this.url.href,
        store: this.store,
        settings: this.settings,
        clientMetadataDocuments: documents,
      });
      const original = await this.store.load();
      try {
        await this.store.save({ serverUrl: this.url.href, clientInformation: original?.clientInformation });
        let authorization: URL | undefined;
        const provider = this.provider(redirectUrl, (url) => {
          authorization = url;
        });
        const options = this.options(signal);
        const status = await authorizeMcp(provider, { ...options, skipRefresh: true });
        const state = await provider.state();
        if (
          status !== "REDIRECT" ||
          !authorization ||
          !this.server.addresses?.[authorization.origin] ||
          authorization.username ||
          authorization.password ||
          authorization.hash ||
          authorization.searchParams.get("code_challenge_method") !== "S256" ||
          authorization.searchParams.get("state") !== state
        )
          throw new Error("Invalid OAuth request.");
        const redirect = new URL(authorization.searchParams.get("redirect_uri") ?? "");
        if (redirect.origin !== new URL(redirectUrl).origin) throw new Error("Invalid redirect URI.");
        const [response] = await Promise.all([
          waitForLoopbackSignIn({
            callback,
            signal,
            authorization: { kind: "redirect", authorizationUrl: authorization.href, state, redirectUrl: redirect.href },
          }),
          open(authorization.href, signal),
        ]);
        signal.throwIfAborted();
        this.check();
        if (response.state !== state || (response.iss && !this.server.addresses?.[new URL(response.iss).origin]))
          throw new Error("OAuth callback mismatch.");
        if (
          (await authorizeMcp(provider, {
            ...options,
            authorizationCode: response.code,
            iss: response.iss,
            authorizationRedirectUrl: redirect.href,
          })) !== "AUTHORIZED"
        )
          throw new Error("OAuth authorization failed.");
        this.check();
        signal.throwIfAborted();
        await provider.invalidateCredentials("verifier");
      } catch (error) {
        await this.store.save(original ?? { serverUrl: this.url.href });
        throw error;
      } finally {
        await callback.close();
      }
    });
  }

  private refresh(rejected: string) {
    this.refreshing ??= this.store
      .withRefreshLock(async () => {
        this.check();
        const state = await this.store.load();
        if (state?.tokens?.access_token !== rejected) return;
        const client = this.provider(this.settings.callbackUrl ?? "http://127.0.0.1/callback", () => {
          throw new Error("Sign in required.");
        });
        const signal = AbortSignal.any([this.signal, AbortSignal.timeout(15_000)]);
        const result = await authorizeMcp(client, { ...this.options(signal), refreshOnly: true });
        if (result !== "AUTHORIZED") throw new Error("Sign in required.");
      })
      .finally(() => {
        this.refreshing = undefined;
      });
    return this.refreshing;
  }

  async token() {
    const state = await this.store.load();
    if (state?.tokens?.access_token && state.tokensExpireAt && state.tokensExpireAt <= Date.now() + 30_000)
      await this.refresh(state.tokens.access_token);
    return (await this.store.load())?.tokens?.access_token;
  }

  async onUnauthorized({ response, token }: Parameters<NonNullable<AuthProvider["onUnauthorized"]>>[0]) {
    this.challenge = parseWwwAuthenticate(response.headers.get("www-authenticate") ?? "");
    if (!token) throw new Error("Sign in required.");
    await this.refresh(token);
  }

  async settle() {
    await this.refreshing?.catch(() => undefined);
  }
}
