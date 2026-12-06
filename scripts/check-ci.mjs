import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { arch, platform, release } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { ciJobs, pa11Evidence } from './m0-checks.mjs';

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const manifest = readJson(new URL('../package.json', import.meta.url));
const shaPattern = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
const sha256Pattern = /^[a-f0-9]{64}$/;

function candidateFromEnv() {
  const { GITHUB_SHA: testedSha, HADIS_HEAD_SHA: headSha, GITHUB_RUN_ID: runId, GITHUB_RUN_ATTEMPT: attempt } = process.env;
  assert.ok(shaPattern.test(testedSha) && shaPattern.test(headSha), 'Expected full tested and source commit SHAs');
  assert.ok(/^[1-9]\d*$/.test(runId) && /^[1-9]\d*$/.test(attempt), 'Expected GitHub run ID and attempt');
  return { testedSha, headSha, runId, attempt };
}

function checkJobOutcomes(needs) {
  for (const job of Object.keys(ciJobs)) {
    const result = needs[job]?.result ?? 'missing';
    assert.ok(result === 'success', `Required job ${job} returned ${result}`);
  }
}

function proofFiles(job, target) {
  if (job === 'macos-package') return [`m0-5/${target}/installed-smoke.json`, 'SHA256SUMS'];
  return [
    ...pa11Evidence('contracts', target),
    ...pa11Evidence('e2e', target),
    'pa11/e2e-report.json',
    ...[
      'M0-3.1-approve-and-replay', 'M0-3.2-denied', 'M0-3.3-stale', 'M0-3.4-out-of-scope',
      'M0-3.5-codemode', 'M0-3.6-shell-closed', 'M0-3.7-compatibility',
    ].map((id) => `m0-3/contracts/${target}/${id}.json`),
    `m0-3/e2e/${target}/M0-3-desktop.json`,
    ...[
      'M0-4.1-native-mcp', 'M0-4.2-cancellation', 'M0-4.3-refresh-lock', 'M0-4.4-secure-storage-unavailable',
      'M0-4.5-oauth-boundary',
    ].map((id) => `m0-4/contracts/${target}/${id}.json`),
    `m0-4/e2e/${target}/M0-4-desktop-approval.json`,
    ...['M0-4.6-system-storage', 'M0-4.6-storage-unavailable', 'M0-4.7-cross-process-refresh']
      .map((id) => `m0-4/platform/${target}/${id}.json`),
  ];
}

function acceptedChecks(job) {
  return Object.entries(ciJobs[job].steps).map(([step, command]) => ({ step, command, outcome: 'success' }));
}

function checkReceiver(report, file) {
  const { initial, toolReturn, issuedToolCall } = report.receiver ?? {};
  assert.ok(typeof initial?.system === 'string' && initial.system.length > 0, `${file}: missing initial system field`);
  assert.ok(typeof toolReturn?.system === 'string' && toolReturn.system.length > 0, `${file}: missing return system field`);
  assert.ok(initial.tools?.some((tool) => tool.function?.name === 'read' && tool.function.parameters?.required?.includes('path')),
    `${file}: missing Pi read declaration`);
  assert.ok(issuedToolCall?.name === 'read' && issuedToolCall.id && toolReturn.role === 'tool' &&
    toolReturn.toolCallId === issuedToolCall.id && typeof toolReturn.content === 'string' && toolReturn.content.length > 0,
  `${file}: missing correlated Pi read result`);
  if (report.layer === 'e2e') {
    const { platform, arch, node } = report.environment;
    assert.deepEqual(
      [report.desktop?.platform, report.desktop?.arch, report.desktop?.node, report.desktop?.electron, report.desktop?.separateEngineProcess],
      [platform, arch, node, manifest.devDependencies.electron, true], `${file}: desktop runtime and engine process`,
    );
  }
}

