// Build the product records only from a local, completed source + DMG batch.
// No application data, raw receiver payloads or paths from test homes enter the repository.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync, existsSync, mkdtempSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { execFileSync } from "node:child_process";
import {
  entries,
  batch,
  sha,
  serialized,
  validateLayer,
  wbIndex,
  wbFiles,
  wbTest,
  verifyWorkbench,
} from "../../scripts/workbench-proof.mjs";

const candidate = process.argv[2];
const refresh = process.argv[3] === "--refresh";
assert.match(candidate, /^[a-f0-9]{64}$/);
const root = `test-results/m3-5/M3.5-3/${candidate}`;
const raw = (path) => readFileSync(path);
const text = (path) => raw(path).toString("utf8");
const json = (path) => JSON.parse(text(path));
const priorRun = json(wbIndex);
const installationBatch =
  process.argv[4] ?? (priorRun.candidate === candidate ? priorRun.installation.batch : "dmg-01");
const metadata = { candidate, platform: "darwin-arm64", design: "A 1.0" };
const locales = ["zh-CN", "en"];
function archive(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const result = serialized(value);
  if (existsSync(path) && refresh && path.startsWith("docs/evidence/m3-5/") && result !== text(path)) {
    // Only replace committed receipts from a different candidate. Never touch retained raw batches.
    const previous = execFileSync("git", ["show", `HEAD:${path}`], { encoding: "utf8" });
    assert.equal(text(path), previous, path);
    assert.notEqual(JSON.parse(previous).candidate, candidate, path);
    writeFileSync(path, result);
  } else if (existsSync(path)) assert.equal(text(path), result, path);
  else writeFileSync(path, result, { flag: "wx" });
}
function collect(layer) {
  const dir = batch(candidate, layer, installationBatch);
  const report = `${dir}e2e-report.json`;
  const { suites, stats, errors } = json(report);
  assert.equal(errors.length + stats.skipped + stats.unexpected + stats.flaky, 0, report);
  const specs = suites.flatMap((s) => s.specs);
  assert.equal(specs.length, stats.expected);
  for (const spec of specs) {
    assert.equal(spec.ok, true, spec.title);
    assert.equal(spec.tests.length, 1);
    const test = spec.tests[0];
    assert.equal(test.status, "expected");
    assert.equal(test.results.length, 1);
    assert.equal(test.results[0].status, "passed");
    assert.equal(test.results[0].retry, 0);
  }
  const suite = suites.find((s) => s.title === "m35-workbench.spec.js");
  function observation(title) {
    const spec = suite.specs.find((s) => s.title === `UI-03 ${title}`);
    const attached = spec.tests[0].results[0].attachments.find((a) => a.name === "observations");
    const full = resolve(attached.path);
    assert(full.startsWith(resolve(dir, "electron") + sep));
    const folder = dirname(dirname(full));
    assert.deepEqual(raw(full), raw(join(folder, "observations.json")), title);
    const value = json(full);
    assert(value.environment.platform === "darwin" && value.environment.arch === "arm64");
    for (const image of value.images ?? []) {
      assert.match(image.name, /^[a-zA-Z0-9-]+$/);
      assert.equal(sha(raw(join(folder, `${image.name}.png`))), image.sha256);
    }
    return value;
  }
  const { transitions, draftPreserved } = observation("native window transitions");
  const scenarios = {};
  for (const locale of locales) {
    const cases = {};
    for (const key of ["workspace", "connection", "history", "frames", "continuity"]) {
      cases[key] = observation(`${key} · ${locale}`);
    }
    cases.focus = observation(`dialog hints and draft focus · ${locale}`);
    scenarios[locale] = cases;
  }
  const run = {
    ...metadata,
    layer,
    result: "passed",
    report: sha(raw(report)),
    passed: stats.expected,
    skipped: stats.skipped,
    retries: 0,
    transitions,
    draftPreserved,
    scenarios,
  };
  validateLayer(run, layer, candidate);
  return run;
}
const source = collect("source");
const installed = collect("installed");
const sourceRoot = batch(candidate, "source", installationBatch);
const installedRoot = batch(candidate, "installed", installationBatch);
assert(text(`${sourceRoot}environment.log`).startsWith(`${candidate}\n`));
const status = new Map(
  text(`${sourceRoot}status.tsv`)
    .trim()
    .split("\n")
    .map((x) => x.split("\t")),
);
for (const key of [
  "lint",
  "typecheck",
  "check:upstream",
  "check:config",
  // Approval of the two receipt-dependent checks requires a fresh run after collecting both layers.
  "test:contracts",
  "test:mcp-platform",
  "test:e2e",
])
  assert.equal(status.get(key), "0", key);
