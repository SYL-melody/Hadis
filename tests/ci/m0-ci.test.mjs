import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkM3Observation, m3Cases, m3Groups } from '../../scripts/m3-checks.mjs';
import { acceptanceScope, ciJobs, f01DesktopModes, m2DesktopCases, p06DesktopCases, pa11Evidence } from '../../scripts/m0-checks.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const precheck = join(root, 'docs', 'evidence', 'm0-5');
const candidate = { testedSha: 'a'.repeat(64), headSha: 'b'.repeat(64), runId: '12', attempt: '1' };
const needs = { scope: { result: 'success' }, pa11: { result: 'success' }, 'macos-package': { result: 'success' } };
const repository = 'SYL-melody/Hadis';

function pullRequest(number, head) {
  return { number, head: { ref: head, repo: { full_name: repository } },
    base: { ref: 'main', repo: { full_name: repository } } };
}

function eventFile(directory, pr) {
  const path = join(directory, 'pull-request.json');
  writeFileSync(path, JSON.stringify({ pull_request: pr }));
  return { GITHUB_EVENT_PATH: path };
}

function tempDirectory(t) {
  const directory = mkdtempSync(join(tmpdir(), 'hadis-ci-exercise-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function run(script, args = [], outcomes = needs, event = {}) {
  const result = spawnSync(process.execPath, [join(root, 'scripts', script), ...args], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      HADIS_CI_NEEDS: JSON.stringify(outcomes),
      GITHUB_SHA: candidate.testedSha,
      HADIS_HEAD_SHA: candidate.headSha,
      GITHUB_RUN_ID: candidate.runId,
      GITHUB_RUN_ATTEMPT: candidate.attempt,
      GITHUB_EVENT_NAME: 'pull_request',
      GITHUB_EVENT_PATH: '',
      GITHUB_REPOSITORY: repository,
      GITHUB_STEP_SUMMARY: '',
      ...event,
    },
  });
  if (result.error) throw result.error;
  return result;
}

