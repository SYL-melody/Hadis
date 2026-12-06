import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { EncryptedMcpStorage } from "../../packages/pi-adapter/mcp-credential-store.js";
import { ENCRYPTED_AUTH_FILE, openMcpProfileKey, SEALED_KEY_FILE } from "../../packages/policy/mcp-profile-key.js";

async function profile(t: TestContext) {
  const path = await realpath(await mkdtemp(join(tmpdir(), "hadis-vault-test-")));
  t.after(() => rm(path, { recursive: true, force: true }));
  return path;
}

test("MCP profile authenticates ciphertext and never writes with a wrong or closed key", async (t) => {
  const path = await profile(t);
  const key = randomBytes(32);
  const storage = new EncryptedMcpStorage(path, key);
  const file = join(path, ENCRYPTED_AUTH_FILE);
  const payload = JSON.stringify({ sample: "SYNTHETIC_MCP_SECRET" });
  try {
    storage.withLock(() => ({ result: undefined, next: payload }));
    const before = await readFile(file);
    assert.ok(!before.includes("SYNTHETIC_MCP_SECRET"));
    storage.withLock((current) => {
      assert.equal(current, payload);
      return { result: undefined, next: current };
    });
    const after = await readFile(file);
    assert.ok(!before.equals(after), "each write uses a fresh nonce");
    const wrong = new EncryptedMcpStorage(path, randomBytes(32));
    try {
      assert.throws(() => wrong.withLock(() => assert.fail("a wrong key cannot read or replace existing credentials")));
      assert.deepEqual(await readFile(file), after);
    } finally {
      wrong.close();
    }
    after[25] ^= 1;
    await writeFile(file, after);
    assert.throws(() => storage.withLock(() => assert.fail("modified authentication tag cannot be accepted")));
  } finally {
    storage.close();
    key.fill(0);
  }
  assert.throws(() => storage.withLock(() => ({ result: undefined, next: payload })), /closed/);
});

test("MCP never creates a replacement key for an existing encrypted credential file", async (t) => {
  const path = await profile(t);
  await writeFile(join(path, ENCRYPTED_AUTH_FILE), "synthetic stand-in for an existing envelope");
  let sealCalls = 0;
  await assert.rejects(openMcpProfileKey(path, {
    available: async () => true,
    seal: async () => {
      sealCalls += 1;
      return Buffer.from("unexpected seal");
    },
    unseal: async () => assert.fail("no sealed key to open"),
  }), /secure storage is unavailable/);
  assert.equal(sealCalls, 0);
  await assert.rejects(readFile(join(path, SEALED_KEY_FILE)), { code: "ENOENT" });
});
