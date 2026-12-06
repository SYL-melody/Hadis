import { app, safeStorage } from "electron";
import type { PlatformKeySealer } from "../../../../packages/policy/mcp-profile-key.js";

export function systemMcpKeySealer(): PlatformKeySealer {
  return {
    async available() {
      if (!app.isReady() || !["darwin", "win32"].includes(process.platform) ||
          app.commandLine.hasSwitch("use-mock-keychain") || app.commandLine.hasSwitch("password-store")) return false;
      return safeStorage.isAsyncEncryptionAvailable();
    },
    seal: (text) => safeStorage.encryptStringAsync(text),
    unseal: (sealed) => safeStorage.decryptStringAsync(sealed),
  };
}
