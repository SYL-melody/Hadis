import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { verifyWorkbench } from "./workbench-proof.mjs";

const base = "docs/evidence/m3-5/";
const digest = (s) => createHash("sha256").update(s.replaceAll("\r\n", "\n")).digest("hex");
const validSha = (s) => typeof s === "string" && /^[a-f0-9]{64}$/.test(s) && !/^([a-f0-9])\1+$/.test(s);
const ids = (prefix, n) => Array.from({ length: n }, (_, i) => prefix + String(i + 1).padStart(2, "0"));
const checklist = ids("UI-", 8);
const pages = ids("P", 14);
const features = [...ids("F", 59), ...ids("H", 8)];

// UI-01 is immutable. Migrations and outcomes go in the separate ledger, not these files.
const inventory = [
  ["entries", 817, "5fee698bc0046053ebf04012826e27874130388f305c78d6ec4e5ec86d9478b6"],
  ["configuration", 1627, "5c086d2dc02738d9efc46b8729bc27550e15fccd8391cee82ce657d8a3bc1784"],
  ["brand", 266, "392e7e4b4f84145fab1291f61c57b1f42ff2f63efed98608e89ab70acbb24dc7"],
  ["notices", 475, "65e923978a6d214cc9be93927cee2f6f869ec6b05d4826231c0763e3f82b435e"],
];
function baseline(read) {
  const records = new Map();
  const covered = [];
  for (const [kind, count, hash] of inventory) {
    const source = read(`${base}audit/${kind}.csv`);
    assert.equal(digest(source), hash, `${kind}: UI-01 inventory changed`);
    // All four hashed inputs are single-line, fully quoted, escaped-quote CSV.
    const [header, ...rows] = source.trimEnd().split(/\r?\n/);
    assert.equal(rows.length, count, kind);
    const fields = (line) =>
      Array.from(line.matchAll(/(?:^|,)"((?:[^"]|"")*)"(?=,|$)/g), (m) => m[1].replaceAll('""', '"'));
    const width = fields(header).length;
    for (const line of rows) {
      const x = fields(line),
        id = x[0];
      assert.equal(x.length, width, id);
      if (kind === "notices") {
        if (/^[FH]\d\d$/.test(x[1])) covered.push(x[1]);
        continue;
      }
      assert(!records.has(id), `Duplicate inventory ${id}`);
      const entry = kind === "entries";
      if (entry) {
        assert(x[2] && x[3] && x[4] && x[10] && x[11], `${id}: missing original action/test`);
        for (const token of x[2].split(" ")) {
          const [, prefix, start, end] = /^([FH])(\d\d)(?:–(\d\d))?$/.exec(token);
          for (let i = Number(start); i <= Number(end ?? start); i++)
            assert(features.includes(prefix + String(i).padStart(2, "0")), id);
        }
      }
      if (kind === "configuration")
        assert(x[2] && x[4] && x[8] && x[10] && x[11] && x[13], `${id}: missing configuration trace`);
      records.set(id, {
        kind,
        page: entry ? x[1] : undefined,
        origin: entry && x[12].startsWith("现状触发") ? "现状触发" : "静态",
      });
    }
  }
  assert.deepEqual(covered, features, "F/H reverse lookup");
  return records;
}

function checkDesign(read) {
  const list = read(`${base}design/SHA256SUMS`);
  assert.equal(
    digest(list),
    "ff799af4d84569530fce6a913cede010c535df37c47fde633f5a529f676d71e5",
    "A 1.0 manifest",
  );
  for (const line of list.trim().split(/\r?\n/)) {
    const [hash, path] = line.split("  ");
    assert.equal(digest(read(path)), hash, path);
  }
  const record = read("docs/M3_5_VALIDATION.md");
  assert(
    record.includes("已批准 A 1.0 · 纸白与松绿") &&
      record.includes(digest(list)) &&
      record.includes("e201e2d0293df0a9461db2a910c79f856cddf3f8c613ff20500354fadac5d48b"),
    "A 1.0 approval record",
  );
}

function componentProof(read, path) {
  assert.match(path, /^docs\/evidence\/m3-5\/components\/preview-\d+\.json$/, "UI-02 preview evidence");
  const run = JSON.parse(read(path));
  assert(
    validSha(run.head) &&
      !run.dirty &&
      run.arch === "arm64" &&
      run.result === "passed" &&
      validSha(run.preview),
    "component run",
  );
  assert.deepEqual(run.errors, []);
  assert(
    run.checks.some((x) => x.includes("separate scope drafts")),
    "UI-02 missing scope recovery",
  );
  assert.equal(Object.keys(run.screens).length, 57);
  assert(
    Object.values(run.screens).every(validSha) && run.checks.some((x) => x.includes("focus restoration")),
  );
  for (const lang of ["zh-CN", "en"])
    for (const mode of ["light", "dark"])
      for (const width of [1040, 680]) {
        const key = [lang, mode, width].join("-");
        for (const id of ["review", "controls", "overlays", "settings", "feedback", "tokens"])
          assert(validSha(run.screens[`${id}-${key}`]), `${id}-${key}`);
        const matches = run.compare.filter((r) => r.id === key);
        assert.equal(matches.length, 1, key);
        const [{ approved, actual, images }] = matches;
        assert(
          images.length === 2 && images.every(validSha) && Math.abs(approved.height - actual.height) < 1,
          key,
        );
        for (const field of ["buttonHeight", "button", "surface", "border", "radius", "rows"])
          assert(approved[field] && approved[field] === actual[field], `${key} ${field}`);
      }
}

