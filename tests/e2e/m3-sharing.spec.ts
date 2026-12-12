import { execFile } from "node:child_process";
import { appendFile, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { expect, type Page, test } from "@playwright/test";
import type { SharingAction } from "../../packages/contracts/sharing.js";
import { sha256 } from "../../packages/runner/share-delivery.js";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";
import { fixtureTree, marker, owned, payload } from "../support/session-output.js";
import { shareReceiver } from "../support/share-receiver.js";

type Receiver = Awaited<ReturnType<typeof shareReceiver>>;
async function desktop(run: (test: Parameters<Parameters<typeof m1Desktop>[0]>[0], receiver: Receiver) => Promise<void>,
  radius = true) {
  const receiver = await shareReceiver();
  try {
    await m1Desktop(context => run(context, receiver), { environment: {
      ...receiver.environment, HADIS_TEST_RADIUS: radius ? "1" : "0",
    } });
  } finally { await receiver.close(); }
}

async function invoke(page: Page, operation: SharingAction) {
  return page.evaluate(async op => {
    const snapshot = await window.hadis.invoke({ action: "snapshot" });
    if (!snapshot.ok || !snapshot.state.session || !snapshot.state.workspace) throw new Error("Missing session.");
    const { session, workspace } = snapshot.state;
    const result = await window.hadis.invoke({ action: "sharing", workspaceId: workspace.id, sessionId: session.id,
      generation: session.generation, operation: op });
    return result.ok ? result.sharing : undefined;
  }, operation);
}

async function start(page: Page, provider: Parameters<Parameters<typeof m1Desktop>[0]>[0]["provider"], prompt = "P13 prompt") {
  await page.getByTestId("new").click();
  provider.planText(marker.live);
  await send(page, prompt);
  await completed(page, marker.live);
}

async function confirmPreview(page: Page, receiver: Receiver) {
  const index = receiver.received.length;
  await page.getByTestId("share-preview").click();
  await expect(page.getByTestId("share-review")).toBeVisible();
  const digest = await page.getByTestId("share-sha").textContent();
  const text = await page.getByTestId("share-text").inputValue();
  expect(receiver.received).toHaveLength(index);
  await page.getByTestId("share-confirm").click();
  await expect(page.getByTestId("share-result")).toContainText(/Shared|分享成功/);
  const receipt = receiver.received[index];
  expect(receipt.sha256).toBe(digest);
  const actual = receipt.path === "/gists" ? payload(receipt.file) :
    receipt.file.toString().trim().split("\n").map(line => JSON.parse(line));
  expect(JSON.parse(text ?? "")).toEqual(actual);
  expect(text).not.toContain(marker.config);
  return { path: receipt.path, preview: digest, received: receipt.sha256, bytes: receipt.file.length, content: actual };
}

test("F39 P-A10 Radius and Gist match the frozen preview and branch scope", async () => {
  await desktop(async ({ fixture, launch }, receiver) => {
    await writeFile(join(fixture.workspace, ".pi", "settings.json"), JSON.stringify({ customCredential: marker.config }));
    const { app, page } = await launch();
    const transcript = fixtureTree(fixture.directory);
    const source = join(fixture.directory, "input.jsonl");
    await writeFile(source, transcript.text);
    await app.evaluate(({ dialog }, path) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] });
    }, source);
    await page.getByTestId("new-menu").click();
    await page.getByRole("button", { name: /Import session JSONL|导入会话 JSONL/ }).click();
    await page.getByRole("button", { name: /Create copy|创建副本/ }).click();
    await expect(page.getByTestId("message").last()).toContainText("P13 saved sibling reply");
    await page.getByTestId("session-menu").click();
    await page.getByRole("button", { name: /^(Session tree|会话树)$/ }).click();
    const tree = page.getByTestId("session-tree");
    await tree.getByTestId("tree-node").filter({ hasText: marker.live }).click();
    await tree.getByRole("button", { name: /Switch to this entry|切换到此处/ }).click();
    await expect(tree.getByTestId("active-tree-leaf")).toHaveAttribute("data-entry", transcript.selected);
    await tree.getByRole("button", { name: /^(Close|关闭)$/ }).click();
    await send(page, "/share");
    const destination = page.getByTestId("share-destination");
    await expect(destination).toHaveValue("auto");
    const radius = await confirmPreview(page, receiver);
    expect(receiver.received[0]).toMatchObject({ path: "/v1/artifacts?visibility=organization&title=Pi+session", media: "application/x-ndjson", auth: true });
    expect(radius.content.at(-1)).toMatchObject({ customType: "pi.share", parentId: transcript.selected,
      data: { systemPrompt: marker.olderSystem, tools: expect.arrayContaining([expect.objectContaining({ name: "read" })]) } });
    expect(JSON.stringify(radius.content)).not.toContain(marker.sibling);
    await expect(page.getByTestId("share-result")).toContainText(receiver.origin + "/artifact/13");
    await destination.selectOption("gist");
    const active = await confirmPreview(page, receiver);
    expect(JSON.stringify(active.content)).toContain(marker.live);
    expect(JSON.stringify(active.content)).not.toContain(marker.sibling);
    await expect(page.getByTestId("share-result")).toContainText("https://viewer.invalid/pi#abcde12345");
    await page.getByTestId("share-range").selectOption("all");
    const all = await confirmPreview(page, receiver);
    expect(JSON.stringify(all.content)).toContain(marker.sibling);
    expect(JSON.stringify(all.content)).toContain(marker.tool);
    await page.getByTestId("share-range").selectOption("redacted");
    const redacted = await confirmPreview(page, receiver);
    for (const value of Object.values(marker)) expect(JSON.stringify(redacted.content)).not.toContain(value);
    await evidence(test.info(), { uploads: [radius, active, all, redacted], local: receiver.origin, probes: receiver.control.probes });
  });
});

