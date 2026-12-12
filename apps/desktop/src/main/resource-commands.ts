import { randomUUID } from "node:crypto";
import { mkdir, realpath, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative } from "node:path";
import { type BrowserWindow, dialog, shell } from "electron";
import type { DesktopReply, WorkspaceGrant } from "../../../../packages/contracts/desktop.js";
import type { PermissionEvent, PermissionResult } from "../../../../packages/contracts/permissions.js";
import type { PackageOrigin, PackagePreview, ResourceAction, ResourcePanel, ResourceScope } from "../../../../packages/contracts/resources.js";
import { commitResourceState, discoverResources, packageIdentity, packagePattern, packagesInScope, readResourceState, type ResourceCandidate,
  resourceOwner, type SavedPackage, snapshotRoot } from "../../../../packages/pi-adapter/resource-catalog.js";
import type { PiCliHost } from "../../../../packages/pi-adapter/cli-runtime.js";
import { prepareWorkspaceEdit } from "../../../../packages/policy/workspace-edit.js";
import { privateDirectory } from "../../../../packages/policy/private-files.js";
import { privateResourceName, resourceHash, resourceTree } from "../../../../packages/policy/resource-files.js";
import { openExtensionRpc } from "../../../../packages/runner/extension-rpc.js";
import { gitSource, type PackagePlan, packageRegistry, resolvePackage, stagePackage } from "../../../../packages/runner/package-sources.js";
import type { EngineClient } from "./engine-client.js";

type Audit = (workspace: string, action: PermissionEvent["action"], result: PermissionResult, session?: string) => void;

