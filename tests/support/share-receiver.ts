import { createServer } from "node:http";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sha256 } from "../../packages/runner/share-delivery.js";

export async function shareReceiver() {
  const directory = await mkdtemp(join(tmpdir(), "hadis-p13-"));
  const received: { path: string; file: Buffer; sha256: string; media?: string; auth: boolean }[] = [];
  const control = { response: "ok" as "ok" | "reject" | "hang" | "redirect" | "failure", probes: 0 };
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const part of req) chunks.push(part);
    const path = req.url ?? "";
    const file = Buffer.concat(chunks);
    if (path === "/user") {
      control.probes++;
      res.end("hadis-test");
      return;
    }
    received.push({ path, file, sha256: sha256(file), media: req.headers["content-type"],
      auth: req.headers.authorization === "Bearer synthetic-radius" });
    if (control.response === "hang") return;
    if (control.response === "redirect") { res.writeHead(307, { Location: "/elsewhere" }); res.end(); return; }
    if (control.response !== "ok") {
      res.writeHead(control.response === "reject" ? 403 : 503);
      res.end(JSON.stringify({ ok: false, description: "synthetic rejection" }));
      return;
    }
    if (path === "/gists") res.end("https://gist.github.com/hadis-test/abcde12345");
    else if (path === "/v1/bug-reports") res.end(JSON.stringify({ ok: true, bug_report: { id: "local-p13" } }));
    else res.end(JSON.stringify({ artifact: { canonical_url: origin + "/artifact/13" } }));
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing local receiver.");
  const origin = "http://127.0.0.1:" + address.port;
  const account = join(directory, "identity");
  await writeFile(account, "synthetic-gist");
  // A real CLI subprocess, with the network peer compiled into this isolated test double.
  await writeFile(join(directory, "gh"), `#!${process.execPath}
const fs = require("node:fs");
const origin = "${origin}";
const args = process.argv.slice(2);
const active = fs.readFileSync(${JSON.stringify(account)}, "utf8");
async function main() {
  if (args[0] === "auth" && args[1] === "status") return;
  if (args[0] === "auth" && args[1] === "token") { console.log(active); return; }
  if (args[0] === "api" && args.includes("user") && process.env.GH_TOKEN === active) {
    console.log(await (await fetch(origin + "/user")).text()); return;
  }
  if (args[0] !== "gist" || args[1] !== "create" || !args.includes("--public=false")) throw Error();
  if (args.at(-1) === "-" && (!args.includes("session.html") || process.env.GH_TOKEN !== active)) throw Error();
  const body = fs.readFileSync(args.at(-1) === "-" ? 0 : args.at(-1));
  const response = await fetch(origin + "/gists", { method: "POST", body, redirect: "error" });
  if (!response.ok) throw Error();
  console.log(await response.text());
}
main().catch(() => process.exitCode = 1);
`, { mode: 0o700 });
  return {
    origin, account, received, control,
    environment: {
      HADIS_TEST_SHARE_URL: origin, HADIS_TEST_RADIUS: "1", PI_RADIUS_GATEWAY: origin, PI_SHARE_VIEWER_URL: "https://viewer.invalid/pi",
      RADIUS_API_KEY: "", GH_TOKEN: "", GITHUB_TOKEN: "", PATH: directory + ":" + process.env.PATH,
    },
    async close() {
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      await rm(directory, { recursive: true, force: true });
    },
  };
}
