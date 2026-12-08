import { readFileSync } from "node:fs";
import { colorToHex, type KeybindingDefinitions, type KeybindingsConfig, KeybindingsManager, parseColor } from "@earendil-works/pi-tui";
import type { PiAppearance, PiAppearanceReview } from "../contracts/appearance.js";
import type { ConfigRecord, ConfigValue } from "../contracts/pi-config.js";
import { inspectPiConfiguration } from "./settings-layers.js";

const sdk = import.meta.resolve("@earendil-works/pi-coding-agent");
const themeFolder = new URL("modes/interactive/theme/", sdk);
// These modules belong to the locked Pi distribution. Keep internal paths at the adapter boundary.
const { KEYBINDINGS, migrateKeybindingsConfig } = await import(new URL("core/keybindings.js", sdk).href) as {
  KEYBINDINGS: KeybindingDefinitions;
  migrateKeybindingsConfig(raw: ConfigRecord): { config: ConfigRecord };
};
const { getResolvedThemeColors } = await import(new URL("theme.js", themeFolder).href) as {
  getResolvedThemeColors(name: "system"): Record<string, string>;
};
const nativeDefaults = new KeybindingsManager(KEYBINDINGS).getResolvedBindings();
const asList = <T>(value: T | T[] | undefined): T[] => value === undefined ? [] : Array.isArray(value) ? value : [value];

function validationErrors(name: "theme" | "keybindings", text: string) {
  const { raw, diagnostics } = inspectPiConfiguration(name, text);
  return { raw, errors: diagnostics.map(({ path, message }) => [path, message].filter(Boolean).join(" ")) };
}