test("P-A09 stale content, settings, account and denied approvals never send", async () => {
  await desktop(async ({ launch, provider, fixture }, receiver) => {
    const { app, page } = await launch();
    await start(page, provider);
    const preview = async (destination: "auto" | "gist" | "radius") => {
      const result = (await invoke(page, { kind: "preview", destination, range: "branch" }))?.preview;
      if (!result) throw new Error("Missing preview.");
      return { kind: "publish", id: result.id, sha256: result.sha256 } as const;
    };
    const old = await preview("radius");
    const next = await preview("gist");
    expect(await invoke(page, old)).toBeUndefined();
    await writeFile(receiver.account, "changed-credential");
    expect((await invoke(page, next))?.outcome).toBe("unsent");
    const denied = await preview("auto");
    await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false }); });
    expect((await invoke(page, denied))?.outcome).toBe("cancelled");
    expect(await invoke(page, denied)).toBeUndefined();
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => {
        process.env.HADIS_TEST_RADIUS = "0";
        return { response: 0, checkboxChecked: false };
      };
    });
    expect((await invoke(page, await preview("auto")))?.outcome).toBe("unsent");
    await app.evaluate(({ dialog }) => {
      process.env.HADIS_TEST_RADIUS = "1";
      dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false });
    });
    const digest = await preview("radius");
    expect((await invoke(page, { ...digest, sha256: "a".repeat(64) }))?.outcome).toBe("unsent");
    const expiring = await preview("radius");
    await app.evaluate(() => {
      Reflect.set(globalThis, "originalP13Clock", Date.now);
      const now = Date.now();
      Date.now = () => now + 301_000;
    });
    try { expect((await invoke(page, expiring))?.outcome).toBe("unsent"); }
    finally { await app.evaluate(() => { Date.now = Reflect.get(globalThis, "originalP13Clock"); }); }
    const settings = await preview("radius");
    await writeFile(join(fixture.workspace, ".pi", "settings.json"), '{"sessionShareDestination":"gist"}');
    expect((await invoke(page, settings))?.outcome).toBe("unsent");
    expect((await invoke(page, { kind: "status" }))?.preferred).toBe("gist");
    const stale = await preview("radius");
    const { path } = await owned(page, fixture.appData);
    await appendFile(path, "\n");
    expect((await invoke(page, stale))?.outcome).toBe("unsent");
    expect(receiver.received).toHaveLength(0);
    await evidence(test.info(), { invalidated: ["target", "account", "denial", "reuse", "after approval", "digest", "expired", "settings", "file"],
      uploads: receiver.received.length });
  });
});