function checkDesktopEvidence(directory, target) {
  const [platformName, archName] = target.split('-');
  for (const file of proofFiles('pa11', target)) {
    const report = readJson(join(directory, file));
    if (file === 'pa11/e2e-report.json') {
      assert.ok(report.stats?.expected >= 3 && report.stats.skipped === 0 && report.stats.unexpected === 0 &&
        report.stats.flaky === 0, `${file}: expected completed Playwright tests`);
      continue;
    }
    const [suite, layer] = file.split('/');
    assert.equal(report.result, 'passed', `${file}: test result`);
    assert.equal(report.case, basename(file, '.json'), `${file}: test case`);
    assert.equal(report.layer, layer, `${file}: test layer`);
    const { platform, arch, node } = report.environment;
    assert.deepEqual([platform, arch, node], [platformName, archName, manifest.engines.node], `${file}: test runtime`);
    if (suite === 'pa11') checkReceiver(report, file);
    if (report.case === 'M0-4.6-system-storage') {
      const { launches, vault } = report.observations;
      assert.deepEqual(launches.map((entry) => entry.existingSealedKey), [false, true], `${file}: seal and reopen`);
      assert.ok(launches.every((entry) => entry.backend === (platform === 'darwin' ? 'Keychain' : 'DPAPI') &&
        entry.supported && !entry.usesMockKeychain && entry.run === 'completed'), `${file}: native storage backend`);
      assert.ok(vault.profileKeySealed && vault.plaintextMatches === 0, `${file}: sealed vault`);
    }
  }
}

function checkInstalledEvidence(directory, target, candidate) {
  const archName = target.split('-')[1];
  const smoke = readJson(join(directory, `m0-5/${target}/installed-smoke.json`));
  const { build, installation, keychain, cli, pty } = smoke;
  assert.equal(smoke.result, 'passed', `${target}: installed smoke result`);
  assert.deepEqual([build.sourceCommit, build.dirty, build.platform, build.arch],
    [candidate.testedSha, false, 'darwin', archName], `${target}: packaged candidate and architecture`);
  assert.ok(installation.app.packaged && installation.freshHome && installation.detachedBeforeLaunch &&
    installation.nodeOrNpmOnPath === false, `${target}: clean DMG installation`);
  assert.deepEqual([smoke.installedRuntime.node.arch, smoke.installedRuntime.nativeArch, installation.app.arch],
    [archName, archName, archName], `${target}: installed runtime and native module architecture`);
  assert.ok(['print', 'json', 'rpc'].every((mode) => cli[mode]?.exitCode === 0), `${target}: Pi CLI interactions`);
  assert.ok(pty.exitCode === 0 && pty.piProcessGone && pty.detachedShellChildGone && pty.temporaryPiProfileRemoved,
    `${target}: PTY exit and cleanup`);
  assert.ok(keychain.available && keychain.mock === false && keychain.roundTrip, `${target}: installed Keychain`);
  const files = ['dmg', 'zip'].map((extension) => `Hadis-${manifest.version}-macos-${archName}.${extension}`);
  assert.deepEqual(smoke.artifacts.map(({ file }) => file).sort(), files, `${target}: expected installers`);
  const sums = readFileSync(join(directory, 'SHA256SUMS'), 'utf8').trim().split(/\r?\n/);
  for (const { file, sha256 } of smoke.artifacts) {
    assert.ok(sha256Pattern.test(sha256) && sums.includes(`${sha256}  ${file}`), `${target}: missing checksum for ${file}`);
  }
  return smoke.artifacts;
}

function artifactName(job, target, candidate) {
  return `m0-ci-${job}-${target}-${candidate.testedSha}-${candidate.attempt}`;
}

