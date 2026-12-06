import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const sdk = new URL('../node_modules/@earendil-works/pi-coding-agent/', import.meta.url);
const patchUrl = new URL('../packages/pi-adapter/upstream/pi-1.8.0-mcp-exports.json', import.meta.url);
const check = process.argv.includes('--check');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const patchBytes = readFileSync(patchUrl);
const patch = JSON.parse(patchBytes);
const installed = JSON.parse(readFileSync(new URL('package.json', sdk), 'utf8'));

if (installed.version !== patch.version) throw new Error('The MCP export patch requires Pi ' + patch.version);
const changes = Object.entries(patch.files).map(([file, spec]) => {
  const path = new URL(file, sdk);
  const contents = readFileSync(path, 'utf8');
  const withExports = [spec.anchor, ...spec.exports].join('\n');
  const base = contents.replace(withExports, spec.anchor);
  if (sha256(base) !== spec.upstreamSha256 || !base.includes(spec.anchor)) {
    throw new Error('Unexpected locked Pi entry contents in ' + file);
  }
  const patched = base.replace(spec.anchor, withExports);
  if (check && contents !== patched) throw new Error('Apply the MCP export patch before compiling ' + file);
  return { path, contents, patched };
});
for (const { path, contents, patched } of changes) {
  if (contents !== patched) writeFileSync(path, patched);
}
console.log('Pi MCP export patch SHA-256 ' + sha256(patchBytes));
