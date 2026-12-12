import { automationAction, type AutomationView } from "./automation.js";
import { sharingAction, type SharingResult } from "./sharing.js";
import { z } from "zod";
import { type EditApproval, editDecision } from "./approval.js";
import { appearanceSettings, type AppearanceProfile, piAppearance, type PiAppearanceReview } from "./appearance.js";
import { attachment, emptyQueue, type FileChange, type QueueState, type ToolActivity } from "./chat.js";
import { localModelDraft, localModelProfile, localModelProfiles, localModelProvider, modelChoice, type LocalModelProfile, type SessionModel } from "./local-model.js";
import type { SavedSession, WorkspaceSession } from "./session-history.js";
import { type SessionExportArtifact, sessionExportKind, type SessionExportPreview } from "./session-export.js";
import { type SessionImportPreview, type SessionTree, summaryInstructions, treeEntryId, treeRevision } from "./session-tree.js";
import { type McpProfileStatus, trustedMcpSetup } from "./mcp.js";
import { configScope, type PiSettingsView } from "./pi-config.js";
import { permissionAuditFilter, type PermissionEvent, workspacePermission, type WorkspacePermissionsView } from "./permissions.js";
import { mcpAction, mcpControl, type McpReview, type McpPanel, type McpLive } from "./mcp-servers.js";
import { resourceAction, type ResourcePanel } from "./resources.js";
import { type CompatibilityTerminal, piTuiMode, shellDraft, terminalShell } from "./terminal.js";
import { importField, modelName, type PiImportPreview, queueMode, thinkingLevels, type WorkspaceLibrary, workbenchPreferences } from "./workspace.js";
import { directoryIdentity, directoryPath, editPreviewBytes, fileDigest, filePath, instructionRootKind, instructionRoots,
  type WorkspaceContext, type WorkspaceFile, type WorkspaceFileList } from "./workspace-files.js";

const meta = { v: z.literal(1), requestId: z.uuid() };
const workspace = { workspaceId: z.uuid() };
const session = { ...workspace, sessionId: z.uuid(), generation: z.int().positive() };
const tree = { ...session, treeRevision };

