import assert from "node:assert/strict";
import { createHash } from "node:crypto";

export const wbTest = "tests/e2e/m35-workbench.spec.ts";
export const wbIndex = "docs/evidence/m3-5/workbench/acceptance.json";
const renderer = "apps/desktop/src/renderer/";
const locales = ["zh-CN", "en"];
const groups = {
  workspace: [8, 9, 443, 444, 445, 446, 447, 448, 449, 450, 451, 452],
  history: [12, 13, 14, 15, 30, 31, 32, 353, 354, 355, 356, 357, 358, 359, 360, 361, 362, 363, 364, 365, 366],
  connection: Array.from({ length: 15 }, (_, i) => 238 + i),
};
export const entries = new Map(
  Object.entries(groups).flatMap(([group, ids]) =>
    ids.map((n) => [
      `UI1-${String(n).padStart(4, "0")}`,
      {
        group,
        implementation:
          renderer +
          (n >= 443
            ? "workspace-library.tsx"
            : n >= 353
              ? "session-library.tsx"
              : n >= 239
                ? "model-settings.tsx"
                : "workbench.tsx"),
      },
    ]),
  ),
);
export const wbFiles = [
  wbTest,
  "tests/e2e/pa11.spec.ts",
  "tests/package/macos-smoke.test.ts",
  "tests/package/installed-workbench.ts",
  "tests/support/m1-desktop.ts",
  "apps/desktop/src/main/main.ts",
  ...[
    "app.tsx",
    "ui/controls.tsx",
    "ui/overlays.tsx",
    "ui/ui.css",
    "pi-settings.tsx",
    "style.css",
    "workbench.css",
    "workbench.tsx",
    "session-library.tsx",
    "model-settings.tsx",
    "workspace-library.tsx",
  ].map((name) => renderer + name),
];
export const sha = (value) => createHash("sha256").update(value).digest("hex");
const hash = (s) => typeof s === "string" && /^[a-f0-9]{64}$/.test(s) && !/^([a-f0-9])\1+$/.test(s);
export const serialized = (data) => `${JSON.stringify(data, null, 2)}\n`;
export function batch(candidate, layer, installationBatch) {
  assert.match(installationBatch, /^dmg-[0-9]{2,}$/, "UI-03 installation batch");
  const base = `test-results/m3-5/M3.5-3/${candidate}/`;
  return (
    base + (layer === "source" ? "source-01/source/" : `${installationBatch}/installed/darwin-arm64/desktop/`)
  );
}
export function validateLayer(run, layer, candidate) {
  const name = `UI-03 ${layer}`;
  assert(
    run?.candidate === candidate &&
      run.platform === "darwin-arm64" &&
      run.layer === layer &&
      run.result === "passed",
    `${name} candidate or result`,
  );
  assert(
    hash(run.report) &&
      run.passed >= (layer === "source" ? 75 : 59) &&
      run.skipped === 0 &&
      run.retries === 0,
    `${name} incomplete suite`,
  );
  assert(run.draftPreserved === true, `${name} missing native draft`);
  assert.deepEqual(
    run.transitions,
    ["minimize", "restore", "maximize", "unmaximize", "enter-full-screen", "leave-full-screen"],
    `${name} native window`,
  );
  for (const locale of locales) {
    const cases = run.scenarios[locale];
    for (const key of ["workspace", "connection", "history", "frames", "continuity"]) {
      const data = cases?.[key];
      assert(
        data?.locale === locale &&
          data.layer === layer &&
          data.design === "A 1.0" &&
          data.environment?.arch === "arm64" &&
          data.environment.platform === "darwin",
        `${name} ${locale} ${key}`,
      );
      const expected = [...entries]
        .filter(([, v]) => v.group === key)
        .map(([id]) => id)
        .sort();
      assert.deepEqual(data.checks.map((row) => row.id).sort(), expected, `${name} ${locale} ${key} actions`);
      assert(
        data.checks.every((row) => row.outcome?.length > 15),
        `${name} missing observation`,
      );
    }
    const { workspace, connection, history, frames, continuity, focus } = cases;
    const states = ["online", "offline"].flatMap((network) =>
      ["light", "dark", "system"].flatMap((theme) =>
        [1040, 680].map((width) => [network, theme, width].join("-")),
      ),
    );
    assert(
      focus?.layer === layer &&
        focus.locale === locale &&
        focus.environment.platform === "darwin" &&
        focus.environment.arch === "arm64",
      `${name} focus provenance`,
    );
    assert.deepEqual(
      [...focus.samples].sort(),
      states.flatMap((key) => [`${key}-mouse`, `${key}-key`]).sort(),
      `${name} overlay navigation`,
    );
    assert.deepEqual(
      focus.images.map((x) => x.name).sort(),
      states.flatMap((key) => [`overlay-${key}`, `draft-${key}`]).sort(),
      `${name} focus images`,
    );
    assert(
      focus.images.every((x) => hash(x.sha256)),
      `${name} focus digests`,
    );
    assert(workspace.draftIsolation && workspace.denied && workspace.externalRequests === 0, `${name} trust`);
    assert(
      connection.cancelRequests === 0 &&
        connection.probes === 2 &&
        connection.messages === 1 &&
        connection.sessionPreserved &&
        connection.attachmentIsolated,
      `${name} profile`,
    );
    assert(
      history.version === 3 &&
        history.draftsIsolated &&
        history.temporaryPersisted === false &&
        history.restartById,
      `${name} session recovery`,
    );
    assert(
      frames.native.packaged === (layer === "installed") &&
        frames.history >= 70 &&
        frames.drawer &&
        frames.fixedFooter &&
        frames.largeType === 1.5,
      `${name} windows`,
    );
    assert.deepEqual(frames.native.minimum, [680, 560], `${name} minimum`);
    assert.deepEqual(frames.native.size, [1040, 760], `${name} initial`);
    for (const key of ["fullscreen", "maximizable", "minimizable", "resizable"])
      assert.equal(frames.native[key], true, `${name} ${key}`);
    for (const state of ["drawer", "offline"])
      assert(
        frames.images.some((i) => i.name === `${state}-150-${locale}` && i.width === 680 && hash(i.sha256)),
        `${name} enlarged ${state}`,
      );
    assert(
      continuity.unchangedSession && continuity.readCalls === 1 && continuity.requests === 2,
      `${name} repeated tool`,
    );
    for (const scene of ["start", "offline", "chat", "settings"])
      for (const theme of ["light", "dark"])
        for (const width of [1040, 680]) {
          const key = [scene, locale, theme, width].join("-");
          const images = ["start", "offline"].includes(scene) ? frames.images : continuity.images;
          const found = images.filter((img) => img.name === key);
          assert(
            found.length === 1 &&
              found[0].width === width &&
              found[0].height === (width === 1040 ? 760 : 560) &&
              found[0].scale > 0 &&
              hash(found[0].sha256),
            `${name} ${key}`,
          );
        }
  }
}
function verifyWindows(read, data) {
  const path = "docs/evidence/m3-5/workbench/";
  const record = JSON.parse(read(`${path}window.json`));
  assert.equal(record.test, "tests/ui/verify-workbench-window.mjs");
  assert.equal(sha(read(record.test).replaceAll("\r\n", "\n")), record.testSha256, "UI-03 window test");
  const checksums = read(`${path}screens.sha256`).replaceAll("\r\n", "\n");
  assert.equal(sha(checksums), record.screens, "UI-03 screenshot manifest");
  const images = new Map(
    checksums
      .trim()
      .split("\n")
      .map((line) => {
        const [digest, file] = line.split("  ");
        assert(hash(digest));
        return [file, digest];
      }),
  );
  assert.equal(images.size, 168, "UI-03 screenshot count");
  const approved = read("docs/evidence/m3-5/design/screens.sha256").replaceAll("\r\n", "\n").split("\n");
  for (const layer of ["source", "installed"]) {
    const actual = record[layer];
    assert.equal(actual.layer, layer);
    assert.equal(actual.candidate, data.candidate, "UI-03 native candidate");
    assert.deepEqual(
      actual.geometry.map((row) => row.frame),
      [
        [1040, 760],
        [900, 640],
        [851, 600],
        [850, 600],
        [680, 560],
        [1040, 760],
      ],
    );
    for (const row of actual.geometry) {
      assert.deepEqual(row.content, row.frame, "UI-03 frame mismatch");
      assert.deepEqual(row.buttons, { x: 18, y: 20 }, "UI-03 system buttons");
      assert.equal(row.packaged, layer === "installed");
    }
    assert.deepEqual(actual.languages, locales);
    assert.deepEqual(actual.colors, ["dark", "light"]);
    assert.equal(actual.requests, 1);
    for (const locale of locales) {
      const { frames, continuity } = data[layer].scenarios[locale];
      for (const image of [...frames.images, ...continuity.images]) {
        const name = `${image.name}.png`;
        assert.equal(images.get(`${layer}/${name}`), image.sha256, `UI-03 image ${name}`);
        if (name.includes("-150-")) continue;
        const design = `design/${name}`;
        assert(approved.includes(`${images.get(design)}  visual/${design}`), `UI-03 original ${name}`);
        assert(images.has(`diff/${layer}-${name}`), `UI-03 side by side ${name}`);
      }
    }
  }
}

