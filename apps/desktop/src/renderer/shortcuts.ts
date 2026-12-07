const mac = navigator.platform.startsWith("Mac");
const piSpecial: Record<string, string> = {
  Escape: "escape", Enter: "enter", Tab: "tab", " ": "space", Backspace: "backspace", Delete: "delete", Insert: "insert",
  Clear: "clear", Home: "home", End: "end", PageUp: "pageUp", PageDown: "pageDown",
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
};

export function guiChord(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229 || event.getModifierState("AltGraph") || (!mac && event.metaKey)) return;
  const letter = /^[a-z0-9]$/i.test(event.key) ? event.key.toUpperCase() : event.key;
  if (!/^(?:[A-Z0-9]|Enter|F(?:[1-9]|1[0-2]))$/.test(letter)) return;
  return [(mac ? event.metaKey : event.ctrlKey) ? "Mod" : "", mac && event.ctrlKey ? "Ctrl" : "",
    event.altKey ? "Alt" : "", event.shiftKey ? "Shift" : "", letter].filter(Boolean).join("+");
}

export function piChord(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229 || event.getModifierState("AltGraph")) return;
  const key = piSpecial[event.key] ?? event.key.toLowerCase();
  if (!/^(?:[!-~]|f(?:[1-9]|1[0-2]))$/.test(key) && !Object.hasOwn(piSpecial, event.key)) return;
  return [event.ctrlKey ? "ctrl" : "", event.shiftKey ? "shift" : "", event.altKey ? "alt" : "",
    event.metaKey ? "super" : "", key].filter(Boolean).join("+");
}

export function displayGuiChord(key: string) {
  return key.replace("Mod+", mac ? "⌘+" : "Ctrl+");
}