function writeArtifact(directory, job, target, stage = 'm0-5', overrides = {}) {
  const [platform, arch] = target.split('-');
  const { f01 = false, p06 = false, wrongTerminalLayout = false, disclosedPrivateShell = false, ...reportOverrides } = overrides;
  const path = join(directory, `m0-ci-${job}-${target}-${candidate.testedSha}-${candidate.attempt}`);
  const files = {};
  function write(file, content) {
    const destination = join(path, file);
    mkdirSync(dirname(destination), { recursive: true });
    const body = typeof content === 'string' ? content : JSON.stringify(content);
    writeFileSync(destination, body);
    files[file] = createHash('sha256').update(body).digest('hex');
  }

  function writeM2(base, report, installed) {
    const cases = [...m2DesktopCases, ...(f01 || p06 ? f01DesktopModes.keys() : []), ...(p06 ? Object.values(p06DesktopCases) : [])];
    const shellToolResult = { role: 'tool', tool_call_id: 'call_fixture', content: 'Command timed out after 1 second' };
    const p06Proofs = {
      [p06DesktopCases.tabs]: { clipboardFixture: true, copyAndPaste: true, multilineDeniedAndApproved: true, clearScreen: true,
        interrupted: true, runningCloseDeniedAndApproved: true, isolatedTabs: 2, ptysRemaining: 0 },
      [p06DesktopCases.snapshot]: { copyResumedByNativePi: true, copyAndLeaseDeniedWithoutSideEffects: true, staleApprovalRejected: true,
        writeLeaseBlockedWorkbench: true, automaticLeaseReturn: true, replacementStoppedNativeWriter: true, duplicateIdFileUntouched: true,
        original: 'fixture-original', copy: 'fixture-copy', sourceSha256: 'a'.repeat(64), backupSha256: 'b'.repeat(64), restoredSha256: 'c'.repeat(64) },
      [p06DesktopCases.crash]: { nativePtyGone: true, staleLeaseIntact: true, backupReadable: true, rebootRestoreBlocked: true,
        originalIntact: true, providerRequests: 1 },
      [p06DesktopCases.shell]: { outsideDirectoryRejected: true, rejectedWithoutProcess: true, staleApprovalRejected: true,
        trueColorTextRendered: true, foregroundInterrupted: true, childReapedOnClose: true, controlledShell: 'disabled',
        shell: '/bin/zsh', shellExit: { executable: '/bin/bash', code: 7 }, modelRequests: 0 },
      [p06DesktopCases.context]: { rejectedDraftPreserved: true, directPromptRejected: true, includedPreviewApproved: true,
        independentBashCancelled: true, originalUnchanged: true, workbenchShell: 'disabled', beforeFirstChatFiles: 0,
        prefixApplied: 'export HADIS_P06_PREFIX=APPROVED',
        providerRequest: { messages: [{ content: disclosedPrivateShell ? 'P06_SHARED_APPROVED P06_PRIVATE_APPROVED' : 'P06_SHARED_APPROVED' }] },
        nativeSessionShells: [{ excludeFromContext: true, exitCode: 7 }, { excludeFromContext: false, exitCode: 0 }] },
      [p06DesktopCases.timeout]: { pi: '1.8.0', exitCode: 0, tool: { id: shellToolResult.tool_call_id, result: shellToolResult, childReaped: true },
        observed: [false, true].map((excludeFromContext) => ({ type: 'user_bash', excludeFromContext })) },
    };
    const specs = cases.map((title, index) => {
      const mode = f01DesktopModes.get(title);
      const terminal = mode ? {
        modeFromNativeSettings: wrongTerminalLayout ? 'invalid' : mode, packaged: installed, pi: '1.8.0', requests: 1,
        exitCode: 0, controlledShell: 'disabled', rejectedBeforeLaunch: true, wrongWorkspaceRejected: true,
        childGone: true, temporaryProfileRemoved: true, before: { cols: 99, rows: 44 }, after: { cols: 65, rows: 35 },
      } : {};
      write(`${base}m2-observations/${index + 1}.json`, {
        environment: { platform, arch, node: process.version }, packaged: installed, nativeKeychain: !overrides.brokenBackup,
        credentialMasked: true, restoredLegacyLayerReloaded: true, reopenedLegacyLayer: true,
        backupBytes: 120, backupSha256: 'a'.repeat(64), originalSha256: 'b'.repeat(64), restoredSha256: 'b'.repeat(64),
        backupMatchesDisk: true, redacted: { hasOriginalMarkers: false }, native: { system: true, tools: ['read'] },
        sha256: Object.fromEntries(['branch', 'backup', 'native', 'redacted'].map((key) => [key, 'c'.repeat(64)])),
        ...terminal,
        ...p06Proofs[title],
      });
      return { title, ok: true, tests: [{ status: 'expected',
        results: [{ status: 'passed', attachments: [{ name: 'observations', path: `/fixture/${index + 1}.json` }] }] }] };
    });
    write(report, { stats: { expected: cases.length, skipped: 0, flaky: 0, unexpected: 0 }, suites: [{ specs }], ...reportOverrides });
    if (installed) {
      for (const file of pa11Evidence('e2e', target)) {
        const proof = JSON.parse(readFileSync(join(precheck, 'pa11-regression', 'e2e', 'darwin-arm64', basename(file)), 'utf8'));
        Object.assign(proof.environment, { platform, arch });
        Object.assign(proof.desktop, { platform, arch, packaged: true });
        write(base + file, proof);
      }
    }
  }

  // Reuse report shapes with synthetic run metadata. No platform checks take place in this fixture.
  if (job === 'macos-package') {
    const report = JSON.parse(readFileSync(join(precheck, 'darwin-arm64', 'installed-smoke.json'), 'utf8'));
    Object.assign(report.build, { sourceCommit: candidate.testedSha, dirty: false, arch });
    report.installedRuntime.node.arch = arch;
    report.installedRuntime.nativeArch = arch;
    report.installation.app.arch = arch;
    report.artifacts = report.artifacts.map((artifact) => ({ ...artifact, file: artifact.file.replace('arm64', arch) }));
    if (stage !== 'm0-5') {
      report.build.stage = stage;
      report.nativeHost = { machine: arch === 'x64' ? 'x86_64' : 'arm64', cpu: arch === 'x64' ? 'Intel test fixture' : 'Apple test fixture', translated: false };
      report.m1 = { case: 'P-A01', result: 'passed', resumed: { id: 'fixture', version: 3 },
        temporarySessionIndexed: false, temporaryDraftRestored: false, final: 'Synthetic reply', received: [{}, {}] };
    }
    write(`${stage}/${target}/installed-smoke.json`, { ...report, ...reportOverrides });
    write('SHA256SUMS', report.artifacts.map(({ sha256, file }) => `${sha256}  ${file}`).join('\n'));
    if (stage === 'm2') writeM2(`m2/${target}/desktop/`, `m2/${target}/desktop/e2e-report.json`, true);
  } else {
    const sources = { pa11: 'pa11-regression', 'm0-3': 'm0-3-regression', 'm0-4': 'm0-4-regression' };
    for (const [suite, source] of Object.entries(sources)) {
      for (const layer of readdirSync(join(precheck, source))) {
        const reports = join(precheck, source, layer, 'darwin-arm64');
        for (const file of readdirSync(reports)) {
          const report = JSON.parse(readFileSync(join(reports, file), 'utf8'));
          Object.assign(report.environment, { platform, arch });
          if (report.desktop) Object.assign(report.desktop, { platform, arch });
          if (file === 'M0-4.6-system-storage.json' && platform === 'win32') {
            for (const launch of report.observations.launches) launch.backend = 'DPAPI';
          }
          write(`${suite}/${layer}/${target}/${file}`, report);
        }
      }
    }
    const specs = ['P-A02', 'P-A03'].map((id) => ({
      title: `${id} synthetic fixture`, ok: true, tests: [{ status: 'expected',
        results: [{ status: 'passed', attachments: [{ name: 'observations' }] }] }],
    }));
    write('pa11/e2e-report.json', {
      stats: { expected: 6, skipped: 0, flaky: 0, unexpected: 0 }, suites: [{ specs }], ...reportOverrides,
    });
    if (stage === 'm2') writeM2('', 'pa11/e2e-report.json', false);
  }
  const checks = Object.entries(ciJobs[job].steps).map(([step, command]) => ({ step, command, outcome: 'success' }));
  const proof = { version: 1, candidate, job, target, environment: { platform, arch, node: process.versions.node }, checks, files };
  writeFileSync(join(path, 'verification.json'), JSON.stringify(proof));
  return path;
}

