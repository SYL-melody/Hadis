import { createHash, randomUUID } from "node:crypto";
import { realpath } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { piConfigName } from "../../../../packages/contracts/pi-config.js";
import { type PiImportPreview, preferenceFields, type WorkbenchPreferences, workbenchPreferences } from "../../../../packages/contracts/workspace.js";
import { inspectPiConfiguration } from "../../../../packages/pi-adapter/settings-layers.js";
import { readAuthorizedFile, resolveAuthorizedFile } from "../../../../packages/policy/workspace-read.js";
import type { WorkspaceStore } from "./workspace-store.js";

const knownFiles = ["settings.json", "models.json", "auth.json", "mcp.json", "keybindings.json", "theme.json", "extensions", "skills", "prompts", "themes"];
type Field = keyof typeof preferenceFields;
const fields = Object.keys(preferenceFields) as Field[];
const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

export async function previewPiImport(selected: string, directory: boolean, store: WorkspaceStore) {
  const canonical = await realpath(selected);
  const sourceRoot = directory ? canonical : dirname(canonical);
  const names = directory ? knownFiles : [basename(canonical)];
  const view: PiImportPreview = { id: randomUUID(), files: [], fields: [], excluded: 0 };
  const baseline = store.preferences();
  let source: { path: string; digest: string; incoming: WorkbenchPreferences } | undefined;

  for (const name of names) {
    const path = join(sourceRoot, name);
    try {
      await resolveAuthorizedFile(sourceRoot, path);
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) view.files.push({ name, status: "invalid" });
      continue;
    }
    const key = piConfigName.safeParse(name.endsWith(".json") ? name.slice(0, -5) : "");
    if (!key.success) {
      view.files.push({ name, status: "manual" });
      continue;
    }
    try {
      const raw = await readAuthorizedFile(sourceRoot, path, 256 * 1024);
      const validation = inspectPiConfiguration(key.data, new TextDecoder("utf-8", { fatal: true }).decode(raw));
      if (!validation.normalized || validation.diagnostics.some(({ kind }) => kind === "invalid")) throw new Error("Invalid Pi configuration.");
      if (key.data !== "settings") { view.files.push({ name, status: "manual" }); continue; }
      const input = validation.normalized;
      const entries: [Field, unknown][] = [];
      for (const key of fields) {
        const value = input[key];
        if (value === undefined) continue;
        const parsed = preferenceFields[key].safeParse(value);
        if (parsed.success) entries.push([key, parsed.data]);
      }
      const incoming = workbenchPreferences.parse(Object.fromEntries(entries));
      source = { path, digest: sha(raw), incoming };
      view.excluded = Object.keys(input).length - entries.length;
      view.files.push({ name, status: "previewed" });
      view.fields = entries.map(([key, value]) => ({ key, incoming: JSON.stringify(value),
        existing: baseline.settings[key] === undefined ? null : JSON.stringify(baseline.settings[key]) }));
    } catch {
      view.files.push({ name, status: "invalid" });
    }
  }

  const expires = Date.now() + 300_000;
  return {
    view,
    async commit(selectedFields: Field[]) {
      if (!source || Date.now() >= expires) throw new Error("Preview the Pi settings again.");
      if (sha(await readAuthorizedFile(sourceRoot, source.path, 256 * 1024)) !== source.digest) {
        throw new Error("The Pi source changed since the preview. Preview it again.");
      }
      const next = { ...baseline.settings };
      for (const key of selectedFields) {
        if (!Object.hasOwn(source.incoming, key)) throw new Error("The field was outside the approved preview.");
        Object.assign(next, { [key]: source.incoming[key] });
      }
      store.savePreferences(baseline.revision, next);
    },
  };
}