test("F39 auto resolves Gist before approval and failures never switch recipients", async () => {
  await desktop(async ({ launch, provider }, receiver) => {
    const { app, page } = await launch();
    await start(page, provider);
    await page.getByTestId("session-menu").click();
    await page.getByTestId("share-open").click();
    const gist = await confirmPreview(page, receiver);
    expect(gist.path).toBe("/gists");
    await page.getByTestId("share-destination").selectOption("radius");
    await page.getByTestId("share-preview").click();
    await expect(page.getByRole("alert")).toContainText("RADIUS_API_KEY");
    await app.evaluate(() => { process.env.HADIS_TEST_RADIUS = "1"; });
    await page.getByTestId("share-destination").selectOption("auto");
    receiver.control.response = "reject";
    await page.getByTestId("share-preview").click();
    await page.getByTestId("share-confirm").click();
    await expect(page.getByTestId("share-result")).toContainText(/refused|拒绝/);
    receiver.control.response = "redirect";
    await page.getByTestId("share-preview").click();
    await page.getByTestId("share-confirm").click();
    await expect(page.getByTestId("share-result")).toContainText(/unknown|无法确认/);
    expect(receiver.control.probes).toBe(2);
    expect(receiver.received.map(item => item.path.split("?")[0])).toEqual(["/gists", "/v1/artifacts", "/v1/artifacts"]);
    await evidence(test.info(), { gist, requests: receiver.received.map(item => item.path), redirectsFollowed: 0 });
  }, false);
});

test("F40 P-A09 Hadis diagnostics exclude secrets and export the reviewed ZIP", async () => {
  await desktop(async ({ launch, provider, fixture }, receiver) => {
    const { app, page } = await launch();
    await page.getByTestId("tools-menu").click();
    await page.getByTestId("report-open").click();
    await expect(page.getByTestId("report-transcript")).toBeDisabled();
    await page.getByTestId("share-preview").click();
    await expect(page.getByTestId("share-text")).toHaveValue(/diagnostics.json/);
    await page.getByTestId("share-close").click();
    const secret = "ghp_syntheticPRIVATEabcdef";
    await start(page, provider, "Authorization: Bearer " + secret);
    await page.getByTestId("session-menu").click();
    await page.getByTestId("share-open").click();
    await page.getByTestId("share-preview").click();
    await expect(page.getByTestId("share-confirm")).toBeDisabled();
    expect(await page.getByTestId("share-text").inputValue()).not.toContain(secret);
    await page.getByTestId("share-close").click();
    await send(page, "/bug");
    await page.getByTestId("report-description").fill("Reproduce password=avoidthis " + fixture.workspace + "/local");
    await page.getByTestId("share-preview").click();
    expect(await page.getByTestId("share-text").inputValue()).not.toContain(marker.live);
    await page.getByTestId("report-transcript").check();
    await expect(page.getByTestId("share-confirm")).toHaveCount(0);
    await page.getByTestId("share-preview").click();
    const text = await page.getByTestId("share-text").inputValue();
    const digest = await page.getByTestId("share-sha").textContent();
    expect(text).toContain(marker.live);
    for (const word of [secret, "avoidthis", fixture.workspace, "AGENTS_INITIAL"]) expect(text).not.toContain(word);
    const conflict = join(fixture.directory, "existing.zip");
    await writeFile(conflict, "keep existing");
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = async () => ({ canceled: false, filePath });
    }, conflict);
    await page.getByTestId("share-confirm").click();
    await expect(page.getByTestId("share-result")).toContainText(/Nothing sent|未发送/);
    expect(await readFile(conflict, "utf8")).toBe("keep existing");
    await page.getByTestId("share-preview").click();
    const savedDigest = await page.getByTestId("share-sha").textContent();
    const path = join(fixture.directory, "issue.zip");
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = async () => ({ canceled: false, filePath });
    }, path);
    await page.getByTestId("share-confirm").click();
    await expect(page.getByTestId("share-result")).toContainText(/ZIP saved|已在本机保存/);
    expect(sha256(await readFile(path))).toBe(savedDigest);
    const { stdout } = await promisify(execFile)("/usr/bin/unzip", ["-p", path]);
    for (const word of [secret, "avoidthis", fixture.workspace, "AGENTS_INITIAL"]) expect(stdout).not.toContain(word);
    expect(stdout).toContain(marker.live);
    expect(stdout).toContain("[redacted]");
    expect(receiver.received).toHaveLength(0);
    await evidence(test.info(), { digest: savedDigest, rejectedOverwrite: digest, files: (await promisify(execFile)("/usr/bin/unzip", ["-Z1", path])).stdout,
      violations: 0, uploads: receiver.received.length });
  });
});

