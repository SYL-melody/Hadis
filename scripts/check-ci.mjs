import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, createReadStream, copyFileSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { arch, platform, release } from 'node:os';
import { basename, dirname, isAbsolute, join, relative } from 'node:path';
import { checkM3Contracts, checkM3Observation, m3Cases, m3Contracts, m3Groups } from './m3-checks.mjs';
import { acceptanceScope, ciJobs, f01DesktopModes, m2DesktopCases, p06DesktopCases, pa11Evidence } from './m0-checks.mjs';

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const manifest = readJson(new URL('../package.json', import.meta.url));
const shaPattern = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
const sha256Pattern = /^[a-f0-9]{64}$/;

function scopeFromEnv() {
  const { GITHUB_EVENT_NAME: event, GITHUB_REPOSITORY: repository, GITHUB_EVENT_PATH: path } = process.env;
  const pullRequest = event === 'pull_request' && path ? readJson(path).pull_request : undefined;
  return acceptanceScope(event, repository, pullRequest);
}

function candidateFromEnv() {
  const { GITHUB_SHA: testedSha, HADIS_HEAD_SHA: headSha, GITHUB_RUN_ID: runId, GITHUB_RUN_ATTEMPT: attempt } = process.env;
  assert.ok(shaPattern.test(testedSha) && shaPattern.test(headSha), 'Expected full tested and source commit SHAs');
  assert.ok(/^[1-9]\d*$/.test(runId) && /^[1-9]\d*$/.test(attempt), 'Expected GitHub run ID and attempt');
  return { testedSha, headSha, runId, attempt };
}

function checkJobOutcomes(needs) {
  for (const job of ['scope', ...Object.keys(ciJobs)]) {
    const result = needs[job]?.result ?? 'missing';
    assert.ok(result === 'success', `Required job ${job} returned ${result}`);
  }
}

