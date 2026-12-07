import assert from "node:assert/strict";
import { mkdtemp, readFile, realpath, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { readPiSettingsLayer, reviewPiSettings } from "../../apps/desktop/src/main/pi-settings.js";
import { piConfigNames } from "../../packages/contracts/pi-config.js";
import { inspectPiConfiguration, preservePiSettingsCredentials, redactPiSettings, resolvePiSettings } from "../../packages/pi-adapter/settings-layers.js";

test("P-A04 locked five-file validation diagnoses malformed JSON and preserves old and unknown fields", () => {
  for (const name of piConfigNames) {
    assert.equal(inspectPiConfiguration(name, "{broken").diagnostics[0].kind, "invalid");
  }
  const migrated = inspectPiConfiguration("settings", JSON.stringify({ queueMode: "all", websockets: false,
    futureSetting: { version: 9 }, extensions: ["./unchecked-extension.ts"] }));
  assert.equal(migrated.raw?.queueMode, "all");
  assert.equal(migrated.normalized?.steeringMode, "all");
  assert.equal(migrated.normalized?.transport, "sse");
  assert.deepEqual(migrated.normalized?.futureSetting, { version: 9 });
  assert.deepEqual(migrated.normalized?.extensions, ["./unchecked-extension.ts"]);
  assert.equal(migrated.migrated, true);
  assert.equal(migrated.diagnostics.some(({ kind }) => kind === "invalid"), false);
  assert.ok(inspectPiConfiguration("settings", '{"compaction":{"enabled":"yes"}}').diagnostics.some(({ kind }) => kind === "invalid"));
  assert.ok(inspectPiConfiguration("mcp", '{"mcpServers":1}').diagnostics.some(({ kind }) => kind === "invalid"));
  assert.ok(inspectPiConfiguration("models", '{"providers":false}').diagnostics.some(({ kind }) => kind === "invalid"));
  assert.ok(inspectPiConfiguration("theme", "{}").diagnostics.some(({ kind }) => kind === "invalid"));
  assert.ok(inspectPiConfiguration("keybindings", '{"tui.input.submit":5}').diagnostics.some(({ kind }) => kind === "invalid"));
});

test("P-A04 native project empty tools are additive when user tools exist and Hadis hard disable is separate", () => {
  const none = resolvePiSettings({}, { defaultTools: [] });
  assert.deepEqual(none.configuredTools, []);
  const inherited = resolvePiSettings({ defaultTools: ["read", "bash"] }, { defaultTools: [] });
  assert.deepEqual(inherited.configuredTools, ["read", "bash"]);
  const disabled = resolvePiSettings({ defaultTools: ["read"] }, { defaultTools: [], hadis: { disableAllTools: true } });
  assert.deepEqual(disabled.configuredTools, ["read"]);
  assert.equal(disabled.hardDisabled, true);
  assert.equal(resolvePiSettings({ hadis: { disableAllTools: true } }, { hadis: { disableAllTools: false } }).hardDisabled, true);
});

test("F35 F54 settings apply per-model token overrides and retry values using the fixed Pi implementation", () => {
  const result = resolvePiSettings({ compaction: { enabled: true, keepRecentTokens: 900 }, retry: { enabled: true, maxRetries: 1 } },
    { compaction: { modelOverrides: { "hadis-local/hadis-test": { reserveTokens: 700 } } } },
    { provider: "hadis-local", id: "hadis-test" });
  assert.deepEqual(result.compaction, { enabled: true, keepRecentTokens: 900, reserveTokens: 700 });
  assert.equal(result.retry.maxRetries, 1);
});

test("P08 settings previews mask credential values and explicit edits cannot remove a masked credential", () => {
  const original = { httpProxy: "https://synthetic:test@example.invalid/", nested: { apiKey: "synthetic-key", value: 3 } };
  const redacted = redactPiSettings(original);
  assert.ok(!JSON.stringify(redacted).includes("synthetic"));
  assert.deepEqual(preservePiSettingsCredentials(redacted, original), original);
  assert.deepEqual(preservePiSettingsCredentials({ nested: { value: 5 } }, original),
    { httpProxy: original.httpProxy, nested: { apiKey: original.nested.apiKey, value: 5 } });
  assert.throws(() => preservePiSettingsCredentials({ httpProxy: "https://secret@example.invalid" }, original), /credentials/);
});

test("P-A04 scoped settings reject stale approvals, preserve malformed originals on repair and create project configuration only after consent", async (context) => {
  const directory = await realpath(await mkdtemp(join(tmpdir(), "hadis-settings-")));
  context.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, "settings.json");
  const invalid = '{"disabled":';
  await writeFile(file, invalid);
  const old = await readPiSettingsLayer("user", directory);
  assert.equal(old.layer.status, "invalid");
  const stale = await reviewPiSettings("user", directory, old.layer.revision, '{"steeringMode":"all"}');
  const signal = new AbortController().signal;
  const assertCurrent = () => signal.throwIfAborted();
  const backups: string[] = [];
  const backup = async (value: Buffer) => { backups.push(value.toString("utf8")); };
  await assert.rejects(stale.apply({ signal, assertCurrent,
    approve: async () => writeFile(file, '{"external":true}'), }, "fixture-conflict", backup), /approved file or directory version has changed/);
  assert.equal(await readFile(file, "utf8"), '{"external":true}');
  await writeFile(file, invalid);
  const repair = await reviewPiSettings("user", directory, old.layer.revision, '{"steeringMode":"all","future":7}');
  const approve = async () => {};
  await repair.apply({ signal, assertCurrent, approve }, "fixture-repair", backup);
  assert.deepEqual((await readPiSettingsLayer("user", directory)).config, { steeringMode: "all", future: 7 });
  assert.ok(backups.includes(invalid));
  await assert.rejects(repair.apply({ signal, assertCurrent, approve }, "fixture-replay", backup), /already been used/);

  const denied = await reviewPiSettings("project", directory, null, '{"followUpMode":"all"}');
  await assert.rejects(denied.apply({ signal, assertCurrent,
    approve: async () => { throw new Error("Denied"); } }, "fixture-denied", backup), /Denied/);
  await assert.rejects(stat(join(directory, ".pi")), { code: "ENOENT" });
  const allowed = await reviewPiSettings("project", directory, null, '{"followUpMode":"all"}');
  await allowed.apply({ signal, assertCurrent, approve }, "fixture-approved", backup);
  assert.deepEqual((await readPiSettingsLayer("project", directory)).config, { followUpMode: "all" });
});
