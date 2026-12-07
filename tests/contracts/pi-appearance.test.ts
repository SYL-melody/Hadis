import assert from "node:assert/strict";
import test from "node:test";
import { defaultAppearance, guiConflicts } from "../../packages/contracts/appearance.js";
import { inspectPiTheme, normalizePiAppearance, reviewPiAppearance } from "../../packages/pi-adapter/appearance.js";

test("P12 resolves Pi color variables, previews OKHSL and rejects bad references", () => {
  const raw = reviewPiAppearance({ ...defaultAppearance.pi, theme: "dark" }).themeJson;
  const theme = JSON.parse(raw);
  theme.name = "Fixture Theme";
  theme.colors.accent = "fixtureAccent";
  theme.vars.fixtureAccent = "okhsl(230 54% 67%)";
  const inspected = inspectPiTheme(JSON.stringify(theme), true);
  assert.deepEqual(inspected.errors, []);
  assert.match(inspected.colors.find(({ token }) => token === "accent")?.hex ?? "", /^#[a-f0-9]{6}$/i);
  theme.vars.fixtureAccent = "loop";
  theme.vars.loop = "fixtureAccent";
  assert.match(inspectPiTheme(JSON.stringify(theme), true).errors.join(), /Circular/);
  delete theme.vars.fixtureAccent;
  assert.match(inspectPiTheme(JSON.stringify(theme), true).errors.join(), /Unknown/);
});

test("P12 preserves Pi alternate keys, disabled actions and extension bindings independently of GUI keys", () => {
  const pi = { ...defaultAppearance.pi, keybindings: JSON.stringify({
    submit: ["enter", "ctrl+shift+f6"], "app.message.followUp": "shift+ctrl+f6",
    "extension.custom": [], "tui.editor.undo": [],
  }) };
  const review = reviewPiAppearance(pi);
  assert.deepEqual(review.keyErrors, []);
  assert.ok(review.actions.length > 60);
  assert.ok(review.conflicts.some(({ actions }) => actions.includes("tui.input.submit") && actions.includes("app.message.followUp")));
  const native = JSON.parse(normalizePiAppearance(pi).keybindings);
  assert.equal(native.submit, undefined);
  assert.deepEqual(native["tui.input.submit"], ["enter", "ctrl+shift+f6"]);
  assert.deepEqual(native["tui.editor.undo"], []);
  assert.deepEqual(native["extension.custom"], []);
  assert.deepEqual(guiConflicts(defaultAppearance.ui.bindings), []);
  assert.deepEqual(guiConflicts({ ...defaultAppearance.ui.bindings, focusComposer: ["Mod+K", "Mod+Q"] }), ["Mod+K", "Mod+Q"]);
  assert.throws(() => normalizePiAppearance({ ...pi, keybindings: '{"app.exit":"ctrl+ctrl+d"}' }), /pattern|must match/);
});