assert.equal(text(`${root}/${installationBatch}/installed/status.log`).trim(), "smoke 0");
const smokePath = resolve(installedRoot, "../installed-smoke.json");
const smoke = json(smokePath);
assert.equal(smoke.result, "passed");
assert(smoke.installation.detachedBeforeLaunch && smoke.installation.freshHome);
const installation = {
  batch: installationBatch,
  sourceCommit: smoke.build.sourceCommit,
  dirty: smoke.build.dirty,
  nodeOrNpmOnPath: smoke.installation.nodeOrNpmOnPath,
  keychain: smoke.keychain.available && smoke.keychain.roundTrip && !smoke.keychain.mock,
  receipt: sha(raw(smokePath)),
  switches: smoke.requiredRegressions,
};
for (const ext of ["dmg", "zip"]) {
  const entry = smoke.artifacts.find((a) => a.file.endsWith(`.${ext}`));
  assert.match(entry.file, /^Hadis-[\w.-]+$/);
  const product = `${root}/${installationBatch}/checkout/release/m2/darwin-arm64/${entry.file}`;
  assert.equal(entry.sha256, sha(raw(product)));
  installation[ext] = entry.sha256;
}
const fileHashes = {};
for (const path of wbFiles) {
  const original = execFileSync("git", ["show", `${candidate}:${path}`]);
  assert.deepEqual(raw(path), original, path);
  fileHashes[path] = sha(original);
}
// Recheck the actual model endpoint evidence. The desktop summary alone cannot prove disclosure or tool correlation.
const receiver = { rounds: 0 };
const calls = new Set();
const identity =
  "You are the assistant in the Hadis desktop app. When asked your assistant or app name, identify yourself as Hadis. Pi is the underlying agent engine.";
for (const group of ["contracts", "source", "installed"]) {
  const layer = group === "contracts" ? "contracts" : "e2e";
  const dir = join(group === "installed" ? installedRoot : sourceRoot, "pa11", layer, "darwin-arm64");
  const results = {};
  const ids = Array.from(
    { length: group === "contracts" ? 7 : 3 },
    (_, index) => `P-A11.${index + 1}`,
  ).concat("P-A11.3-before");
  for (const id of ids) {
    const path = join(dir, `${id}.json`);
    const report = json(path);
    const { authorization, environment, desktop } = report;
    const { initial, toolReturn, issuedToolCall, restoredUserTurn } = report.receiver;
    assert.deepEqual(
      [report.case, report.layer, report.result, environment.platform, environment.arch],
      [id, layer, "passed", "darwin", "arm64"],
    );
    if (layer === "e2e") {
      assert.equal(desktop.packaged, group === "installed", path);
      assert.equal(desktop.separateEngineProcess, true);
    }
    assert.equal(authorization.workspaceReads, "allowed");
    assert.equal(authorization.projectInstructions, id === "P-A11.6" ? "denied" : "allowed");
    if (id === "P-A11.2") assert(restoredUserTurn);
    for (const system of [initial.system, toolReturn.system]) {
      assert.equal(system.split(identity).length - 1, 1, path);
      for (const marker of ["AGENTS", "APPEND"]) {
        for (const version of ["INITIAL", "RELOADED"]) {
          const allowed = id !== "P-A11.6" && (id === "P-A11.3") === (version === "RELOADED");
          assert.equal(system.split(`HADIS_FIXTURE_${marker}_${version}`).length - 1, Number(allowed), path);
        }
      }
    }
    assert(
      initial.tools.some(
        (t) => t.function.name === "read" && t.function.parameters.required.includes("path"),
      ),
    );
    assert(issuedToolCall.id && !calls.has(issuedToolCall.id), path);
    calls.add(issuedToolCall.id);
    assert.deepEqual(
      [issuedToolCall.name, issuedToolCall.path, toolReturn.role, toolReturn.toolCallId],
      ["read", authorization.requestedPath, "tool", issuedToolCall.id],
    );
    assert.doesNotMatch(toolReturn.content, /HADIS_FIXTURE_UNAUTHORIZED_CONTENT/);
    if (id === "P-A11.7") {
      assert.equal(authorization.fileRead, "denied");
      assert.match(toolReturn.content, /outside the authorized workspace/);
    } else {
      assert.equal(authorization.fileRead, "allowed");
      assert.equal(toolReturn.content.trim(), "HADIS_FIXTURE_READ_CONTENT");
    }
    results[id] = sha(raw(path));
    receiver.rounds++;
  }
  receiver[group] = results;
}
receiver.sha256 = sha(serialized(receiver));
const index = { ...metadata, files: fileHashes, source, installed, installation, receiver };