function receipt(read, reference, id, route, proof) {
  assert.equal(proof, `${base}product/${id}.json`, `${id}: product proof required`);
  const data = JSON.parse(read(proof));
  assert(
    validSha(data.candidate) && data.platform === "darwin-arm64" && data.id === id && data.route === route,
    `${id}: wrong product candidate or route`,
  );
  assert.match(data.implementation, /^(apps|packages)\//);
  assert.match(data.test, /^tests\/(e2e|contracts|package)\//);
  reference(data.implementation);
  reference(data.test);
  assert.deepEqual(data.languages, ["zh-CN", "en"], id);
  assert.equal(data.result, "passed", id);
  assert(["source", "installed"].includes(data.layer), id);
  assert.match(
    data.artifact,
    /^test-results\/m3-5\/M3\.5-[3-8]\/[a-f0-9]{64}\/[\w-]+\/(source|installed)\/[\w./-]+$/,
  );
  assert(
    !data.artifact.includes("..") &&
      data.artifact.includes(`/${data.candidate}/`) &&
      data.artifact.split("/")[5] === data.layer &&
      validSha(data.sha256),
    `${id}: missing product evidence`,
  );
  return data;
}

export function checkUi(read, reference) {
  const { design, items, pages: routes } = JSON.parse(read("docs/m3-5-traceability.json"));
  assert.equal(design, "A 1.0");
  checkDesign(read);
  const matrix = read("docs/FEATURE_MATRIX.md"),
    trace = read("docs/M3_5_UI_TRACE.md"),
    prd = read("docs/PRD.md");
  const requirements = [...matrix.matchAll(/^\| (UI-\d\d) \| [^|]+\| ([^|]+) \| (.+) \|$/gm)];
  assert.deepEqual(
    requirements.map((m) => m[1]),
    checklist,
    "UI-01 to UI-08 matrix",
  );
  assert.deepEqual(
    items.map((row) => row.id),
    checklist,
    "UI-01 to UI-08 trace",
  );
  for (const [i, item] of items.entries()) {
    assert.equal(item.scope, requirements[i][2], `${item.id} requirements`);
    assert.equal(
      item.status,
      ["已盘点", "组件实测", "本机实测"][i] ?? "未验证",
      `${item.id} milestone requires independent acceptance`,
    );
    reference(item.method);
    reference(item.evidence);
  }
  componentProof(read, items[1].evidence);
  for (const f of features) assert(matrix.includes(`| ${f} |`), `missing ${f}`);
  assert.deepEqual(
    routes.map((r) => r.id),
    pages,
    "P01–14 route index",
  );
  for (const row of routes) {
    const line = trace.split("\n").filter((l) => l.startsWith(`| ${row.id} |`));
    assert.equal(line.length, 1, `${row.id} route row`);
    assert(prd.includes(`### ${row.id} `), row.id);
    assert.deepEqual(row.work, line[0].match(/UI-\d\d/g), `${row.id} owner`);
    assert.deepEqual(row.cases, line[0].match(/P-A\d\d/g), `${row.id} scenarios`);
    for (const scenario of row.cases) assert(prd.includes(`| ${scenario} |`), scenario);
    assert.match(row.source, /^apps\/desktop\/src\//);
    assert.match(row.test, /^tests\/e2e\//);
    reference(row.source);
    reference(row.test);
  }
  for (const path of [
    "apps/desktop/src/renderer/ui/index.ts",
    "tests/ui/compare.mjs",
    "docs/CONFIG_MAPPING.md#m35-labels",
    "docs/M3_5_UI_TRACE.md#entries",
    "docs/M3_5_UI_TRACE.md#settings",
  ])
    reference(path);
  const records = baseline(read);
  const [header, ...rows] = read(`${base}migration.tsv`).trimEnd().split(/\r?\n/);
  assert.equal(header, "编号\t页面\tA 1.0 目标入口\t原始依据\t产品迁移\t证据");
  const receipts = new Map();
  let verified = 0,
    staticEntries = 0;
  for (const line of rows) {
    const cells = line.split("\t"),
      [id, page, dest, origin, status, proof] = cells;
    const row = records.get(id);
    assert(row, `Duplicate or unknown mapping ${id}`);
    records.delete(id);
    assert.equal(cells.length, 6, `${id} columns`);
    assert.equal(origin, row.origin, `${id} baseline`);
    assert(
      row.page ? row.page === page : id === "CFG-1622" ? page === "P15" : pages.includes(page),
      `${id} page`,
    );
    assert(
      dest.trim() && !/^(?:待定|无|[-—]|TODO|TBD|N\/A)$/i.test(dest.trim()),
      `${id} missing destination`,
    );
    if (row.kind === "entries") {
      assert(dest.split(" / ").length >= 2, `${id} bilingual route`);
      if (origin === "静态") staticEntries++;
    }
    if (status === "未验证") assert.equal(proof, "-", `${id} pending proof`);
    else {
      assert.equal(status, "已验收", `${id} invalid status`);
      assert(page !== "P15", "M4 update remains deferred");
      receipts.set(id, receipt(read, reference, id, dest, proof));
      verified++;
    }
  }
  assert.equal(records.size, 0, `Missing mapping ${records.keys().next().value}`);
  assert.equal(staticEntries, 807, "UI-01 static entries");
  verifyWorkbench(read, items[2], receipts);
  return `UI-01–08: 817 entries (807 static, 10 triggered), 1627 configurations, 266 brand records. Product migrations verified: ${verified}/${rows.length}.`;
}
