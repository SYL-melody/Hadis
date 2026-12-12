// Loaded only by the supervised compatibility process, before Pi reads process.argv.
import { Socket } from "node:net";

const parent = process.ppid;
if (process.platform === "darwin")
  setInterval(() => {
    if (process.ppid !== parent || parent === 1) {
      try {
        process.kill(-process.pid, "SIGKILL");
      } finally {
        process.exit(1);
      }
    }
  }, 1000).unref();

if (process.env.HADIS_NATIVE_SECRET_FD === "3") {
  delete process.env.HADIS_NATIVE_SECRET_FD;
  const channel = new Socket({ fd: 3, readable: true, writable: false });
  let key = "";
  channel.setEncoding("utf8");
  for await (const chunk of channel) key += chunk;
  if (!key || key.includes("\0")) throw new Error("Missing one-time model credential.");
  // This never becomes part of the OS command line.
  process.argv.splice(2, 0, "--api-key", key);
}