const routes = {
  8: "欢迎 → 打开工作区 / Welcome → Open workspace",
  9: "工作区首页 → 工作区权限 → 检测到的项目资源 / Workspace home → Workspace permissions → Detected project resources",
  12: "侧栏 → 新对话 / Sidebar → New chat",
  13: "其他会话类型 → 临时会话 / More session types → Temporary session",
  14: "其他会话类型 → 新建受控编辑会话 / More session types → New controlled-edit session",
  15: "其他会话类型 → 导入会话 JSONL → 预览与确认 / More session types → Import session JSONL → Review and confirm",
  30: "当前对话 → 对话操作 → 重命名表单 / Active chat → Chat actions → Rename form",
  31: "对话操作 → 会话名称 / Chat actions → Session name",
  32: "对话操作 → 保存名称 / Chat actions → Save name",
  238: "工作区首页 → 连接模型 / Workspace home → Connect model",
  239: "模型连接 → 本地配置 / Model connections → Local profile",
  240: "本地配置 → 添加本地模型 / Local profile → Add a local model",
  241: "本地配置 → 已验证的条目 / Local profile → Verified entry",
  242: "模型连接 → 本地端点表单 → 确认或拒绝 / Model connections → Endpoint form → Confirm or deny",
  243: "模型连接 → 名称 / Model connections → Name",
  244: "模型连接 → 本地 API 地址 / Model connections → Local API URL",
  245: "模型连接 → 模型 ID / Model connections → Model ID",
  246: "模型连接 → 接受图片 / Model connections → Accepts images",
  247: "模型连接 → 支持思考级别 / Model connections → Supports thinking levels",
  248: "模型连接 → 测试并保存 → 失败重试 / Model connections → Test and save → Retry",
  249: "模型连接 → 本地配置 → 移除配置 / Model connections → Local profile → Remove profile",
  250: "模型连接 → 模型范围表单 / Model connections → Model scope form",
  251: "模型连接 → 循环范围，每行一项 / Model connections → Cycling scope, one per line",
  252: "模型连接 → 保存范围 / Model connections → Save scope",
  353: "搜索会话 → 当前目录 / Search sessions → Current folder",
  354: "搜索会话 → 全部 → 目录授权 / Search sessions → All folders → Folder approval",
  355: "侧栏 → 搜索会话 → 查询 / Sidebar → Search sessions → Query",
  356: "搜索会话 → 只看已命名 / Search sessions → Named only",
  357: "搜索会话 → 按更新时间排序 → 已保存会话 / Search sessions → Sort by update time → Saved sessions",
  358: "搜索会话 → 无匹配会话 / Search sessions → No matching sessions",
  359: "搜索会话 → 已保存会话 → 选择结果 / Search sessions → Saved sessions → Select result",
  360: "搜索会话 → 失效目录 → 重新定位工作区 / Search sessions → Missing folder → Locate workspace",
  361: "搜索会话 → 恢复 / Search sessions → Restore",
  362: "搜索会话 → 会话打开方式 / Search sessions → More ways to open a session",
  363: "会话打开方式 → 继续当前目录最近一次 / More ways to open a session → Continue latest in this folder",
  364: "会话打开方式 → 打开表单 / More ways to open a session → Open form",
  365: "会话打开方式 → 会话路径或 ID / More ways to open a session → Session path or ID",
  366: "会话打开方式 → 按路径或 ID 打开 / More ways to open a session → Open by path or ID",
  443: "切换工作区 → 最近的工作区 / Switch workspace → Recent workspaces",
  444: "最近的工作区 → 选择目录 / Recent workspaces → Select folder",
  445: "最近的工作区 → 重新定位 / Recent workspaces → Locate",
  446: "最近的工作区 → 移除记录 / Recent workspaces → Remove",
  447: "欢迎 → 导入配置 / Welcome → Import configuration",
  448: "导入配置 → 选择配置目录 / Import configuration → Choose configuration folder",
  449: "导入配置 → 选择配置文件 / Import configuration → Choose configuration file",
  450: "导入配置 → 配置导入预览 → 勾选字段 / Import configuration → Configuration import preview → Select fields",
  451: "配置导入预览 → 取消 / Configuration import preview → Cancel",
  452: "配置导入预览 → 导入所选安全项 / Configuration import preview → Import selected safe settings",
};
const receipts = new Map();
const ledger = "docs/evidence/m3-5/migration.tsv";
const product = "docs/evidence/m3-5/product/";
const proof = (run) => ({
  layer: run.layer,
  artifact: `${batch(candidate, run.layer, installationBatch)}workbench.json`,
  sha256: sha(serialized(run)),
});
const updated = text(ledger)
  .split("\n")
  .map((line) => {
    const [id, page, , origin, status, prior] = line.split("\t");
    if (!entries.has(id)) return line;
    const { implementation, group } = entries.get(id);
    const route = routes[Number(id.slice(4))];
    const receipt = `${product + id}.json`;
    assert(route && ((status === "未验证" && prior === "-") || (status === "已验收" && prior === receipt)));
    const outcome = source.scenarios["zh-CN"][group].checks.find((x) => x.id === id).outcome;
    receipts.set(id, {
      id,
      route,
      candidate,
      implementation,
      test: wbTest,
      platform: metadata.platform,
      languages: locales,
      scenario: group,
      outcome,
      result: "passed",
      ...proof(source),
      installed: proof(installed),
    });
    return [id, page, route, origin, "已验收", receipt].join("\t");
  })
  .join("\n");
