import { z } from "zod";

export const guiActions = ["palette", "send", "focusComposer"] as const;
export type GuiAction = typeof guiActions[number];
const chord = /^(?:(?:Mod\+)?(?:Ctrl\+)?(?:Alt\+)?(?:Shift\+)?)(?:[A-Z0-9]|Enter|F(?:[1-9]|1[0-2]))$/;
const keys = z.array(z.string().regex(chord)).max(6);
export const uiAppearance = z.strictObject({
  locale: z.enum(["system", "zh-CN", "en"]),
  theme: z.enum(["system", "light", "dark"]),
  fontScale: z.number().min(0.85).max(1.5),
  reduceMotion: z.boolean(),
  bindings: z.strictObject({ palette: keys, send: keys, focusComposer: keys }),
});
export type UiAppearance = z.infer<typeof uiAppearance>;
export const defaultUiAppearance: UiAppearance = {
  locale: "system", theme: "system", fontScale: 1, reduceMotion: false,
  bindings: { palette: ["Mod+K"], send: ["Enter", "Mod+Enter"], focusComposer: ["Mod+Shift+L"] },
};

export const piAppearance = z.strictObject({
  theme: z.enum(["system", "light", "dark", "custom"]),
  customTheme: z.string().max(128 * 1024),
  keybindings: z.string().max(128 * 1024),
});
export type PiAppearance = z.infer<typeof piAppearance>;
export const appearanceSettings = z.strictObject({ ui: uiAppearance, pi: piAppearance });
export type AppearanceSettings = z.infer<typeof appearanceSettings>;
export const defaultAppearance: AppearanceSettings = {
  ui: defaultUiAppearance, pi: { theme: "system", customTheme: "", keybindings: "{}\n" },
};

export interface AppearanceProfile {
  revision: number;
  settings: AppearanceSettings;
}

export function guiConflicts(bindings: UiAppearance["bindings"]) {
  const seen = new Set<string>();
  return guiActions.flatMap((action) => bindings[action].flatMap((key) => {
    const duplicate = seen.has(key);
    seen.add(key);
    const reserved = /^(?:Mod\+(?:Q|W|M|H|N|O|P|R|S|A|C|V|X|Z|F)|Mod\+Shift\+Z|Alt\+F4|F5|F10|F11|F12)$/.test(key);
    const typing = !/^(?:Mod\+|Ctrl\+|Alt\+|(?:Shift\+)?F\d)/.test(key) && !(action === "send" && key === "Enter");
    return duplicate || reserved || typing || key.startsWith("Mod+Ctrl+") ? [key] : [];
  }));
}

export interface PiAppearanceReview {
  themeJson: string;
  colors: { token: string; value: string | number; hex: string | null }[];
  themeErrors: string[];
  keyErrors: string[];
  actions: { id: string; description: string; defaults: string[]; keys: string[] | null }[];
  conflicts: { key: string; actions: string[] }[];
}
