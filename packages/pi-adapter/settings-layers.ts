import { Ajv2020 } from "ajv/dist/2020.js";
import { SettingsManager } from "@earendil-works/pi-coding-agent";
import { z } from "zod";
import keybindings from "../config/schemas/keybindings.schema.json" with { type: "json" };
import mcp from "../config/schemas/mcp.schema.json" with { type: "json" };
import models from "../config/schemas/models.schema.json" with { type: "json" };
import settings from "../config/schemas/settings.schema.json" with { type: "json" };
import theme from "../config/schemas/theme.schema.json" with { type: "json" };
import type { ConfigDiagnostic, ConfigRecord, ConfigValue, PiConfigName } from "../contracts/pi-config.js";
import { type WorkbenchPreferences, workbenchPreferences } from "../contracts/workspace.js";

const input = z.record(z.string(), z.json());
const schemas = { keybindings, mcp, models, settings, theme };
const ajv = new Ajv2020({ allErrors: true, strict: false, ownProperties: true });
const validators = new Map(Object.entries(schemas).map(([name, schema]) => [name, ajv.compile(schema)]));

function nativeSettings(user?: ConfigRecord, project?: ConfigRecord) {
  const parsed = { global: user && JSON.stringify(user), project: project && JSON.stringify(project) };
  return SettingsManager.fromStorage({ withLock(scope, read) { read(parsed[scope]); } }, { projectTrusted: true });
}

function parse(text: string): ConfigRecord {
  return input.parse(JSON.parse(text.replace(/^\uFEFF/, ""), (key, value) => {
    if (["__proto__", "constructor", "prototype"].includes(key)) throw new Error("Reserved object key");
    return value;
  }));
}

export function inspectPiConfiguration(name: PiConfigName, text: string) {
  let raw: ConfigRecord;
  try { raw = parse(text); }
  catch {
    return { raw: undefined, normalized: undefined, migrated: false,
      diagnostics: [{ path: "", kind: "invalid", message: "Expected a JSON object with valid configuration keys." }] satisfies ConfigDiagnostic[] };
  }
  const normalized = name === "settings" ? input.parse(nativeSettings(raw).getGlobalSettings()) : raw;
  const validate = validators.get(name);
  if (!validate) throw new Error("Unknown Pi configuration schema.");
  validate(normalized);
  const diagnostics: ConfigDiagnostic[] = (validate.errors ?? []).map((error) => ({
    path: error.instancePath,
    kind: error.keyword === "additionalProperties" ? "unknown" : "invalid",
    message: error.keyword === "additionalProperties" ? `Preserved field: ${String(error.params.additionalProperty)}`
      : error.message ?? "Invalid value for the Pi schema.",
  }));
  const host = normalized.hadis;
  if (name === "settings" && host && typeof host === "object" && !Array.isArray(host) &&
      host.disableAllTools !== undefined && typeof host.disableAllTools !== "boolean") {
    diagnostics.push({ path: "/hadis/disableAllTools", kind: "invalid", message: "Expected a boolean tool policy." });
  }
  return { raw, normalized, migrated: JSON.stringify(raw) !== JSON.stringify(normalized), diagnostics };
}

function hasToolShutdown(config?: ConfigRecord) {
  const policy = config?.hadis;
  return Boolean(policy && typeof policy === "object" && !Array.isArray(policy) && policy.disableAllTools === true);
}

export function resolvePiSettings(user?: ConfigRecord, project?: ConfigRecord, model?: { provider: string; id: string }) {
  const manager = nativeSettings(user, project);
  return { effective: input.parse(manager.getSettings()), configuredTools: manager.getDefaultTools() ?? null,
    hardDisabled: hasToolShutdown(user) || hasToolShutdown(project),
    compaction: manager.getCompactionSettings(model), retry: manager.getRetrySettings(),
    shell: { path: manager.getShellPath(), prefix: manager.getShellCommandPrefix() } };
}

export function controlledPiPreferences(baseline: WorkbenchPreferences, user?: ConfigRecord, project?: ConfigRecord): WorkbenchPreferences {
  const { effective, configuredTools, hardDisabled } = resolvePiSettings(user, project);
  const validated = Object.fromEntries(Object.entries(workbenchPreferences.shape).flatMap(([key, schema]) => {
    const check = schema.safeParse(effective[key]);
    return check.success && check.data !== undefined ? [[key, check.data]] : [];
  }));
  const cacheWarming = workbenchPreferences.shape.cacheWarming.safeParse(user?.cacheWarming);
  return workbenchPreferences.parse({ ...baseline, ...validated, configuredTools, disableAllTools: hardDisabled,
    cacheWarming: cacheWarming.data ?? "off" });
}

const masked = "\u2022\u2022\u2022\u2022\u2022\u2022";
const sensitive = /^(?:httpProxy|proxyPassword|(?:x-)?api[_-]?key|access[_-]?token|refresh[_-]?token|token|password|secret|authorization|cookie|credentials?)$/i;

function redactValue(value: ConfigValue): ConfigValue {
  if (Array.isArray(value)) return value.map(redactValue);
  if (value && typeof value === "object") return redactPiSettings(value);
  return value;
}

export function redactPiSettings(config: ConfigRecord): ConfigRecord {
  return Object.fromEntries(Object.entries(config).map(([name, value]) => [name, sensitive.test(name) ? masked : redactValue(value)]));
}

function hasProtectedValues(value: ConfigValue | undefined): boolean {
  if (Array.isArray(value)) return value.some(hasProtectedValues);
  return Boolean(value && typeof value === "object" && Object.entries(value).some(([key, child]) => sensitive.test(key) || hasProtectedValues(child)));
}

export function preservePiSettingsCredentials(config: ConfigRecord, baseline: ConfigRecord): ConfigRecord {
  const entries = Object.entries(config).map(([name, value]) => {
    const existing = baseline[name];
    if (sensitive.test(name)) {
      if (value !== masked || existing === undefined) throw new Error("Edit credentials from their provider or system settings.");
      return [name, existing] as const;
    }
    if (Array.isArray(value)) {
      if (hasProtectedValues(existing)) {
        if (existing === undefined || JSON.stringify(value) !== JSON.stringify(redactValue(existing))) {
          throw new Error("Edit credential-bearing lists from their provider or system settings.");
        }
        return [name, existing] as const;
      }
      if (hasProtectedValues(value)) throw new Error("Edit credentials from their provider or system settings.");
      return [name, value] as const;
    }
    if (value && typeof value === "object") {
      if (Array.isArray(existing) && hasProtectedValues(existing)) throw new Error("Edit credentials from their provider or system settings.");
      return [name, preservePiSettingsCredentials(value, existing && typeof existing === "object" && !Array.isArray(existing) ? existing : {})] as const;
    }
    if (hasProtectedValues(existing)) throw new Error("Edit credentials from their provider or system settings.");
    return [name, value] as const;
  });
  for (const [name, value] of Object.entries(baseline)) {
    if ((sensitive.test(name) || hasProtectedValues(value)) && !Object.hasOwn(config, name)) entries.push([name, value]);
  }
  return Object.fromEntries(entries);
}