function desktopProofFiles(target) {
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

function m2Regression(job, target, scope) {
  const installed = job === 'macos-package';
  const base = installed ? `m2/${target}/desktop/` : '';
  const cases = [...m2DesktopCases, ...(scope.requireF01 ? f01DesktopModes.keys() : []),
    ...(scope.requireP06 ? Object.values(p06DesktopCases) : []), ...(scope.requireM3 ? Object.values(m3Cases) : [])];
  return {
    cases,
    report: installed ? `${base}e2e-report.json` : 'pa11/e2e-report.json',
    observations: cases.map((_, index) => `${base}m2-observations/${index + 1}.json`),
    receiver: installed ? pa11Evidence('e2e', target).map((file) => base + file) : [],
    output: `${base}electron`,
  };
}

function proofFiles(job, target, scope) {
  const files = job === 'macos-package' ? [`${scope.packageStage}/${target}/installed-smoke.json`, 'SHA256SUMS'] : desktopProofFiles(target);
  if (scope.packageStage === 'm2') {
    const { report, observations, receiver } = m2Regression(job, target, scope);
    const extra = scope.requireM3 && job === 'pa11' ? m3Contracts.map(name => `rpc/${name}.json`) : [];
    return [...new Set([...files, report, ...observations, ...receiver, ...extra])];
  }
  return files;
}

function acceptedChecks(job, scope) {
  const steps = { ...ciJobs[job].steps };
  if (scope.requireM3 && job === 'pa11') steps.m3 = 'M3 extension events and native npm lifecycle';
  return Object.entries(steps).map(([step, command]) => ({ step, command, outcome: 'success' }));
}

function checkReceiver(report, file, scope) {
  const { initial, toolReturn, issuedToolCall } = report.receiver ?? {};
  assert.ok(typeof initial?.system === 'string' && initial.system.length > 0, `${file}: missing initial system field`);
  assert.ok(typeof toolReturn?.system === 'string' && toolReturn.system.length > 0, `${file}: missing return system field`);
  assert.ok(initial.tools?.some((tool) => tool.function?.name === 'read' && tool.function.parameters?.required?.includes('path')),
    `${file}: missing Pi read declaration`);
  assert.ok(issuedToolCall?.name === 'read' && issuedToolCall.id && toolReturn.role === 'tool' &&
    toolReturn.toolCallId === issuedToolCall.id && typeof toolReturn.content === 'string' && toolReturn.content.length > 0,
  `${file}: missing correlated Pi read result`);
  if (scope.packageStage !== 'm0-5') {
    const identity = 'You are the assistant in the Hadis desktop app. When asked your assistant or app name, identify yourself as Hadis. Pi is the underlying agent engine.';
    const reloaded = report.case === 'P-A11.3';
    const disclosed = report.case !== 'P-A11.6';
    const markers = ['AGENTS_INITIAL', 'APPEND_INITIAL', 'AGENTS_RELOADED', 'APPEND_RELOADED'];
    const expected = !disclosed ? [0, 0, 0, 0] : reloaded ? [0, 0, 1, 1] : [1, 1, 0, 0];
    for (const prompt of [initial.system, toolReturn.system]) {
      assert.equal(prompt.split(identity).length - 1, 1, `${file}: exactly one Hadis identity`);
      assert.deepEqual(markers.map((marker) => prompt.split(`HADIS_FIXTURE_${marker}`).length - 1), expected,
        `${file}: current authorized workspace markers`);
    }
    if (scope.requireM3) {
      assert.equal(issuedToolCall.path, report.authorization?.requestedPath, `${file}: actual Pi read target`);
      assert.doesNotMatch(toolReturn.content, /HADIS_FIXTURE_UNAUTHORIZED_CONTENT/, `${file}: unauthorized file disclosure`);
    }
    if (report.case === 'P-A11.7') {
      assert.match(toolReturn.content, /outside the authorized workspace/, `${file}: Pi read denial`);
    } else {
      assert.equal(toolReturn.content.trim(), 'HADIS_FIXTURE_READ_CONTENT', `${file}: actual fixture read`);
    }
  }
  if (report.layer === 'e2e') {
    const { platform, arch, node } = report.environment;
    assert.deepEqual(
      [report.desktop?.platform, report.desktop?.arch, report.desktop?.node, report.desktop?.electron, report.desktop?.separateEngineProcess],
      [platform, arch, node, manifest.devDependencies.electron, true], `${file}: desktop runtime and engine process`,
    );
  }
}

function playwrightSpecs(suites) {
  return suites.flatMap((suite) => [...(suite.specs ?? []), ...playwrightSpecs(suite.suites ?? [])]);
}

function m2Observations(report, target, cases) {
  const p06 = Object.values(p06DesktopCases);
  assert.ok(report.stats?.unexpected === 0 && report.stats.skipped === 0 && report.stats.flaky === 0,
    `${target}: expected a complete M2 Playwright report`);
  const specs = playwrightSpecs(report.suites ?? []);
  return cases.map((title) => {
    const matches = specs.filter((spec) => spec.title === title);
    const spec = matches[0];
    const [test] = spec?.tests ?? [];
    const [result] = test?.results ?? [];
    const attachments = result?.attachments?.filter(({ name }) => name === 'observations');
    assert.ok(matches.length === 1 && spec.ok && spec.tests.length === 1 && test.status === 'expected' &&
      test.results.length === 1 && result.status === 'passed' && attachments?.length === 1 && attachments[0].path,
    `${target}: missing successful ${p06.includes(title) ? 'P06' : f01DesktopModes.has(title) ? 'F01' : 'M2'} regression and observations for ${title}`);
    return attachments[0].path;
  });
}

function checkF01(proof, mode, job, target) {
  assert.deepEqual([proof.modeFromNativeSettings, proof.packaged, proof.pi, proof.requests, proof.exitCode, proof.controlledShell],
    [mode, job === 'macos-package', manifest.dependencies['@earendil-works/pi-coding-agent'], 1, 0, 'disabled'],
    `${target}: ${mode} native Pi layout, model round, and exit`);
  assert.ok(['rejectedBeforeLaunch', 'wrongWorkspaceRejected', 'childGone', 'temporaryProfileRemoved'].every((field) => proof[field] === true),
    `${target}: ${mode} terminal approval and cleanup`);
  for (const dimension of ['cols', 'rows']) {
    const before = proof.before?.[dimension];
    const after = proof.after?.[dimension];
    assert.ok(Number.isInteger(before) && Number.isInteger(after) && before > after && after > 0,
      `${target}: ${mode} native PTY ${dimension}`);
  }
}

const p06RequiredFlags = {
  [p06DesktopCases.tabs]: ['clipboardFixture', 'copyAndPaste', 'multilineDeniedAndApproved', 'clearScreen',
    'interrupted', 'runningCloseDeniedAndApproved'],
  [p06DesktopCases.snapshot]: ['copyResumedByNativePi', 'copyAndLeaseDeniedWithoutSideEffects', 'staleApprovalRejected',
    'writeLeaseBlockedWorkbench', 'automaticLeaseReturn', 'replacementStoppedNativeWriter', 'duplicateIdFileUntouched'],
  [p06DesktopCases.crash]: ['nativePtyGone', 'staleLeaseIntact', 'backupReadable', 'rebootRestoreBlocked', 'originalIntact'],
  [p06DesktopCases.shell]: ['outsideDirectoryRejected', 'rejectedWithoutProcess', 'staleApprovalRejected', 'trueColorTextRendered',
    'foregroundInterrupted', 'childReapedOnClose'],
  [p06DesktopCases.context]: ['rejectedDraftPreserved', 'directPromptRejected', 'includedPreviewApproved', 'independentBashCancelled',
    'originalUnchanged'],
  [p06DesktopCases.timeout]: [],
};

function checkP06(proof, title, installed, target) {
  assert.equal(proof.packaged, installed, `${target}: P06 runtime for ${title}`);
  for (const flag of p06RequiredFlags[title]) assert.equal(proof[flag], true, `${target}: P06 ${flag} in ${title}`);
  switch (title) {
    case p06DesktopCases.tabs:
      assert.deepEqual([proof.isolatedTabs, proof.ptysRemaining], [2, 0], `${target}: P06 independent terminal tabs`);
      break;
    case p06DesktopCases.snapshot:
      assert.ok(proof.original && proof.copy && proof.original !== proof.copy &&
        ['sourceSha256', 'backupSha256', 'restoredSha256'].every((key) => sha256Pattern.test(proof[key])),
      `${target}: P06 snapshot and original JSONL evidence`);
      break;
    case p06DesktopCases.crash:
      assert.equal(proof.providerRequests, 1, `${target}: P06 crash recovery model request count`);
      break;
    case p06DesktopCases.shell:
      assert.deepEqual([proof.controlledShell, proof.shell, proof.shellExit?.executable, proof.shellExit?.code, proof.modelRequests],
        ['disabled', '/bin/zsh', '/bin/bash', 7, 0], `${target}: P06 native Shell and disabled controlled Shell`);
      break;
    case p06DesktopCases.context: {
      assert.deepEqual([proof.workbenchShell, proof.beforeFirstChatFiles, proof.prefixApplied],
        ['disabled', 0, 'export HADIS_P06_PREFIX=APPROVED'], `${target}: P06 command review and delayed persistence`);
      assert.ok(Array.isArray(proof.providerRequest?.messages), `${target}: P06 model receiver request`);
      const received = JSON.stringify(proof.providerRequest.messages);
      assert.match(received, /P06_SHARED_APPROVED/, `${target}: P06 ! output at model receiver`);
      assert.doesNotMatch(received, /P06_PRIVATE_/, `${target}: P06 !! output excluded from model receiver`);
      assert.deepEqual(proof.nativeSessionShells?.map(({ excludeFromContext, exitCode }) => [excludeFromContext, exitCode]),
        [[true, 7], [false, 0]], `${target}: P06 Shell results saved with native context flags`);
      break;
    }
    case p06DesktopCases.timeout:
      assert.deepEqual([proof.pi, proof.exitCode, proof.tool?.childReaped],
        [manifest.dependencies['@earendil-works/pi-coding-agent'], 0, true], `${target}: P06 native Pi timeout and cleanup`);
      assert.deepEqual(proof.observed?.map(({ type, excludeFromContext }) => [type, excludeFromContext]),
        [['user_bash', false], ['user_bash', true]], `${target}: P06 native user_bash events`);
      assert.ok(proof.tool.id && proof.tool.result?.role === 'tool' && proof.tool.result.tool_call_id === proof.tool.id &&
        /timed out after 1 second/.test(JSON.stringify(proof.tool.result.content)), `${target}: P06 Bash timeout tool result`);
      break;
  }
}

function checkM2Regression(directory, job, target, scope) {
  const { cases, report, observations, receiver } = m2Regression(job, target, scope);
  const [expectedPlatform, expectedArch] = target.split('-');
  const desktop = readJson(join(directory, report));
  const attachments = m2Observations(desktop, target, cases);
  if (scope.requireM3) {
    const specs = playwrightSpecs(desktop.suites);
    assert.ok(desktop.stats.expected >= (job === 'pa11' ? 62 : 46) && specs.length === desktop.stats.expected &&
      specs.every(s => s.ok && s.tests.length === 1 && s.tests[0].status === 'expected' &&
        s.tests[0].results.length === 1 && s.tests[0].results[0].status === 'passed'), 'Incomplete M3 desktop run');
    assert.equal(new Set(attachments).size, cases.length, 'Reused M3 observation');
    for (const id of ['P-A11.1', 'P-A11.2', 'P-A11.3']) {
      assert.equal(specs.filter(s => s.title.startsWith(id + ' ')).length, 1, `Missing ${id} desktop test`);
    }
  }
  for (const [index, path] of observations.entries()) {
    const proof = readJson(join(directory, path));
    assert.deepEqual(proof.environment, { platform: expectedPlatform, arch: expectedArch, node: `v${manifest.engines.node}` },
      `${path}: M2 regression runtime`);
    const title = cases[index];
    const mode = f01DesktopModes.get(title);
    if (mode) checkF01(proof, mode, job, target);
    if (Object.hasOwn(p06RequiredFlags, title)) checkP06(proof, title, job === 'macos-package', target);
    if (scope.requireM3 && Object.values(m3Cases).includes(title)) {
      checkM3Observation(title, proof, manifest.dependencies['@earendil-works/pi-coding-agent']);
    }
    if (title.includes('real macOS backup')) {
      assert.ok(proof.nativeKeychain && proof.credentialMasked && proof.restoredLegacyLayerReloaded && proof.reopenedLegacyLayer &&
        proof.backupBytes > 0 && sha256Pattern.test(proof.backupSha256) && sha256Pattern.test(proof.originalSha256) &&
        proof.originalSha256 === proof.restoredSha256, `${target}: native Keychain configuration recovery`);
    }
    if (title.startsWith('P-A10 exports the active branch')) {
      assert.ok(proof.backupMatchesDisk && proof.redacted?.hasOriginalMarkers === false && proof.native?.system &&
        proof.native.tools?.includes('read') && ['branch', 'backup', 'native', 'redacted'].every((key) => sha256Pattern.test(proof.sha256?.[key])),
      `${target}: local export contents and file checksums`);
    }
  }
  for (const path of receiver) {
    const proof = readJson(join(directory, path));
    assert.deepEqual([proof.case, proof.layer, proof.result, proof.desktop?.packaged, proof.environment?.platform, proof.environment?.arch],
      [basename(path, '.json'), 'e2e', 'passed', true, expectedPlatform, expectedArch], `${path}: installed desktop receiver evidence`);
    checkReceiver(proof, path, scope);
  }
}

function checkDesktopEvidence(directory, target, scope) {
  const [platformName, archName] = target.split('-');
  for (const file of desktopProofFiles(target)) {
    const report = readJson(join(directory, file));
    if (file === 'pa11/e2e-report.json') {
      assert.ok(report.stats?.expected >= 3 && report.stats.skipped === 0 && report.stats.unexpected === 0 &&
        report.stats.flaky === 0, `${file}: expected completed Playwright tests`);
      if (scope.packageStage === 'm1') {
        const specs = playwrightSpecs(report.suites ?? []);
        for (const id of ['P-A02', 'P-A03']) {
          const spec = specs.find(({ title }) => title.startsWith(`${id} `));
          assert.ok(spec?.ok && spec.tests.length && spec.tests.every(({ results, status }) =>
            status === 'expected' && results.length === 1 && results[0].status === 'passed' &&
            results[0].attachments?.some(({ name }) => name === 'observations')),
          `${target}: missing successful ${id} desktop regression and observations`);
        }
      }
      continue;
    }
    const [suite, layer] = file.split('/');
    assert.equal(report.result, 'passed', `${file}: test result`);
    assert.equal(report.case, basename(file, '.json'), `${file}: test case`);
    assert.equal(report.layer, layer, `${file}: test layer`);
    const { platform, arch, node } = report.environment;
    assert.deepEqual([platform, arch, node], [platformName, archName, manifest.engines.node], `${file}: test runtime`);
    if (suite === 'pa11') {
      if (scope.requireM3 && layer === 'e2e') assert.equal(report.desktop?.packaged, false, 'Source desktop required');
      checkReceiver(report, file, scope);
    }
    if (report.case === 'M0-4.6-system-storage') {
      const { launches, vault } = report.observations;
      assert.deepEqual(launches.map((entry) => entry.existingSealedKey), [false, true], `${file}: seal and reopen`);
      assert.ok(launches.every((entry) => entry.backend === (platform === 'darwin' ? 'Keychain' : 'DPAPI') &&
        entry.supported && !entry.usesMockKeychain && entry.run === 'completed'), `${file}: native storage backend`);
      assert.ok(vault.profileKeySealed && vault.plaintextMatches === 0, `${file}: sealed vault`);
    }
  }
  if (scope.packageStage === 'm2') checkM2Regression(directory, 'pa11', target, scope);
  if (scope.requireM3) checkM3Contracts(name => readJson(join(directory, 'rpc', name + '.json')));
}

function checkInstalledEvidence(directory, target, candidate, scope) {
  const archName = target.split('-')[1];
  const smoke = readJson(join(directory, `${scope.packageStage}/${target}/installed-smoke.json`));
  const { build, installation, keychain, cli, pty } = smoke;
  assert.equal(smoke.result, 'passed', `${target}: installed smoke result`);
  assert.deepEqual([build.sourceCommit, build.dirty, build.platform, build.arch],
    [candidate.testedSha, false, 'darwin', archName], `${target}: packaged candidate and architecture`);
  assert.ok(installation.app.packaged && installation.freshHome && installation.detachedBeforeLaunch &&
    installation.nodeOrNpmOnPath === false, `${target}: clean DMG installation`);
  if (scope.packageStage !== 'm0-5') {
    assert.equal(build.stage, scope.packageStage, `${target}: selected installer stage`);
    const host = smoke.nativeHost;
    assert.deepEqual([host?.machine, host?.translated], [archName === 'x64' ? 'x86_64' : 'arm64', false],
      `${target}: native installation host`);
    if (archName === 'x64') assert.match(host.cpu, /Intel/i, `${target}: native Intel CPU`);
    const workbench = smoke.m1;
    assert.deepEqual([workbench?.result, workbench?.case, workbench?.resumed?.version,
      workbench?.temporarySessionIndexed, workbench?.temporaryDraftRestored, workbench?.received?.length],
    ['passed', 'P-A01', 3, false, false, 2], `${target}: installed conversation, restore and temporary session`);
    assert.ok(workbench.resumed.id && workbench.final, `${target}: saved session and final reply`);
  }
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
  if (scope.requireM3) assert.deepEqual(smoke.requiredRegressions, m3Groups, 'All five M3 installation suites required');
  if (scope.packageStage === 'm2') checkM2Regression(directory, 'macos-package', target, scope);
  return smoke;
}

function artifactName(job, target, candidate) {
  return `m0-ci-${job}-${target}-${candidate.testedSha}-${candidate.attempt}`;
}

async function record(job, target, candidate, scope) {
  const targets = job === 'pa11' ? scope.desktopTargets : job === 'macos-package' ? scope.packageTargets : undefined;
  assert.ok(targets?.includes(target), `Unexpected job or platform for this PR: ${job}/${target}`);
  assert.equal(`${platform()}-${arch()}`, target, 'Producer architecture');
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), candidate.testedSha, 'Producer HEAD');
  assert.equal(execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim(), '', 'Producer worktree must be clean');
  const steps = JSON.parse(process.env.HADIS_CI_STEPS);
  const checks = acceptedChecks(job, scope);
  for (const { step, command } of checks) {
    assert.ok(steps[step]?.outcome === 'success' && steps[step]?.conclusion === 'success', `${target}: ${command} did not pass`);
  }

  const directory = join('test-results', 'm0-ci', `${job}-${target}`);
  mkdirSync(dirname(directory), { recursive: true });
  mkdirSync(directory);
  const packageDir = join('release', scope.packageStage, scope.packageStage === 'm0-5' ? arch() : target);
  const evidenceDir = process.env.HADIS_CI_EVIDENCE_DIR ?? 'test-results';
  const attachments = new Map();
  if (scope.packageStage === 'm2') {
    const regression = m2Regression(job, target, scope);
    const sources = m2Observations(readJson(join(evidenceDir, regression.report)), target, regression.cases);
    const outputRoot = realpathSync(join(evidenceDir, regression.output));
    for (const [index, path] of sources.entries()) {
      const source = realpathSync(path);
      const localPath = relative(outputRoot, source);
      assert.ok(localPath && !isAbsolute(localPath) && !localPath.startsWith('..'), `${target}: observation outside the test output`);
      attachments.set(regression.observations[index], source);
    }
  }
  const files = {};
  for (const file of proofFiles(job, target, scope)) {
    const output = join(directory, file);
    mkdirSync(dirname(output), { recursive: true });
    copyFileSync(file === 'SHA256SUMS' ? join(packageDir, file) : attachments.get(file) ?? join(evidenceDir, file), output);
    files[file] = digest(readFileSync(output));
  }
  if (job === 'macos-package') {
    assert.equal(process.env.HADIS_PACKAGE_STAGE, scope.packageStage, 'Producer package stage');
    const smoke = checkInstalledEvidence(directory, target, candidate, scope);
    for (const { file, sha256 } of smoke.artifacts) {
      const hash = createHash('sha256');
      for await (const chunk of createReadStream(join(packageDir, file))) hash.update(chunk);
      assert.equal(hash.digest('hex'), sha256, `${file}: actual installer digest`);
    }
  } else {
    checkDesktopEvidence(directory, target, scope);
  }
  const environment = { platform: platform(), arch: arch(), release: release(), node: process.versions.node };
  const proof = { version: 1, candidate, job, target, environment, checks, files };
  writeFileSync(join(directory, 'verification.json'), `${JSON.stringify(proof, null, 2)}\n`, { flag: 'wx' });
  console.log(`Recorded ${artifactName(job, target, candidate)} for source ${candidate.headSha}`);
}

