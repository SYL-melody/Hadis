import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "../..");
const map = "docs/m3-5-traceability.json";
const ledger = "docs/evidence/m3-5/migration.tsv";
const sdk = "node_modules/@earendil-works/pi-coding-agent/dist/";
const mutations = [
  [
    "stale preview without scope recovery",
    "docs/evidence/m3-5/components/preview-02.json",
    (s) => {
      const proof = JSON.parse(s);
      proof.checks = proof.checks.filter((entry) => !entry.includes("separate scope drafts"));
      return JSON.stringify(proof);
    },
    /UI-02 missing scope recovery/,
  ],
  [
    "missing UI-04",
    map,
    (s) => {
      const data = JSON.parse(s);
      data.items = data.items.filter((r) => r.id !== "UI-04");
      return JSON.stringify(data);
    },
    /UI-01 to UI-08 trace/,
  ],
  [
    "entry loses destination",
    ledger,
    (s) => s.replace(/^(UI1-0001\tP02\t)[^\t]+/m, "$1"),
    /UI1-0001 missing destination/,
  ],
  ["missing configuration", ledger, (s) => s.replace(/^CFG-0088\t.*\n/m, ""), /Missing mapping CFG-0088/],
  [
    "static entry falsely accepted",
    ledger,
    (s) => s.replace(/^(UI1-0001\t.*)未验证/m, "$1已验收"),
    /UI1-0001: product proof required/,
  ],
  [
    "duplicate brand",
    ledger,
    (s) =>
      s +
      "\n" +
      s
        .split("\n")
        .find((l) => l.startsWith("BR-015"))
        .trim(),
    /Duplicate or unknown mapping BR-015/,
  ],
  [
    "prototype passed off as a product receipt",
    ledger,
    (s) =>
      s.replace(/^(UI1-0002\t.*)未验证\t-/m, "$1已验收\tdocs/evidence/m3-5/components/component-01.json"),
    /UI1-0002: product proof required/,
  ],
  [
    "missing config baseline row",
    "docs/evidence/m3-5/audit/configuration.csv",
    (s) => s.replace(/^"CFG-0001".*\n/m, ""),
    /configuration: UI-01 inventory changed/,
  ],
  [
    "UI-08 false completion",
    map,
    (s) => {
      const data = JSON.parse(s);
      data.items[7].status = "已验收";
      return JSON.stringify(data);
    },
    /UI-08 milestone requires independent acceptance/,
  ],
];
test("M3.5 UI-02 traceability fails closed in isolated repository copies", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "hadis-trace-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const path of [
    "docs",
    "design",
    "apps",
    "packages",
    "scripts",
    "tests",
    ".github",
    "package.json",
    "package-lock.json",
    "pi-upstream.lock.json",
    ".node-version",
    `${sdk}core/extensions/types.d.ts`,
    `${sdk}modes/rpc/rpc-types.d.ts`,
  ]) {
    cpSync(join(root, path), join(dir, path), { recursive: true });
  }
  function run() {
    const result = spawnSync(process.execPath, ["scripts/check-traceability.mjs"], {
      cwd: dir,
      encoding: "utf8",
    });
    if (result.error) throw result.error;
    return result;
  }
  const intact = run();
  assert.equal(intact.status, 0, intact.stderr);
  assert.match(intact.stdout, /817 entries .*1627 configurations, 266 brand/);
  for (const [label, path, mutate, message] of mutations) {
    await t.test(label, () => {
      const file = join(dir, path);
      const original = readFileSync(file, "utf8").replaceAll("\r\n", "\n").trimEnd();
      const broken = mutate(original);
      assert.notEqual(original, broken);
      try {
        writeFileSync(file, `${broken}\n`);
        const result = run();
        assert.equal(result.status, 1, result.stdout);
        assert.match(result.stderr, message);
        console.log(label, result.stderr.split("\n")[0]);
      } finally {
        cpSync(join(root, path), file);
      }
    });
  }
  const restored = run();
  assert.equal(restored.status, 0, restored.stderr);
});