export function verifyWorkbench(read, item, receipts) {
  assert(item.evidence === wbIndex && item.method === wbTest, "UI-03 index");
  const data = JSON.parse(read(wbIndex));
  const { candidate, installation } = data;
  assert(data.design === "A 1.0" && hash(candidate) && data.platform === "darwin-arm64", "UI-03 version");
  const components = JSON.parse(read("docs/m3-5-traceability.json")).items[1].evidence;
  assert.equal(JSON.parse(read(components)).head, candidate, "UI-03 component candidate");
  for (const path of wbFiles)
    assert.equal(sha(read(path).replaceAll("\r\n", "\n")), data.files[path], `UI-03 changed ${path}`);
  assert(
    installation?.sourceCommit === candidate &&
      installation.dirty === false &&
      installation.nodeOrNpmOnPath === false &&
      installation.keychain &&
      hash(installation.dmg) &&
      hash(installation.zip) &&
      installation.dmg !== installation.zip &&
      hash(installation.receipt),
    "UI-03 DMG",
  );
  assert.deepEqual(installation.switches, ["P06", "P09", "P10", "P13", "P14"], "UI-03 installation options");
  assert(data.receiver?.rounds === 16 && hash(data.receiver.sha256), "UI-03 P-A11");
  for (const [group, n] of [
    ["contracts", 7],
    ["source", 3],
    ["installed", 3],
  ]) {
    const ids = Array.from({ length: n }, (_, i) => `P-A11.${i + 1}`).concat("P-A11.3-before");
    const results = data.receiver[group];
    assert.deepEqual(Object.keys(results).sort(), ids.sort(), `UI-03 receiver ${group}`);
    assert(Object.values(results).every(hash), "UI-03 receiver sha");
  }
  assert.equal(
    new Set(["contracts", "source", "installed"].flatMap((k) => Object.values(data.receiver[k]))).size,
    16,
    "UI-03 duplicate receiver proof",
  );
  const { sha256, ...results } = data.receiver;
  assert.equal(sha(serialized(results)), sha256, "UI-03 receiver digest");
  assert.notEqual(data.source.report, data.installed.report, "UI-03 duplicate report");
  assert.equal(receipts.size, entries.size, "UI-03 accepted count");
  for (const layer of ["source", "installed"]) {
    const run = data[layer];
    validateLayer(run, layer, candidate);
    const digest = sha(serialized(run));
    for (const [id, { group, implementation }] of entries) {
      const row = receipts.get(id);
      assert(
        row?.candidate === candidate &&
          row.test === wbTest &&
          row.implementation === implementation &&
          row.scenario === group,
        `UI-03 stale or mismatched entry ${id}`,
      );
      const link = layer === "source" ? row : row.installed;
      assert(
        link?.layer === layer &&
          link.artifact === `${batch(candidate, layer, installation.batch)}workbench.json` &&
          link.sha256 === digest,
        `UI-03 ${layer} evidence ${id}`,
      );
      for (const locale of locales) {
        const check = run.scenarios[locale][group].checks.find((x) => x.id === id);
        assert.equal(row.outcome, check.outcome, `UI-03 outcome ${id}`);
      }
    }
  }
  verifyWindows(read, data);
}
