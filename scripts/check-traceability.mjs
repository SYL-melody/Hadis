import assert from 'node:assert/strict';
import { checkUi } from './check-ui.mjs';
import { readFileSync, statSync } from 'node:fs';
import { ciJobs, pa11Evidence, pa11Layers } from './m0-checks.mjs';
import { m3Cases, m3Groups } from './m3-checks.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const workItemChecks = {
  'M0-1': ['npm ci', 'check:upstream', 'check:config'],
  'M0-2': ['test:contracts', 'test:e2e'],
  'M0-3': ['test:unit', 'test:contracts', 'test:e2e'],
  'M0-4': ['test:contracts', 'test:e2e', 'test:mcp-platform'],
  'M0-5': ['package:mac', 'package:smoke'],
  'M0-6': ['lint', 'typecheck', 'test:unit', 'check:traceability'],
};

function checkReference(reference) {
  const [path, anchor] = reference.split('#');
  assert.ok(/^(?:[\w.-]+\/)*[\w.-]+$/.test(path) && !path.split('/').includes('..'), `Invalid repository path ${path}`);
  statSync(new URL(path, root));
  if (anchor) assert.ok(read(path).includes(`<a id="${anchor}"></a>`), `Missing anchor ${reference}`);
}

function featureIds(cell) {
  const ids = [];
  for (const [, id, kind, start, end] of cell.matchAll(/(([FH])(\d{2}))(?:–\2(\d{2}))?/g)) {
    if (!end) ids.push(id);
    else for (let number = Number(start); number <= Number(end); number++) {
      ids.push(`${kind}${String(number).padStart(2, '0')}`);
    }
  }
  return ids.sort();
}

function checkWorkItems(workItems) {
  const scripts = JSON.parse(read('package.json')).scripts;
  const prd = read('docs/PRD.md');
  const required = Object.keys(workItemChecks);
  const prdItems = [...prd.matchAll(/^\d+\. \*\*(M0-\d) /gm)].map((match) => match[1]);
  assert.deepEqual(prdItems, required, 'PRD M0 exit conditions');
  assert.deepEqual(Object.keys(workItems).sort(), required, 'Missing or unexpected M0 work item');
  const matrix = read('docs/FEATURE_MATRIX.md').split('### M0 验证与正式交付')[1];
  assert.ok(matrix, 'Missing M0 feature matrix section');
  const matrixRows = new Map([...matrix.matchAll(/^\| (M0-\d) [^|]+\| ([^|]+)\|/gm)].map(([, id, cell]) => [id, cell]));
  const ciCommands = Object.values(ciJobs).flatMap(({ steps }) => Object.values(steps));
  for (const [id, minimumChecks] of Object.entries(workItemChecks)) {
    const item = workItems[id];
    assert.ok(matrixRows.has(id), `${id}: missing feature matrix row`);
    assert.deepEqual(item.ids.filter((entry) => /^[FH]/.test(entry)).sort(), featureIds(matrixRows.get(id)), `${id}: feature IDs`);
    const requiredAcceptance = { 'M0-2': 'P-A11', 'M0-5': 'P-A01', 'M0-6': 'P-A11' }[id];
    const prdIds = item.ids.filter((entry) => entry.startsWith('P'));
    assert.ok(prdIds.length && prdIds.every((entry) => new RegExp(`\\b${entry}\\b`).test(prd)), `${id}: PRD IDs`);
    if (requiredAcceptance) assert.ok(prdIds.includes(requiredAcceptance), `${id}: missing ${requiredAcceptance}`);
    assert.ok(item.specifications.length && item.implementation.length, `${id}: missing specification or implementation paths`);
    for (const reference of [...item.specifications, ...item.implementation]) checkReference(reference);

    for (const name of minimumChecks) {
      const command = name === 'npm ci' ? name : `npm run ${name}`;
      assert.ok(item.checks[command], `${id}: missing trace for ${command}`);
    }
    for (const [command, evidence] of Object.entries(item.checks)) {
      assert.ok(ciCommands.includes(command), `${id}: ${command} absent from CI`);
      assert.ok(command === 'npm ci' || scripts[command.slice('npm run '.length)], `${id}: npm script missing for ${command}`);
      checkReference(evidence);
    }
  }
}

