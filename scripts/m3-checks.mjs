import assert from 'node:assert/strict';

// Keep stable, explicit case names. Both producers and required-checks must find each of them.
export const m3Cases = {
  'P09.static': 'P-A06/P-A09 approves static Pi resources, resolves collisions, and defers reload while running',
  'P09.npm': 'P-A06/P-A09 stages npm pins without scripts and activates, filters, updates, and removes separately',
  'P09.git': 'P-A06/P-A09 pins Git and local packages and rejects a changed local preview',
  'P09.extension': 'P-A06/P-A09 approved Pi extension serves structured GUI dialogs and a native custom TUI',
  'P09.edit': 'P-A06 P-A09 F44 F45 F59 resource edits revoke activation and palette discovers approved commands',
  'P10.stdio': 'P-A06 P-A09 F19 F51 F53 MCP GUI separates approval from drafts, connects stdio, reads resources and revokes',
  'P10.oauth': 'P-A06 P-A09 F52 MCP GUI imports HTTP, signs in via PKCE, seals credentials, reconnects and signs out',
  'P10.trust': 'P-A09 F51 project MCP requires trust, overrides without credential inheritance and fails closed without secure storage',
  'P10.endpoint': 'P-A09 F52 MCP provider and Authorization header require the exact receiving endpoint',
  'P10.crash': 'P-A09 interrupted MCP tools report uncertain effects and never replay on restart',
  'P13.preview': 'F39 P-A10 Radius and Gist match the frozen preview and branch scope',
  'P13.stale': 'P-A09 stale content, settings, account and denied approvals never send',
  'P13.auto': 'F39 auto resolves Gist before approval and failures never switch recipients',
  'P13.report': 'F40 P-A09 Hadis diagnostics exclude secrets and export the reviewed ZIP',
  'P13.recover': 'P-A09 cancel and interrupted uploads remain unconfirmed without replay',
  'P13.share': 'F39 P-A09 native /share needs separate compatibility approval and delivers Pi HTML',
  'P13.bug': 'F40 native /bug private upload, cancellation and ZIP fallback',
  'P14.print': 'P-A08 P-A09 real Print and JSON previews, encrypted config and denial',
  'P14.dialogs': 'P-A08 RPC-09 dialogs, notifications, live reconnect and persisted recovery',
  'P14.crash': 'P-A09 changed approval, cancelled native runs and crash do not replay',
  'P14.cli': 'P-A08 F51 F56 F58 management CLI and separate user install, update and reinstall',
  'P14.llama': 'P-A08 F30 F59 approved /llama opens the real local router menu without loading a model',
};

export const m3Groups = ['P06', 'P09', 'P10', 'P13', 'P14'];
export const m3Contracts = ['rpc', 'print-json', 'native-mcp', 'auth', 'cli-files', 'model-apis', 'virtual-provider', 'lifecycle', 'packages'];

const hash = (s) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
const matched = (u) => hash(u?.preview) && u.received === u.preview && u.bytes > 0;
const sameSet = (values, expected) => Array.isArray(values) && new Set(values).size === expected.length &&
  expected.every((v) => values.includes(v));

// Validate observations independently of the Playwright success flags.
const checks = {
  'P09.static': p => p.denialLeftDisabled && p.deferredReloadApplied && p.staleRevisionRejected && p.themeApplied &&
    p.skillReadCall && p.nativeSkillInvoked && p.collisionWinner !== p.shadowed && p.failedReloadRecovered,
  'P09.npm': p => p.metadataDeniedBeforeNetwork && p.downloadDeniedBeforeArchive && p.installedWithoutScripts &&
    p.separatelyActivated && p.modelReceivedVersionOne && p.updateKeptOldActiveUntilApproval && p.modelReceivedVersionTwo &&
    p.emptyFilterDisabled && p.autoloadOffAndExactOptIn && p.packageRemoved,
  'P09.git': p => p.gitCommit && p.gitAndLocalDownloadsActivated && p.localChangeRejected &&
    p.downloadApprovalReplayRejected && p.removalRestoredUserResource,
  'P09.extension': p => p.controlledDiscoveryAndActivationDidNotExecute && p.deniedLaunchDidNotExecute &&
    p.nativeGui?.confirmed && p.nativeGui.denied && p.nativeGui.editor && p.overlay && p.customEditor &&
    p.customFooter && p.nativeTuiExit === 0,
  'P09.edit': p => p.deniedUnchanged && p.staleDenied && hash(p.oldRevision) && hash(p.newRevision) &&
    p.oldRevision !== p.newRevision && p.palette,
  'P10.stdio': p => p.toolId && p.returned?.role === 'tool' && p.toolId === p.returned.tool_call_id &&
    p.returned.content === 'RECEIVED_echo' && p.removed,
  'P10.oauth': p => p.counts?.exchanges === 1 && p.logout && p.audit?.profileKeySealed &&
    p.audit.scannedFiles > 0 && p.audit.plaintextMatches === 0,
  'P10.trust': p => p.untrusted === false && p.storage === false && p.started === false && p.trustRevoked,
  'P10.endpoint': p => p.rejectedBeforeNetwork && p.commandDisabled,
  'P10.crash': p => p.unconfirmed === 1 && p.restoredConnections === 0 && p.calls?.length === 1,
  'P13.preview': p => p.local?.startsWith('http://127.0.0.1:') && p.uploads?.length === 4 &&
    p.uploads.every((u, i) => matched(u) && (i ? u.path === '/gists' : u.path.startsWith('/v1/artifacts?'))),
  'P13.stale': p => p.uploads === 0 && sameSet(p.invalidated,
    ['target', 'account', 'denial', 'reuse', 'after approval', 'digest', 'expired', 'settings', 'file']),
  'P13.auto': p => p.redirectsFollowed === 0 && matched(p.gist) && p.gist.path === '/gists',
  'P13.report': p => p.violations === 0 && p.uploads === 0 && hash(p.digest) && p.rejectedOverwrite === p.digest,
  'P13.recover': p => p.unconfirmed === 2 && p.uploads === 2 && p.replay === 0,
  'P13.share': p => p.rejected && p.bytes > 0 && p.path === '/gists' && hash(p.sha256),
  'P13.bug': p => p.cancelled && hash(p.zipFallback) && p.receipts?.length === 2 &&
    p.receipts.every(r => r.path === '/v1/bug-reports' && hash(r.sha256)),
  'P14.print': p => p.configBytes > 0 && p.deniedRequests === 0 && p.print === 2 && p.frames?.at(-1) === 'agent_settled',
  'P14.dialogs': p => p.savedMessages && p.modelCalls === 1 && sameSet(p.methods,
    ['select', 'confirm', 'input', 'editor', 'notify', 'setTitle', 'setStatus', 'setWidget', 'set_editor_text']),
  'P14.crash': p => p.changedRequests === 0 && p.interrupted === 2 && p.replays === 0,
  'P14.cli': (p, pi) => p.versions?.length === 3 && p.versions.every(version => version === pi) &&
    p.path === '/usr/bin:/bin' && p.authPrintDenied,
  'P14.llama': p => p.approvedDraft === '/llama' && p.paths?.includes('/models') && !p.paths.includes('/models/load') &&
    p.providerCalls === 0,
};

