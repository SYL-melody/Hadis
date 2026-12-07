import { randomUUID } from "node:crypto";
import { lstat, realpath, stat } from "node:fs/promises";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { type AppearanceProfile, type AppearanceSettings, appearanceSettings, defaultAppearance } from "../../../../packages/contracts/appearance.js";
import { type LocalModelProfile, localModelProfiles } from "../../../../packages/contracts/local-model.js";
import type { PermissionAuditFilter, PermissionAuditRecord, PermissionEvent, WorkspacePermission } from "../../../../packages/contracts/permissions.js";
import { type RecentWorkspace, type WorkbenchPreferences, workbenchPreferences } from "../../../../packages/contracts/workspace.js";
import { instructionFilenames } from "../../../../packages/contracts/workspace-files.js";
import { isWithin } from "../../../../packages/policy/workspace-read.js";
import type { StoredPermissionRule } from "../../../../packages/policy/workspace-permissions.js";

export async function workspaceDirectory(path: string) {
  const root = await realpath(path);
  const info = await stat(root, { bigint: true });
  if (!info.isDirectory()) throw new Error("Choose a directory for the workspace.");
  return { root, identity: `${info.dev}:${info.ino}` };
}

const resources = [...instructionFilenames, ".pi/SYSTEM.md", ".pi/APPEND_SYSTEM.md", ".pi/settings.json", ".pi/mcp.json",
  ".pi/extensions", ".pi/prompts", ".pi/skills", ".pi/themes"];

export async function inspectWorkspace(root: string): Promise<string[]> {
  const found = await Promise.all(resources.map(async (path) => {
    try {
      const target = await realpath(join(root, path));
      return isWithin(root, target) ? path : undefined;
    } catch {
      return undefined;
    }
  }));
  return found.filter((path) => path !== undefined);
}

type StoredWorkspace = RecentWorkspace & { identity: string };

export class WorkspaceStore {
  private constructor(private readonly db: DatabaseSync) {
    db.exec(`
      PRAGMA busy_timeout = 2000;
      CREATE TABLE IF NOT EXISTS workspaces (
        id TEXT PRIMARY KEY, root TEXT UNIQUE NOT NULL, identity TEXT NOT NULL, touched INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS workbench_preferences (
        singleton INTEGER PRIMARY KEY CHECK (singleton = 1), payload TEXT NOT NULL
      );
      INSERT OR IGNORE INTO workbench_preferences VALUES (1, '{}');
      CREATE TABLE IF NOT EXISTS workbench_appearance (
        singleton INTEGER PRIMARY KEY CHECK (singleton = 1), payload TEXT NOT NULL, revision INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS workbench_models (
        singleton INTEGER PRIMARY KEY CHECK (singleton = 1), payload TEXT NOT NULL
      );
      INSERT OR IGNORE INTO workbench_models VALUES (1, '[]');
      CREATE TABLE IF NOT EXISTS permission_rules (
        id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, root TEXT NOT NULL, identity TEXT NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('read', 'instructions')),
        allow INTEGER NOT NULL CHECK (allow IN (0, 1)), descendants INTEGER NOT NULL CHECK (descendants IN (0, 1)),
        UNIQUE (workspace_id, kind)
      );
      CREATE TABLE IF NOT EXISTS permission_audit (
        id INTEGER PRIMARY KEY, ts INTEGER NOT NULL, workspace_id TEXT NOT NULL, session_id TEXT, action TEXT NOT NULL, result TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS permission_audit_workspace ON permission_audit (workspace_id, ts DESC, id DESC);
    `);
    db.prepare("INSERT OR IGNORE INTO workbench_appearance VALUES (1, ?, 0)").run(JSON.stringify(defaultAppearance));
  }

  static async open(dataDir: string) {
    const path = join(dataDir, "workbench.sqlite");
    const info = await lstat(path).catch((error: unknown) => {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
      throw error;
    });
    if (info && !info.isFile()) throw new Error("The workbench index must be a private regular file.");
    const db = new DatabaseSync(path, { enableDoubleQuotedStringLiterals: false });
    try {
      return new WorkspaceStore(db);
    } catch (error) {
      db.close();
      throw error;
    }
  }

  list(): RecentWorkspace[] {
    return this.db.prepare("SELECT id, root FROM workspaces ORDER BY touched DESC, root LIMIT 30").all() as unknown as RecentWorkspace[];
  }

  require(id: string): StoredWorkspace {
    const row = this.db.prepare("SELECT id, root, identity FROM workspaces WHERE id = ?").get(id);
    if (!row) throw new Error("The recent workspace is no longer in the index.");
    return row as unknown as StoredWorkspace;
  }

  identify(root: string, relocateId?: string): string {
    const existing = this.db.prepare("SELECT id FROM workspaces WHERE root = ?").get(root)?.id;
    if (!relocateId) return typeof existing === "string" ? existing : randomUUID();
    this.require(relocateId);
    if (existing && existing !== relocateId) throw new Error("This folder is already in recent workspaces.");
    return relocateId;
  }

