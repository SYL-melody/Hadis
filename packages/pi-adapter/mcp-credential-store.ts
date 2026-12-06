import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { join } from "node:path";
import { type AuthStorageBackend, FileAuthStorageBackend } from "@earendil-works/pi-coding-agent";
import type { AuthOperationOptions } from "@earendil-works/pi-ai";
import { ENCRYPTED_AUTH_FILE } from "../policy/mcp-profile-key.js";
import { privateDirectory, readPrivateFile, writePrivateFile } from "../policy/private-files.js";

const version = Buffer.from("HADISMCP\x01");
const nonceSize = 12;
const tagSize = 16;
const headerSize = version.length + nonceSize + tagSize;
const limit = 256 * 1024;
type LockResult<T> = { result: T; next?: string };

export class EncryptedMcpStorage implements AuthStorageBackend {
  private readonly key: Buffer;
  private readonly path: string;
  private readonly lock: FileAuthStorageBackend;
  private closed = false;

  constructor(directory: string, key: Uint8Array) {
    if (key.byteLength !== 32) throw new Error("Invalid MCP profile key.");
    const dir = privateDirectory(directory);
    this.path = join(dir, ENCRYPTED_AUTH_FILE);
    const anchor = join(dir, "credential-lock.anchor");
    const present = readPrivateFile(anchor, 2);
    if (!present) writePrivateFile(anchor, Buffer.from("{}"), "create");
    if (readPrivateFile(anchor, 2)?.toString() !== "{}") throw new Error("Invalid MCP lock anchor.");
    // Pi's file backend only locks this empty object. Plaintext never reaches its callbacks or writer.
    this.lock = new FileAuthStorageBackend(anchor);
    this.key = Buffer.from(key);
  }

  close(): void {
    this.closed = true;
    this.key.fill(0);
  }

  private read(): string | undefined {
    if (this.closed) throw new Error("The MCP credential store is closed.");
    const sealed = readPrivateFile(this.path, limit);
    if (!sealed) return undefined;
    if (sealed.length < headerSize || !sealed.subarray(0, version.length).equals(version)) {
      throw new Error("Invalid encrypted MCP credential envelope.");
    }
    const nonceEnd = version.length + nonceSize;
    const decipher = createDecipheriv("aes-256-gcm", this.key, sealed.subarray(version.length, nonceEnd));
    decipher.setAAD(version);
    decipher.setAuthTag(sealed.subarray(nonceEnd, headerSize));
    const data = decipher.update(sealed.subarray(headerSize));
    try {
      const tail = decipher.final();
      try {
        return data.toString("utf8") + tail.toString("utf8");
      } finally {
        tail.fill(0);
      }
    } finally {
      data.fill(0);
    }
  }

  private commit<T>({ result, next }: LockResult<T>): { result: T } {
    if (this.closed) throw new Error("The MCP credential store is closed.");
    if (next !== undefined) {
      if (Buffer.byteLength(next) + headerSize > limit) throw new Error("MCP credentials exceed the storage limit.");
      const nonce = randomBytes(nonceSize);
      const cipher = createCipheriv("aes-256-gcm", this.key, nonce);
      cipher.setAAD(version);
      const encrypted = Buffer.concat([cipher.update(next, "utf8"), cipher.final()]);
      writePrivateFile(this.path, Buffer.concat([version, nonce, cipher.getAuthTag(), encrypted]), "replace");
    }
    return { result };
  }

  withLock<T>(fn: (current: string | undefined) => LockResult<T>): T {
    return this.lock.withLock(() => this.commit(fn(this.read())));
  }

  withLockAsync<T>(
    fn: (current: string | undefined) => Promise<LockResult<T>>,
    options?: AuthOperationOptions,
  ): Promise<T> {
    return this.lock.withLockAsync(async () => {
      const result = await fn(this.read());
      options?.signal?.throwIfAborted();
      return this.commit(result);
    }, options);
  }
}