export function checkM3Observation(title, proof, pi) {
  const id = Object.keys(m3Cases).find(key => m3Cases[key] === title);
  assert.ok(id && checks[id](proof, pi), `Invalid M3 observation for ${id ?? title}`);
}

export function checkM3Contracts(read) {
  const rpc = read('rpc');
  const lifecycle = read('lifecycle');
  assert.equal(rpc.exit, 0);
  assert.ok(rpc.events.includes('agent_settled'));
  assert.equal(new Set(rpc.calls.map(c => c.command)).size, 33, 'M3 RPC command coverage');
  assert.ok(rpc.calls.every(c => c.id && /^RPC-0[1-9]\./.test(c.case) && c.case.split('.')[1] === c.command && typeof c.success === 'boolean'),
    'M3 RPC response records');
  assert.equal(new Set(rpc.calls.map(c => c.id)).size, rpc.calls.length, 'M3 RPC request IDs');
  for (let i = 1; i <= 9; i++) assert.ok(rpc.calls.some(c => c.case.startsWith(`RPC-0${i}.`)), `Missing RPC-0${i}`);
  assert.ok(sameSet(rpc.calls.filter(c => !c.success).map(c => c.command), ['set_model', 'get_entries', 'compact']));
  assert.deepEqual([lifecycle.platform, lifecycle.arch, lifecycle.combined, lifecycle.missed, lifecycle.notices],
    ['darwin', 'arm64', 41, [], []], 'M3 SDK lifecycle');
  assert.ok(lifecycle.call && lifecycle.call === lifecycle.resultId && lifecycle.messages === 2 && lifecycle.trusted === false,
    'M3 SDK callback and untrusted project');
  assert.equal(new Set(rpc.lifecycle.hooks).size, 41);
  assert.ok(rpc.lifecycle.hooks.every(name => rpc.lifecycle.actual.includes(name) || lifecycle.observed.includes(name)));
  const cli = read('print-json');
  assert.ok(cli.exit === 0 && sameSet(cli.recovered, ['print', 'json']) && sameSet(cli.cancelled, ['print', 'json']));
  const mcp = read('native-mcp').observations;
  for (const replacement of [false, true]) {
    for (const disabled of [false, true]) {
      const sample = mcp.find(row => row.replacement === replacement && row.disabled === disabled);
      assert.equal(sample?.tools.includes('mcp__p14__echo'), !replacement && !disabled, 'M3 native MCP exposure');
      if (replacement) assert.deepEqual(sample.mcp, ['P14_REPLACEMENT']);
    }
  }
  const auth = read('auth');
  assert.deepEqual([auth.credentialPrinted, auth.belowMinimumRejected, auth.invalid], [false, true, 2]);
  const files = read('cli-files');
  assert.ok(files.userPackage && files.localPackage && files.parentUnchanged && files.newSessionId && files.exportBytes > 0);
  const provider = read('virtual-provider');
  assert.ok(provider.selected === 'auto' && provider.actual === 'physical' && provider.matched && read('model-apis').localFailure);
  const packages = read('packages');
  assert.deepEqual([packages.deniedRequests, packages.scriptsBlockedInStaging, packages.persistent, packages.temporary],
    [0, true, '1.0.0', ['1.0.0', '2.0.0']], 'M3 native npm and controlled staging');
}
