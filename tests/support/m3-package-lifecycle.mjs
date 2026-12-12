// Compare Pi's native npm behavior with the controlled staging receipts from the same local run.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join, resolve } from "node:path";
import { DefaultPackageManager, SettingsManager } from "@earendil-works/pi-coding-agent";
import { create } from "tar";

const [electron, output] = process.argv.slice(2);
assert.ok(electron && output, "Pass an Electron evidence directory and a fresh destination JSON file.");
const { createFixture } = await import(resolve("dist/tests/support/pa11.js"));
const { parseArgs } = await import(new URL("cli/args.js", import.meta.resolve("@earendil-works/pi-coding-agent")));
const staging = [];
for (const folder of await readdir(electron)) {
  if (!folder.startsWith("m3-resources-")) continue;
  const receipt = JSON.parse(await readFile(join(electron, folder, "observations.json"), "utf8"));
  if (Object.hasOwn(receipt, "installedWithoutScripts")) staging.push({ folder, receipt });
}
assert.equal(staging.length, 1);
const proof = staging[0].receipt;
for (const key of [
  "metadataDeniedBeforeNetwork",
  "downloadDeniedBeforeArchive",
  "installedWithoutScripts",
  "separatelyActivated",
]) {
  assert.equal(proof[key], true, key);
}
assert.equal(proof.environment.arch, process.arch);
assert.equal(proof.environment.platform, process.platform);
const fixture = await createFixture();
const name = "hadis-m3-native-fixture";
const source = "npm:" + name;
const requests = [];
const scripts = join(fixture.directory, "installs.txt");
const versions = {};
const archives = new Map();
let latest = "1.0.0";
const registry = createServer((req, res) => {
  requests.push(req.url);
  res.setHeader("Cache-Control", "no-store");
  if (archives.has(req.url)) return res.end(archives.get(req.url));
  if (req.url !== "/" + name) return res.writeHead(404).end();
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ name, versions, "dist-tags": { latest } }));
});
try {
  registry.listen(0, "127.0.0.1");
  await once(registry, "listening");
  const base = "http://127.0.0.1:" + registry.address().port;
  for (const version of ["1.0.0", "2.0.0"]) {
    const dir = join(fixture.directory, version);
    await mkdir(join(dir, "package"), { recursive: true });
    const manifest = {
      name,
      version,
      pi: { extensions: ["./index.js"] },
      scripts: { install: "node installed.cjs" },
    };
    await writeFile(join(dir, "package/package.json"), JSON.stringify(manifest));
    await writeFile(join(dir, "package/index.js"), "export default function () {}");
    await writeFile(
      join(dir, "package/installed.cjs"),
      'require("node:fs").appendFileSync(' + JSON.stringify(scripts) + "," + JSON.stringify(version + "\n") + ")",
    );
    const file = join(dir, "archive.tgz");
    await create({ cwd: dir, gzip: true, file }, ["package"]);
    const bytes = await readFile(file);
    const route = "/" + version + ".tgz";
    archives.set(route, bytes);
    versions[version] = {
      ...manifest,
      dist: {
        integrity: "sha512-" + createHash("sha512").update(bytes).digest("base64"),
        tarball: base + route,
      },
    };
  }

  // Run npm with a fresh HOME and cache. The two local archives have no dependencies.
  const agentDir = join(fixture.appData, "native");
  await mkdir(agentDir);
  const settingsManager = SettingsManager.inMemory(
    {
      packages: [source],
      npmCommand: [
        "npm",
        "--registry=" + base + "/",
        "--cache=" + join(fixture.directory, "cache"),
        "--userconfig=/dev/null",
        "--globalconfig=" + join(fixture.directory, "empty.npmrc"),
        "--no-audit",
        "--no-fund",
        "--no-update-notifier",
        "--fetch-retries=0",
      ],
    },
    { projectTrusted: false },
  );
  const manager = new DefaultPackageManager({
    cwd: fixture.workspace,
    agentDir,
    settingsManager,
    commandOutput: "capture",
  });
  const extensions = parseArgs(["-e", source]).extensions;
  assert.deepEqual(extensions, [source]);
  const temporary = () => manager.resolveExtensionSources(extensions, { temporary: true });
  const verify = async (result, scope, version) => {
    assert.deepEqual(result.installFailures, []);
    const entries = result.extensions.filter((entry) => entry.metadata.source === source && entry.enabled);
    assert.equal(entries.length, 1);
    const { metadata, path } = entries[0];
    assert.equal(metadata.scope, scope);
    assert.equal(path, join(metadata.packageRoot, "index.js"));
    assert.equal(JSON.parse(await readFile(join(metadata.packageRoot, "package.json"), "utf8")).version, version);
    return metadata.packageRoot;
  };
  process.env.HOME = fixture.directory;
  process.env.PI_OFFLINE = "1";
  assert.equal((await temporary()).extensions.length, 0);
  assert.equal((await manager.resolve()).extensions.length, 0);
  delete process.env.PI_OFFLINE;
  const declined = [];
  await manager.resolve(async (key) => {
    declined.push(key);
    return "skip";
  });
  assert.deepEqual(declined, [source]);
  const deniedRequests = requests.length;
  assert.equal(deniedRequests, 0);
  const original = await verify(await manager.resolve(), "user", "1.0.0");
  const ephemeral = await verify(await temporary(), "temporary", "1.0.0");
  assert.notEqual(original, ephemeral);
  latest = "2.0.0";
  assert.equal(await verify(await temporary(), "temporary", "2.0.0"), ephemeral);
  assert.equal(await verify(await manager.resolve(), "user", "1.0.0"), original);
  const installed = (await readFile(scripts, "utf8")).trim().split("\n");
  assert.deepEqual(installed, ["1.0.0", "1.0.0", "2.0.0"]);
  assert.ok(requests.includes("/1.0.0.tgz") && requests.includes("/2.0.0.tgz"));
  const result = {
    environment: { platform: process.platform, arch: process.arch, node: process.version },
    controlled: staging[0].folder,
    deniedRequests,
    requests,
    installed,
    persistent: "1.0.0",
    temporary: ["1.0.0", "2.0.0"],
    scriptsBlockedInStaging: proof.installedWithoutScripts,
  };
  await writeFile(output, JSON.stringify(result, null, 2), { flag: "wx" });
  console.log(JSON.stringify(result));
} finally {
  registry.closeAllConnections();
  registry.close();
  await fixture.close();
}
