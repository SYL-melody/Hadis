import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { acceptanceScope, ciJobs } from '../../scripts/m0-checks.mjs';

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
  const path = join(directory, `m0-ci-${job}-${target}-${candidate.testedSha}-${candidate.attempt}`);
  const files = {};
  function write(file, content) {
    const destination = join(path, file);
    mkdirSync(dirname(destination), { recursive: true });
    const body = typeof content === 'string' ? content : JSON.stringify(content);
    writeFileSync(destination, body);
    files[file] = createHash('sha256').update(body).digest('hex');
  }

  // Reuse report shapes with synthetic run metadata. No platform checks take place in this fixture.
  if (job === 'macos-package') {
    const report = JSON.parse(readFileSync(join(precheck, 'darwin-arm64', 'installed-smoke.json'), 'utf8'));
    Object.assign(report.build, { sourceCommit: candidate.testedSha, dirty: false, arch });
    report.installedRuntime.node.arch = arch;
    report.installedRuntime.nativeArch = arch;
    report.installation.app.arch = arch;
    report.artifacts = report.artifacts.map((artifact) => ({ ...artifact, file: artifact.file.replace('arm64', arch) }));
    if (stage === 'm1') {
      report.build.stage = 'm1';
      report.nativeHost = { machine: arch === 'x64' ? 'x86_64' : 'arm64', cpu: arch === 'x64' ? 'Intel test fixture' : 'Apple test fixture', translated: false };
      report.m1 = { case: 'P-A01', result: 'passed', resumed: { id: 'fixture', version: 3 },
        temporarySessionIndexed: false, temporaryDraftRestored: false, final: 'Synthetic reply', received: [{}, {}] };
    }
    write(`${stage}/${target}/installed-smoke.json`, { ...report, ...overrides });
    write('SHA256SUMS', report.artifacts.map(({ sha256, file }) => `${sha256}  ${file}`).join('\n'));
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
      stats: { expected: 6, skipped: 0, flaky: 0, unexpected: 0 }, suites: [{ specs }], ...overrides,
    });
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