function verify(directory, candidate, scope) {
  const summary = [];
  for (const job of Object.keys(ciJobs)) {
    for (const target of job === 'pa11' ? scope.desktopTargets : scope.packageTargets) {
      const name = artifactName(job, target, candidate);
      const path = join(directory, name);
      const proof = readJson(join(path, 'verification.json'));
      assert.equal(proof.version, 1, `${name}: evidence version`);
      assert.deepEqual(proof.candidate, candidate, `${name}: candidate, run or attempt mismatch`);
      assert.deepEqual([proof.job, proof.target], [job, target], `${name}: source job and target`);
      assert.equal(`${proof.environment.platform}-${proof.environment.arch}`, target, `${name}: producer architecture`);
      assert.equal(proof.environment.node, manifest.engines.node, `${name}: producer Node version`);
      assert.deepEqual(proof.checks, acceptedChecks(job, scope), `${name}: required command results`);
      const files = proofFiles(job, target, scope);
      assert.deepEqual(Object.keys(proof.files).sort(), files.toSorted(), `${name}: required evidence files`);
      for (const file of files) {
        assert.equal(digest(readFileSync(join(path, file))), proof.files[file], `${name}: ${file} digest`);
      }
      if (job === 'macos-package') {
        const smoke = checkInstalledEvidence(path, target, candidate, scope);
        for (const { file, sha256 } of smoke.artifacts) {
          summary.push(`| ${target} | ${smoke.os} (${smoke.osBuild}) | \`${file}\` | \`${sha256}\` |`);
          console.log(`${target} ${file} SHA-256 ${sha256}`);
        }
      } else checkDesktopEvidence(path, target, scope);
      console.log(`Verified ${name}`);
    }
  }
  if (scope.packageStage !== 'm0-5' && process.env.GITHUB_STEP_SUMMARY) {
    const hosts = scope.requireM3 ? 'native macOS arm64' : 'both native macOS targets';
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, [
      `## ${scope.requireM3 ? 'M3' : scope.requireP06 ? 'M3 P06' : scope.requireF01 ? 'M3 P06/F01' : scope.packageStage.toUpperCase()} macOS acceptance`, '',
      `PR head \`${candidate.headSha}\``,
      `Checked-out candidate \`${candidate.testedSha}\``, '',
      scope.packageStage === 'm2'
        ? `Clean DMG installation, P-A03–P-A05, local P-A10, native Keychain configuration recovery and H08/P-A11 passed on ${hosts}.`
        : 'P-A01 installation, desktop P-A02 and P-A03, and H08/P-A11 passed on both native macOS targets.', '',
      ...(scope.requireF01 ? [`F01 regular and fullscreen passed in the source and installed desktop on ${hosts}.`, ''] : []),
      ...(scope.requireM3 ? [
        'All 30 M3 scenarios passed in source and installed runs (P06, P09, P10, P13, P14).',
        'Verified 33 RPC commands, 41 extension events and all 16 H08/P-A11 receiver records.',
        'Intel macOS and Windows x64 remain unverified for this PR.', '',
      ] : []),
      ...(scope.requireP06 ? ['P-A08/P-A09 terminal tabs, session snapshots and leases, and native Shell regressions passed in both source and installed tests.', ''] : []),
      '| Target | macOS | Artifact | SHA-256 |',
      '|---|---|---|---|',
      ...summary, '',
    ].join('\n'));
  }
}

try {
  const [mode, first, second] = process.argv.slice(2);
  const scope = scopeFromEnv();
  if (mode === 'scope' && !first) {
    appendFileSync(process.env.GITHUB_OUTPUT,
      [`regression-matrix=${JSON.stringify(scope.regressionMatrix)}`, `package-matrix=${JSON.stringify(scope.packageMatrix)}`,
        `package-stage=${scope.packageStage}`, `require-p06=${scope.requireP06}`, `require-m3=${scope.requireM3}`, ''].join('\n'));
  } else if (mode === 'record' && first && second) {
    await record(first, second, candidateFromEnv(), scope);
  } else if (mode === 'jobs' && !first) {
    checkJobOutcomes(JSON.parse(process.env.HADIS_CI_NEEDS));
    console.log('All required CI jobs succeeded');
  } else if (mode === 'verify' && first && !second) {
    checkJobOutcomes(JSON.parse(process.env.HADIS_CI_NEEDS));
    verify(first, candidateFromEnv(), scope);
  } else {
    throw new Error('Use check-ci.mjs scope, record <job> <target>, jobs, or verify <download-directory>');
  }
} catch (error) {
  console.error(`Hadis CI: ${error.message}`);
  process.exitCode = 1;
}
