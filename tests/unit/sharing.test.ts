import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { desktopRequest, initialState } from "../../packages/contracts/desktop.js";
import { redactText, reportFiles, reviewPayload } from "../../packages/pi-adapter/share-payload.js";

test("P-A09 sharing IPC rejects alternate recipients, credentials, injected payloads and stale formats", () => {
  const scope = { action: "sharing", v: 1, requestId: randomUUID(), sessionId: randomUUID(), generation: 1, workspaceId: randomUUID() };
  const operation = { kind: "publish", id: randomUUID(), sha256: "0".repeat(64) };
  assert.ok(desktopRequest.safeParse({ ...scope, operation }).success);
  for (const extra of [{ url: "http://127.0.0.1/" }, { destination: "gist" }, { token: "synthetic" },
    { bytes: [1,2,3] }, { sha256: "" }, { account: "replacement" }, { id: "../file" }]) {
    assert.ok(!desktopRequest.safeParse({ ...scope, operation: { ...operation, ...extra } }).success);
  }
  assert.ok(!desktopRequest.safeParse({ ...scope, operation: { kind: "preview", destination: "gist", range: "raw" } }).success);
});

test("F39 sensitive data is checked in decoded HTML and nested JSONL", () => {
  const line = JSON.stringify({ data: { access_token: "synthetic", nested: "Authorization: Bearer SYNTHETIC_SECRET" } });
  const html = '<script id="session-data" type="application/json">' + Buffer.from(line).toString("base64") + "</script>";
  for (const preview of [reviewPayload(Buffer.from(html), true), reviewPayload(Buffer.from(line), false)]) {
    assert.equal(preview.sensitive, true);
    assert.doesNotMatch(preview.text, /synthetic/i);
  }
  assert.throws(() => reviewPayload(Buffer.from("<script>not session data</script>"), true));
  for (const secret of ["Authorization: Basic synthetic", "api_key=synthetic", "password='synthetic secret'",
    "https://test:synthetic@localhost/", "-----BEGIN RSA PRIVATE KEY-----\nsynthetic\n-----END RSA PRIVATE KEY-----"])
    assert.doesNotMatch(redactText(secret), /synthetic/);
});

test("F40 diagnostics allowlist excludes raw errors, credentials, paths and unselected data", () => {
  const state = initialState(true);
  state.error = "synthetic-private-error";
  state.modelDiagnostics = ["synthetic-private-config"];
  const plan = { kind: "report", description: "a@b.example /Users/synthetic/private https://example.invalid",
    diagnostics: false, versions: false, transcript: false } as const;
  const minimal = reportFiles(plan, state, "1.0");
  assert.deepEqual(minimal.map(item => item.name), ["report.json"]);
  assert.doesNotMatch(minimal[0].data, /synthetic|example|versions/);
  const report = reportFiles({ ...plan, diagnostics: true, versions: true }, state, "1.0");
  assert.match(report[0].data, /versions/);
  assert.match(report[1].data, /errorPresent/);
  assert.doesNotMatch(JSON.stringify(report), /synthetic/);
  assert.throws(() => reportFiles({ ...plan, transcript: true }, state, "1.0"));
});