test("P-A09 cancel and interrupted uploads remain unconfirmed without replay", async () => {
  await desktop(async ({ launch, provider }, receiver) => {
    const { app, page } = await launch();
    await start(page, provider);
    receiver.control.response = "hang";
    await page.getByTestId("session-menu").click();
    await page.getByTestId("share-open").click();
    await page.getByTestId("share-preview").click();
    await page.getByTestId("share-confirm").click();
    await expect.poll(() => receiver.received.length).toBe(1);
    await page.getByTestId("share-close").click();
    await expect(page.getByTestId("share-result")).toContainText(/unknown|无法确认/);
    await page.getByTestId("share-preview").click();
    await page.getByTestId("share-confirm").click();
    await expect.poll(() => receiver.received.length).toBe(2);
    const exited = app.waitForEvent("close");
    expect(app.process().pid).toBe(await app.evaluate(() => process.pid));
    expect(app.process().kill("SIGKILL")).toBe(true);
    await exited;
    const restored = await launch();
    await expect(restored.page.getByTestId("pending-shares")).toBeVisible();
    await restored.page.getByTestId("new").click();
    await restored.page.getByTestId("session-menu").click();
    await restored.page.getByTestId("share-open").click();
    await expect(restored.page.getByTestId("share-uncertain")).toContainText("2");
    await restored.page.getByTestId("share-uncertain").getByRole("button").click();
    await expect(restored.page.getByTestId("share-uncertain")).toHaveCount(0);
    expect(receiver.received).toHaveLength(2);
    await evidence(test.info(), { unconfirmed: 2, uploads: receiver.received.length, replay: 0 });
  });
});

async function openNative(page: Page, command: "/share" | "/bug") {
  await send(page, command);
  await page.getByTestId("native-output").click();
  const screen = page.getByTestId("compatibility-screen");
  await expect(screen).toContainText("Trust project folder?");
  const input = screen.locator(".xterm-helper-textarea");
  await input.focus();
  for (let index = 0; index < 4; index++) await page.keyboard.press("ArrowDown");
  await expect(screen).toContainText(/→\s*Do not trust \(this session only\)/);
  await page.keyboard.press("Enter");
  await expect(screen).toContainText("This project is not trusted");
  await page.getByTestId("insert-pi-draft").click();
  await expect(screen).toContainText(command);
  await input.focus();
  await page.keyboard.press("Enter");
  return screen;
}

