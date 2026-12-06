import { engineRequest, type EngineMessage } from "../../../../packages/contracts/desktop.js";
import { WorkbenchEngine } from "./workbench.js";

const parent = process.parentPort;
if (!parent) throw new Error("Hadis Engine must be launched as an Electron utility process.");

const send = (message: EngineMessage) => parent.postMessage(message);
const engine = new WorkbenchEngine(
  process.argv[2],
  process.argv[3] ?? "",
  (state) => send({ v: 1, kind: "state", state }),
  (approval) => send({ v: 1, kind: "editApproval", approval }),
);

async function handle(input: unknown): Promise<void> {
  const parsed = engineRequest.safeParse(input);
  if (!parsed.success) return;
  const request = parsed.data;
  try {
    if (request.kind === "close") await engine.close();
    const state =
      request.kind === "bindWorkspace"
        ? await engine.bindWorkspace(request.grant)
        : request.kind === "command"
          ? await engine.command(request.command)
          : request.kind === "editDecision"
            ? engine.decideEdit(request.decision)
            : engine.snapshot();
    send({ v: 1, kind: "reply", id: request.id, reply: { ok: true, state } });
  } catch (cause) {
    const error = cause instanceof Error ? cause.message.slice(0, 512) : "The engine operation failed.";
    send({ v: 1, kind: "reply", id: request.id, reply: { ok: false, error } });
  }
}

parent.on("message", (event) => {
  void handle(event.data);
});
send({ v: 1, kind: "hello" });
