import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { desktopRequest } from "../../packages/contracts/desktop.js";
import { terminalCommand } from "../../packages/contracts/terminal.js";
import { localModelEndpoint } from "../../packages/pi-adapter/local-model.js";
import { readAuthorizedFile, workspacePath } from "../../packages/policy/workspace-read.js";
import { createFixture, MARKERS } from "../support/pa11.js";

test("workspace authorization is confined to real relative paths", async (t) => {
  const fixture = await createFixture();
  t.after(fixture.close);
  const path = workspacePath(fixture.workspace, "sample.txt");
  assert.equal((await readAuthorizedFile(fixture.workspace, path, 8192)).toString().trim(), MARKERS.file);
  for (const input of [
    "../outside.txt",
    "..\\outside.txt",
    "/etc/hosts",
    "C:\\Windows\\file",
    "C:file",
    "sample.txt:stream",
  ]) {
    assert.throws(() => workspacePath(fixture.workspace, input), /outside the authorized workspace/);
  }
  const outside = join(fixture.directory, "outside-scope");
  await mkdir(outside);
  await writeFile(join(outside, "data.txt"), MARKERS.outside);
  await symlink(
    outside,
    join(fixture.workspace, "linked"),
    process.platform === "win32" ? "junction" : "dir",
  );
  await assert.rejects(
    readAuthorizedFile(fixture.workspace, join(fixture.workspace, "linked", "data.txt"), 8192),
    /outside the authorized workspace/,
  );
});

test("the renderer request cannot supply workspace paths or alter session scope fields", () => {
  const requestId = randomUUID();
  assert.ok(desktopRequest.safeParse({ v: 1, requestId, action: "pickWorkspace" }).success);
  assert.ok(!desktopRequest.safeParse({ v: 1, requestId, action: "pickWorkspace", path: "/tmp" }).success);
  assert.ok(
    !desktopRequest.safeParse({
      v: 1,
      requestId,
      action: "send",
      workspaceId: randomUUID(),
      sessionId: randomUUID(),
      generation: 0,
      text: "Test",
    }).success,
  );
});

test("a local model endpoint is bound to numeric loopback and an explicit port", () => {
  assert.equal(localModelEndpoint("http://127.0.0.1:4321/v1").origin, "http://127.0.0.1:4321");
  for (const url of [
    "https://127.0.0.1:4321/v1",
    "http://localhost:4321/v1",
    "http://127.0.0.1/v1",
    "http://fake@127.0.0.1:4321/v1",
    "http://127.0.0.1:4321/other",
  ]) {
    assert.throws(() => localModelEndpoint(url), /loopback model endpoint/);
  }
});

test("P13 renderer export requests cannot substitute a filename, digest or snapshot", () => {
  const scope = { v: 1, requestId: randomUUID(), workspaceId: randomUUID(), sessionId: randomUUID(), generation: 1 };
  const save = { ...scope, action: "saveSessionExport", previewId: randomUUID() };
  assert.ok(desktopRequest.safeParse(save).success);
  assert.ok(!desktopRequest.safeParse({ ...save, filePath: "/tmp/export.jsonl" }).success);
  assert.ok(!desktopRequest.safeParse({ ...save, sha256: "a".repeat(64), snapshot: "injected text" }).success);
  assert.ok(!desktopRequest.safeParse({ ...scope, action: "previewSessionExport", format: "upload" }).success);
});

test("compatibility terminal IPC accepts a workspace and bounded terminal commands", () => {
  const start = { v: 1, requestId: randomUUID(), workspaceId: randomUUID(), action: "openCompatibilityTerminal" };
  assert.ok(desktopRequest.safeParse(start).success);
  assert.ok(desktopRequest.safeParse({ ...start, mode: "regular" }).success);
  assert.ok(desktopRequest.safeParse({ ...start, mode: "fullscreen" }).success);
  assert.ok(!desktopRequest.safeParse({ ...start, mode: "unsupported" }).success);
  assert.ok(!desktopRequest.safeParse({ ...start, executable: "/bin/sh" }).success);
  assert.ok(terminalCommand.safeParse({ action: "input", text: "hello" }).success);
  assert.ok(terminalCommand.safeParse({ action: "input", text: "\r" }).success);
  assert.ok(!terminalCommand.safeParse({ action: "input", text: "line one\rline two" }).success);
  assert.ok(terminalCommand.safeParse({ action: "paste", bracketed: true }).success);
  assert.ok(!terminalCommand.safeParse({ action: "paste", bracketed: true, text: "unreviewed" }).success);
  assert.ok(terminalCommand.safeParse({ action: "resize", cols: 90, rows: 30 }).success);
  assert.ok(!terminalCommand.safeParse({ action: "resize", cols: 65535, rows: 0 }).success);
  assert.ok(!terminalCommand.safeParse({ action: "input", text: "a".repeat(65_537) }).success);
  assert.ok(terminalCommand.safeParse({ action: "insertShellDraft" }).success);
  assert.ok(!terminalCommand.safeParse({ action: "insertShellDraft", text: "!unreviewed" }).success);
  const shell = { ...start, action: "openShellTerminal", shell: "zsh" };
  assert.ok(desktopRequest.safeParse(shell).success);
  assert.ok(!desktopRequest.safeParse({ ...shell, directory: "/tmp" }).success);
  assert.ok(!desktopRequest.safeParse({ ...shell, shell: "/bin/zsh" }).success);
  const draft = { ...start, action: "reviewShellDraft", sessionId: randomUUID(), generation: 1, mode: "regular", text: "!!printf x" };
  assert.ok(desktopRequest.safeParse(draft).success);
  assert.ok(!desktopRequest.safeParse({ ...draft, text: "!echo x\necho y" }).success);
  assert.ok(!desktopRequest.safeParse({ ...draft, text: "!echo x\x1b[201~" }).success);
  const snapshot = { ...start, action: "openTerminalSnapshot", sessionId: draft.sessionId, generation: 1, mode: draft.mode, source: "original" };
  assert.ok(desktopRequest.safeParse(snapshot).success);
  assert.ok(!desktopRequest.safeParse({ ...snapshot, path: "/tmp/session.jsonl" }).success);
});