test("F39 P-A09 native /share needs separate compatibility approval and delivers Pi HTML", async () => {
  await desktop(async ({ launch, provider }, receiver) => {
    const { app, page } = await launch();
    await start(page, provider);
    await app.evaluate(({ dialog }) => {
      let attempts = 0;
      dialog.showMessageBox = async (...args: unknown[]) => {
        const { detail, message } = args.at(-1) as Electron.MessageBoxOptions;
        if (/Close all running terminals|关闭所有运行中的终端/.test(message)) return { response: 0, checkboxChecked: false };
        if (!detail?.includes("/share") || !detail.includes("Radius") || !detail.includes("Gist"))
          throw new Error("Missing native sharing warning.");
        return { response: attempts++ === 0 ? 1 : 0, checkboxChecked: false };
      };
    });
    await send(page, "/share");
    await page.getByTestId("native-output").click();
    await page.getByTestId("session-menu").click();
    await expect(page.getByTestId("share-open")).toBeVisible();
    await page.keyboard.press("Escape");
    expect(receiver.received).toHaveLength(0);
    const screen = await openNative(page, "/share");
    await expect(screen).toContainText("abcde12345");
    expect(receiver.received).toHaveLength(1);
    const { file, path } = receiver.received[0];
    expect(path).toBe("/gists");
    expect(JSON.stringify(payload(file))).toContain(marker.live);
    await evidence(test.info(), { rejected: true, path, sha256: sha256(file), bytes: file.length, viewer: "abcde12345" });
  });
});

test("F40 native /bug private upload, cancellation and ZIP fallback", async () => {
  test.setTimeout(75_000);
  await desktop(async ({ launch, provider, fixture }, receiver) => {
    const { page } = await launch();
    await start(page, provider);
    const screen = await openNative(page, "/bug");
    const input = screen.locator(".xterm-helper-textarea");
    await expect(screen).toContainText("Report a bug");
    await page.keyboard.press("Escape");
    await expect(screen).toContainText("Bug report cancelled");
    expect(receiver.received).toHaveLength(0);
    const report = async (transcript: boolean) => {
      await input.focus();
      await page.keyboard.type("/bug");
      await expect(screen).toContainText("/bug");
      await page.keyboard.press("Enter");
      await expect(screen).toContainText("Report a bug");
      await page.keyboard.type("P13 local report");
      await page.keyboard.press("Enter");
      await expect(screen).toContainText("Include the session transcript?");
      if (!transcript) await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      if (!transcript) {
        await expect(screen).toContainText("Attach a summary");
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
      }
      await expect(screen).toContainText("Upload Report");
      await expect(screen).toContainText(new URL(receiver.origin).host);
      await page.keyboard.press("Enter");
    };
    await report(false);
    await expect(screen).toContainText("local-p13");
    expect(receiver.received[0].path).toBe("/v1/bug-reports");
    const first = receiver.received[0].file.toString();
    expect(first).toContain("diagnostics.json");
    expect(first).not.toContain("session.jsonl");
    expect(first).not.toContain(marker.live);
    receiver.control.response = "failure";
    await report(true);
    await expect(screen).toContainText("Upload failed");
    expect(receiver.received[1].file.toString()).toContain(marker.live);
    await page.keyboard.press("Enter");
    await expect(screen).toContainText("Bug report exported");
    const archive = (await readdir(fixture.workspace)).find(file => file.endsWith(".zip"));
    expect(archive).toBeTruthy();
    const { stdout } = await promisify(execFile)("/usr/bin/unzip", ["-p", join(fixture.workspace, archive ?? ""), "session.jsonl"]);
    expect(stdout).toContain(marker.live);
    await evidence(test.info(), { cancelled: true, transcript: [false, true], zipFallback: sha256(stdout),
      receipts: receiver.received.map(({ path, sha256, media }) => ({ path, sha256, media })) });
  });
});
