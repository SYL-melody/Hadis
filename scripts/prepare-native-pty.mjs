import { chmod } from "node:fs/promises";

if (process.platform === "darwin") {
  // npm installs the locked macOS prebuilt helper without its execute bit.
  const helper = new URL(`../node_modules/node-pty/prebuilds/darwin-${process.arch}/spawn-helper`, import.meta.url);
  await chmod(helper, 0o755).catch((error) => {
    // A source build uses its own executable helper under build/Release.
    if (error.code !== "ENOENT") throw error;
  });
}