test('M0-6 traceability rejects a missing Windows P-A11.2 case', (t) => {
  const manifest = JSON.parse(readFileSync(join(root, 'docs', 'm0-traceability.json'), 'utf8'));
  const intact = run('check-traceability.mjs');
  assert.equal(intact.status, 0, intact.stderr);
  manifest.pa11['e2e/win32-x64'].cases = ['P-A11.1', 'P-A11.3'];
  const path = join(tempDirectory(t), 'missing-trace.json');
  writeFileSync(path, JSON.stringify(manifest));
  const result = run('check-traceability.mjs', [path]);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /e2e\/win32-x64: missing or unexpected H08\/P-A11 case/);
  console.log(result.stderr.trim());
});

test('M0-6 CI rejects skipped, failed, cancelled and absent applicable jobs', () => {
  assert.equal(run('check-ci.mjs', ['jobs']).status, 0);
  for (const outcome of ['skipped', 'failure', 'cancelled', 'missing']) {
    const simulated = { ...needs };
    if (outcome === 'missing') delete simulated['macos-package'];
    else simulated['macos-package'] = { result: outcome };
    const result = run('check-ci.mjs', ['jobs'], simulated);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, new RegExp(`Required job macos-package returned ${outcome}`));
    console.log(result.stderr.trim());
  }
});

