import { engineRequest, type EngineMessage } from "../../../../packages/contracts/desktop.js";
import { WorkbenchEngine } from "./workbench.js";

const parent = process.parentPort;
if (!parent) throw new Error("Hadis Engine must be launched as an Electron utility process.");

const send = (message: EngineMessage) => parent.postMessage(message);
const reviews = new Map<string,(allow:boolean) => void>();
const engine = new WorkbenchEngine(
  process.argv[2],
  process.argv[3] ?? "",
  (state) => send({ v: 1, kind: "state", state }),
  (approval) => send({ v: 1, kind: "editApproval", approval }),
  process.argv[4] || undefined,
  (event) => send({ v: 1, kind: "permissionAudit", event }),
  (review,signal) => new Promise<boolean>((resolve) => {
    if (signal.aborted) return resolve(false);
    const cancel = () => {
      send({ v:1,kind:"cancelMcpReview",id:review.id });
      reviews.delete(review.id);
      resolve(false);
    };
    signal.addEventListener("abort",cancel,{ once:true });
    reviews.set(review.id,(allow) => {
      signal.removeEventListener("abort",cancel);
      reviews.delete(review.id);
      resolve(allow);
    });
    send({ v:1,kind:"mcpReview",review });
  }),
);

async function handle(input: unknown): Promise<void> {
  const parsed = engineRequest.safeParse(input);
  if (!parsed.success) return;
  const request = parsed.data;
  try {
    let state: ReturnType<WorkbenchEngine["snapshot"]>;
    switch (request.kind) {
      case "listWorkspaceSessions": {
        const workspaceSessions = await engine.listWorkspaceSessions(request.workspaces);
        send({ v: 1, kind: "reply", id: request.id, reply: { ok: true, state: engine.snapshot(), workspaceSessions } });
        return;
      }
      case "bindWorkspace": state = await engine.bindWorkspace(request.grant, request.settings); break;
      case "unbindWorkspace": state = await engine.unbindWorkspace(request.workspaceId); break;
      case "preferences": state = await engine.setPreferences(request.settings); break;
      case "models": state = await engine.setModels(request.profiles); break;
      case "probeModel": state = await engine.probeModel(request.profile); break;
      case "validateModelScope": state = await engine.validateModelScope(request.patterns); break;
      case "command":
        if (request.command.action === "inspectSessionTree") {
          const sessionTree = await engine.inspectSessionTree(request.command);
          send({ v: 1, kind: "reply", id: request.id, reply: { ok: true, state: engine.snapshot(), sessionTree } });
          return;
        }
        if (request.command.action === "inspectWorkspaceContext") {
          const workspaceContext = engine.inspectWorkspaceContext(request.command);
          send({ v: 1, kind: "reply", id: request.id, reply: { ok: true, state: engine.snapshot(), workspaceContext } });
          return;
        }
        state = await engine.command(request.command);
        break;
      case "importSession": state = await engine.importSession(request); break;
      case "forkSessionAcrossFolders": state = await engine.forkSessionAcrossFolders(request); break;
      case "stageSessionExport": {
        const sessionArtifact = await engine.stageSessionExport(request);
        send({ v: 1, kind: "reply", id: request.id, reply: { ok: true, state: engine.snapshot(), sessionArtifact } });
        return;
      }
      case "checkSessionExport": state = await engine.checkSessionExport(request); break;
      case "suspendTerminalSession": state = await engine.suspendTerminalSession(request); break;
      case "refreshSavedSessions": state = await engine.refreshSavedSessions(request.workspaceId); break;
      case "reloadManagedResources": state = await engine.reloadManagedResources(request.workspaceId); break;
      case "lastAssistantText": {
        const lastAssistantText = engine.lastAssistantText(request);
        send({ v: 1, kind: "reply", id: request.id, reply: { ok: true, state: engine.snapshot(), lastAssistantText } });
        return;
      }
      case "instructionAccess": state = await engine.setInstructionAccess(request); break;
      case "workspaceAccess": state = await engine.setWorkspaceAccess(request); break;
      case "editDecision": state = engine.decideEdit(request.decision); break;
      case "mcpDecision":
        reviews.get(request.reviewId)?.(request.allow);
        state = engine.snapshot();
        break;
      case "mcpControl": {
        const mcpLive = await engine.controlMcp(request.workspaceId,request.operation);
        send({ v:1,kind:"reply",id:request.id,reply:{ ok:true,state:engine.snapshot(),mcpLive } });
        return;
      }
      case "configureMcp": state = await engine.configureMcp(request.setup); break;
      case "mcpStorageUnavailable": state = await engine.reportMcpStorageUnavailable(request.workspaceId); break;
      case "close": await engine.close(); state = engine.snapshot(); break;
    }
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
