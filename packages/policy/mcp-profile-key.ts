import { createHash, randomBytes } from "node:crypto";
import { join } from "node:path";
import { localMcpEndpoint } from "../contracts/mcp.js";
import { privateDirectory, readPrivateFile, writePrivateFile } from "./private-files.js";

const keyLimit = 16 * 1024;
export const SEALED_KEY_FILE = "profile-key.sealed";
export const ENCRYPTED_AUTH_FILE = "mcp-credentials.v1";

export interface PlatformKeySealer {
  available(): Promise<boolean>;
  seal(text: string): Promise<Buffer>;
  unseal(ciphertext: Buffer): Promise<{ result: string; shouldReEncrypt: boolean }>;
}

export function mcpProfileDirectory(dataDir: string, workspace: string, endpoint: string): string {
  const approved = localMcpEndpoint(endpoint);
  const identity = createHash("sha256").update(JSON.stringify([workspace, approved.href])).digest("hex");
  return join(dataDir, "mcp-vaults", identity);
}

export async function openMcpProfileKey(directory: string, sealer: PlatformKeySealer): Promise<Buffer<ArrayBuffer>> {
  try {
    if (!(await sealer.available())) throw new Error("Unavailable platform key provider.");
    const dir = privateDirectory(directory);
    const path = join(dir, SEALED_KEY_FILE);
    const unwrap = async (sealed: Buffer) => {
      const { result, shouldReEncrypt } = await sealer.unseal(sealed);
      const key = Buffer.from(result, "base64");
      if (key.length !== 32 || key.toString("base64") !== result) {
        key.fill(0);
        throw new Error("Invalid sealed key.");
      }
      if (shouldReEncrypt) {
        try {
          const rotated = await sealer.seal(result);
          if (!rotated.length || rotated.length > keyLimit) throw new Error("Invalid sealed key envelope.");
          writePrivateFile(path, rotated, "replace");
        } catch (error) {
          key.fill(0);
          throw error;
        }
      }
      return key;
    };

    const present = readPrivateFile(path, keyLimit);
    if (present) return await unwrap(present);
    if (readPrivateFile(join(dir, ENCRYPTED_AUTH_FILE), 256 * 1024)) {
      throw new Error("An encrypted store exists without its sealed key.");
    }

    const key = randomBytes(32);
    try {
      const sealed = await sealer.seal(key.toString("base64"));
      if (!sealed.length || sealed.length > keyLimit) throw new Error("Invalid sealed key envelope.");
      if (writePrivateFile(path, sealed, "create")) return key;
    } catch (error) {
      key.fill(0);
      throw error;
    }
    key.fill(0);
    const winner = readPrivateFile(path, keyLimit);
    if (!winner) throw new Error("The sealed key is missing.");
    return await unwrap(winner);
  } catch {
    throw new Error("System secure storage is unavailable for the MCP profile.");
  }
}