test('M0-6 CI requires intact evidence for both desktop platforms and both macOS installers', (t) => {
  const directory = tempDirectory(t);
  for (const [job, { targets }] of Object.entries(ciJobs)) {
    for (const target of targets) {
      if (target === 'win32-x64') continue;
      writeArtifact(directory, job, target);
    }
  }
  const missing = run('check-ci.mjs', ['verify', directory]);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /ENOENT.*m0-ci-pa11-win32-x64.*verification\.json/);
  const windows = writeArtifact(directory, 'pa11', 'win32-x64');
  const passed = run('check-ci.mjs', ['verify', directory]);
  assert.equal(passed.status, 0, passed.stderr);
  assert.equal(passed.stdout.match(/^Verified m0-ci-/gm)?.length, 4);

  const proofPath = join(windows, 'verification.json');
  const proof = JSON.parse(readFileSync(proofPath, 'utf8'));
  writeFileSync(proofPath, JSON.stringify({ ...proof, candidate: { ...candidate, attempt: '2' } }));
  const stale = run('check-ci.mjs', ['verify', directory]);
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /candidate, run or attempt mismatch/);

  writeFileSync(proofPath, JSON.stringify(proof));
  writeFileSync(join(windows, 'pa11', 'e2e', 'win32-x64', 'P-A11.2.json'), '{}');
  const damaged = run('check-ci.mjs', ['verify', directory]);
  assert.equal(damaged.status, 1);
  assert.match(damaged.stderr, /P-A11\.2\.json digest/);
  console.log('Verified four simulated artifacts and rejected missing, stale and altered evidence.');
});

test('PR #3 requires macOS desktop evidence and both installer proofs', (t) => {
  const directory = tempDirectory(t);
  const args = ['verify', directory];
  const event = eventFile(directory, pullRequest(3, 'codex/m0-5-macos-packaging'));
  writeArtifact(directory, 'macos-package', 'darwin-arm64');

  const noDesktop = run('check-ci.mjs', args, needs, event);
  assert.equal(noDesktop.status, 1);
  assert.match(noDesktop.stderr, /ENOENT.*m0-ci-pa11-darwin-arm64/);
  writeArtifact(directory, 'pa11', 'darwin-arm64');

  const noIntel = run('check-ci.mjs', args, needs, event);
  assert.equal(noIntel.status, 1);
  assert.match(noIntel.stderr, /ENOENT.*m0-ci-macos-package-darwin-x64/);
  writeArtifact(directory, 'macos-package', 'darwin-x64');

  const passed = run('check-ci.mjs', args, needs, event);
  assert.equal(passed.status, 0, passed.stderr);
  assert.equal(passed.stdout.match(/^Verified m0-ci-/gm)?.length, 3);

  const manual = run('check-ci.mjs', args, needs, { ...event, GITHUB_EVENT_NAME: 'workflow_dispatch' });
  assert.equal(manual.status, 1);
  assert.match(manual.stderr, /ENOENT.*m0-ci-pa11-win32-x64/);
});

test('Only Hadis PR #4 from the M1 branch schedules both macOS regression runners and M1 builds', () => {
  const pr = pullRequest(4, 'codex/m1-workbench');
  const scoped = acceptanceScope('pull_request', repository, pr);
  assert.equal(scoped.packageStage, 'm1');
  assert.deepEqual(scoped.regressionMatrix, { include: [
    { os: 'macos-15', target: 'darwin-arm64' }, { os: 'macos-15-intel', target: 'darwin-x64' },
  ] });
  const fork = { ...pr, head: { ...pr.head, repo: { full_name: 'fork/Hadis' } } };
  const anotherBase = { ...pr, base: { ...pr.base, ref: 'release' } };
  for (const other of [{ ...pr, number: 5 }, pullRequest(4, 'codex/m2'), fork, anotherBase]) {
    assert.deepEqual(acceptanceScope('pull_request', repository, other).desktopTargets, ciJobs.pa11.targets);
    assert.equal(acceptanceScope('pull_request', repository, other).packageStage, 'm0-5');
  }
  assert.equal(acceptanceScope('workflow_dispatch', repository, pr).packageStage, 'm0-5');
});

test('M1 merge checks require Intel regressions and native M1 install evidence', (t) => {
  const directory = tempDirectory(t);
  const args = ['verify', directory];
  const event = eventFile(directory, pullRequest(4, 'codex/m1-workbench'));
  writeArtifact(directory, 'pa11', 'darwin-arm64', 'm1');
  writeArtifact(directory, 'macos-package', 'darwin-arm64', 'm1');
  writeArtifact(directory, 'macos-package', 'darwin-x64', 'm1');
  assert.match(run('check-ci.mjs', args, needs, event).stderr, /ENOENT.*pa11-darwin-x64/);

  writeArtifact(directory, 'pa11', 'darwin-x64', 'm1', { suites: [] });
  assert.match(run('check-ci.mjs', args, needs, event).stderr, /missing successful P-A02/);
  writeArtifact(directory, 'pa11', 'darwin-x64', 'm1');

  writeArtifact(directory, 'macos-package', 'darwin-x64', 'm1', { nativeHost: { machine: 'x86_64', translated: true } });
  assert.match(run('check-ci.mjs', args, needs, event).stderr, /native installation host/);
  writeArtifact(directory, 'macos-package', 'darwin-x64', 'm1', { m1: null });
  assert.match(run('check-ci.mjs', args, needs, event).stderr, /installed conversation, restore and temporary session/);
  writeArtifact(directory, 'macos-package', 'darwin-x64', 'm1');

  const result = run('check-ci.mjs', args, needs, event);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.match(/^Verified m0-ci-/gm)?.length, 4);
});

