import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { create } from "tar";
import type { ResourceAction, ResourcePanel } from "../../packages/contracts/resources.js";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";

const run = promisify(execFile);

async function file(path: string, contents: string) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, contents);
}

async function inspect(page: Page, operation: ResourceAction = { kind: "list" }) {
  return page.evaluate(async (operation) => {
    const snapshot = await window.hadis.invoke({ action: "snapshot" });
    if (!snapshot.ok || !snapshot.state.workspace) throw new Error("Missing active workspace");
    return window.hadis.invoke({ action: "resources", workspaceId: snapshot.state.workspace.id, operation });
  }, operation);
}

async function inventory(page: Page) {
  const reply = await inspect(page);
  if (!reply.ok) throw new Error(reply.error);
  if (!reply.resourcePanel) throw new Error("Missing resource inventory");
  return reply.resourcePanel;
}

async function resources(page: Page) {
  await page.getByTestId("tools-menu").click();
  await page.getByRole("button", { name: /^(Resources and packages|资源与包)$/ }).click();
  return page.getByRole("dialog", { name: /Resources and packages|资源与包/ });
}

async function closeResources(panel: Locator) {
  await panel.getByRole("button", { name: /^(Close|关闭)$/ }).click();
  await expect(panel).toHaveCount(0);
}

function findItem(panel: ResourcePanel, kind: string, name: string, scope?: string) {
  const item = panel.items.find((entry) => entry.kind === kind && entry.name === name && (!scope || entry.scope === scope));
  if (!item) throw new Error(`Missing ${kind}/${name}/${scope ?? "any"}`);
  return item;
}

