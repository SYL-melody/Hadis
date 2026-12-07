import { spawnSync } from "node:child_process";

const smoke = { darwin: "macos", win32: "windows" }[process.platform];
if (!smoke) throw new Error("Run installation smoke on a supported macOS or Windows machine.");
const result = spawnSync(process.execPath, ["--test", `dist/tests/package/${smoke}-smoke.test.js`], { stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