test('Only Hadis PR #5 from the M2 branch uses two macOS targets and M2 installation smoke', () => {
  const pr = pullRequest(5, 'codex/m2-session-config');
  const scope = acceptanceScope('pull_request', repository, pr);
  assert.equal(scope.packageStage, 'm2');
  assert.deepEqual(scope.regressionMatrix.include, [
    { os: 'macos-15', target: 'darwin-arm64' }, { os: 'macos-15-intel', target: 'darwin-x64' },
  ]);
  for (const other of [{ ...pr, number: 6 }, { ...pr, head: { ...pr.head, ref: 'codex/other' } },
    { ...pr, base: { ...pr.base, ref: 'release' } }, { ...pr, head: { ...pr.head, repo: { full_name: 'fork/Hadis' } } }]) {
    assert.deepEqual(acceptanceScope('pull_request', repository, other).desktopTargets, ciJobs.pa11.targets);
    assert.equal(acceptanceScope('pull_request', repository, other).packageStage, 'm0-5');
  }
  assert.equal(acceptanceScope('workflow_dispatch', repository, pr).packageStage, 'm0-5');
});

test('M2 gate rejects missing desktop cases and missing native configuration recovery on the installed build', (t) => {
  const directory = tempDirectory(t);
  const args = ['verify', directory];
  const event = eventFile(directory, pullRequest(5, 'codex/m2-session-config'));
  for (const target of ciJobs['macos-package'].targets) {
    writeArtifact(directory, 'pa11', target, 'm2');
    writeArtifact(directory, 'macos-package', target, 'm2');
  }
  const result = run('check-ci.mjs', args, needs, event);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.match(/^Verified m0-ci-/gm)?.length, 4);
  writeArtifact(directory, 'pa11', 'darwin-x64', 'm2', { suites: [] });
  assert.match(run('check-ci.mjs', args, needs, event).stderr, /darwin-x64: missing successful M2 regression/);
  writeArtifact(directory, 'pa11', 'darwin-x64', 'm2');
  writeArtifact(directory, 'macos-package', 'darwin-x64', 'm2', { brokenBackup: true });
  assert.match(run('check-ci.mjs', args, needs, event).stderr, /darwin-x64: native Keychain configuration recovery/);
});

test('The same-repository P06 handoff branch selects both native macOS runners before a PR number is assigned', () => {
  const pr = pullRequest(6, 'codex/m3-p06-f01');
  const scope = acceptanceScope('pull_request', repository, pr);
  assert.equal(scope.requireF01, true);
  assert.equal(scope.packageStage, 'm2');
  assert.deepEqual(scope.regressionMatrix.include, [
    { os: 'macos-15', target: 'darwin-arm64' }, { os: 'macos-15-intel', target: 'darwin-x64' },
  ]);
  for (const other of [pullRequest(6, 'codex/m3-extensions-modes'), { ...pr, base: { ...pr.base, ref: 'release' } },
    { ...pr, head: { ...pr.head, repo: { full_name: 'fork/Hadis' } } }]) {
    const scope = acceptanceScope('pull_request', repository, other);
    assert.equal(scope.requireF01, false);
    assert.deepEqual(scope.desktopTargets, ciJobs.pa11.targets);
  }
  assert.equal(acceptanceScope('workflow_dispatch', repository, pr).requireF01, false);
});

