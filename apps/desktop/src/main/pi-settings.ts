import { createHash } from "node:crypto";
import { lstat, mkdir, realpath } from "node:fs/promises";
import { dirname, relative } from "node:path";
import type { ConfigRecord, ConfigScope, PiSettingsLayer } from "../../../../packages/contracts/pi-config.js";
import { editPreviewBytes } from "../../../../packages/contracts/workspace-files.js";
import { inspectPiConfiguration, preservePiSettingsCredentials, redactPiSettings } from "../../../../packages/pi-adapter/settings-layers.js";
import { type FileEditAccess, prepareWorkspaceEdit } from "../../../../packages/policy/workspace-edit.js";
import { readAuthorizedFile, workspacePath } from "../../../../packages/policy/workspace-read.js";

const readLimit = 128 * 1024;
const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const filename = (scope: ConfigScope) => scope === "user" ? "settings.json" : ".pi/settings.json";

function missing(cause: unknown) {
  return cause instanceof Error && "code" in cause && cause.code === "ENOENT";
}

export async function readPiSettingsLayer(scope: ConfigScope, root: string, approved = true) {
  const path = workspacePath(root, filename(scope));
  let bytes: Buffer | undefined;
  const layer: PiSettingsLayer = { scope, path, revision: null, status: approved ? "missing" : "unavailable", editable: approved,
    view: "{}\n", migrated: false, diagnostics: [] };
  if (!approved) return { layer, bytes, config: undefined };
  try {
    if (await realpath(path) !== path || !(await lstat(path)).isFile()) throw new Error("Use a regular settings file within the approved directory.");
    bytes = await readAuthorizedFile(root, path, readLimit);
  } catch (error) {
    if (!missing(error)) return { layer: { ...layer, status: "unavailable" as const, editable: false,
      diagnostics: [{ path: "", kind: "invalid" as const, message: "Read the settings from a regular file in the approved directory." }] }, bytes, config: undefined };
    return { layer, bytes, config: undefined };
  }
  const result = inspectPiConfiguration("settings", bytes.toString("utf8"));
  const invalid = result.diagnostics.some(({ kind }) => kind === "invalid");
  return { layer: { ...layer, revision: digest(bytes), status: invalid ? "invalid" as const : "approved" as const,
    editable: bytes.length <= editPreviewBytes, migrated: result.migrated, diagnostics: result.diagnostics,
    view: `${JSON.stringify(redactPiSettings(result.normalized ?? {}), null, 2)}\n` },
    bytes, original: result.raw, config: invalid ? undefined : result.normalized };
}

export async function reviewPiSettings(scope: ConfigScope, root: string, revision: string | null, text: string) {
  const baseline = await readPiSettingsLayer(scope, root);
  if (revision !== baseline.layer.revision) throw new Error("Settings changed on disk. Load the new version before applying this draft.");
  if (!baseline.layer.editable) throw new Error("The settings file exceeds the controlled approval size limit.");
  const proposed = inspectPiConfiguration("settings", text);
  const invalid = proposed.diagnostics.find(({ kind }) => kind === "invalid");
  if (!proposed.normalized || invalid) throw new Error(`${invalid?.path || "/"} · ${invalid?.message ?? "Invalid configuration"}`);
  const next = preservePiSettingsCredentials(proposed.normalized, baseline.original ?? {});
  const output = `${JSON.stringify(next, null, 2)}\n`;
  if (Buffer.byteLength(output) > editPreviewBytes) throw new Error("The settings draft exceeds the controlled approval size limit.");
  let consumed = false;
  const stagingPath = dirname(baseline.layer.path);
  const parentMissing = await lstat(stagingPath).then(() => false, (error) => {
    if (!missing(error)) throw error;
    return true;
  });
  const target = filename(scope);
  const plan = parentMissing ? undefined : prepareWorkspaceEdit(root, target, "file.write");
  verifyRevision(plan, revision);
  const redacted = (record?: ConfigRecord) => record ? `${JSON.stringify(redactPiSettings(record), null, 2)}\n` : undefined;
  return {
    baseline: baseline.layer,
    before: redacted(baseline.original),
    after: redacted(next) ?? "{}\n",
    async apply(approval: FileEditAccess, requestId: string, preserveOriginal: (source: Buffer, revision: string) => Promise<void>) {
      if (consumed) throw new Error("This settings review has already been used.");
      consumed = true;
      approval.assertCurrent();
      const beforeSha256 = digest(baseline.bytes ?? Buffer.alloc(0));
      const afterSha256 = digest(Buffer.from(output));
      const path = relative(root, baseline.layer.path);
      await approval.approve({ path, before: baseline.bytes?.toString("utf8") ?? "", after: output,
        beforeSha256, afterSha256, sourceId: requestId, operation: "file.write", ...(!baseline.bytes ? { creates: true } : {}) }, approval.signal);
      approval.assertCurrent();
      // Creating a project's .pi directory is part of the same approved effect as creating its settings file.
      if (parentMissing) {
        await mkdir(stagingPath, { mode: 0o700 });
        approval.assertCurrent();
      }
      const prepared = plan ?? prepareWorkspaceEdit(root, target, "file.write");
      verifyRevision(prepared, revision);
      await prepared.commit(output, requestId, { ...approval, async approve(proposal) {
        if (proposal.path !== path || proposal.beforeSha256 !== beforeSha256 || proposal.afterSha256 !== afterSha256) {
          throw new Error("The settings effect changed after approval.");
        }
        if (baseline.bytes && baseline.layer.revision && (baseline.layer.migrated || baseline.layer.status === "invalid")) {
          await preserveOriginal(baseline.bytes, baseline.layer.revision);
        }
      } }, approval.signal);
    },
  };
}

function verifyRevision(plan: ReturnType<typeof prepareWorkspaceEdit> | undefined, expected: string | null) {
  const current = plan?.exists ? digest(plan.original()) : null;
  if (current !== expected) throw new Error("The settings file changed while preparing the write.");
}