test("P-A06/P-A09 approves static Pi resources, resolves collisions, and defers reload while running", async () => {
  test.setTimeout(90_000);
  await m1Desktop(async ({ fixture, launch, provider }) => {
    const projectPrompt = join(fixture.workspace, ".pi", "prompts", "p09-brief.md");
    const userPrompt = join(fixture.appData, "m0-2", "pi-agent", "prompts", "p09-brief.md");
    const skill = join(fixture.workspace, ".agents", "skills", "p09-guide", "SKILL.md");
    await file(projectPrompt, `---\ndescription: Project P09 template\n---\nP09_PROJECT $1 | \${@:2:2}\n`);
    await file(userPrompt, "---\ndescription: User P09 template\n---\nP09_USER $1\n");
    await file(skill, "---\nname: p09-guide\ndescription: P09 approved skill description\ndisable-model-invocation: true\n---\nP09_SKILL_BODY\n");
    await file(join(dirname(skill), "notes.md"), "P09_SKILL_SUPPORT\n");
    await file(join(fixture.workspace, "recipes", "p09-explicit.md"), "P09_EXPLICIT $@\n");
    await file(join(fixture.workspace, ".pi", "prompts", "excluded.md"), "P09_EXCLUDED\n");
    await file(join(fixture.workspace, ".pi", "settings.json"), JSON.stringify({
      prompts: ["../recipes/p09-explicit.md", "!prompts/excluded.md", "../../outside.md"],
    }));
    await file(join(fixture.directory, "outside.md"), "P09_OUTSIDE\n");
    const dark = JSON.parse(await readFile(new URL("modes/interactive/theme/dark.json", import.meta.resolve("@earendil-works/pi-coding-agent")), "utf8"));
    await file(join(fixture.workspace, ".pi", "themes", "p09-night.json"), JSON.stringify({ ...dark, name: "p09-night" }));
    const { app, page } = await launch();
    await app.evaluate(({ dialog }) => {
      let projectReviews = 0;
      dialog.showMessageBox = async (...args: unknown[]) => {
        const details = args.at(-1) as Electron.MessageBoxOptions;
        if (/Approve this resource revision|批准此资源修订/.test(details.message) &&
            details.detail?.includes("/workspace/.pi/prompts/p09-brief.md")) {
          projectReviews++;
          if (projectReviews === 1) return { response: 1, checkboxChecked: false };
        }
        return { response: 0, checkboxChecked: false };
      };
    });
    await page.getByTestId("new").click();
    await expect(page.getByTestId("status")).toHaveAttribute("data-session-id", /[0-9a-f-]{36}/);
    const initial = await inventory(page);
    const project = findItem(initial, "prompts", "p09-brief", "project");
    const user = findItem(initial, "prompts", "p09-brief", "user");
    const explicit = findItem(initial, "prompts", "p09-explicit");
    expect(explicit.priority).toBeLessThan(project.priority);
    expect(findItem(initial, "prompts", "excluded").reviewable).toBe(false);
    expect(initial.items.some(({ name }) => name === "outside")).toBe(false);
    expect(initial.items.every(({ enabled }) => !enabled)).toBe(true);
    expect((await inspect(page, { kind: "toggle", id: project.id, revision: project.revision, enabled: true })).ok).toBe(true);
    expect(findItem(await inventory(page), "prompts", "p09-brief", "project").enabled).toBe(false);

    const panel = await resources(page);
    await panel.getByRole("button", { name: "Prompt Templates" }).click();
    await panel.locator(`[data-resource-id="${user.id}"]`).getByRole("button", { name: "p09-brief" }).click();
    await expect(panel.getByRole("region", { name: /Resource preview|资源预览/ })).toContainText("P09_USER $1");
    await panel.getByRole("button", { name: /Review and enable|审查并启用/ }).click();
    await expect(panel.getByTestId("resource-reload")).toHaveAttribute("data-state", "applied");
    await closeResources(panel);

    const gate = Promise.withResolvers<void>();
    provider.planText("P09 turn with the user template", gate.promise);
    await send(page, '/p09-brief "user words"');
    await expect.poll(() => provider.requests.length).toBe(1);
    expect(JSON.stringify(provider.requests[0].messages)).toContain("P09_USER user words");
    const activePanel = await resources(page);
    await activePanel.getByRole("button", { name: "Prompt Templates" }).click();
    await activePanel.locator(`[data-resource-id="${project.id}"]`).getByRole("button", { name: "p09-brief" }).click();
    await activePanel.getByRole("button", { name: /Review and enable|审查并启用/ }).click();
    await expect(activePanel.getByTestId("resource-reload")).toHaveAttribute("data-state", "pending");
    gate.resolve();
    await expect(activePanel.getByTestId("resource-reload")).toHaveAttribute("data-state", "applied");
    await activePanel.getByRole("button", { name: /Refresh list|刷新列表/ }).click();
    await expect(activePanel.locator(`[data-resource-id="${user.id}"]`)).toContainText(/Shadowed by|被此来源覆盖/);
    await activePanel.getByRole("button", { name: /Open in command palette|在命令面板打开/ }).click();
    await page.getByRole("dialog", { name: /Command palette|命令面板/ }).getByRole("button", { name: "/p09-brief", exact: true }).click();
    await expect(page.getByTestId("prompt")).toHaveValue("/p09-brief ");
    provider.planText("P09 project template applied");
    await send(page, '/p09-brief "project words" one "two words" three');
    await completed(page, "P09 project template applied");
    const projectExpansion = provider.requests.at(-1)?.messages.at(-1);
    expect(JSON.stringify(projectExpansion)).toContain("P09_PROJECT project words | one two words");

    const found = await inventory(page);
    const guide = findItem(found, "skills", "p09-guide");
    const theme = findItem(found, "themes", "p09-night");
    for (const item of [guide, theme, explicit]) {
      expect((await inspect(page, { kind: "toggle", id: item.id, revision: item.revision, enabled: true })).ok).toBe(true);
    }
    const appliedTheme = await inspect(page, { kind: "applyTheme", id: theme.id, revision: theme.revision });
    expect(appliedTheme).toMatchObject({ ok: true, appearance: { settings: { pi: { theme: "custom" } } } });
    provider.planText("P09 skill applied");
    await send(page, "/skill:p09-guide finish");
    await completed(page, "P09 skill applied");
    const skillMessage = provider.requests.at(-1)?.messages.at(-1)?.content;
    const skillText = Array.isArray(skillMessage) ? skillMessage[0].text as string : String(skillMessage);
    expect(skillText).toContain("P09_SKILL_BODY");
    expect(provider.requests.at(-1)?.messages.find(({ role }) => role === "system")?.content).not.toContain("P09 approved skill description");
    const frozen = /location="([^"]+)"/.exec(skillText)?.[1];
    expect(frozen).toContain("/resource-snapshots/");
    const support = provider.planRead(join(dirname(frozen ?? ""), "notes.md"), "P09 approved support read");
    await send(page, "Read the approved example skill's notes");
    await completed(page, "P09 approved support read");
    expect(provider.requests.at(-1)?.messages.at(-1)).toMatchObject({ role: "tool", tool_call_id: support.id });
    expect(JSON.stringify(provider.requests.at(-1)?.messages.at(-1))).toContain("P09_SKILL_SUPPORT");
    provider.planText("P09 explicit template applied");
    await send(page, '/p09-explicit "quoted argument" second');
    await completed(page, "P09 explicit template applied");
    expect(JSON.stringify(provider.requests.at(-1)?.messages.at(-1))).toContain("P09_EXPLICIT quoted argument second");
    await file(projectPrompt, "P09 unreviewed replacement");
    const stale = await inspect(page, { kind: "toggle", id: project.id, revision: project.revision, enabled: true });
    expect(stale.ok).toBe(false);
    const supportFile = join(dirname(frozen ?? ""), "notes.md");
    await file(supportFile, "P09_CHANGED_APPROVED_SNAPSHOT\n");
    expect(await inspect(page, { kind: "reload" })).toMatchObject({ ok: true, state: { resourceReload: "failed" } });
    await file(supportFile, "P09_SKILL_SUPPORT\n");
    expect(await inspect(page, { kind: "reload" })).toMatchObject({ ok: true, state: { resourceReload: "applied" } });
    await evidence(test.info(), { denialLeftDisabled: true, deferredReloadApplied: true, collisionWinner: project.id, shadowed: user.id,
      files: [projectPrompt, userPrompt, skill], projectExpansion, skillReadCall: support.id,
      nativeSkillInvoked: true, manualOnlySkillDisclosure: true, themeApplied: true, staleRevisionRejected: true,
      explicitPathApproved: true, settingsExclusionAndOutsidePathBlocked: true, failedReloadRecovered: true });
  });
});