test('The P06 gate requires both native Pi layouts in source and installed reports', (t) => {
  const directory = tempDirectory(t);
  const args = ['verify', directory];
  const event = eventFile(directory, pullRequest(6, 'codex/m3-p06-f01'));
  for (const target of ciJobs['macos-package'].targets) {
    writeArtifact(directory, 'pa11', target, 'm2', { f01: true });
    writeArtifact(directory, 'macos-package', target, 'm2', { f01: true });
  }
  const valid = run('check-ci.mjs', args, needs, event);
  assert.equal(valid.status, 0, valid.stderr);
  assert.equal(valid.stdout.match(/^Verified m0-ci-/gm)?.length, 4);

  writeArtifact(directory, 'macos-package', 'darwin-x64', 'm2');
  const missing = run('check-ci.mjs', args, needs, event);
  assert.equal(missing.status, 1, missing.stderr);
  assert.match(missing.stderr, /darwin-x64.*required evidence files/);
  writeArtifact(directory, 'macos-package', 'darwin-x64', 'm2', { f01: true });

  writeArtifact(directory, 'pa11', 'darwin-arm64', 'm2', { f01: true, wrongTerminalLayout: true });
  const wrongLayout = run('check-ci.mjs', args, needs, event);
  assert.equal(wrongLayout.status, 1, wrongLayout.stderr);
  assert.match(wrongLayout.stderr, /darwin-arm64: regular native Pi layout, model round, and exit/);
});

test('The full P06 handoff uses the same native matrix and package scope before a PR number is known', (t) => {
  const pr = pullRequest(undefined, 'codex/m3-p06-terminal-handoff');
  const scope = acceptanceScope('pull_request', repository, pr);
  assert.equal(scope.requireP06, true);
  assert.equal(scope.requireF01, true);
  assert.equal(scope.packageStage, 'm2');
  assert.deepEqual(scope.regressionMatrix.include, [
    { os: 'macos-15', target: 'darwin-arm64' }, { os: 'macos-15-intel', target: 'darwin-x64' },
  ]);
  const directory = tempDirectory(t);
  const output = join(directory, 'scope.txt');
  const result = run('check-ci.mjs', ['scope'], needs, { ...eventFile(directory, pr), GITHUB_OUTPUT: output });
  assert.equal(result.status, 0, result.stderr);
  assert.match(readFileSync(output, 'utf8'), /^require-p06=true$/m);
  for (const other of [pullRequest(6, 'codex/m3-p06-f01'), { ...pr, base: { ...pr.base, ref: 'release' } },
    { ...pr, head: { ...pr.head, repo: { full_name: 'fork/Hadis' } } }]) {
    assert.equal(acceptanceScope('pull_request', repository, other).requireP06, false);
  }
  assert.equal(acceptanceScope('workflow_dispatch', repository, pr).requireP06, false);
});

test('The full P06 gate rejects missing or invalid terminal proofs for the current candidate', (t) => {
  const directory = tempDirectory(t);
  const args = ['verify', directory];
  const event = eventFile(directory, pullRequest(7, 'codex/m3-p06-terminal-handoff'));
  for (const target of ciJobs['macos-package'].targets) {
    writeArtifact(directory, 'pa11', target, 'm2', { p06: true });
    writeArtifact(directory, 'macos-package', target, 'm2', { p06: true });
  }
  const valid = run('check-ci.mjs', args, needs, event);
  assert.equal(valid.status, 0, valid.stderr);
  assert.equal(valid.stdout.match(/^Verified m0-ci-/gm)?.length, 4);

  writeArtifact(directory, 'pa11', 'darwin-arm64', 'm2', { f01: true });
  assert.match(run('check-ci.mjs', args, needs, event).stderr, /pa11-darwin-arm64.*required evidence files/);
  writeArtifact(directory, 'pa11', 'darwin-arm64', 'm2', { p06: true });

  writeArtifact(directory, 'macos-package', 'darwin-x64', 'm2', { p06: true, suites: [] });
  assert.match(run('check-ci.mjs', args, needs, event).stderr, /darwin-x64: missing successful/);
  writeArtifact(directory, 'macos-package', 'darwin-x64', 'm2', { p06: true, disclosedPrivateShell: true });
  const leaked = run('check-ci.mjs', args, needs, event);
  assert.equal(leaked.status, 1, leaked.stderr);
  assert.match(leaked.stderr, /darwin-x64: P06 !! output excluded/);
});