export function resourceCommands(options: {
  window: BrowserWindow;
  dataDir: string;
  engine: EngineClient;
  piHost: PiCliHost;
  modelEndpoint: string;
  chinese: () => boolean;
  signal: AbortSignal;
  currentFolder: (workspaceId: string) => Promise<WorkspaceGrant>;
  ask: (message: string, detail: string, signal?: AbortSignal) => Promise<boolean>;
  audit: Audit;
  applyTheme: (text: string) => DesktopReply;
  openTui: (workspace: WorkspaceGrant, path: string, beforeSpawn: () => Promise<void>) => Promise<void>;
}) {
  const { engine, dataDir } = options;
  const choose = (zh: string, en: string) => options.chinese() ? zh : en;
  const staging = privateDirectory(join(dataDir, "resource-staging"));
  let extension: { workspace: string; runtime: Awaited<ReturnType<typeof openExtensionRpc>> } | undefined;
  const tickets = new Map<string, { plan: PackagePlan; scope: ResourceScope; workspace: string; generation: number | undefined;
    expected: string; packageId?: string; pickedDirectory: boolean; expires: number }>();

  async function handle(workspaceId: string, operation: ResourceAction): Promise<DesktopReply> {
    const grant = await options.currentFolder(workspaceId);
    const owner = resourceOwner(grant);
    const generation = engine.state.session?.generation;
    const sessionId = engine.state.session?.id;
    const op = operation;
    const state = readResourceState(dataDir);
    const visiblePackages = packagesInScope(state, grant);
    const pkg = "packageId" in op ? visiblePackages.find(({ id }) => op.packageId === id) : undefined;
    if ("packageId" in op && !pkg) throw new Error("The package is outside the active workspace scope.");

    async function assertCurrent() {
      options.signal.throwIfAborted();
      const current = await options.currentFolder(workspaceId);
      if (owner !== resourceOwner(current) || grant.readFiles !== current.readFiles ||
          generation !== engine.state.session?.generation) throw new Error("The resource approval scope changed.");
    }

    async function panel(extra: Partial<ResourcePanel> = {}): Promise<DesktopReply> {
      const inventory = await discoverResources(dataDir, grant);
      await assertCurrent();
      return { ok: true, state: engine.state, resourcePanel: { items: inventory.items.map(({ view }) => view),
        packages: inventory.packages, extension: extension?.workspace === owner ? extension.runtime.view() : undefined, ...extra } };
    }

    async function review(action: PermissionEvent["action"], title: string, detail: string) {
      const signal = AbortSignal.any([options.signal, AbortSignal.timeout(90_000)]);
      const allowed = await options.ask(title, detail, signal);
      if (signal.aborted) {
        options.audit(workspaceId, action, "expired", sessionId);
        throw new Error("The resource approval expired.");
      }
      await assertCurrent();
      options.audit(workspaceId, action, allowed ? "allowed" : "denied", sessionId);
      return allowed;
    }

    function requireProject(scope: ResourceScope) {
      if (scope === "project" && !grant.readFiles) throw new Error("Authorize project reads before managing project resources.");
    }

    async function changed(message?: string) {
      await assertCurrent();
      commitResourceState(dataDir, state);
      const applied = await engine.send({ kind: "reloadManagedResources", workspaceId });
      if (!applied.ok) return applied;
      return panel({ message });
    }

    async function item(id: string, revision?: string) {
      const { items } = await discoverResources(dataDir, grant);
      await assertCurrent();
      const found = items.find((entry) => entry.view.id === id);
      if (!found || revision && found.view.revision !== revision) throw new Error("The resource changed. Refresh its preview.");
      return found;
    }

    function permissions(kind: ResourceCandidate["view"]["kind"]) {
      if (kind === "extensions") return [choose("独立 Pi 进程中的本机账户权限，可用文件、网络和子进程。", "Local account file, network and process access in a separate Pi compatibility process.")];
      if (kind === "themes") return [choose("读取已审查的配色数据。", "Read and apply the reviewed theme data.")];
      return [choose("文本可能发送给当前模型。工具权限仍由工作台审批。", "Text can be sent to the selected model. Workbench tool permissions still apply.")];
    }

    const fingerprint = (entry?: SavedPackage) => resourceHash(JSON.stringify(entry ?? null));

    async function previews(targets: { origin: PackageOrigin; source: string; scope: ResourceScope; pickedDirectory: boolean; pkg?: SavedPackage }[]) {
      if (!targets.length) return panel({ message: choose("此作用域暂无包。", "There are no packages in this scope.") });
      const registry = packageRegistry();
      for (const target of targets) requireProject(target.scope);
      const needsNetwork = targets.some(({ origin, pickedDirectory }) => origin !== "local" && !pickedDirectory);
      const destinations = targets.map(({ origin, pickedDirectory, source }) => origin === "npm"
        ? `${registry.origin} · ${source}` : origin === "git" && !pickedDirectory ? gitSource(source).repository : source);
      if (needsNetwork && !await review("package.install", choose("检查包来源与版本？", "Resolve package metadata from these destinations?"),
        destinations.join("\n"))) return panel({ message: choose("已拒绝访问来源。", "Source access declined.") });
      const downloads: PackagePreview[] = [];
      for (const target of targets) {
        const plan = await resolvePackage(target.origin, target.source, staging, target.pickedDirectory, registry);
        await assertCurrent();
        const identity = packageIdentity({ ...plan, pickedDirectory: target.pickedDirectory });
        const previous = target.pkg ?? visiblePackages.find((entry) => entry.scope === target.scope && packageIdentity(entry) === identity);
        const id = randomUUID();
        tickets.set(id, { plan, scope: target.scope, workspace: owner, generation, expected: fingerprint(previous),
          packageId: previous?.id, pickedDirectory: target.pickedDirectory, expires: Date.now() + 5 * 60_000 });
        if (tickets.size > 80) { const oldest = tickets.keys().next().value; if (oldest) tickets.delete(oldest); }
        downloads.push({ ticket: id, name: plan.name, origin: plan.origin, source: plan.source, scope: target.scope,
          version: plan.version, integrity: plan.integrity, previous: previous?.active?.version ?? previous?.staged?.version,
          scripts: plan.scripts, dependencies: plan.dependencies,
          permissions: [choose("写入应用的私有暂存区。安装脚本保持关闭。", "Write to private staging. Lifecycle scripts are disabled."), ...permissions("extensions")] });
      }
      return panel({ downloads });
    }

    if (op.kind === "list") return panel();
    if (op.kind === "extensionStatus" || op.kind === "extensionCommand" || op.kind === "extensionReply" || op.kind === "extensionClose") {
      const run = extension;
      if (!run || run.workspace !== owner || run.runtime.view().runId !== op.runId) throw new Error("The extension run is no longer active.");
      if (op.kind === "extensionCommand") run.runtime.command(op.command);
      if (op.kind === "extensionReply") run.runtime.reply(op.promptId, op.value);
      if (op.kind === "extensionClose") { await run.runtime.close(); extension = undefined; }
      if (op.kind !== "extensionStatus") return panel();
      return { ok: true, state: engine.state, resourcePanel: { items: [], packages: [], extension: run.runtime.view() } };
    }
    if (extension && !["closed", "failed"].includes(extension.runtime.view().status)) throw new Error("Close the compatibility extension before modifying resources.");

    if (op.kind === "resolvePackage") {
      let source = op.source?.trim() || "";
      const pickedDirectory = op.origin === "local" || op.origin === "git" && !source;
      if (pickedDirectory) {
        const selected = await dialog.showOpenDialog(options.window, { properties: ["openDirectory"],
          title: choose("选择资源包目录", "Choose resource package directory") });
        if (selected.canceled || selected.filePaths.length !== 1) return panel();
        source = await realpath(selected.filePaths[0]);
      }
      await assertCurrent();
      return previews([{ origin: op.origin, source, scope: op.scope, pickedDirectory }]);
    }
    if (op.kind === "updatePackage" || op.kind === "updatePackages") {
      const targets = op.kind === "updatePackage" && pkg ? [pkg] : visiblePackages.filter(({ scope }) => op.kind === "updatePackages" && scope === op.scope);
      return previews(targets.map((pkg) => ({ ...pkg, pkg })));
    }
    if (op.kind === "download") {
      const ticket = tickets.get(op.ticket);
      tickets.delete(op.ticket);
      if (!ticket || ticket.workspace !== owner || ticket.expires < Date.now() || ticket.generation !== generation) {
        throw new Error("The download approval is stale or has already been used.");
      }
      requireProject(ticket.scope);
      const existing = visiblePackages.find(({ id }) => id === ticket.packageId);
      if (ticket.expected !== fingerprint(existing)) throw new Error("The package changed. Resolve the source again.");
      const { plan } = ticket;
      const detail = [plan.source, plan.version, plan.integrity, ticket.scope,
        ...plan.dependencies, ...plan.scripts, choose("只下载和暂存。生命周期脚本不会运行。", "Download and stage only. Lifecycle scripts will remain disabled.")].join("\n");
      if (!await review("package.install", choose("下载并暂存此版本？", "Download and stage this version?"), detail)) {
        return panel({ message: choose("已拒绝下载。", "Download declined.") });
      }
      const snapshot = randomUUID();
      const target = snapshotRoot(dataDir, snapshot);
      try {
        const staged = await stagePackage(plan, target, staging);
        await assertCurrent();
        const revision = { snapshot, digest: staged.digest, revision: staged.revision, version: plan.version, diagnostics: staged.diagnostics };
        const record = existing ?? { id: randomUUID(), name: staged.name, owner: ticket.scope === "user" ? "user" : owner, scope: ticket.scope,
          origin: plan.origin, source: plan.source, pickedDirectory: ticket.pickedDirectory, filters: { autoload: true }, changes: [] };
        record.staged = revision;
        record.source = plan.source;
        record.name = staged.name;
        record.changes = [...record.changes, `Staged ${plan.version}`].slice(-24);
        if (!existing) state.packages.push(record);
        commitResourceState(dataDir, state);
      } catch (error) {
        options.audit(workspaceId, "package.install", "failed", sessionId);
        await rm(target, { recursive: true, force: true });
        throw error;
      }
      options.audit(workspaceId, "package.install", "applied", sessionId);
      return panel({ message: choose("已暂存，等待单独批准激活。", "Staged and awaiting a separate activation approval.") });
    }
    if (pkg && op.kind === "activate") {
      const staged = pkg.staged;
      if (!staged || staged.revision !== op.revision) throw new Error("The staged revision changed. Review it again.");
      const inventory = await discoverResources(dataDir, grant, state);
      const stagedRoot = snapshotRoot(dataDir, staged.snapshot);
      const entries = inventory.items.filter(({ root, view }) => root === stagedRoot && view.packageId === pkg.id);
      if (!entries.length) throw new Error("The staged revision has no reviewable Pi resources. Check its diagnostics.");
      const detail = [pkg.source, staged.version, staged.digest, ...staged.diagnostics,
        ...entries.map(({ view }) => [view.kind, view.name, view.diagnostic].filter(Boolean).join(" · ")),
        ...permissions("prompts"), ...permissions("extensions")].join("\n");
      if (!await review("resource.activate", choose("激活此包的已审查版本？", "Activate this reviewed package revision?"), detail)) return panel();
      if (await resourceTree(stagedRoot) !== staged.digest) throw new Error("The staged package changed after approval.");
      pkg.changes = [...pkg.changes, `Activated ${staged.version}`].slice(-24);
      pkg.active = staged;
      pkg.staged = undefined;
      return changed(choose("包已激活。", "Package activated."));
    }
    if (pkg && op.kind === "filter") {
      for (const field of [op.filters.skills, op.filters.prompts, op.filters.extensions, op.filters.themes]) field?.forEach(packagePattern);
      if (!await review("resource.activate", choose("应用此包的资源过滤？", "Apply this package resource filter?"),
        [pkg.source, pkg.scope, JSON.stringify(op.filters, null, 2)].join("\n"))) return panel();
      pkg.filters = op.filters;
      pkg.changes = [...pkg.changes, "Changed resource filters"].slice(-24);
      return changed();
    }
    if (pkg && op.kind === "remove") {
      if (!await review("resource.activate", choose("从此作用域移除此包？", "Remove this package from its scope?"),
        [pkg.source, pkg.scope, pkg.active?.version, pkg.staged?.version].filter(Boolean).join("\n"))) return panel();
      state.packages = state.packages.filter(({ id }) => id !== pkg.id);
      return changed(choose("已移除。重载后会显示剩余生效来源。", "Removed. Reload resolves the remaining sources."));
    }
    if (op.kind === "reload") {
      const reloaded = await engine.send({ kind: "reloadManagedResources", workspaceId });
      return reloaded.ok ? panel() : reloaded;
    }
    if (!("id" in op)) throw new Error("Invalid resource operation.");
    const selected = await item(op.id, "revision" in op ? op.revision : undefined);
    const { view } = selected;
    if (op.kind === "preview") return panel({ preview: { ...view, permissions: permissions(view.kind),
      text: selected.content.toString("utf8").slice(0, 32_768) } });
    if (op.kind === "edit") {
      requireProject(view.scope);
      if (view.packageId || !selected.reviewable || !["prompts", "skills"].includes(view.kind))
        throw new Error("Only editable local skills and templates are supported.");
      const plan = prepareWorkspaceEdit(selected.root, relative(selected.root, selected.path), "file.write");
      if (!plan.exists || !plan.original().equals(selected.content)) throw new Error("Refresh the changed resource.");
      const signal = AbortSignal.any([options.signal, AbortSignal.timeout(90_000)]);
      await plan.commit(op.text, view.id, {
        signal,
        assertCurrent: () => signal.throwIfAborted(),
        async approve(proposal) {
          const detail = [selected.path, proposal.beforeSha256, proposal.before, "→", proposal.afterSha256, proposal.after].join("\n");
          if (!await review("file.write", choose("改写资源并停用旧修订？", "Rewrite resource and deactivate the old revision?"), detail))
            throw new Error(choose("已取消，未写入。", "Cancelled without writing."));
          await item(view.id, view.revision);
        },
      }, signal);
      delete state.approved[view.id];
      delete state.toggles[view.id];
      return changed(choose("已保存。请重新预览并批准新修订。", "Saved. Preview and approve the new revision."));
    }
    if (op.kind === "reveal") {
      if (await realpath(selected.path) !== selected.path) throw new Error("The selected resource path changed.");
      shell.showItemInFolder(selected.path);
      return panel();
    }
    if (op.kind === "toggle") {
      if (!op.enabled) {
        state.toggles[view.id] = { revision: view.revision, enabled: false };
        delete state.approved[view.id];
        options.audit(workspaceId, "resource.activate", "revoked", sessionId);
        return changed();
      }
      if (!selected.reviewable) throw new Error(view.diagnostic ?? "Review the package activation and filters.");
      const detail = [view.origin, view.revision, ...permissions(view.kind),
        ...(selected.wholeDirectory ? [dirname(selected.path), choose("批准范围包括目录中可用的支持文件。", "This revision includes the directory's support files.")] : [])].join("\n");
      if (!await review("resource.activate", choose("批准此资源修订？", "Approve this resource revision?"), detail)) return panel();
      const current = await item(view.id, view.revision);
      if (!view.packageId) {
        const snapshot = randomUUID();
        const target = snapshotRoot(dataDir, snapshot);
        const file = basename(current.path);
        await mkdir(target, { mode: 0o700 });
        try {
          const digest = current.wholeDirectory ? await resourceTree(dirname(current.path), target, privateResourceName) : undefined;
          if (!digest) await writeFile(join(target, file), current.content, { flag: "wx", mode: 0o600 });
          const revision = digest ? resourceHash(JSON.stringify([current.path, digest])) : resourceHash(current.content);
          if (revision !== view.revision) throw new Error("The resource content changed after approval.");
          state.approved[view.id] = { revision, snapshot, file, digest: digest ?? await resourceTree(target) };
        } catch (error) {
          await rm(target, { recursive: true, force: true });
          throw error;
        }
      }
      state.toggles[view.id] = { revision: view.revision, enabled: true };
      return changed();
    }

    if (!view.enabled || view.shadowedBy || !selected.runnable) throw new Error("Enable the current winning resource revision first.");
    if (op.kind === "applyTheme") {
      if (view.kind !== "themes") throw new Error("Choose a theme resource.");
      if (!await review("resource.activate", choose("使用此 Pi 主题？", "Use this Pi theme?"), `${view.origin}\n${view.revision}`)) return panel();
      await item(view.id, view.revision);
      return options.applyTheme(selected.content.toString("utf8"));
    }
    if (op.kind !== "extension" || view.kind !== "extensions" || engine.state.status !== "idle") {
      throw new Error("Wait until the workbench is idle and choose an approved extension.");
    }
    const runnable = selected.runnable;
    const currentRevision = state.revision;
    const verifySnapshot = async () => {
      await assertCurrent();
      if (engine.state.status !== "idle" || readResourceState(dataDir).revision !== currentRevision ||
          await resourceTree(runnable.directory) !== runnable.digest) throw new Error("The approved extension changed before launch.");
    };
    if (!await review("extension.launch", choose("以兼容模式启动原生 Pi 扩展？", "Launch this native Pi extension in compatibility mode?"),
      [view.origin, view.revision, grant.root, op.mode, ...permissions("extensions")].join("\n"))) {
      return panel({ message: choose("已拒绝启动。", "Launch declined.") });
    }
    await item(view.id, view.revision);
    await verifySnapshot();
    if (op.mode === "tui") {
      await options.openTui(grant, runnable.path, verifySnapshot);
    } else {
      await extension?.runtime.close();
      extension = { workspace: owner, runtime: await openExtensionRpc({ ...options.piHost, workspace: grant.root,
        dataDir, endpoint: options.modelEndpoint, name: view.name, extensionPath: runnable.path, assertCurrent: verifySnapshot }) };
    }
    options.audit(workspaceId, "extension.launch", "applied", sessionId);
    return panel();
  }

  return { handle, get running() { return extension && !["closed", "failed"].includes(extension.runtime.view().status); },
    close: () => extension?.runtime.close() };
}