export function inspectPiTheme(text: string, custom: boolean) {
  const { raw, errors } = validationErrors("theme", text);
  const colors: PiAppearanceReview["colors"] = [];
  if (!raw || errors.length) return { raw, colors, errors };
  const isControl = (character: string) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127;
  if (custom && (typeof raw.name !== "string" || raw.name !== raw.name.trim() || !raw.name || raw.name.length > 80 ||
    raw.name.startsWith("-") || Array.from(raw.name).some(isControl) ||
    ["system", "dark", "light", "__proto__", "constructor", "prototype"].includes(raw.name.toLowerCase()))) {
    errors.push("Choose a distinct theme name without leading spaces, dashes or control characters.");
  }
  const vars = (raw.vars ?? {}) as ConfigRecord;
  const values = { ...(raw.colors as ConfigRecord), ...Object.fromEntries(
    Object.entries((raw.export ?? {}) as ConfigRecord).map(([key, value]) => [`export.${key}`, value])),
  };
  const resolved = new Map<string, string | null>();
  function hex(value: ConfigValue) {
    const references = new Set<string>();
    while (typeof value === "string" && value && !value.startsWith("#") && !/^ok(lch|hsl)\(/i.test(value)) {
      const cached = resolved.get(value);
      if (cached !== undefined) return cached;
      if (references.has(value)) throw new Error(`Circular color variable: ${value}`);
      if (!Object.hasOwn(vars, value)) throw new Error(`Unknown color variable: ${value}`);
      references.add(value);
      value = vars[value];
    }
    const color = value === "" ? null : colorToHex(parseColor(value as string | number));
    for (const key of references) resolved.set(key, color);
    return color;
  }
  for (const [token, value] of [...Object.entries(values), ...Object.entries(vars).map(([key, entry]) => [`vars.${key}`, entry] as const)]) {
    try {
      const preview = hex(value);
      if (Object.hasOwn(values, token)) colors.push({ token, value: value as string | number, hex: preview });
    } catch (error) {
      if (errors.length < 20) errors.push(`${token}: ${error instanceof Error ? error.message : "Invalid color"}`);
      else break;
    }
  }
  return { raw, colors, errors };
}

function canonicalKey(key: string) {
  const modifiers = key.match(/^(?:(?:ctrl|alt|shift|super)\+)*/)?.[0] ?? "";
  const base = key.slice(modifiers.length);
  const aliases: Record<string, string> = { esc: "escape", return: "enter" };
  return [...modifiers.split("+").filter(Boolean).sort(), aliases[base] ?? base].join("+");
}

function inspectPiBindings(text: string) {
  const { raw, errors } = validationErrors("keybindings", text);
  if (raw && Object.keys(raw).some((id) => Object.hasOwn(Object.prototype, id))) errors.push("Reserved keybinding action.");
  const migrated = raw && !errors.length ? migrateKeybindingsConfig(raw).config : undefined;
  const bindings = migrated ? Object.fromEntries(Object.entries(migrated).filter(([key]) => key !== "$schema")) as KeybindingsConfig : {};
  const actions = [...new Set([...Object.keys(KEYBINDINGS), ...Object.keys(bindings)])].map((id) => ({
    id, description: Object.hasOwn(KEYBINDINGS, id) ? KEYBINDINGS[id].description ?? "" : "",
    defaults: asList(nativeDefaults[id]), keys: bindings[id] === undefined ? null : asList(bindings[id]),
  }));
  const claimed = new Map<string, { actions: Set<string>; override: boolean }>();
  for (const action of actions) {
    for (const key of action.keys ?? action.defaults) {
      const canonical = canonicalKey(key);
      const entry = claimed.get(canonical) ?? { actions: new Set<string>(), override: false };
      entry.actions.add(action.id);
      entry.override ||= action.keys !== null;
      claimed.set(canonical, entry);
    }
  }
  const conflicts = [...claimed].filter(([, value]) => value.override && value.actions.size > 1)
    .map(([key, value]) => ({ key, actions: [...value.actions] }));
  return { actions, conflicts, errors, migrated };
}

export function reviewPiAppearance(settings: PiAppearance): PiAppearanceReview {
  const { theme, customTheme, keybindings } = settings;
  const custom = customTheme ? inspectPiTheme(customTheme, true) : undefined;
  const themeJson = theme === "custom" ? customTheme
    : theme === "system" ? "" : readFileSync(new URL(`${theme}.json`, themeFolder), "utf8");
  const colors = theme === "system"
    ? Object.entries(getResolvedThemeColors("system")).map(([token, hex]) => ({ token, hex, value: hex }))
    : theme === "custom" ? custom?.colors ?? [] : inspectPiTheme(themeJson, false).colors;
  const keys = inspectPiBindings(keybindings);
  return { themeJson, colors, themeErrors: custom?.errors ?? (theme === "custom" ? ["Choose or define a custom theme."] : []),
    keyErrors: keys.errors, actions: keys.actions, conflicts: keys.conflicts };
}

export function normalizePiAppearance(settings: PiAppearance): PiAppearance {
  const review = reviewPiAppearance(settings);
  const problem = [...review.themeErrors, ...review.keyErrors][0];
  if (problem) throw new Error(problem);
  const migrated = inspectPiBindings(settings.keybindings).migrated;
  return { ...settings, keybindings: `${JSON.stringify(migrated, null, 2)}\n` };
}

export function compatibilityKeybindings(text: string) {
  const { actions, migrated } = inspectPiBindings(text);
  const used = new Set(actions.flatMap((action) => (action.keys ?? action.defaults).map(canonicalKey)));
  // Give the desktop toolbar an unambiguous native cancel key without overriding the user's keys.
  for (const [key, sequence] of [["f12", "\x1b[24;8~"], ["f11", "\x1b[23;8~"], ["f10", "\x1b[21;8~"]]) {
    const binding = `ctrl+alt+shift+${key}`;
    if (used.has(canonicalKey(binding))) continue;
    const action = actions.find(({ id }) => id === "app.interrupt");
    return { keybindings: { ...migrated, "app.interrupt": [...(action?.keys ?? action?.defaults ?? []), binding] }, interrupt: sequence };
  }
  throw new Error("The Pi keybindings leave no available key for the desktop terminal interrupt.");
}