async function npmFixture(directory: string, installed: string) {
  const name = "hadis-p09-example";
  const dependency = "hadis-p09-support";
  const artifacts = new Map<string, Buffer>();
  const versions = new Map<string, { version: string; name: string; integrity: string; dependencies?: Record<string, string>; scripts?: Record<string, string> }>();
  async function build(name: string, version: string, resources: Record<string, string>, root = false) {
    const data = { name, version, ...(root ? { dependencies: { [dependency]: "^1.0.0" }, scripts: { install: `touch "${installed}"` },
      pi: { prompts: ["prompts/*.md"] } } : {}) };
    const fixture = await mkdtemp(join(directory, "npm-"));
    await file(join(fixture, "package", "package.json"), JSON.stringify(data));
    for (const [name, text] of Object.entries(resources)) await file(join(fixture, "package", name), text);
    const archive = join(fixture, "package.tgz");
    await create({ cwd: fixture, gzip: true, file: archive }, ["package"]);
    const bytes = await readFile(archive);
    const id = `${name}-${version}`;
    artifacts.set(id, bytes);
    versions.set(id, { ...data, integrity: `sha512-${createHash("sha512").update(bytes).digest("base64")}` });
  }
  await build(dependency, "1.2.0", { "index.js": "export const label = 'support';\n" });
  for (const version of ["1.0.0", "2.0.0"]) {
    await build(name, version, { "prompts/package-brief.md": `---\ndescription: P09 registry package\n---\nFROM_PACKAGE_${version} $1\n` }, true);
  }
  const requests: string[] = [];
  let latest = "1.0.0";
  let base = "";
  const server = createServer((request, response) => {
    const path = request.url ?? "";
    requests.push(path);
    const archive = /^\/archive\/(.+)\.tgz$/.exec(path);
    if (archive) { response.end(artifacts.get(archive[1])); return; }
    const key = path.slice(1);
    const entries = [...versions].filter(([, value]) => value.name === key).map(([id, value]) =>
      [value.version, { ...value, dist: { integrity: value.integrity, tarball: `${base}archive/${id}.tgz` } }]);
    response.end(JSON.stringify({ "dist-tags": { latest: key === name ? latest : "1.2.0" }, versions: Object.fromEntries(entries) }));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Package fixture did not bind");
  base = `http://127.0.0.1:${address.port}/`;
  return { name, base, requests, update() { latest = "2.0.0"; }, close() { server.closeAllConnections(); return new Promise<void>((done) => server.close(() => done())); } };
}

test("P-A06/P-A09 stages npm pins without scripts and activates, filters, updates, and removes separately", async () => {
  test.setTimeout(120_000);
  const temp = await mkdtemp(join(tmpdir(), "p09-npm-"));
  const scriptMarker = join(temp, "lifecycle-script-ran");
  const registry = await npmFixture(temp, scriptMarker);
  try {
    await m1Desktop(async ({ launch, provider }) => {
      const { app, page } = await launch();
      await page.getByTestId("new").click();
      await expect(page.getByTestId("status")).toHaveAttribute("data-session-id", /[0-9a-f-]{36}/);
      await app.evaluate(({ dialog }) => {
        let read = 0;
        let download = 0;
        let activate = 0;
        dialog.showMessageBox = async (...args: unknown[]) => {
          const { message } = args.at(-1) as Electron.MessageBoxOptions;
          const deny = /Resolve package metadata|检查包来源与版本/.test(message) ? ++read === 1
            : /Download and stage|下载并暂存/.test(message) ? ++download === 1
            : /Activate this reviewed|激活此包/.test(message) && ++activate === 1;
          return { response: deny ? 1 : 0, checkboxChecked: false };
        };
      });
      const panel = await resources(page);
      await panel.getByRole("button", { name: "Packages", exact: true }).click();
      const preview = panel.getByRole("button", { name: /Preview installation|预览安装/ });
      const download = panel.getByRole("button", { name: /Approve download and staging|批准下载和暂存/ });
      await panel.getByRole("textbox", { name: /Package address|包地址/ }).fill(`npm:${registry.name}`);
      await preview.click();
      await expect(panel.getByRole("status")).toContainText(/Source access declined|已拒绝访问来源/);
      expect(registry.requests).toEqual([]);
      await preview.click();
      await expect(panel.getByRole("region", { name: /Download preview|下载预览/ })).toContainText("hadis-p09-support@1.2.0");
      await download.click();
      await expect(panel.getByRole("status")).toContainText(/Download declined|已拒绝下载/);
      expect(registry.requests.every((path) => !path.endsWith(".tgz"))).toBe(true);
      await preview.click();
      await download.click();
      const pkg = panel.getByRole("region", { name: registry.name, exact: true });
      await expect(pkg).toContainText(/Staged 1\.0\.0|已暂存 1\.0\.0/);
      const activate = pkg.getByRole("button", { name: /Review and activate|审查并激活/ });
      await activate.click();
      await expect(activate).toBeEnabled();
      await expect(pkg).not.toContainText(/Active 1\.0\.0|已激活 1\.0\.0/);
      await activate.click();
      await expect(pkg).toContainText(/Active 1\.0\.0|已激活 1\.0\.0/);
      await closeResources(panel);

      provider.planText("P09 npm version one");
      await send(page, "/package-brief ready");
      await completed(page, "P09 npm version one");
      expect(JSON.stringify(provider.requests.at(-1)?.messages.at(-1))).toContain("FROM_PACKAGE_1.0.0 ready");
      registry.update();
      await resources(page);
      await panel.getByRole("button", { name: "Packages", exact: true }).click();
      await panel.getByRole("button", { name: /Preview all updates|预览更新全部/ }).click();
      await expect(panel.getByRole("region", { name: /Download preview|下载预览/ })).toContainText("2.0.0");
      await download.click();
      await expect(pkg).toContainText(/Staged 2\.0\.0|已暂存 2\.0\.0/);
      await expect(pkg).toContainText(/Active 1\.0\.0|已激活 1\.0\.0/);
      await activate.click();
      await expect(pkg).toContainText(/Active 2\.0\.0|已激活 2\.0\.0/);
      await closeResources(panel);
      provider.planText("P09 npm version two");
      await send(page, "/package-brief updated");
      await completed(page, "P09 npm version two");
      expect(JSON.stringify(provider.requests.at(-1)?.messages.at(-1))).toContain("FROM_PACKAGE_2.0.0 updated");
      await resources(page);
      await panel.getByRole("button", { name: "Packages", exact: true }).click();
      await pkg.getByRole("button", { name: /Configure resources|配置资源/ }).click();
      await pkg.getByRole("checkbox", { name: /Filter Prompt Templates|筛选 Prompt Templates/ }).check();
      await pkg.getByRole("button", { name: /Review and save filters|审查并保存过滤规则/ }).click();
      await expect(panel.getByRole("button", { name: /Refresh list|刷新列表/ })).toBeEnabled();
      const filtered = await inventory(page);
      expect(filtered.packages[0].filters.prompts).toEqual([]);
      expect(findItem(filtered, "prompts", "package-brief").enabled).toBe(false);
      const packageId = filtered.packages[0].id;
      const delta = { autoload: false, prompts: ["+prompts/package-brief.md"] };
      expect((await inspect(page, { kind: "filter", packageId, filters: { autoload: false } })).ok).toBe(true);
      expect(findItem(await inventory(page), "prompts", "package-brief").enabled).toBe(false);
      expect((await inspect(page, { kind: "filter", packageId, filters: delta })).ok).toBe(true);
      expect(findItem(await inventory(page), "prompts", "package-brief").enabled).toBe(true);
      await panel.getByRole("button", { name: /Refresh list|刷新列表/ }).click();
      await pkg.getByRole("button", { name: /Remove package|移除包/ }).click();
      await expect(pkg).toHaveCount(0);
      expect((await inventory(page)).packages).toEqual([]);
      await expect(stat(scriptMarker)).rejects.toMatchObject({ code: "ENOENT" });
      expect(registry.requests.some((request) => request.includes("hadis-p09-support-1.2.0.tgz"))).toBe(true);
      await evidence(test.info(), { metadataDeniedBeforeNetwork: true, downloadDeniedBeforeArchive: true, installedWithoutScripts: true,
        registryRequests: registry.requests, separatelyActivated: true, modelReceivedVersionOne: true,
        updateKeptOldActiveUntilApproval: true, modelReceivedVersionTwo: true, emptyFilterDisabled: true,
        autoloadOffAndExactOptIn: true, packageRemoved: true });
    }, { environment: { HADIS_PACKAGE_REGISTRY: registry.base } });
  } finally {
    await registry.close();
    await rm(temp, { recursive: true, force: true });
  }
});

test("P-A06/P-A09 pins Git and local packages and rejects a changed local preview", async () => {
  test.setTimeout(75_000);
  await m1Desktop(async ({ fixture, launch, provider }) => {
    const local = join(fixture.directory, "local-package");
    const git = join(fixture.directory, "git-package");
    for (const [root, name] of [[local, "local-resource"], [git, "git-resource"]]) {
      await file(join(root, "package.json"), JSON.stringify({ name, version: "1.0.0", pi: { prompts: ["prompts/my-template.md"] } }));
      await file(join(root, "prompts", "my-template.md"), `---\ndescription: Fixture\n---\n${name} version one\n`);
    }
    await run("/usr/bin/git", ["init", "-q", "-b", "main"], { cwd: git });
    await run("/usr/bin/git", ["add", "."], { cwd: git });
    await run("/usr/bin/git", ["-c", "user.name=Hadis Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "Resource fixture"], { cwd: git });
    const commit = (await run("/usr/bin/git", ["rev-parse", "HEAD"], { cwd: git })).stdout.trim();
    const { app, page } = await launch();
    await app.evaluate(({ dialog }, paths) => {
      const selected = [...paths];
      dialog.showOpenDialog = async () => {
        const path = selected.shift();
        return { canceled: !path, filePaths: path ? [path] : [] };
      };
    }, [local, local, git]);
    const resolved = await inspect(page, { kind: "resolvePackage", origin: "local", scope: "user" });
    const stale = resolved.ok ? resolved.resourcePanel?.downloads?.[0] : undefined;
    expect(stale?.integrity).toMatch(/^[0-9a-f]{64}$/);
    await file(join(local, "prompts", "my-template.md"), "---\ndescription: Fixture\n---\nlocal-resource changed\n");
    expect((await inspect(page, { kind: "download", ticket: stale?.ticket ?? "" })).ok).toBe(false);
    const replay = await inspect(page, { kind: "download", ticket: stale?.ticket ?? "" });
    expect(replay).toMatchObject({ ok: false, error: expect.stringContaining("already been used") });
    expect((await inventory(page)).packages).toHaveLength(0);
    for (const [origin, scope, pin] of [["local", "user", undefined], ["git", "project", commit]] as const) {
      const planned = await inspect(page, { kind: "resolvePackage", origin, scope });
      const review = planned.ok ? planned.resourcePanel?.downloads?.[0] : undefined;
      expect(review).toBeDefined();
      if (pin) expect(review?.version).toBe(pin);
      const staged = await inspect(page, { kind: "download", ticket: review?.ticket ?? "" });
      expect(staged.ok, JSON.stringify(staged)).toBe(true);
      const pkg = staged.ok ? staged.resourcePanel?.packages.find((pkg) => pkg.origin === origin) : undefined;
      expect(pkg?.staged).toBeDefined();
      const activated = await inspect(page, { kind: "activate", packageId: pkg?.id ?? "", revision: pkg?.staged?.revision ?? "" });
      expect(activated.ok, JSON.stringify(activated)).toBe(true);
    }
    const entries = (await inventory(page)).items;
    const project = entries.find(({ scope }) => scope === "project");
    expect(project?.shadowedBy).toBeUndefined();
    expect(entries.find(({ scope }) => scope === "user")?.shadowedBy).toBe(project?.id);
    await page.getByTestId("new").click();
    provider.planText("P09 Git resource won");
    await send(page, "/my-template");
    await completed(page, "P09 Git resource won");
    expect(JSON.stringify(provider.requests.at(-1)?.messages.at(-1))).toContain("git-resource version one");
    expect((await inspect(page, { kind: "remove", packageId: project?.packageId ?? "" })).ok).toBe(true);
    expect(findItem(await inventory(page), "prompts", "my-template", "user").shadowedBy).toBeUndefined();
    provider.planText("P09 local resource restored");
    await send(page, "/my-template");
    await completed(page, "P09 local resource restored");
    expect(JSON.stringify(provider.requests.at(-1)?.messages.at(-1))).toContain("local-resource changed");
    await evidence(test.info(), { gitCommit: commit, gitAndLocalDownloadsActivated: true, localChangeRejected: true,
      downloadApprovalReplayRejected: true, scopeCollision: project?.id, removalRestoredUserResource: true });
  });
});

test("P-A06/P-A09 approved Pi extension serves structured GUI dialogs and a native custom TUI", async () => {
  test.setTimeout(100_000);
  await m1Desktop(async ({ fixture, launch, provider }) => {
    const execution = join(fixture.directory, "extension-executed.txt");
    const entry = join(fixture.workspace, ".pi", "extensions", "p09-example", "index.mjs");
    await file(join(dirname(entry), "labels.mjs"), "export const customLabel = 'P09_NATIVE_CUSTOM_WIDGET';\n");
    await file(entry, [
      'import { appendFileSync } from "node:fs";',
      'import { customLabel } from "./labels.mjs";',
      'import { CustomEditor } from "@earendil-works/pi-coding-agent";',
      'class MarkedEditor extends CustomEditor { render(width) { return ["P14_CUSTOM_EDITOR", ...super.render(width)]; } }',
      "export default function (pi) {",
      `  appendFileSync(${JSON.stringify(execution)}, "loaded\\n");`,
      '  pi.registerCommand("p09-dialog", { description: "P09 structured dialogs", async handler(_args, ctx) {',
      '    if (!await ctx.ui.confirm("Example approval", "Continue with the sample extension?")) {',
      '      ctx.ui.notify("P09_GUI_DECLINED"); return;',
      "    }",
      '    const choice = await ctx.ui.select("Example choice", ["Alpha", "Beta"]);',
      '    const name = await ctx.ui.input("Example input", "Enter a name");',
      '    ctx.ui.setTitle("P09 compatibility example");',
      '    ctx.ui.setStatus("fixture", "P09 native status");',
      '    ctx.ui.setWidget("fixture", ["P09 native text widget"], { placement: "belowEditor" });',
      '    ctx.ui.setEditorText("draft");',
      '    const note = await ctx.ui.editor("Example editor");',
      '    ctx.ui.notify("P09_GUI_RESULT " + [choice, name, note].join("/"));',
      "  } });",
      '  pi.registerCommand("p09-draw", { description: "P09 custom TUI", async handler(_args, ctx) {',
      '    ctx.ui.setEditorComponent((tui, theme, keys) => new MarkedEditor(tui, theme, keys));',
      '    ctx.ui.setFooter(() => ({ render() { return ["P14_CUSTOM_FOOTER"]; }, invalidate(){} }));',
      '    const result = await ctx.ui.custom((_tui, _theme, _keys, done) => ({',
      "      render() { return [customLabel]; },",
      '      handleInput(data) { if (data === "q") done("P09_WIDGET_CLOSED"); },',
      "      invalidate() {},",
      '    }), {overlay:true, overlayOptions:{width:32}});',
      "    if (result) ctx.ui.notify(result);",
      "  } });",
      "}",
    ].join("\n"));
    const { app, page } = await launch();
    await app.evaluate(({ dialog }) => {
      let review = 0;
      dialog.showMessageBox = async (...args: unknown[]) => {
        const { message, detail } = args.at(-1) as Electron.MessageBoxOptions;
        const launch = /Launch this native Pi extension|以兼容模式启动原生 Pi 扩展/.test(message);
        if (launch && !/Local account file|本机账户权限/.test(detail ?? "")) throw new Error("Missing native execution permissions");
        return { response: launch && ++review === 1 ? 1 : 0, checkboxChecked: false };
      };
    });
    const panel = await resources(page);
    await panel.getByRole("button", { name: "Extensions", exact: true }).click();
    await panel.getByRole("button", { name: "p09-example", exact: true }).click();
    await panel.getByRole("button", { name: /Review and enable|审查并启用/ }).click();
    await expect(panel.getByRole("button", { name: /Open Pi extension in GUI|在 GUI 中打开 Pi 扩展/ })).toBeVisible();
    await expect(stat(execution)).rejects.toMatchObject({ code: "ENOENT" });
    const gui = panel.getByRole("button", { name: /Open Pi extension in GUI|在 GUI 中打开 Pi 扩展/ });
    await gui.click();
    await expect(panel.getByText(/Launch declined|已拒绝启动/)).toBeVisible();
    await expect(stat(execution)).rejects.toMatchObject({ code: "ENOENT" });
    await gui.click();
    await expect(panel.getByTestId("extension-status")).toHaveAttribute("data-state", "ready");
    const command = panel.getByRole("button", { name: "/p09-dialog", exact: true });
    await command.click();
    await expect(panel.getByRole("heading", { name: "Example approval" })).toBeVisible();
    await panel.getByRole("button", { name: /^(Cancel|取消)$/ }).click();
    await expect(panel.getByTestId("extension-status")).toContainText("P09_GUI_DECLINED");
    await command.click();
    await panel.getByRole("button", { name: /^(OK|确定)$/ }).click();
    await panel.getByRole("button", { name: "Beta", exact: true }).click();
    await panel.getByRole("textbox", { name: "Example input" }).fill("shell fixture");
    await panel.getByRole("button", { name: /^(OK|确定)$/ }).click();
    await expect(panel.getByRole("textbox", { name: "Example editor" })).toHaveValue("draft");
    await panel.getByRole("textbox", { name: "Example editor" }).fill("saved text");
    await panel.getByRole("button", { name: /^(OK|确定)$/ }).click();
    await expect(panel.getByTestId("extension-status")).toContainText("P09_GUI_RESULT Beta/shell fixture/saved text");
    await expect(panel.getByRole("heading", { name: "P09 compatibility example" })).toBeVisible();
    await expect(panel.getByText("P09 native status")).toBeVisible();
    await expect(panel.getByText("P09 native text widget")).toBeVisible();
    await panel.getByRole("button", { name: /Close extension|关闭扩展/ }).click();
    await expect(panel.getByTestId("extension-status")).toHaveCount(0);

    await panel.getByRole("button", { name: /Open in Pi TUI|在 Pi TUI 打开/ }).click();
    const terminal = page.getByTestId("compatibility-screen");
    const display = terminal.locator(".xterm-accessibility-tree");
    await expect(display).toContainText("1.8.0");
    // Paste the complete command in one event to avoid racing Pi's slash-command completion.
    await app.evaluate(({ clipboard }) => { clipboard.readText = async () => "/p09-draw "; });
    const pane = page.locator(".compatibility-terminal:visible");
    await pane.getByRole("button", { name: /^(Paste|粘贴)$/ }).click();
    await expect(display).toContainText("/p09-draw");
    await terminal.locator(".xterm-helper-textarea").press("Enter");
    await expect(display).toContainText("P09_NATIVE_CUSTOM_WIDGET");
    await page.keyboard.press("q");
    await expect(display).toContainText("P09_WIDGET_CLOSED");
    await expect(display).toContainText("P14_CUSTOM_EDITOR");
    await expect(display).toContainText("P14_CUSTOM_FOOTER");
    await page.keyboard.press("Control+d");
    await expect(page.getByTestId("compatibility-exit")).toHaveAttribute("data-code", "0");
    const runs = (await readFile(execution, "utf8")).trim().split("\n");
    expect(runs).toEqual(["loaded", "loaded"]);
    expect(provider.requests).toHaveLength(0);
    await evidence(test.info(), { controlledDiscoveryAndActivationDidNotExecute: true, deniedLaunchDidNotExecute: true,
      nativeGui: { denied: true, confirmed: true, selected: "Beta", input: "shell fixture", editor: "saved text",
        title: true, status: true, textWidget: true, editorPrefill: true },
      nativeCustomTui: "P09_NATIVE_CUSTOM_WIDGET", overlay: true, customEditor: true, customFooter: true, nativeTuiExit: 0, compatibilityStarts: runs.length, modelRequests: 0 });
  });
});

test("P-A06 P-A09 F44 F45 F59 resource edits revoke activation and palette discovers approved commands", async () => {
  await m1Desktop(async ({ fixture, launch }) => {
    const path = join(fixture.workspace, ".pi", "prompts", "palette-proof.md");
    await file(path, "ORIGINAL_P14 $1\n");
    const { page, app } = await launch();
    await app.evaluate(({ dialog }) => {
      let edits = 0;
      dialog.showMessageBox = async (...args: unknown[]) => {
        const { message } = args.at(-1) as Electron.MessageBoxOptions;
        const deny = /改写资源|Rewrite resource/.test(message) && ++edits === 1;
        return { response: deny ? 1 : 0, checkboxChecked: false };
      };
    });
    await page.getByTestId("new").click();
    await expect(page.getByTestId("status")).toHaveAttribute("data-session-id", /[0-9a-f-]{36}/);
    const original = findItem(await inventory(page), "prompts", "palette-proof");
    const panel = await resources(page);
    await panel.getByRole("button", { name: "Prompt Templates" }).click();
    const preview = panel.getByRole("button", { name: "palette-proof", exact: true });
    await preview.click();
    const activate = panel.getByRole("button", { name: /Review and enable|审查并启用/ });
    await activate.click();
    await expect(activate).toHaveCount(0);
    await panel.locator("summary").filter({ hasText: /编辑源文件|Edit source/ }).click();
    await panel.getByRole("textbox", { name: /资源正文|Resource text/ }).fill("P14_UPDATED $1");
    const save = panel.getByRole("button", { name: /Review and save edits|审查并保存修改/ });
    await save.click();
    await expect(panel).toContainText(/未写入|without writing/);
    expect(await readFile(path,"utf8")).toBe("ORIGINAL_P14 $1\n");
    await save.click();
    await expect(panel).toContainText(/请重新预览|Preview and approve/);
    expect(await readFile(path,"utf8")).toBe("P14_UPDATED $1");
    const updated = findItem(await inventory(page), "prompts", "palette-proof");
    expect(updated.enabled).toBe(false);
    expect(updated.revision).not.toBe(original.revision);
    expect((await inspect(page,{kind:"edit",id:original.id,revision:original.revision,text:"stale"})).ok).toBe(false);
    await preview.click();
    await activate.click();
    await expect(activate).toHaveCount(0);
    await closeResources(panel);
    await page.getByTestId("session-menu").click();
    await page.getByRole("button",{name:/^(命令|Commands)$/}).click();
    const palette = page.getByRole("dialog", { name: /Command palette|命令面板/ });
    await palette.getByRole("button",{name:"/palette-proof",exact:true}).click();
    await expect(page.getByTestId("prompt")).toHaveValue("/palette-proof ");
    await page.getByTestId("session-menu").click();
    await page.getByRole("button",{name:/^(命令|Commands)$/}).click();
    await palette.getByRole("button",{name:"/llama · Pi TUI"}).click();
    await expect(page.getByTestId("auto-mode")).toHaveValue("tui");
    await expect(page.getByTestId("auto-preview")).toContainText("builtin:llama.cpp");
    await evidence(test.info(), { deniedUnchanged:true, oldRevision:original.revision, newRevision:updated.revision, staleDenied:true, palette:true });
  });
});
