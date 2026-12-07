import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);

function readText(path) {
  return readFileSync(new URL(path, root), 'utf8');
}

function readJson(path) {
  return JSON.parse(readText(path));
}

function expectEqual(label, actual, expected) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function checkNpmPackage(name, { version, nodeEngine, dist }, packages) {
  const path = `node_modules/${name}`;
  if (!/^sha512-[A-Za-z0-9+/]{86}==$/.test(dist.integrity)) {
    throw new Error(`${name} baseline must specify a SHA-512 integrity value`);
  }
  const locked = packages[path];
  expectEqual(`${name} lock version`, locked?.version, version);
  expectEqual(`${name} locked tarball URL`, locked.resolved, dist.tarball);
  expectEqual(`${name} locked integrity`, locked.integrity, dist.integrity);
  expectEqual(`${name} locked Node requirement`, locked.engines?.node, nodeEngine);

  const installed = readJson(`${path}/package.json`);
  expectEqual(`${name} installed name`, installed.name, name);
  expectEqual(`${name} installed version`, installed.version, version);
  expectEqual(`${name} installed Node requirement`, installed.engines?.node, nodeEngine);
  console.log(`${name}@${version}: npm tarball, integrity, installed manifest and Node ${nodeEngine} verified`);
  return installed;
}

function checkUpstream(pi) {
  const manifest = readJson('package.json');
  const npmLock = readJson('package-lock.json');
  const { npm, standaloneNode, electron } = pi.toolchain;

  expectEqual('Pi tag', pi.tag, `v${pi.version}`);
  const prdEngine = readText('docs/PRD.md').split(/\r?\n/).find((line) => line.startsWith('| 引擎 |'));
  for (const value of [`${pi.name}@${pi.version}`, pi.commit]) {
    if (!prdEngine?.includes(`\`${value}\``)) {
      throw new Error(`docs/PRD.md engine baseline must include ${value}`);
    }
  }
  if (!/^[a-f0-9]{40}$/.test(pi.commit)) {
    throw new Error('Pi source commit must be a full 40-character Git SHA');
  }

  expectEqual('npm lockfileVersion', npmLock.lockfileVersion, 3);
  expectEqual('package.json Pi version', manifest.dependencies?.[pi.name], pi.version);
  expectEqual('npm lock root Pi version', npmLock.packages[''].dependencies?.[pi.name], pi.version);
  expectEqual('package.json Electron version', manifest.devDependencies?.electron, electron.version);
  expectEqual('npm lock root Electron version', npmLock.packages[''].devDependencies?.electron, electron.version);

  const installedPi = checkNpmPackage(pi.name, pi, npmLock.packages);
  expectEqual('Pi source repository', installedPi.repository?.url, `git+${pi.repository}.git`);
  expectEqual('Pi source package directory', installedPi.repository?.directory, pi.packageDirectory);
  for (const name of ['@earendil-works/pi-mcp', '@earendil-works/pi-tui']) {
    expectEqual(`package.json ${name} version`, manifest.dependencies?.[name], pi.version);
    expectEqual(`npm lock root ${name} version`, npmLock.packages[''].dependencies?.[name], pi.version);
    expectEqual(`npm lock ${name} version`, npmLock.packages[`node_modules/${name}`]?.version, pi.version);
    expectEqual(`Installed ${name} version`, readJson(`node_modules/${name}/package.json`).version, pi.version);
    console.log(`${name}@${pi.version}: direct pin, npm lock and installed manifest verified`);
  }
  checkNpmPackage('electron', electron, npmLock.packages);
  expectEqual('Electron native module ABI', readText('node_modules/electron/abi_version').trim(), electron.modules);

  expectEqual('.node-version', readText('.node-version').trim(), standaloneNode.version);
  expectEqual('package.json package manager', manifest.packageManager, `npm@${npm}`);
  for (const [tool, version] of [['node', standaloneNode.version], ['npm', npm]]) {
    expectEqual(`package.json ${tool} engine`, manifest.engines?.[tool], version);
    expectEqual(`npm lock root ${tool} engine`, npmLock.packages[''].engines?.[tool], version);
  }

  expectEqual('Running Node (see .node-version)', process.versions.node, standaloneNode.version);
  expectEqual('Running Node native module ABI', process.versions.modules, standaloneNode.modules);
  expectEqual('Running Node-API version', process.versions.napi, standaloneNode.napi);
  const npmVersion = process.env.npm_config_user_agent?.match(/^npm\/(\S+)/)?.[1];
  expectEqual('Running npm (use npm run check:upstream)', npmVersion, npm);
  console.log(`Pi source ${pi.tag} (${pi.commit}) matches docs/PRD.md`);
  console.log(`Node ${standaloneNode.version} and npm ${npm} match the toolchain lock`);
}

function checkConfig(pi) {
  const installedPath = `node_modules/${pi.name}`;
  const snapshotPath = 'packages/config/schemas';
  expectEqual('Installed Pi version for the schema baseline', readJson(`${installedPath}/package.json`).version, pi.version);

  const names = Object.keys(pi.schemas).sort();
  expectEqual('Locked schema count', names.length, 5);
  const mappingRows = [...readText('docs/CONFIG_MAPPING.md').matchAll(
    /^\|[ \t]*\[([\w-]+\.schema\.json)\]\(([^)]+)\)[ \t]*\|[ \t]*`([a-f0-9]{64})`[ \t]*\|[ \t]*\r?$/gm,
  )];
  expectEqual('CONFIG_MAPPING.md schema inventory', mappingRows.map((row) => row[1]).sort().join(', '), names.join(', '));

  for (const [, name, source, hash] of mappingRows) {
    const sourcePath = `${pi.repository}/blob/${pi.commit}/${pi.packageDirectory}/schemas/${name}`;
    expectEqual(`CONFIG_MAPPING.md ${name} source`, source, sourcePath);
    expectEqual(`CONFIG_MAPPING.md ${name} SHA-256`, hash, pi.schemas[name]);
  }

  for (const directory of [snapshotPath, `${installedPath}/schemas`]) {
    const files = readdirSync(new URL(directory, root)).filter((file) => file.endsWith('.schema.json')).sort();
    expectEqual(`${directory} schema inventory`, files.join(', '), names.join(', '));
    for (const name of names) {
      const file = `${directory}/${name}`;
      const hash = createHash('sha256').update(readFileSync(new URL(file, root))).digest('hex');
      expectEqual(`${file} SHA-256`, hash, pi.schemas[name]);
    }
  }

  for (const name of names) {
    console.log(`${name}: ${pi.schemas[name]} (snapshot, installed Pi and CONFIG_MAPPING.md)`);
  }
}

const mode = process.argv[2];
try {
  const pi = readJson('pi-upstream.lock.json');
  if (mode === 'upstream') {
    checkUpstream(pi);
  } else if (mode === 'config') {
    checkConfig(pi);
  } else {
    throw new Error('Use npm run check:upstream or npm run check:config');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
