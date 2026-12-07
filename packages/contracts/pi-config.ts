import { z } from "zod";

export const piConfigNames = ["settings", "models", "mcp", "theme", "keybindings"] as const;
export const piConfigName = z.enum(piConfigNames);
export const configScope = z.enum(["user", "project"]);
export type PiConfigName = z.infer<typeof piConfigName>;
export type ConfigScope = z.infer<typeof configScope>;
export type ConfigValue = null | boolean | number | string | ConfigValue[] | ConfigRecord;
export interface ConfigRecord { [key: string]: ConfigValue }

export interface ConfigDiagnostic {
  path: string;
  kind: "invalid" | "unknown";
  message: string;
}

export interface PiSettingsLayer {
  scope: ConfigScope;
  path: string;
  revision: string | null;
  status: "missing" | "approved" | "invalid" | "unavailable";
  editable: boolean;
  view: string;
  migrated: boolean;
  diagnostics: ConfigDiagnostic[];
}

export interface PiSettingsView {
  user: PiSettingsLayer;
  project?: PiSettingsLayer;
  effective: ConfigRecord;
  tools: { configured: string[] | null; active: string[]; hardDisabled: boolean };
  pendingReload: boolean;
}