async function record(job, target, candidate) {
  assert.ok(ciJobs[job]?.targets.includes(target), `Unknown job or platform: ${job}/${target}`);
  assert.equal(`${platform()}-${arch()}`, target, 'Producer architecture');
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), candidate.testedSha, 'Producer HEAD');
  assert.equal(execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim(), '', 'Producer worktree must be clean');
  const steps = JSON.parse(process.env.HADIS_CI_STEPS);
  const checks = acceptedChecks(job);
  for (const { step, command } of checks) {
    assert.ok(steps[step]?.outcome === 'success' && steps[step]?.conclusion === 'success', `${target}: ${command} did not pass`);
  }

  const directory = join('test-results', 'm0-ci', `${job}-${target}`);
  mkdirSync(dirname(directory), { recursive: true });
  mkdirSync(directory);
  const packageDir = join('release', 'm0-5', arch());
  const files = {};
  for (const file of proofFiles(job, target)) {
    const output = join(directory, file);
    mkdirSync(dirname(output), { recursive: true });
    copyFileSync(file === 'SHA256SUMS' ? join(packageDir, file) : join('test-results', file), output);
    files[file] = digest(readFileSync(output));
  }
  if (job === 'macos-package') {
    for (const { file, sha256 } of checkInstalledEvidence(directory, target, candidate)) {
      const hash = createHash('sha256');
      for await (const chunk of createReadStream(join(packageDir, file))) hash.update(chunk);
      assert.equal(hash.digest('hex'), sha256, `${file}: actual installer digest`);
    }
  } else {
    checkDesktopEvidence(directory, target);
  }
  const environment = { platform: platform(), arch: arch(), release: release(), node: process.versions.node };
  const proof = { version: 1, candidate, job, target, environment, checks, files };
  writeFileSync(join(directory, 'verification.json'), `${JSON.stringify(proof, null, 2)}\n`, { flag: 'wx' });
  console.log(`Recorded ${artifactName(job, target, candidate)} for source ${candidate.headSha}`);
}

function verify(directory, candidate) {
  const macosOnly = process.env.GITHUB_EVENT_NAME === 'pull_request' && process.env.HADIS_PR_NUMBER === '3';
  for (const [job, { targets }] of Object.entries(ciJobs)) {
    for (const target of targets) {
      if (macosOnly && job === 'pa11' && target === 'win32-x64') continue;
      const name = artifactName(job, target, candidate);
      const path = join(directory, name);
      const proof = readJson(join(path, 'verification.json'));
      assert.equal(proof.version, 1, `${name}: evidence version`);
      assert.deepEqual(proof.candidate, candidate, `${name}: candidate, run or attempt mismatch`);
      assert.deepEqual([proof.job, proof.target], [job, target], `${name}: source job and target`);
      assert.equal(`${proof.environment.platform}-${proof.environment.arch}`, target, `${name}: producer architecture`);
      assert.equal(proof.environment.node, manifest.engines.node, `${name}: producer Node version`);
      assert.deepEqual(proof.checks, acceptedChecks(job), `${name}: required command results`);
      const files = proofFiles(job, target);
      assert.deepEqual(Object.keys(proof.files).sort(), files.toSorted(), `${name}: required evidence files`);
      for (const file of files) {
        assert.equal(digest(readFileSync(join(path, file))), proof.files[file], `${name}: ${file} digest`);
      }
      if (job === 'macos-package') checkInstalledEvidence(path, target, candidate);
      else checkDesktopEvidence(path, target);
      console.log(`Verified ${name}`);
    }
  }
}

try {
  const [mode, first, second] = process.argv.slice(2);
  if (mode === 'record' && first && second) {
    await record(first, second, candidateFromEnv());
  } else if (mode === 'jobs' && !first) {
    checkJobOutcomes(JSON.parse(process.env.HADIS_CI_NEEDS));
    console.log('All required CI jobs succeeded');
  } else if (mode === 'verify' && first && !second) {
    checkJobOutcomes(JSON.parse(process.env.HADIS_CI_NEEDS));
    verify(first, candidateFromEnv());
  } else {
    throw new Error('Use check-ci.mjs record <job> <target>, jobs, or verify <download-directory>');
  }
} catch (error) {
  console.error(`M0 CI: ${error.message}`);
  process.exitCode = 1;
}
