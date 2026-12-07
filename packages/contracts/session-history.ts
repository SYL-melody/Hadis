export interface SavedSession {
  id: string;
  path: string;
  label: string;
  named: boolean;
  updatedAt: number;
  model: string | null;
}

export interface WorkspaceSession extends SavedSession {
  workspaceId: string;
  workspaceRoot: string;
  available: boolean;
}