  remember(workspace: StoredWorkspace) {
    this.db.prepare(`INSERT INTO workspaces (id, root, identity, touched) VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET root = excluded.root, identity = excluded.identity, touched = excluded.touched`)
      .run(workspace.id, workspace.root, workspace.identity, Date.now());
  }

  remove(id: string) {
    this.db.prepare("DELETE FROM workspaces WHERE id = ?").run(id);
    this.clearPermissionRules(id);
  }

  permissionRules(): StoredPermissionRule[] {
    const rows = this.db.prepare(`SELECT r.id, r.workspace_id AS workspaceId, r.root, r.identity, r.kind, r.allow,
      r.descendants AS includeDescendants FROM permission_rules r JOIN workspaces w
      ON w.id = r.workspace_id AND w.root = r.root AND w.identity = r.identity`).all() as unknown as (Omit<StoredPermissionRule, "allow" | "includeDescendants"> & {
      allow: number; includeDescendants: number;
    })[];
    return rows.map((rule) => ({ ...rule, allow: rule.allow === 1, includeDescendants: rule.includeDescendants === 1 }));
  }

  savePermissionRule(workspace: StoredWorkspace, kind: WorkspacePermission, allow: boolean, descendants: boolean) {
    this.db.prepare(`INSERT INTO permission_rules (id, workspace_id, root, identity, kind, allow, descendants) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(workspace_id, kind) DO UPDATE SET id = excluded.id, root = excluded.root, identity = excluded.identity,
      allow = excluded.allow, descendants = excluded.descendants`).run(randomUUID(), workspace.id, workspace.root, workspace.identity,
    kind, Number(allow), Number(descendants));
  }

  clearPermissionRules(workspaceId: string, kind?: WorkspacePermission) {
    if (kind) this.db.prepare("DELETE FROM permission_rules WHERE workspace_id = ? AND kind = ?").run(workspaceId, kind);
    else this.db.prepare("DELETE FROM permission_rules WHERE workspace_id = ?").run(workspaceId);
  }

  auditPermission(record: PermissionEvent) {
    const { at, workspaceId, sessionId, action, result } = record;
    this.db.prepare("INSERT INTO permission_audit (ts, workspace_id, session_id, action, result) VALUES (?, ?, ?, ?, ?)")
      .run(at, workspaceId, sessionId, action, result);
  }

  permissionAudit(workspaceId: string, filter: PermissionAuditFilter = {}, limit = 200): PermissionAuditRecord[] {
    const { sessionId = null, result = null, since = 0 } = filter;
    return this.db.prepare(`SELECT id, ts AS at, workspace_id AS workspaceId, session_id AS sessionId, action, result FROM permission_audit
      WHERE workspace_id = ? AND ts >= ? AND (? IS NULL OR session_id = ?) AND (? IS NULL OR result = ?)
      ORDER BY ts DESC, id DESC LIMIT ?`).all(workspaceId, since, sessionId, sessionId, result, result, limit) as unknown as PermissionAuditRecord[];
  }

  preferences(): { revision: string; settings: WorkbenchPreferences } {
    const { payload } = this.db.prepare("SELECT payload FROM workbench_preferences WHERE singleton = 1").get() as { payload: string };
    return { revision: payload, settings: workbenchPreferences.parse(JSON.parse(payload)) };
  }

  savePreferences(revision: string, next: WorkbenchPreferences) {
    const payload = JSON.stringify(workbenchPreferences.parse(next));
    const result = this.db.prepare("UPDATE workbench_preferences SET payload = ? WHERE singleton = 1 AND payload = ?").run(payload, revision);
    if (result.changes !== 1) throw new Error("Settings changed since the preview. Preview the import again.");
  }

  appearance(): AppearanceProfile {
    const row = this.db.prepare("SELECT payload, revision FROM workbench_appearance WHERE singleton = 1").get() as { payload: string; revision: number };
    return { revision: row.revision, settings: appearanceSettings.parse(JSON.parse(row.payload)) };
  }

  saveAppearance(revision: number, next: AppearanceSettings) {
    const payload = JSON.stringify(appearanceSettings.parse(next));
    const result = this.db.prepare("UPDATE workbench_appearance SET payload = ?, revision = revision + 1 WHERE singleton = 1 AND revision = ?")
      .run(payload, revision);
    if (result.changes !== 1) throw new Error("Appearance changed since this settings pane opened.");
  }

  models() {
    const { payload } = this.db.prepare("SELECT payload FROM workbench_models WHERE singleton = 1").get() as { payload: string };
    return { revision: payload, profiles: localModelProfiles.parse(JSON.parse(payload)) };
  }

  saveModels(revision: string, next: LocalModelProfile[]) {
    const payload = JSON.stringify(localModelProfiles.parse(next));
    const result = this.db.prepare("UPDATE workbench_models SET payload = ? WHERE singleton = 1 AND payload = ?").run(payload, revision);
    if (result.changes !== 1) throw new Error("Model profiles changed during validation. Test the new revision before saving.");
  }

  close() { this.db.close(); }
}