verifyWorkbench(
  (path) => (path === wbIndex ? serialized(index) : text(path)),
  { evidence: wbIndex, method: wbTest },
  receipts,
);
for (const run of [source, installed]) archive(proof(run).artifact, run);
archive(wbIndex, index);
for (const [id, receipt] of receipts) archive(`${product + id}.json`, receipt);
if (text(ledger) !== updated) writeFileSync(ledger, updated);
// Preserve the first status log. A pre-migration run must fail on stale hashes.
const finalChecks = ["check:traceability", "test:unit"];
for (const task of finalChecks) assert(status.has(task), `missing first result for ${task}`);
// Regeneration is complete only if both the positive check and the fault drills run successfully.
const gate = mkdtempSync(join(root, "receipt-checks-"));
for (const task of finalChecks) {
  const logfile = join(gate, `${task.split(":").at(-1)}.log`);
  try {
    const result = execFileSync("npm", ["run", task], { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
    writeFileSync(logfile, result, { flag: "wx" });
    if (task === "test:unit") assert.match(result, /skipped 0\b/);
  } catch (error) {
    if (!existsSync(logfile))
      writeFileSync(logfile, String(error.stdout) + String(error.stderr), { flag: "wx" });
    throw error;
  }
  writeFileSync(join(gate, "status.tsv"), `${task}\t0\n`, { flag: "a" });
}
const latest = new Map(
  text(join(gate, "status.tsv"))
    .trim()
    .split("\n")
    .map((line) => line.split("\t")),
);
for (const task of finalChecks) assert.equal(latest.get(task), "0", task);
console.log("UI-03", candidate, source.passed, installed.passed, receipts.size, "product records", gate);
