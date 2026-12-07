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

export function acceptanceScope(event, repository, pullRequest) {
  const sameRepositoryPr = event === 'pull_request' && repository === 'SYL-melody/Hadis' &&
    pullRequest?.head?.repo?.full_name === repository && pullRequest?.base?.repo?.full_name === repository &&
    pullRequest?.base?.ref === 'main';
  const m1 = sameRepositoryPr && pullRequest.number === 4 && pullRequest.head.ref === 'codex/m1-workbench';
  const m0Mac = sameRepositoryPr && pullRequest.number === 3 && pullRequest.head.ref === 'codex/m0-5-macos-packaging';
  const desktopTargets = m1 ? ciJobs['macos-package'].targets : m0Mac ? ['darwin-arm64'] : ciJobs.pa11.targets;
  return {
    packageStage: m1 ? 'm1' : 'm0-5',
    desktopTargets,
    regressionMatrix: { include: desktopTargets.map((target) => ({ os: desktopRunners[target], target })) },
  };
}