export const desktopRequest = z.discriminatedUnion("action", [
  z.strictObject({ ...meta, action: z.literal("snapshot") }),
  z.strictObject({ ...meta, action: z.literal("previewPiAppearance"), settings: piAppearance }),
  z.strictObject({ ...meta, action: z.literal("saveAppearance"), revision: z.int().nonnegative(), settings: appearanceSettings }),
  z.strictObject({ ...meta, action: z.literal("importPiTheme") }),
  z.strictObject({ ...meta, action: z.literal("exportPiTheme"), revision: z.int().nonnegative() }),
  z.strictObject({ ...meta, action: z.literal("pickWorkspace") }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("openRecentWorkspace") }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("relocateWorkspace") }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("removeWorkspace") }),
  z.strictObject({ ...meta, action: z.literal("previewPiImport"), directory: z.boolean() }),
  z.strictObject({ ...meta, action: z.literal("commitPiImport"), previewId: z.uuid(), fields: z.array(importField).min(1).max(7) }),
  z.strictObject({
    ...meta,
    ...workspace,
    action: z.literal("newSession"),
    fileEdits: z.boolean().optional(),
    temporary: z.boolean().optional(),
  }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("automation"), operation: automationAction }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("compatibilityProbe") }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("openCompatibilityTerminal"), mode: piTuiMode.optional() }),
  z.strictObject({ ...meta, ...session, action: z.literal("openTerminalSnapshot"), mode: piTuiMode, source: z.enum(["copy", "original"]), native: z.enum(["/share", "/bug"]).optional() }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("openShellTerminal"), shell: terminalShell }),
  z.strictObject({ ...meta, ...session, action: z.literal("reviewShellDraft"), mode: piTuiMode, text: shellDraft }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("configureMcp") }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("restoreSession"), sessionId: z.uuid() }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("restoreSessionAt"), locator: z.string().trim().min(1).max(4096) }),
  z.strictObject({ ...meta, ...session, action: z.literal("nameSession"), name: z.string().trim().max(120) }),
  z.strictObject({ ...meta, action: z.literal("listWorkspaceSessions") }),
  z.strictObject({ ...meta, ...session, action: z.literal("inspectSessionTree"), entryId: treeEntryId.optional() }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("sharing"), sessionId: z.uuid().optional(),
    generation: z.int().positive().optional(), operation: sharingAction }),
  z.strictObject({ ...meta, ...session, action: z.literal("previewSessionExport"), format: sessionExportKind }),
  z.strictObject({ ...meta, ...session, action: z.literal("saveSessionExport"), previewId: z.uuid() }),
  z.strictObject({ ...meta, ...session, action: z.literal("discardSessionExport"), previewId: z.uuid() }),
  z.strictObject({ ...meta, ...session, action: z.literal("copyLastReply") }),
  z.strictObject({ ...meta, ...tree, action: z.literal("navigateSessionTree"), entryId: treeEntryId,
    summary: z.strictObject({ instructions: summaryInstructions }).optional() }),
  z.strictObject({ ...meta, ...tree, action: z.literal("labelSessionEntry"), entryId: treeEntryId, label: z.string().trim().max(120) }),
  z.strictObject({ ...meta, ...tree, action: z.literal("forkSessionBranch"), entryId: treeEntryId }),
  z.strictObject({ ...meta, ...tree, action: z.literal("cloneSessionBranch") }),
  z.strictObject({ ...meta, ...tree, action: z.literal("forkSessionToFolder") }),
  z.strictObject({ ...meta, ...tree, action: z.literal("compactSession"), instructions: summaryInstructions }),
  z.strictObject({ ...meta, ...session, action: z.literal("cancelSessionTreeOperation") }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("previewSessionImport") }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("commitSessionImport"), previewId: z.uuid() }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("listFiles"), directory: directoryPath,
    search: z.strictObject({ mode: z.enum(["name", "content"]), value: z.string().trim().min(1).max(256) }).optional() }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("openFile"), path: filePath }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("revealFile"), path: filePath }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("saveFile"), path: filePath,
    digest: fileDigest.nullable(), text: z.string().max(editPreviewBytes) }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("undoWorkspaceFile"), changeId: z.uuid() }),
  z.strictObject({ ...meta, ...session, action: z.literal("inspectWorkspaceContext") }),
  z.strictObject({ ...meta, ...session, action: z.literal("setInstructionDisclosure"), enabled: z.boolean() }),
  z.strictObject({ ...meta, ...session, action: z.literal("allowInstructionRoot"), source: instructionRootKind }),
  z.strictObject({ ...meta, action: z.literal("inspectPiSettings"), workspaceId: z.uuid().optional() }),
  z.strictObject({ ...meta, action: z.literal("writePiSettings"), workspaceId: z.uuid().optional(), scope: configScope,
    revision: fileDigest.nullable(), text: z.string().max(editPreviewBytes) }),
  z.strictObject({ ...meta, action: z.literal("reloadPiSettings"), workspaceId: z.uuid().optional() }),
  z.strictObject({ ...meta, action: z.literal("revealPiSettings"), workspaceId: z.uuid().optional(), scope: configScope }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("inspectPermissions"), filter: permissionAuditFilter.optional() }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("changePermission"), permission: workspacePermission,
    allow: z.boolean(), remember: z.boolean(), includeDescendants: z.boolean() }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("clearPermissionRules"), permission: workspacePermission.optional() }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("exportPermissionAudit"), filter: permissionAuditFilter.optional() }),
  z.strictObject({ ...meta, action: z.literal("connectModel"), provider: localModelProvider.optional(), profile: localModelDraft }),
  z.strictObject({ ...meta, action: z.literal("removeModel"), provider: localModelProvider }),
  z.strictObject({ ...meta, ...session, action: z.literal("chooseModel"), model: modelChoice }),
  z.strictObject({ ...meta, ...session, action: z.literal("cycleModel") }),
  z.strictObject({ ...meta, ...session, action: z.literal("setThinking"), thinking: z.enum(thinkingLevels) }),
  z.strictObject({ ...meta, ...session, action: z.literal("saveModelDefault"), model: modelChoice }),
  z.strictObject({ ...meta, ...session, action: z.literal("saveModelThinking"), model: modelChoice, thinking: z.enum(thinkingLevels) }),
  z.strictObject({ ...meta, action: z.literal("saveModelScope"), patterns: z.array(modelName).max(128) }),
  z.strictObject({ ...meta, ...session, action: z.literal("reloadResources") }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("mcpServers"), operation: mcpAction }),
  z.strictObject({ ...meta, ...workspace, action: z.literal("resources"), operation: resourceAction }),
  z.strictObject({
    ...meta,
    ...session,
    action: z.literal("send"),
    text: z.string().trim().min(1).max(32_768),
    attachments: z.array(attachment).max(4).optional(),
  }),
  z.strictObject({ ...meta, ...session, action: z.literal("enqueue"), runId: z.uuid(),
    intent: z.enum(["steering", "followUp"]), text: z.string().trim().min(1).max(32_768) }),
  z.strictObject({ ...meta, ...session, action: z.literal("clearQueue"), runId: z.uuid() }),
  z.strictObject({ ...meta, ...session, action: z.literal("setQueueMode"), queue: z.enum(["steering", "followUp"]), mode: queueMode }),
  z.strictObject({ ...meta, ...session, action: z.literal("undoFileChange"), changeId: z.uuid() }),
  z.strictObject({ ...meta, ...session, action: z.literal("stop"), runId: z.uuid() }),
]);

