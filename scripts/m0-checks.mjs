export const pa11Layers = {
  contracts: {
    command: 'npm run test:contracts',
    test: 'tests/contracts/pa11.test.ts',
    cases: Array.from({ length: 7 }, (_, index) => `P-A11.${index + 1}`),
  },
  e2e: {
    command: 'npm run test:e2e',
    test: 'tests/e2e/pa11.spec.ts',
    cases: ['P-A11.1', 'P-A11.2', 'P-A11.3'],
  },
};

export const ciJobs = {
  pa11: {
    targets: ['darwin-arm64', 'win32-x64'],
    steps: {
      install: 'npm ci',
      upstream: 'npm run check:upstream',
      config: 'npm run check:config',
      traceability: 'npm run check:traceability',
      lint: 'npm run lint',
      types: 'npm run typecheck',
      unit: 'npm run test:unit',
      contracts: pa11Layers.contracts.command,
      electron: 'node node_modules/electron/install.js',
      desktop: pa11Layers.e2e.command,
      storage: 'npm run test:mcp-platform',
    },
  },
  'macos-package': {
    targets: ['darwin-arm64', 'darwin-x64'],
    steps: {
      install: 'npm ci',
      electron: 'node node_modules/electron/install.js',
      upstream: 'npm run check:upstream',
      build: 'npm run package:mac',
      smoke: 'npm run package:smoke',
      installers: 'Upload DMG, ZIP and SHA256SUMS',
    },
  },
};

export function pa11Evidence(layer, target) {
  return [...pa11Layers[layer].cases, 'P-A11.3-before'].map((id) => `pa11/${layer}/${target}/${id}.json`);
}

const desktopRunners = {
  'darwin-arm64': 'macos-15',
  'darwin-x64': 'macos-15-intel',
  'win32-x64': 'windows-2025',
};

export const m2DesktopCases = [
  'P-A03 rejects stale and denied writes, applies reviewed bytes and checks undo conflicts',
  'P-A03 workspace editor previews changes, rejects stale drafts and protects undo',
  'P-A03 audits a denied and applied file write and exports only the selected redacted records',
  'P-A04 previews a mixed Pi configuration import without reading credentials or activating resources',
  'P-A04 keeps project and user tool settings separate, merges a disk conflict and enforces the independent tool shutdown',
  'P-A04 saves a legacy Pi settings layer, unseals the real macOS backup and reloads the restored bytes',
  'P-A05 Pi uses the per-model compaction budget and applies the automatic threshold after reload',
  'P-A05 imports a branched Pi copy, separates active and saved leaves, and sends the selected context',
  'P-A05 forks before a user message, clones one branch, and copies the full tree with new folder grants',
  'P-A05 records a Pi branch summary and compacts an imported long active branch',
  'P-A10 exports the active branch, original tree, native HTML and redacted HTML with matching previews',
  'P-A10 export handles a cancelled destination, collisions and a changed saved session before publication',
  'P-A10 exports a temporary branch only after selection and leaves no workbench transcript',
];

export const f01DesktopModes = new Map(['regular', 'fullscreen'].map((mode) => [
  `P-A08 launches the approved native Pi ${mode} layout and resizes its PTY`, mode,
]));

export const p06DesktopCases = {
  tabs: 'P-A09 terminal tabs keep clipboard, interruption and close decisions bound to their own PTY',
  snapshot: 'P-A08/P-A09 native Pi recovers a snapshot copy and hands back the leased original',
  crash: 'P-A09 an interrupted desktop leaves the original session lease and backup for recovery',
  shell: 'P-A09 native Shell checks the selected directory and stops its foreground process',
  context: 'P-A08/P-A09 reviewed ! and !! reach native Pi and preserve distinct model context',
  timeout: 'F23 native Pi TUI emits user_bash and F11 bash keeps partial output on timeout',
};

export function acceptanceScope(event, repository, pullRequest) {
  const sameRepositoryPr = event === 'pull_request' && repository === 'SYL-melody/Hadis' &&
    pullRequest?.head?.repo?.full_name === repository && pullRequest?.base?.repo?.full_name === repository &&
    pullRequest?.base?.ref === 'main';
  const m1 = sameRepositoryPr && pullRequest.number === 4 && pullRequest.head.ref === 'codex/m1-workbench';
  const m2 = sameRepositoryPr && pullRequest.number === 5 && pullRequest.head.ref === 'codex/m2-session-config';
  // Like the P06 handoff, resolve this before the first PR run. Forks and manual runs keep the default scope.
  const requireM3 = sameRepositoryPr && pullRequest.head.ref === 'codex/m3-p14-automation';
  const requireP06 = requireM3 || sameRepositoryPr && pullRequest.head.ref === 'codex/m3-p06-terminal-handoff';
  const requireF01 = requireP06 || sameRepositoryPr && pullRequest.head.ref === 'codex/m3-p06-f01';
  const m0Mac = sameRepositoryPr && pullRequest.number === 3 && pullRequest.head.ref === 'codex/m0-5-macos-packaging';
  const packageTargets = requireM3 ? ['darwin-arm64'] : ciJobs['macos-package'].targets;
  const desktopTargets = m1 || m2 || requireF01 ? packageTargets : m0Mac ? ['darwin-arm64'] : ciJobs.pa11.targets;
  return {
    packageStage: m2 || requireF01 ? 'm2' : m1 ? 'm1' : 'm0-5',
    requireF01,
    requireP06,
    requireM3,
    packageTargets,
    packageMatrix: { include: packageTargets.map((target) => ({ os: desktopRunners[target], arch: target.split('-')[1] })) },
    desktopTargets,
    regressionMatrix: { include: desktopTargets.map((target) => ({ os: desktopRunners[target], target })) },
  };
}
