import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { desktopRequest } from "../../packages/contracts/desktop.js";
import {
  mergeServers,
  parseMcpFile,
  replacing,
  resolveStdio,
  snapshot,
  toolMode,
  validateServer,
} from "../../packages/pi-adapter/mcp-config.js";
import { createFixture } from "../support/pa11.js";

const url = "https://fixture.invalid/mcp";
const file = (mcpServers: Record<string, unknown>) => parseMcpFile(Buffer.from(JSON.stringify({ mcpServers })));

test("F51 F52 project overrides inherit only the user endpoint and credentials, replacements never inherit them", () => {
  const global = file({ alpha: { url, auth: { provider: "hadis-local" }, exposure: "direct" } });
  const override = mergeServers(global, file({ alpha: { enabled: false, toolExposure: { "*": "hidden" } } })).get("alpha");
  assert.equal(override?.scope, "global");
  assert.equal(override?.config.enabled, false);
  assert.equal(override?.config.auth?.provider, "hadis-local");
  const replacement = mergeServers(global, file({ alpha: { url: "https://other.invalid/" } })).get("alpha");
  assert.equal(replacement?.scope, "project");
  assert.equal(replacement?.config.auth, undefined);
  assert.equal(replacement?.config.exposure, undefined);
  for (const project of [
    { alpha: { auth: { provider: "hadis-local" } } },
    { alpha: { url, auth: { provider: "hadis-local" } } },
    { alpha: { type: "http" } },
    { alpha: { description: "forged" } },
    { missing: { enabled: true } },
  ]) {
    assert.throws(() => mergeServers(global, file(project)));
  }
  assert.throws(() => mergeServers(file({ "a-b": { url } }), file({ a_b: { url } })), /collide/);
});

test("F19 F53 exact tool names win, then the first wildcard, then the normalized default", () => {
  const match = mergeServers(
    file({
      alpha: {
        url,
        exposure: "codemode-deferred",
        toolExposure: {
          "search*": "deferred",
          "search*info": "direct",
          search_info: "hidden",
          "tool.*": "direct",
        },
      },
    }),
    file({}),
  ).get("alpha");
  assert.ok(match);
  assert.equal(toolMode(match.config, "search_info"), "hidden");
  assert.equal(toolMode(match.config, "searchinfo"), "deferred");
  assert.equal(toolMode(match.config, "tool.echo"), "direct");
  assert.equal(toolMode(match.config, "toolXecho"), "codemode");
});

test("F52 rejects ambiguous auth, unsafe destinations, callback conflicts and shell-shaped credential arguments", () => {
  for (const config of [
    { url, oauth: {}, headers: { aUtHoRiZaTion: "secret" } },
    { url, auth: { provider: "provider" }, oauth: {} },
    { url, headers: { Host: "other.invalid" } },
    { url: "https://name:password@fixture.invalid" },
    { url: "http://example.invalid", auth: { provider: "user" } },
    { url, command: "unexpected" },
    { url, oauth: { callbackUrl: "http://example.invalid/callback" } },
    { url, oauth: { clientRegistration: "cimd", callbackUrl: "http://localhost/wrong" } },
    { url, oauth: { clientRegistration: "cimd", clientId: "private" } },
    { url, oauth: { callbackPort: 1234, callbackUrl: "http://localhost:5678/callback" } },
    { command: "test", args: ["--password", "private"] },
    { command: "test", env: { NODE_OPTIONS: "untrusted" } },
  ])
    assert.throws(() => mergeServers(file({ alpha: config }), file({})));
  assert.equal(
    validateServer("alpha", { url: "http://127.0.0.1/mcp", auth: { provider: "hadis-local" } }, "global").auth?.provider,
    "hadis-local",
  );
});

test("P-A09 MCP revision conflict, project trust, protected values, unknown fields and real paths", async (t) => {
  const f = await createFixture();
  t.after(f.close);
  const root = join(f.appData, "pi-agent");
  await mkdir(root);
  const path = join(root, "mcp.json");
  await writeFile(
    path,
    JSON.stringify({ extra: true, mcpServers: { sample: { url, extra: 12, headers: { "X-Key": "sentinel" } } } }),
  );
  const project = join(f.workspace, ".pi", "mcp.json");
  await writeFile(project, JSON.stringify({ autoEnableCodemode: false, mcpServers: { sample: { exposure: "hidden" } } }));
  const base = snapshot(f.appData, f.workspace, false);
  assert.equal(base.autoEnableCodemode, true);
  assert.doesNotMatch(JSON.stringify(base.entries), /sentinel/);
  assert.throws(() => base.commit("project", file({})));
  const trusted = snapshot(f.appData, f.workspace, true);
  assert.equal(trusted.autoEnableCodemode, false);
  assert.equal(trusted.entries[0].shadowed, true);
  const next = structuredClone(base.files.global);
  const masked = base.entries[0].config;
  assert.throws(() => replacing(next.mcpServers.sample, { ...masked, url: "https://other.invalid/" }));
  next.mcpServers.sample = replacing(next.mcpServers.sample, { ...masked, description: "updated" });
  base.commit("global", next);
  const after = JSON.parse(await readFile(path, "utf8"));
  assert.equal(after.extra, true);
  assert.equal(after.mcpServers.sample.extra, 12);
  assert.equal(after.mcpServers.sample.headers["X-Key"], "sentinel");
  assert.throws(() => trusted.commit("global", next), /changed/);
  await symlink(root, join(f.workspace, "external"), process.platform === "win32" ? "junction" : "dir");
  assert.throws(() => resolveStdio(f.workspace, { command: process.execPath, cwd: "external" }));
  assert.throws(() => resolveStdio(f.workspace, { command: process.execPath + " --eval" }));
});

test("P-A09 the renderer cannot submit an MCP approval, key, path to import or prepared transport", () => {
  const meta = { v: 1, action: "mcpServers", workspaceId: randomUUID(), requestId: randomUUID() };
  const revision = "a".repeat(64);
  const connect = { kind: "connect", name: "sample", revision };
  assert.ok(desktopRequest.safeParse({ ...meta, operation: connect }).success);
  for (const operation of [
    { ...connect, allow: true },
    { ...connect, server: {} },
    { ...connect, key: "forged" },
    { kind: "mcpDecision", allow: true },
    { kind: "import", scope: "global", revision, path: "arbitrary" },
  ]) {
    assert.equal(desktopRequest.safeParse({ ...meta, operation }).success, false);
  }
});
