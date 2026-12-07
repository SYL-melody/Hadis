import assert from "node:assert/strict";
import { mkdir, mkdtemp, realpath, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { SettingsManager } from "@earendil-works/pi-coding-agent";
import { workspaceResourceLoader } from "../../packages/pi-adapter/workspace-resources.js";

test("F43 deduplicates an approved nested worktree's inherited source with a verified backlink", async (context) => {
  const directory = await realpath(await mkdtemp(join(tmpdir(), "hadis-instructions-")));
  context.after(() => rm(directory, { recursive: true, force: true }));
  const root = join(directory, "nested-worktree");
  const entry = join(directory, ".git", "worktrees", "nested");
  const agent = join(directory, "private-agent");
  await Promise.all([mkdir(root), mkdir(entry, { recursive: true }), mkdir(agent)]);
  await Promise.all([
    writeFile(join(root, ".git"), `gitdir: ${entry}\n`),
    writeFile(join(entry, "gitdir"), `${join(root, ".git")}\n`),
    writeFile(join(entry, "commondir"), "../..\n"),
    writeFile(join(root, "AGENTS.md"), "WORKTREE_SOURCE"),
    writeFile(join(directory, "AGENTS.md"), "ANCESTOR_SOURCE"),
  ]);
  const { dev, ino } = await stat(directory, { bigint: true });
  const load = () => workspaceResourceLoader({ id: "fixture", root, discloseInstructions: true, readFiles: false,
    instructionRoots: [{ kind: "ancestor", root: directory, identity: `${dev}:${ino}` }] }, agent,
  SettingsManager.inMemory({}, { projectTrusted: false }), false);
  const observed = (await load()).context().sources;
  assert.equal(observed.find(({ kind }) => kind === "project")?.text, "WORKTREE_SOURCE");
  assert.equal(observed.find(({ kind }) => kind === "ancestor")?.status, "unread");
  await writeFile(join(entry, "gitdir"), `${join(directory, "unrelated", ".git")}\n`);
  assert.equal((await load()).context().sources.find(({ kind }) => kind === "ancestor")?.text, "ANCESTOR_SOURCE");
});
