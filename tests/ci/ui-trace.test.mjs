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
const workbenchIndex = "docs/evidence/m3-5/workbench/acceptance.json";
const workbenchReceipt = "docs/evidence/m3-5/product/UI1-0008.json";
const modify = (change) => (s) => {
  const data = JSON.parse(s);
  change(data);
  return JSON.stringify(data);
};
const mutations = [
  [
    "keyboard activation missing at minimum width",
    workbenchIndex,
    modify((proof) => {
      proof.installed.scenarios.en.focus.samples = proof.installed.scenarios.en.focus.samples.filter(
        (item) => item !== "offline-system-680-key",
      );
    }),
    /UI-03 installed overlay navigation/,
  ],
  [
    "missing connected composer capture",
    workbenchIndex,
    modify((proof) => {
      proof.source.scenarios["zh-CN"].focus.images.pop();
    }),
    /UI-03 source focus images/,
  ],
  [
    "stale common tooltip",
    "apps/desktop/src/renderer/ui/controls.tsx",
    (s) => `${s}\n// changed`,
    /UI-03 changed .*controls\.tsx/,
  ],
  [
    "missing original screenshot digest",
    "docs/evidence/m3-5/workbench/screens.sha256",
    (s) => s.split("\n").slice(1).join("\n"),
    /UI-03 screenshot manifest/,
  ],
  [
    "window content hidden under title bar",
    "docs/evidence/m3-5/workbench/window.json",
    modify((data) => {
      data.installed.geometry[0].content = [1040, 730];
    }),
    /UI-03 frame mismatch/,
  ],
  [
    "UI-03 without local result",
    map,
    (s) => s.replace('"status": "本机实测"', '"status": "未验证"'),
    /UI-03 milestone requires independent acceptance/,
  ],
  [
    "stale product candidate",
    workbenchReceipt,
    modify((row) => {
      row.candidate = "ab".repeat(32);
      row.artifact = row.artifact.replace(/[0-9a-f]{64}/, row.candidate);
    }),
    /UI-03 stale or mismatched entry UI1-0008/,
  ],
  [
    "missing installed evidence",
    workbenchReceipt,
    modify((row) => {
      delete row.installed;
    }),
    /UI-03 installed evidence UI1-0008/,
  ],
  [
    "installed digest replaced by source",
    workbenchReceipt,
    modify((row) => {
      row.installed.sha256 = row.sha256;
    }),
    /UI-03 installed evidence UI1-0008/,
  ],
  [
    "a skipped source case",
    workbenchIndex,
    modify((proof) => {
      proof.source.skipped = 1;
    }),
    /UI-03 source incomplete suite/,
  ],
  [
    "source observation presented as installed",
    workbenchIndex,
    modify((proof) => {
      proof.installed.scenarios.en.frames.native.packaged = false;
    }),
    /UI-03 installed windows/,
  ],
  [
    "English approval checks lost",
    workbenchIndex,
    modify((proof) => {
      proof.installed.scenarios.en.workspace.checks.pop();
    }),
    /UI-03 installed en workspace actions/,
  ],
  [
    "lost draft in native window",
    workbenchIndex,
    modify((proof) => {
      proof.source.draftPreserved = false;
    }),
    /UI-03 source missing native draft/,
  ],
  [
    "missing P14 flag",
    workbenchIndex,
    modify((proof) => {
      proof.installation.switches.pop();
    }),
    /UI-03 installation options/,
  ],
  [
    "reused reload receipt",
    workbenchIndex,
    modify((proof) => {
      proof.receiver.installed["P-A11.3"] = proof.receiver.source["P-A11.3"];
    }),
    /UI-03 duplicate receiver proof/,
  ],
  [
    "application changed since evidence",
    "apps/desktop/src/renderer/workbench.tsx",
    (s) => `${s}\n// after verification`,
    /UI-03 changed .*workbench\.tsx/,
  ],
  [
    "stale preview without scope recovery",
    JSON.parse(readFileSync(join(root, map), "utf8")).items[1].evidence,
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
test("M3.5 UI-02 and UI-03 traceability fails closed in isolated repository copies", async (t) => {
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