export type DesktopRequest = z.infer<typeof desktopRequest>;
type WithoutMeta<T> = T extends { v: 1; requestId: string } ? Omit<T, "v" | "requestId"> : never;
export type DesktopAction = WithoutMeta<DesktopRequest>;

export const workspaceGrant = z.strictObject({
  id: z.uuid(),
  root: z.string().min(1),
  identity: directoryIdentity.optional(),
  discloseInstructions: z.boolean(),
  readFiles: z.boolean(),
  instructionRoots: instructionRoots.optional(),
});

export const engineRequest = z.discriminatedUnion("kind", [
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("bindWorkspace"), grant: workspaceGrant, settings: workbenchPreferences.optional() }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("unbindWorkspace"), ...workspace }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("preferences"), settings: workbenchPreferences }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("models"), profiles: localModelProfiles }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("probeModel"), profile: localModelProfile }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("validateModelScope"), patterns: z.array(modelName).max(128) }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("listWorkspaceSessions"),
    workspaces: z.array(z.strictObject({ id: z.uuid(), root: z.string().min(1), available: z.boolean() })).max(30) }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("command"), command: desktopRequest }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("importSession"), ...workspace,
    path: z.string().min(1).max(4096), sourceSha256: treeRevision }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("forkSessionAcrossFolders"), ...tree, target: workspaceGrant, settings: workbenchPreferences.optional() }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("stageSessionExport"), ...session, share: z.enum(["radius", "branch-html"]).optional(), format: sessionExportKind }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("checkSessionExport"), ...session, revision: treeRevision }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("suspendTerminalSession"), ...session }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("refreshSavedSessions"), ...workspace }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("reloadManagedResources"), ...workspace }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("lastAssistantText"), ...session }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("instructionAccess"), ...session,
    discloseInstructions: z.boolean(), instructionRoots }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("workspaceAccess"), ...workspace,
    readFiles: z.boolean(), discloseInstructions: z.boolean(), settings: workbenchPreferences }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("editDecision"), decision: editDecision }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("mcpControl"), ...workspace, operation: mcpControl }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("mcpDecision"), reviewId: z.uuid(), allow: z.boolean() }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("configureMcp"), setup: trustedMcpSetup }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("mcpStorageUnavailable"), ...workspace }),
  z.strictObject({ v: z.literal(1), id: z.uuid(), kind: z.literal("close") }),
]);

