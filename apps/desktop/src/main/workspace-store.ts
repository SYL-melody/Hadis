import { randomUUID } from "node:crypto";
import { lstat, realpath, stat } from "node:fs/promises";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { type LocalModelProfile, localModelProfiles } from "../../../../packages/contracts/local-model.js";
import { type RecentWorkspace, type WorkbenchPreferences, workbenchPreferences } from "../../../../packages/contracts/workspace.js";
import { instructionFilenames } from "../../../../packages/contracts/workspace-files.js";
import { isWithin } from "../../../../packages/policy/workspace-read.js";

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
      CREATE TABLE IF NOT EXISTS workbench_models (
        singleton INTEGER PRIMARY KEY CHECK (singleton = 1), payload TEXT NOT NULL
      );
      INSERT OR IGNORE INTO workbench_models VALUES (1, '[]');
    `);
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
