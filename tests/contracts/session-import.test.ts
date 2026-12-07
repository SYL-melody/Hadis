import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { importSessionCopy, readSessionImport } from "../../packages/pi-adapter/session-import.js";

const timestamp = "2026-11-01T00:00:00.000Z";
const header = { type: "session", timestamp, id: "source-pi-id" };
const message = { type: "message", timestamp, message: { role: "user", content: "Synthetic import", timestamp: 1 } };
const v3 = { ...header, version: 3 };
const root = { ...message, id: "root", parentId: null };

function jsonl(rows: object[]) {
  return rows.map((item) => JSON.stringify(item)).join("\n");
}

async function fixture(context: { after(cleanup: () => Promise<void>): void }) {
  const directory = await realpath(await mkdtemp(join(tmpdir(), "hadis-session-import-")));
  context.after(() => rm(directory, { force: true, recursive: true }));
  const source = join(directory, "saved.jsonl");
  const target = join(directory, "owned");
  await mkdir(target);
  return { directory, source, target };
}

test("F37 migrates v1 in an owned copy, preserves unknown records, and uses new IDs for repeated named imports", async (context) => {
  const { directory, source, target } = await fixture(context);
  const input = jsonl([header, message, { type: "future_metadata", timestamp, data: ["preserved"] },
    { type: "message", timestamp, message: { role: "hookMessage", customType: "legacy", content: "Custom", display: true, timestamp: 2 } }]);
  await writeFile(source, input);
  const preview = await readSessionImport(source);
  assert.equal(preview.view.version, 1);
  assert.equal(preview.view.missingNewline, true);
  assert.deepEqual(preview.view.unknownTypes, ["future_metadata"]);
  const first = await importSessionCopy(source, preview.sourceSha256, directory, target);
  const second = await importSessionCopy(source, preview.sourceSha256, directory, target);
  assert.notEqual(first.getSessionId(), second.getSessionId());
  assert.equal(first.getHeader()?.version, 3);
  assert.equal(first.getHeader()?.cwd, directory);
  assert.equal(first.getHeader()?.parentSession, source);
  const entries = first.getEntries();
  assert.equal(entries[1].parentId, entries[0].id);
  assert.match(JSON.stringify(entries), /"type":"future_metadata"/);
  assert.match(JSON.stringify(entries), /"role":"custom"/);
  assert.equal(await readFile(source, "utf8"), input);
});

test("F37 rejects unsupported versions, invalid graphs, malformed interior rows, and changed previews", async (context) => {
  const { directory, source, target } = await fixture(context);
  await writeFile(source, jsonl([{ ...header, version: 4 }, root]));
  await assert.rejects(readSessionImport(source));
  await writeFile(source, jsonl([v3, root, { ...root, parentId: root.id }]));
  await assert.rejects(readSessionImport(source), /duplicate nodes/);
  await writeFile(source, jsonl([v3, { ...root, parentId: "missing" }]));
  await assert.rejects(readSessionImport(source), /invalid parent/);
  const baseline = jsonl([v3, root]);
  await writeFile(source, `${JSON.stringify(v3)}\n{broken\n${JSON.stringify(root)}`);
  await assert.rejects(readSessionImport(source), /Invalid JSONL at entry 1/);
  await writeFile(source, baseline);
  const { sourceSha256 } = await readSessionImport(source);
  await writeFile(source, `${baseline}\n`);
  await assert.rejects(importSessionCopy(source, sourceSha256, directory, target), /selected JSONL changed/);
});