function checkPa11(traces) {
  const documented = [...read('docs/ARCHITECTURE.md').matchAll(/^\| (P-A11\.\d+) \|/gm)].map((match) => match[1]);
  const recorded = [...read('docs/M0_VALIDATION.md').matchAll(/^\| (P-A11\.\d+) \|/gm)].map((match) => match[1]);
  assert.deepEqual(documented, pa11Layers.contracts.cases, 'P-A11 case inventory in the architecture');
  assert.deepEqual(recorded, documented, 'P-A11 case inventory in the acceptance table');
  const targets = ciJobs.pa11.targets;
  const expectedKeys = Object.keys(pa11Layers).flatMap((layer) => targets.map((target) => `${layer}/${target}`));
  assert.deepEqual(Object.keys(traces).sort(), expectedKeys.sort(), 'Missing or unexpected H08/P-A11 layer and platform trace');
  for (const [layer, { cases, command, test }] of Object.entries(pa11Layers)) {
    const testCases = [...read(test).matchAll(/\btest\(["'](P-A11\.\d+)\b/g)].map((match) => match[1]);
    assert.deepEqual(testCases.sort(), cases.toSorted(), `${layer}: test definitions for P-A11`);
    for (const target of targets) {
      const key = `${layer}/${target}`;
      const trace = traces[key];
      assert.deepEqual(trace.cases.toSorted(), cases.toSorted(), `${key}: missing or unexpected H08/P-A11 case`);
      assert.deepEqual([trace.command, trace.test, trace.evidence], [command, test, `test-results/pa11/${key}`], `${key}: command, test and evidence`);
      if (target === 'darwin-arm64') assert.ok(trace.historicalEvidence, `${key}: missing macOS precheck evidence`);
      if (trace.historicalEvidence) {
        checkReference(trace.historicalEvidence);
        for (const file of pa11Evidence(layer, target)) {
          const proof = JSON.parse(read(`${trace.historicalEvidence}/${file.split('/').at(-1)}`));
          assert.deepEqual([proof.result, proof.layer, `${proof.environment.platform}-${proof.environment.arch}`, `${proof.case}.json`],
            ['passed', layer, target, file.split('/').at(-1)], `${key}: wrong historical evidence for ${file}`);
        }
      }
    }
  }
}

function checkInstallation(traces) {
  const macTargets = ciJobs['macos-package'].targets;
  assert.deepEqual(Object.keys(traces).sort(), [...macTargets, 'win32-x64'], 'Missing or unexpected M0-5 installation target');
  for (const target of macTargets) {
    const { command, test, evidence, historicalEvidence } = traces[target];
    assert.deepEqual([command, test, evidence], ['npm run package:smoke', 'tests/package/macos-smoke.test.ts',
      `test-results/m0-5/${target}/installed-smoke.json`], `${target}: installation trace`);
    checkReference(test);
    if (target === 'darwin-arm64') {
      checkReference(historicalEvidence);
      const proof = JSON.parse(read(historicalEvidence));
      assert.deepEqual([proof.result, `${proof.build.platform}-${proof.build.arch}`], ['passed', target], 'macOS arm64 precheck evidence');
    }
  }
  const windows = traces['win32-x64'];
  assert.ok(windows.command === 'npm run package:smoke' && windows.status === '未验证' && windows.next?.trim(),
    'Windows x64 installation must retain its pending acceptance and reproduction steps');
  checkReference(windows.validation);
}

function checkM1() {
  const prd = read('docs/PRD.md');
  const validation = read('docs/M1_VALIDATION.md');
  const work = [
    ['M1-1', 'P01', 'm1-p01', 'tests/e2e/m1-workspace.spec.ts'],
    ['M1-2', 'P02', 'm1-p02', 'tests/e2e/m1-chat.spec.ts'],
    ['M1-3', 'P03', 'm1-p03', 'tests/e2e/m1-history.spec.ts'],
    ['M1-4', 'P07', 'm1-p07', 'tests/e2e/m1-models.spec.ts'],
  ];
  for (const [item, feature, anchor, test] of work) {
    assert.ok(prd.includes(`### ${feature} `), `${feature}: missing PRD section`);
    assert.ok(new RegExp(`^\\| ${item} [^|]+\\| ${feature}[、／ ]`, 'm').test(validation), `${item}: missing progress or feature trace`);
    checkReference(`docs/M1_VALIDATION.md#${anchor}`);
    assert.ok(validation.includes(`(../${test})`), `${item}: missing test reference`);
    checkReference(test);
  }
  const acceptance = new Map([
    ['P-A01', ['tests/e2e/m1-history.spec.ts', 'tests/package/installed-workbench.ts', 'tests/package/macos-smoke.test.ts', 'tests/package/windows-smoke.test.ts']],
    ['P-A02', ['tests/e2e/m1-chat.spec.ts']],
    ['P-A03', ['tests/e2e/m1-chat.spec.ts']],
  ]);
  for (const [id, tests] of acceptance) {
    assert.ok(prd.includes(`| ${id} |`) && validation.includes(`| ${id} |`), `${id}: missing acceptance record`);
    for (const test of tests) checkReference(test);
    assert.ok(read(tests[0]).includes(`test("${id} `), `${id}: missing desktop scenario`);
  }
  checkReference('docs/M1_VALIDATION.md#m1-installation');
  for (const target of ['darwin-arm64', 'darwin-x64', 'win32-x64']) {
    assert.ok(validation.includes(`| ${target} |`), `${target}: missing M1 installation target`);
  }
}

function checkM2() {
  const prd = read('docs/PRD.md');
  const progress = read('docs/M2_VALIDATION.md');
  const sequence = ['P04', 'P05', 'P08', 'P11', 'P12', 'P13'];
  const tracked = [...progress.matchAll(/^\| M2-\d (P\d\d) /gm)].map((match) => match[1]);
  assert.deepEqual(tracked, sequence, 'M2 progress must follow the PRD sequence');
  for (const item of sequence) assert.ok(prd.includes(`### ${item} `), `${item}: missing PRD section`);
  checkReference('docs/M2_VALIDATION.md#m2-p04');
  const desktop = 'tests/e2e/m2-session-tree.spec.ts';
  const contracts = 'tests/contracts/session-import.test.ts';
  for (const path of [desktop, contracts]) {
    checkReference(path);
    assert.ok(progress.includes(`(../${path})`), `P04: missing evidence link for ${path}`);
  }
  assert.ok(read(desktop).includes('test("P-A05 ') && progress.includes('| P-A05 |'), 'P04: missing P-A05 scenario');
  checkReference('docs/M2_VALIDATION.md#m2-p05');
  const files = 'tests/e2e/m2-workspace-files.spec.ts';
  checkReference(files);
  assert.ok(progress.includes(`(../${files})`), 'P05: missing desktop evidence link');
  for (const id of ['P-A03', 'P-A11']) assert.ok(read(files).includes(`test("${id} `), `P05: missing ${id} scenario`);
  checkReference('docs/M2_VALIDATION.md#m2-p08');
  const settings = 'tests/e2e/m2-pi-settings.spec.ts';
  for (const path of [settings, 'tests/contracts/pi-settings.test.ts']) {
    checkReference(path);
    assert.ok(progress.includes(`(../${path})`), `P08: missing evidence link for ${path}`);
  }
  for (const id of ['P-A04', 'P-A05']) assert.ok(read(settings).includes(`test("${id} `), `P08: missing ${id} scenario`);
  checkReference('docs/M2_VALIDATION.md#m2-p11');
  const permissions = 'tests/e2e/m2-permissions.spec.ts';
  checkReference(permissions);
  assert.ok(progress.includes(`(../${permissions})`) && read(permissions).includes('test("P-A03 '), 'P11: missing desktop permission trace');
  checkReference('docs/M2_VALIDATION.md#m2-p12');
  const appearance = 'tests/e2e/m2-appearance.spec.ts';
  for (const path of [appearance, 'tests/contracts/pi-appearance.test.ts']) {
    checkReference(path);
    assert.ok(progress.includes(`(../${path})`), `P12: missing evidence link for ${path}`);
  }
  assert.ok(read(appearance).includes('test("P-A07 '), 'P12: missing P-A07 scenario');
  checkReference('docs/M2_VALIDATION.md#m2-p13');
  const exports = 'tests/e2e/m2-session-export.spec.ts';
  checkReference(exports);
  assert.ok(progress.includes(`(../${exports})`) && read(exports).includes('test("P-A10 '), 'P13: missing local export trace');
  checkReference('docs/M2_VALIDATION.md#m2-local-closure');
  assert.ok(read(settings).includes('unseals the real macOS backup') && progress.includes('| P-A04 配置升级恢复 |'),
    'M2: missing native configuration recovery trace');
}

function checkM3() {
  const progress = read('docs/M3_VALIDATION.md');
  const sequence = [...progress.matchAll(/^\| M3-\d (P\d\d) /gm)].map((match) => match[1]);
  assert.deepEqual(sequence, ['P06', 'P09', 'P10', 'P13', 'P14'], 'M3 progress must follow the PRD sequence');
  checkReference('docs/M3_VALIDATION.md#m3-integration');
  const suites = { P06: 'terminal', P09: 'resources', P10: 'mcp', P13: 'sharing', P14: 'automation' };
  const installWorkflow = read('.github/workflows/macos-package.yml');
  const smoke = read('tests/package/macos-smoke.test.ts');
  for (const id of m3Groups) {
    const flag = 'HADIS_REQUIRE_' + id;
    const input = id === 'P06' ? 'require-p06' : 'require-m3';
    assert.ok(installWorkflow.includes(flag + ': ${{ inputs.' + input + ' }}'), `${id}: missing installation switch`);
    const file = 'm3-' + suites[id] + '.spec';
    const line = smoke.split('\n').find(s => s.includes('process.env.' + flag + ' === "true"') && s.includes('regression.push'));
    assert.ok(line?.replaceAll('\\', '').includes(file + '.js'), `${id}: missing installed suite`);
    const tests = read('tests/e2e/' + file + '.ts');
    for (const [name, title] of Object.entries(m3Cases)) {
      if (name.startsWith(id + '.')) assert.ok(tests.includes(title), `${name}: missing M3 test ${title}`);
    }
  }
  checkReference('docs/M3_VALIDATION.md#m3-p06');
  const test = 'tests/e2e/m3-terminal.spec.ts';
  checkReference(test);
  assert.ok(progress.includes(`(../${test})`), 'P06: missing desktop tests in the validation record');
  for (const scenario of ['P-A08 launches the approved native Pi', 'P-A09 terminal tabs',
    'native Pi recovers a snapshot', 'interrupted desktop', 'native Shell checks', 'reviewed ! and !!', 'F23 native Pi TUI']) {
    assert.ok(read(test).includes(scenario) && progress.includes(scenario), `P06: missing trace for ${scenario}`);
  }
  for (const implementation of ['apps/desktop/src/main/terminal-tabs.ts', 'packages/pi-adapter/terminal-session.ts',
    'packages/runner/compatibility-pty.ts', 'packages/runner/controlled-shell.ts']) {
    checkReference(implementation);
    assert.ok(progress.includes(`(../${implementation})`), `P06: missing implementation reference for ${implementation}`);
  }
  checkReference('docs/M3_VALIDATION.md#m3-p09');
  const resources = 'tests/e2e/m3-resources.spec.ts';
  checkReference(resources);
  assert.ok(progress.includes(`(../${resources})`), 'P09: missing desktop tests in the validation record');
  for (const scenario of ['approves static Pi resources', 'stages npm pins without scripts', 'pins Git and local packages',
    'approved Pi extension serves structured GUI dialogs']) {
    assert.ok(read(resources).includes(scenario) && progress.includes(scenario), `P09: missing trace for ${scenario}`);
  }
  for (const implementation of ['packages/pi-adapter/resource-catalog.ts', 'packages/pi-adapter/workspace-resources.ts',
    'packages/runner/package-sources.ts', 'apps/desktop/src/main/resource-commands.ts', 'packages/runner/extension-rpc.ts']) {
    checkReference(implementation);
    assert.ok(progress.includes(`(../${implementation})`), `P09: missing implementation reference for ${implementation}`);
  }
  checkReference('docs/M3_VALIDATION.md#m3-p10');
  const p10 = progress.split('<a id="m3-p10"></a>')[1].split('<a id="m3-p13"></a>')[0];
  const scenarios = {
    'tests/unit/mcp-config.test.ts': ['project overrides'],
    'tests/contracts/managed-mcp.test.ts': ['native stdio', 'deferred search', 'forced and fallback stateless',
      'DCR and CIMD', 'configured server wins'],
    'tests/e2e/m3-mcp.spec.ts': ['MCP GUI separates approval', 'MCP GUI imports HTTP', 'project MCP requires trust',
      'provider and Authorization header', 'interrupted MCP tools'],
  };
  for (const path of [...Object.keys(scenarios), 'packages/contracts/mcp-servers.ts', 'packages/pi-adapter/mcp-config.ts',
    'packages/pi-adapter/managed-mcp.ts', 'packages/pi-adapter/mcp-network.ts', 'apps/desktop/src/main/mcp-commands.ts',
    'apps/desktop/src/renderer/mcp-servers.tsx', 'tests/support/pa11.ts', 'tests/e2e/pa11.spec.ts']) {
    checkReference(path);
    assert.ok(p10.includes(`(../${path})`), `P10: missing reference for ${path}`);
    for (const scenario of scenarios[path] ?? []) {
      assert.ok(read(path).includes(scenario) && p10.includes(scenario), `P10: missing trace for ${scenario}`);
    }
  }
  for (const id of ['F19', 'F51', 'F52', 'F53', 'H08', 'P-A06', 'P-A09', 'P-A11']) {
    assert.ok(p10.includes(id), `P10: missing requirement ${id}`);
  }
  checkReference('docs/M3_VALIDATION.md#m3-p13');
  const p13 = progress.split('<a id="m3-p13"></a>')[1].split('<a id="m3-p14"></a>')[0];
  const sharing = {
    'tests/unit/sharing.test.ts': ['sharing IPC rejects', 'diagnostics allowlist'],
    'tests/contracts/sharing.test.ts': ['pi.share metadata', 'transport refuses revoked grants', 'locked Pi ZIP helper'],
    'tests/e2e/m2-session-export.spec.ts': ['exports the active branch'],
    'tests/e2e/m3-sharing.spec.ts': ['Radius and Gist match', 'stale content', 'auto resolves Gist', 'Hadis diagnostics',
      'cancel and interrupted uploads', 'native /share', 'native /bug'],
    'tests/package/macos-smoke.test.ts': ['HADIS_REQUIRE_P13'],
  };
  for (const path of [...Object.keys(sharing), 'packages/contracts/sharing.ts', 'packages/pi-adapter/share-payload.ts',
    'packages/pi-adapter/session-export.ts', 'packages/runner/share-delivery.ts', 'apps/desktop/src/main/sharing.ts',
    'apps/desktop/src/renderer/sharing.tsx', 'tests/support/share-receiver.ts', 'tests/support/pa11.ts']) {
    checkReference(path);
    assert.ok(p13.includes(`(../${path})`), `P13: missing reference for ${path}`);
    for (const scenario of sharing[path] ?? []) {
      assert.ok(read(path).includes(scenario) && p13.includes(scenario), `P13: missing trace for ${scenario}`);
    }
  }
  for (const id of ['F38', 'F39', 'F40', 'H08', 'P-A09', 'P-A10', 'P-A11']) {
    assert.ok(p13.includes(id), `P13: missing requirement ${id}`);
  }
  checkReference('docs/M3_VALIDATION.md#m3-p14');
  const p14 = progress.split('<a id="m3-p14"></a>')[1];
  const automation = {
    'tests/unit/automation.test.ts': ['narrow RPC validation', 'strict UTF-8 framing', 'changed stdin'],
    'tests/contracts/automation.test.ts': ['all 33 native commands', 'Print and JSON', 'locked RpcClient',
      'pi mcp, --no-mcp', 'real pipe backpressure', 'virtual state and lifecycle', 'both OpenRouter image protocols', 'auth status and expiry', 'native CLI package scope'],
    'tests/contracts/controlled-edit.test.ts': ['Codemode only honors zero budget'],
    'tests/e2e/m3-resources.spec.ts': ['resource edits revoke activation'],
    'tests/e2e/m3-automation.spec.ts': ['encrypted config and denial', 'live reconnect and persisted recovery',
      'crash do not replay', 'separate user install', 'real local router menu'],
    'tests/package/macos-smoke.test.ts': ['HADIS_REQUIRE_P14'],
  };
  for (const path of [...Object.keys(automation), 'packages/contracts/automation.ts', 'packages/contracts/native-arguments.ts',
    'packages/pi-adapter/native-launch.ts', 'packages/pi-adapter/rpc-protocol.ts', 'packages/runner/native-bootstrap.ts',
    'packages/runner/native-pipe.ts', 'packages/runner/user-cli.ts', 'apps/desktop/src/main/automation.ts',
    'apps/desktop/src/renderer/automation.tsx', 'tests/support/pa11.ts', 'tests/e2e/pa11.spec.ts']) {
    checkReference(path);
    assert.ok(p14.includes(`(../${path})`), `P14: missing reference for ${path}`);
    for (const scenario of automation[path] ?? []) {
      assert.ok(read(path).includes(scenario) && p14.includes(scenario), `P14: missing trace for ${scenario}`);
    }
  }
  const matrix = read('docs/FEATURE_MATRIX.md');
  const audit = read('docs/M3_AUDIT.md');
  for (const id of ['P06','P09','P10','P13','P14','P-A06','P-A08','P-A09','P-A10','H08','P-A11',
    ...Array.from(matrix.matchAll(/^\| (F\d{2}) \| [^\n]* · M(?:2–M)?3 \|/gm), (match) => match[1])]) {
    assert.ok(audit.includes(id), `M3 audit: missing ${id}`);
  }
  for (const id of ['F02','F03','F04','F51','F56','F58','F59','H08','P-A08','P-A09','P-A11']) {
    assert.ok(p14.includes(id), `P14: missing requirement ${id}`);
  }
  const sdkEvents = Array.from(read('node_modules/@earendil-works/pi-coding-agent/dist/core/extensions/types.d.ts')
    .matchAll(/on\(event: "(\w+)"/g), m => m[1]);
  const eventRows = matrix.split('按固定版 `ExtensionAPI.on` 逐项验收')[1].split('结构化 UI 校验')[0];
  const requiredEvents = Array.from(eventRows.matchAll(/\x60(\w+)\x60/g), m => m[1]);
  assert.equal(requiredEvents.length, 41);
  assert.deepEqual(requiredEvents.sort(), sdkEvents.sort(), 'Review extension lifecycle hook coverage');
  const dto = read('packages/contracts/automation.ts');
  const pinned = read('node_modules/@earendil-works/pi-coding-agent/dist/modes/rpc/rpc-types.d.ts');
  const sdk = Array.from(pinned.split('export type RpcCommand =')[1].split('};')[0].matchAll(/type: "([^"]+)"/g), m => m[1]);
  const groups = Array.from(dto.matchAll(/"(RPC-\d+)": \[([^\]]+)\]/g));
  assert.equal(groups.length, 9, 'P14 requires nine RPC groups');
  assert.equal(sdk.length, 33, 'Review RPC coverage before changing the pinned SDK');
  const covered = [];
  for (const [, group, members] of groups) {
    assert.ok(p14.includes(group), `P14: missing ${group}`);
    const row = matrix.split('\n').find(line => line.startsWith('| ' + group + ' '));
    const planned = Array.from(row.split('|')[2].matchAll(/\x60(\w+)\x60/g), m => m[1]).filter(v => !v.startsWith('extension_ui_'));
    const names = Array.from(members.matchAll(/"(\w+)"/g), m => m[1]);
    assert.deepEqual(names, planned, group);
    for (const name of names) {
      assert.ok(read('tests/contracts/automation.test.ts').includes('type: "' + name + '"'), group + '.' + name);
    }
    covered.push(...names);
  }
  assert.deepEqual(covered.sort(), sdk.sort(), 'RPC coverage must match Pi 1.8.0');
  const bridge = read('packages/pi-adapter/rpc-protocol.ts');
  const methods = Array.from(pinned.split('export type RpcExtensionUIRequest =')[1].split('export type RpcExtensionUIResponse')[0]
    .matchAll(/method: "(\w+)"/g), m => m[1]);
  assert.equal(methods.length, 9);
  for (const name of [...methods,'extension_ui_request','extension_ui_response']) {
    assert.ok(bridge.includes('"' + name + '"') && p14.includes(name), 'RPC-09 missing ' + name);
  }
}

try {
  const source = process.argv[2];
  const { workItems, pa11, installation } = JSON.parse(source ? readFileSync(source, 'utf8') : read('docs/m0-traceability.json'));
  checkWorkItems(workItems);
  checkPa11(pa11);
  checkInstallation(installation);
  checkM1();
  checkM2();
  checkM3();
  console.log(checkUi(read, checkReference));
  console.log('Traceability verified for M0-1 through M0-6, all P-A11 cases/targets and all installation targets');
  console.log('Traceability verified for M1 P01, P02, P03, P07 and P-A01 through P-A03');
  console.log('Traceability verified for the M2 work order and local P04, P05, P08, P11, P12 and P13 scenarios');
  console.log('Traceability verified for the M3 work order, P06 terminal, P09 resources, P10 MCP servers, P13 sharing and P14 (33 commands, 9 UI methods)');
} catch (error) {
  console.error(`Hadis traceability: ${error.message}`);
  process.exitCode = 1;
}