export type WorkspaceGrant = z.infer<typeof workspaceGrant>;
export type EngineRequest = z.infer<typeof engineRequest>;

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  thinking?: string;
}

export interface DesktopState {
  revision: number;
  modelConfigured: boolean;
  modelProfiles: LocalModelProfile[];
  activeModel: SessionModel | null;
  modelNotice: string | null;
  modelDiagnostics: string[];
  workspace: WorkspaceGrant | null;
  savedSessions: SavedSession[];
  session: { id: string; generation: number; messages: ChatMessage[]; fileEdits: boolean; temporary?: boolean } | null;
  streamingText: string;
  streamingThinking: string;
  queue: QueueState;
  returnedDraft: { id: string; text: string } | null;
  tools: ToolActivity[];
  activeTools: string[];
  changes: FileChange[];
  activity: "approval" | "retrying" | null;
  retryCount: number;
  status: "idle" | "running" | "stopping";
  runId: string | null;
  lastRun: "completed" | "cancelled" | "failed" | null;
  error: string | null;
  controlledShell: "disabled";
  resourceReload?: "pending" | "applied" | "failed";
  mcpFixtureOffered: boolean;
  mcpProfile: McpProfileStatus;
}

export function initialState(modelConfigured: boolean, mcpFixtureOffered = false): DesktopState {
  return {
    revision: 0,
    modelConfigured,
    modelProfiles: [],
    activeModel: null,
    modelNotice: null,
    modelDiagnostics: [],
    workspace: null,
    savedSessions: [],
    session: null,
    streamingText: "",
    streamingThinking: "",
    queue: emptyQueue,
    returnedDraft: null,
    tools: [],
    activeTools: [],
    changes: [],
    activity: null,
    retryCount: 0,
    status: "idle",
    runId: null,
    lastRun: null,
    error: null,
    controlledShell: "disabled",
    mcpFixtureOffered,
    mcpProfile: "disabled",
  };
}

export type CompatibilityProbe =
  | { mode: "compatibility"; status: "denied" }
  | { mode: "compatibility"; status: "completed"; piVersion: string };

export type DesktopReply =
  | { ok: true; state: DesktopState; compatibility?: CompatibilityProbe; library?: WorkspaceLibrary;
      importPreview?: PiImportPreview; workspaceSessions?: WorkspaceSession[];
      sessionTree?: SessionTree; sessionImport?: SessionImportPreview; files?: WorkspaceFileList; file?: WorkspaceFile;
      fileChange?: FileChange; workspaceContext?: WorkspaceContext; piSettings?: PiSettingsView; workspacePermissions?: WorkspacePermissionsView;
      auditExported?: boolean; appearance?: AppearanceProfile; piAppearance?: PiAppearanceReview; importedPiTheme?: string;
      automation?: AutomationView; sharing?: SharingResult; themeExported?: boolean; sessionExport?: SessionExportPreview; sessionExported?: true;
      sessionArtifact?: SessionExportArtifact; lastAssistantText?: string; shellDraftOpened?: true; resourcePanel?: ResourcePanel; mcpPanel?: McpPanel; mcpLive?: McpLive[] }
  | { ok: false; error: string };
export type EngineMessage =
  | { v: 1; kind: "hello" }
  | { v: 1; kind: "state"; state: DesktopState }
  | { v: 1; kind: "mcpReview"; review: McpReview }
  | { v: 1; kind: "cancelMcpReview"; id: string }
  | { v: 1; kind: "editApproval"; approval: EditApproval }
  | { v: 1; kind: "permissionAudit"; event: PermissionEvent }
  | { v: 1; kind: "reply"; id: string; reply: DesktopReply };

export interface DesktopBridge {
  invoke(action: DesktopAction): Promise<DesktopReply>;
  subscribe(listener: (state: DesktopState) => void): () => void;
  subscribeCompatibilityTerminal(listener: (terminal: CompatibilityTerminal) => void): () => void;
}
