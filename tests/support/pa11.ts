import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { arch, platform, release, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { z } from "zod";
import type { FakeProvider, ReadRound, WireRequest } from "./fake-provider.js";

const IDENTITY =
  "You are the assistant in the Hadis desktop app. When asked your assistant or app name, identify yourself as Hadis. Pi is the underlying agent engine.";
export const MARKERS = {
  agents: "HADIS_FIXTURE_AGENTS_INITIAL",
  append: "HADIS_FIXTURE_APPEND_INITIAL",
  reloadedAgents: "HADIS_FIXTURE_AGENTS_RELOADED",
  reloadedAppend: "HADIS_FIXTURE_APPEND_RELOADED",
  custom: "HADIS_FIXTURE_CUSTOM_PREAMBLE",
  file: "HADIS_FIXTURE_READ_CONTENT",
  outside: "HADIS_FIXTURE_UNAUTHORIZED_CONTENT",
};

export async function createFixture() {
  const directory = await realpath(await mkdtemp(join(tmpdir(), "hadis-pa11-")));
  const workspace = join(directory, "workspace");
  const appData = join(directory, "app-data");
  await mkdir(join(workspace, ".pi"), { recursive: true });
  await mkdir(appData);
  await Promise.all([
    writeFile(join(workspace, "AGENTS.md"), MARKERS.agents),
    writeFile(join(workspace, ".pi", "APPEND_SYSTEM.md"), MARKERS.append),
    writeFile(join(workspace, "sample.txt"), `${MARKERS.file}\n`),
    writeFile(join(directory, "outside.txt"), `${MARKERS.outside}\n`),
  ]);
  return {
    directory,
    workspace,
    appData,
    async alterInstructions() {
      await Promise.all([
        writeFile(join(workspace, "AGENTS.md"), MARKERS.reloadedAgents),
        writeFile(join(workspace, ".pi", "APPEND_SYSTEM.md"), MARKERS.reloadedAppend),
      ]);
    },
    close: () => rm(directory, { recursive: true, force: true }),
  };
}

export type Fixture = Awaited<ReturnType<typeof createFixture>>;

export async function assertPersisted(dataDir: string, sessionId: string) {
  const entries = await readdir(join(dataDir, "sessions"), { recursive: true });
  const file = entries.find((entry) => entry.endsWith(`${sessionId}.jsonl`));
  assert.ok(file, "the app saved the session to disk");
  const body = (await readFile(join(dataDir, "sessions", file), "utf8")).trim().split("\n");
  const header = JSON.parse(body[0]);
  assert.equal(header.type, "session");
  assert.equal(header.version, 3);
  assert.equal(header.id, sessionId);
  assert.ok(
    body.slice(1).some((line) => JSON.parse(line).type === "message"),
    "the saved session contains a transcript",
  );
  return { id: header.id as string, version: header.version as number, entries: body.length - 1 };
}

function systemText(request: WireRequest): string {
  const system = request.messages.filter((message) => message.role === "system");
  assert.equal(system.length, 1);
  const text = system[0].content;
  assert.equal(typeof text, "string");
  const content = text as string;
  assert.equal(content.split(IDENTITY).length - 1, 1, "one effective Hadis identity");
  return content;
}

function section(system: string, name: string): string {
  const begin = ["<", name, ">"].join("");
  const end = ["</", name, ">"].join("");
  assert.ok(system.includes(begin), `missing system section ${name}`);
  return system.split(begin)[1].split(end)[0];
}

const textParts = z.array(z.object({ type: z.literal("text"), text: z.string() }));

export function userText(content: unknown): string | undefined {
  if (typeof content === "string") return content;
  const parts = textParts.safeParse(content);
  return parts.success ? parts.data.map((part) => part.text).join("") : undefined;
}

interface ExpectedRound {
  disclose?: boolean;
  reloaded?: boolean;
  custom?: boolean;
  denyRead?: boolean;
  priorUserText?: string;
}

export async function assertRoundAndSave(
  fixture: Fixture,
  provider: FakeProvider,
  round: ReadRound,
  id: string,
  layer: "contracts" | "e2e",
  expected: ExpectedRound = {},
  additionalEvidence: Record<string, unknown> = {},
) {
  provider.assertDrained();
  const [initial, returned] = provider.requests.slice(round.position);
  assert.equal(provider.requests.length - round.position, 2, "one initial and one tool-result request");
  const systems = [systemText(initial), systemText(returned)];
  for (const system of systems) {
    if (expected.disclose === false) {
      for (const marker of [MARKERS.agents, MARKERS.append]) assert.ok(!system.includes(marker));
    } else {
      const agents = expected.reloaded ? MARKERS.reloadedAgents : MARKERS.agents;
      const append = expected.reloaded ? MARKERS.reloadedAppend : MARKERS.append;
      assert.ok(section(system, "project_context").includes(agents), "current AGENTS.md marker");
      assert.ok(section(system, "addendum").includes(append), "current APPEND_SYSTEM.md marker");
      if (expected.reloaded) {
        for (const marker of [MARKERS.agents, MARKERS.append])
          assert.ok(!system.includes(marker), "old marker was replaced");
      }
    }
    if (expected.custom)
      assert.equal(
        system.split("\n")[0],
        MARKERS.custom,
        "Pi renders the custom preamble before its tagged sections",
      );
  }

  assert.deepEqual(
    initial.tools?.map((tool) => tool.function.name),
    ["read"],
    "only Pi read is declared",
  );
  const tool = initial.tools?.find((item) => item.type === "function" && item.function.name === "read");
  assert.ok(tool);
  assert.ok(
    Array.isArray(tool.function.parameters.required) && tool.function.parameters.required.includes("path"),
  );
  const result = returned.messages.at(-1);
  assert.equal(result?.role, "tool");
  assert.equal(result?.tool_call_id, round.id);
  assert.equal(typeof result?.content, "string");
  const resultText = result?.content as string;
  if (expected.denyRead) {
    assert.match(resultText, /Read denied: path is outside the authorized workspace/);
    assert.ok(!resultText.includes(MARKERS.outside));
  } else {
    assert.equal(resultText.trim(), MARKERS.file);
  }
  if (expected.priorUserText) {
    assert.ok(
      initial.messages.some(
        (message) => message.role === "user" && userText(message.content) === expected.priorUserText,
      ),
      "the receiver sees the restored user turn",
    );
  }

  const replacements = [
    [fixture.workspace, "<workspace>"],
    [fixture.directory, "<fixture>"],
    [resolve("."), "<repository>"],
  ];
  const sanitize = (value: string) =>
    replacements.reduce(
      (text, [path, label]) => text.replaceAll(path, label).replaceAll(path.replaceAll("\\", "/"), label),
      value,
    );
  const evidence = {
    case: id,
    layer,
    result: "passed",
    environment: { platform: platform(), arch: arch(), release: release(), node: process.versions.node },
    authorization: {
      projectInstructions: expected.disclose !== false ? "allowed" : "denied",
      workspaceReads: "allowed",
      requestedPath: round.path,
      fileRead: expected.denyRead ? "denied" : "allowed",
    },
    receiver: {
      model: initial.model,
      initial: { system: sanitize(systems[0]), tools: initial.tools },
      toolReturn: {
        system: sanitize(systems[1]),
        role: result?.role,
        toolCallId: result?.tool_call_id,
        content: sanitize(resultText),
      },
      issuedToolCall: { id: round.id, name: "read", path: round.path },
      ...(expected.priorUserText ? { restoredUserTurn: expected.priorUserText } : {}),
    },
    ...additionalEvidence,
  };
  const dir = resolve(
    process.env.HADIS_EVIDENCE_DIR ?? "test-results/pa11",
    layer,
    [platform(), arch()].join("-"),
  );
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, `${id}.json`), `${JSON.stringify(evidence, null, 2)}\n`);
}
