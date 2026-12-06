import assert from "node:assert/strict";
import { lstat, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { arch, platform, release } from "node:os";
import { join, relative, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { ENCRYPTED_AUTH_FILE, SEALED_KEY_FILE } from "../../packages/policy/mcp-profile-key.js";

export async function waitForMcp<T>(label: string, read: () => T | undefined) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const value = read();
    if (value !== undefined) return value;
    await delay(20);
  }
  throw new Error(`Timed out waiting for ${label}.`);
}

export async function auditMcpVault(dataDir: string, profile: string, secrets: readonly string[], sealed: boolean) {
  const files: string[] = [];
  const entries = await readdir(dataDir, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    assert.notEqual(entry.name, "mcp-auth.json", "native plaintext credential file");
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    const bytes = await readFile(path);
    for (const secret of secrets) assert.ok(!bytes.includes(secret), "synthetic credential found on disk");
    if (entry.parentPath === profile) files.push(relative(profile, path));
  }
  const cipher = join(profile, ENCRYPTED_AUTH_FILE);
  const envelope = await readFile(cipher);
  assert.ok(envelope.subarray(0, 9).equals(Buffer.from("HADISMCP\x01")));
  assert.ok(envelope.length > 37, "version, nonce, tag and ciphertext present");
  if (process.platform !== "win32") assert.equal((await lstat(cipher)).mode & 0o777, 0o600);
  if (sealed) {
    const path = join(profile, SEALED_KEY_FILE);
    assert.ok((await readFile(path)).length > 32);
    if (process.platform !== "win32") assert.equal((await lstat(path)).mode & 0o777, 0o600);
  }
  assert.ok(files.every((file) => !file.startsWith(".hadis-vault-")));
  return { scannedFiles: entries.filter((entry) => entry.isFile()).length, vaultFiles: files.sort(), characterMarkersChecked: secrets.length,
    envelopeBytes: envelope.length, plaintextMatches: 0, profileKeySealed: sealed };
}

export async function saveM04Evidence(layer: "contracts" | "platform" | "e2e", name: string, observations: object) {
  const directory = resolve(process.env.HADIS_M04_EVIDENCE_DIR ?? "test-results/m0-4", layer, `${platform()}-${arch()}`);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, `${name}.json`), `${JSON.stringify({
    case: name, layer, result: "passed", environment: { platform: platform(), arch: arch(), release: release(), node: process.versions.node },
    observations,
  }, null, 2)}\n`);
}