test('M3 handoff selects native arm64 for both workflows only on the same-repo PR to main', t => {
  const pr = pullRequest(undefined, 'codex/m3-p14-automation');
  const scope = acceptanceScope('pull_request', repository, pr);
  assert.deepEqual(scope.desktopTargets, ['darwin-arm64']);
  assert.deepEqual(scope.packageTargets, scope.desktopTargets);
  assert.deepEqual(scope.regressionMatrix.include, [{ os: 'macos-15', target: 'darwin-arm64' }]);
  assert.deepEqual(scope.packageMatrix.include, [{ os: 'macos-15', arch: 'arm64' }]);
  assert.ok(scope.requireM3 && scope.requireF01 && scope.requireP06);
  assert.equal(scope.packageStage, 'm2');
  const directory = tempDirectory(t);
  const file = join(directory, 'outputs');
  const result = run('check-ci.mjs', ['scope'], needs, { ...eventFile(directory, pr), GITHUB_OUTPUT: file });
  assert.equal(result.status, 0, result.stderr);
  const output = Object.fromEntries(readFileSync(file, 'utf8').trim().split('\n').map(line => line.split('=')));
  assert.deepEqual(JSON.parse(output['package-matrix']), scope.packageMatrix);
  assert.deepEqual(JSON.parse(output['regression-matrix']), scope.regressionMatrix);
  assert.deepEqual([output['package-stage'], output['require-p06'], output['require-m3']], ['m2', 'true', 'true']);
  for (const other of [
    { ...pr, base: { ...pr.base, ref: 'release' } },
    { ...pr, head: { ...pr.head, repo: { full_name: 'fork/Hadis' } } },
    pullRequest(9, 'codex/m3-p14-automation-other'),
  ]) {
    const otherScope = acceptanceScope('pull_request', repository, other);
    assert.equal(otherScope.requireM3, false);
    assert.deepEqual(otherScope.desktopTargets, ciJobs.pa11.targets);
    assert.deepEqual(otherScope.packageTargets, ciJobs['macos-package'].targets);
  }
  assert.equal(acceptanceScope('workflow_dispatch', repository, pr).requireM3, false);
});

test('M3 rejects skipped jobs and previous P06-only receipts for the same candidate', t => {
  const dir = tempDirectory(t);
  const event = eventFile(dir, pullRequest(8, 'codex/m3-p14-automation'));
  for (const job of Object.keys(ciJobs)) {
    const skipped = run('check-ci.mjs', ['jobs'], { ...needs, [job]: { result: 'skipped' } }, event);
    assert.equal(skipped.status, 1);
    assert.match(skipped.stderr, new RegExp(job + ' returned skipped'));
  }
  for (const job of Object.keys(ciJobs)) writeArtifact(dir, job, 'darwin-arm64', 'm2', { p06: true });
  const result = run('check-ci.mjs', ['verify', dir], needs, event);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /pa11-darwin-arm64.*required command results/);
});

test('M3 requires distinct observations for every additional desktop scenario', () => {
  assert.deepEqual(m3Groups, ['P06', 'P09', 'P10', 'P13', 'P14']);
  assert.equal(new Set(Object.values(m3Cases)).size, 22);
  for (const title of Object.values(m3Cases)) {
    assert.throws(() => checkM3Observation(title, {}, '1.8.0'), /Invalid M3 observation/);
  }
  assert.throws(() => checkM3Observation(m3Cases['P10.oauth'], {
    counts: { exchanges: 1 }, logout: true, audit: { profileKeySealed: true, scannedFiles: 3, plaintextMatches: 1 },
  }, '1.8.0'), /P10.oauth/);
  assert.throws(() => checkM3Observation(m3Cases['P13.recover'], { unconfirmed: 2, uploads: 2, replay: 1 }, '1.8.0'), /P13.recover/);
  const cli = { authPrintDenied: true, versions: ['1.8.0', '1.8.0', '1.8.0'], path: '/usr/bin:/bin' };
  checkM3Observation(m3Cases['P14.cli'], cli, '1.8.0');
  assert.throws(() => checkM3Observation(m3Cases['P14.cli'], { ...cli, versions: cli.versions.slice(1) }, '1.8.0'), /P14.cli/);
});
