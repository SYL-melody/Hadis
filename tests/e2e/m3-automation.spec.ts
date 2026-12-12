import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { expect, test, type Page } from "@playwright/test";
import { evidence, m1Desktop } from "../support/m1-desktop.js";

const exec = promisify(execFile);
function controls(page: Page) {
  const get = (name: string) => page.getByTestId("auto-" + name);
  const open = async () => {
    await page.getByTestId("tools-menu").click();
    await page.getByTestId("automation").click();
    await expect(get("preview")).toContainText("PI_CODING_AGENT_DIR");
  };
  const mode = async (c: string) => {
    await get("mode").selectOption(c);
  };
  const run = async () => {
    await get("run").click();
  };
  const finished = async (c: string) => {
    await expect(get("status")).toContainText(c + " · completed 0");
  };
  return { get, open, mode, run, finished };
}
test("P-A08 P-A09 real Print and JSON previews, encrypted config and denial", async ({
  browserName: _browser,
}, info) => {
  await m1Desktop(
    async ({ launch, fixture, provider }) => {
      const { page, app } = await launch();
      const { open, get, run, mode, finished } = controls(page);
      await open();
      await get("stdin").fill("P14_STDIN");
      await get("messages").fill("中文\nsecond");
      await expect(get("preview")).toContainText("P14_STDIN");
      await page
        .locator("details")
        .filter({ has: get("key") })
        .locator("summary")
        .click();
      await get("key").fill("P14_ONCE_ONLY");
      await expect(get("preview")).not.toContainText("P14_ONCE_ONLY");
      await get("save").click();
      await expect(get("notice")).toContainText(/加密|encrypted/);
      const root = join(fixture.appData, "m0-2", "automation");
      const config = await readFile(join(root, (await readdir(root))[0], "run.sealed"));
      for (const v of ["P14_STDIN", "P14_ONCE_ONLY", "second"]) expect(config.includes(v)).toBe(false);
      await mode("version");
      await get("load").click();
      await expect(get("messages")).toHaveValue("中文\nsecond");
      await expect(get("key")).toHaveValue("");
      await app.evaluate(({ dialog, clipboard }) => {
        clipboard.writeText = async (value) => {
          if (!value.includes("--print") || value.includes("P14_ONCE_ONLY")) throw new Error("Invalid sample");
        };
        let n = 0;
        dialog.showMessageBox = async (...args: unknown[]) => {
          const { detail } = args.at(-1) as Electron.MessageBoxOptions;
          if (detail?.includes("P14_ONCE_ONLY")) throw new Error("Secret in approval");
          return { response: ++n === 2 ? 1 : 0, checkboxChecked: false };
        };
      });
      await get("copy").click();
      await expect(get("notice")).toContainText(/复制|Copied/);
      await run();
      await expect(get("error")).toContainText(/授权|denied/);
      expect(provider.requests).toHaveLength(0);
      provider.planText("first");
      provider.planText("P14_PRINT_REPLY");
      await page
        .locator("details")
        .filter({ has: get("key") })
        .locator("summary")
        .click();
      await get("key").fill("P14_ONCE_ONLY");
      await run();
      await finished("print");
      await expect(get("stream")).toContainText("P14_PRINT_REPLY");
      expect(JSON.stringify(provider.requests[0])).toContain("P14_STDIN");
      await mode("json");
      await get("messages").fill("JSON");
      provider.planText("P14_JSON_中文");
      await run();
      await finished("json");
      const frames = ((await get("stream").textContent()) ?? "")
        .trim()
        .split("\n")
        .map((v) => JSON.parse(v));
      expect(frames.at(-1).type).toBe("agent_settled");
      expect(JSON.stringify(frames)).toContain("P14_JSON_中文");
      await evidence(info, {
        print: provider.requests.length - 1,
        configBytes: config.length,
        deniedRequests: 0,
        frames: frames.map((e) => e.type),
      });
    },
    { nativeKeychain: true },
  );
});

test("P-A08 RPC-09 dialogs, notifications, live reconnect and persisted recovery", async ({
  browserName: _browser,
}, info) => {
  await m1Desktop(async ({ launch, fixture, provider }) => {
    const { page } = await launch();
    const { open, get, mode, run, finished } = controls(page);
    const extension = join(fixture.workspace, "p14.ts");
    await writeFile(
      extension,
      [
        "export default function(pi) {",
        'pi.registerCommand("p14",{description:"fixture", handler: async(_,ctx)=>{',
        'const u=ctx.ui; u.setTitle("P14_TITLE"); u.setStatus("test","P14_STATUS"); u.setWidget("hello",["P14_WIDGET"]);u.setEditorText("P14_EDITOR");',
        'const s=await u.select("P14_SELECT",["A","B"]); const c=await u.confirm("P14_CONFIRM","allow?");',
        'const i=await u.input("P14_INPUT");const e=await u.editor("P14_EDIT","seed");',
        'const x=await u.input("P14_CANCEL");u.notify([s,c,i,e,x===undefined].join("|")); }});',
        "}",
      ].join("\n"),
    );
    await open();
    await mode("rpc");
    await page
      .locator("details")
      .filter({ has: get("extensions") })
      .locator("summary")
      .click();
    await get("extensions").fill(extension);
    await run();
    const rpc = async (s: string) => {
      await page.getByTestId("rpc-input").fill(s);
      await page.getByTestId("rpc-send").click();
    };
    await expect(get("stream")).toContainText("sessionId");
    const discover = page.getByTestId("rpc-discover");
    await page.locator("details").filter({ has: discover }).locator("summary").click();
    await discover.click();
    await page.getByRole("button", { name: /\/p14 · extension/ }).click();
    await expect(page.getByTestId("rpc-input")).toHaveValue("/p14 ");
    await rpc("/p14");
    const prompt = get("question");
    const accept = async (text: string) => {
      await expect(prompt).toContainText(text);
      await prompt.locator("button").first().click();
    };
    await prompt.locator("select").selectOption("B");
    await accept("P14_SELECT");
    await accept("P14_CONFIRM");
    await expect(prompt).toContainText("P14_INPUT");
    await prompt.locator("textarea").fill("name");
    await accept("P14_INPUT");
    await expect(prompt).toContainText("P14_EDIT");
    await expect(prompt.locator("textarea")).toHaveValue("seed");
    await prompt.locator("textarea").fill("edited");
    await accept("P14_EDIT");
    await expect(prompt).toContainText("P14_CANCEL");
    await prompt.locator("button").last().click();
    await expect(get("stream")).toContainText("B|true|name|edited|true");
    const ui = ((await get("stream").textContent()) ?? "")
      .trim()
      .split("\n")
      .map((v) => JSON.parse(v))
      .filter((e) => e.type === "extension_ui_request");
    expect(new Set(ui.map((e) => e.method)).size).toBe(9);
    await get("close").click();
    await open();
    await expect(get("stream")).toContainText("P14_TITLE");
    provider.planText("P14_PERSISTED");
    await rpc("persistent question");
    await expect(get("stream")).toContainText("agent_settled");
    await get("finish").click();
    await finished("rpc");
    await get("restore").click();
    await run();
    await expect(get("status")).toContainText("running");
    await page.getByTestId("rpc-kind").selectOption("get_messages");
    await page.getByTestId("rpc-send").click();
    await expect(get("stream")).toContainText("P14_PERSISTED");
    await get("stop").click();
    await expect(get("status")).toContainText("cancelled");
    await evidence(info, {
      methods: ui.map((e) => e.method),
      savedMessages: true,
      modelCalls: provider.requests.length,
    });
    expect(provider.requests).toHaveLength(1);
  });
});

test("P-A09 changed approval, cancelled native runs and crash do not replay", async ({
  browserName: _browser,
}, info) => {
  await m1Desktop(async ({ launch, fixture, provider }) => {
    const { app, page } = await launch();
    const { open, get, mode, run } = controls(page);
    await open();
    await mode("print");
    await get("stdinFile").fill("sample.txt");
    await app.evaluate(
      ({ dialog }, file) => {
        let change = true;
        dialog.showMessageBox = async () => {
          if (change) {
            change = false;
            process.getBuiltinModule("node:fs").writeFileSync(file, "SWAPPED");
          }
          return { response: 0, checkboxChecked: false };
        };
      },
      join(fixture.workspace, "sample.txt"),
    );
    await run();
    await expect(get("error")).toContainText("changed");
    expect(provider.requests.length).toBe(0);
    provider.planText("partial response", new Promise(() => {}));
    await run();
    await expect.poll(() => provider.requests.length).toBe(1);
    await get("stop").click();
    await expect(get("status")).toContainText("cancelled");
    await mode("json");
    await get("messages").fill("interrupt");
    provider.planText("crash", new Promise(() => {}));
    await run();
    await expect.poll(() => provider.requests.length).toBe(2);
    const exited = app.waitForEvent("close");
    app.process().kill("SIGKILL");
    await exited;
    const relaunch = await launch();
    const next = controls(relaunch.page);
    await next.open();
    await expect(next.get("run")).toBeDisabled();
    await relaunch.page
      .getByRole("alert")
      .getByRole("button", { name: /已核对|Reviewed/ })
      .click();
    await expect(next.get("run")).toBeEnabled();
    expect(provider.requests.length).toBe(2);
    await evidence(info, { changedRequests: 0, interrupted: 2, replays: 0 });
  });
});

test("P-A08 F51 F56 F58 management CLI and separate user install, update and reinstall", async ({
  browserName: _browser,
}, info) => {
  test.setTimeout(180000);
  await m1Desktop(
    async ({ launch, fixture }) => {
      const { page, app } = await launch(false);
      const { open, get, mode, run, finished } = controls(page);
      await open();
      await mode("version");
      await run();
      await finished("version");
      await expect(get("stream")).toContainText("1.8.0");
      await mode("help");
      await run();
      await finished("help");
      await expect(get("stream")).toContainText("--no-mcp");
      await mode("mcp list");
      await get("args").fill("--json");
      await run();
      await finished("mcp list");
      JSON.parse((await get("stream").textContent()) ?? "");
      await mode("auth check");
      await page
        .locator("details")
        .filter({ has: get("env") })
        .locator("summary")
        .click();
      await get("env").fill("OPENAI_API_KEY");
      await get("args").fill("--provider\nopenai\n--json\n--no-refresh");
      await run();
      await finished("auth check");
      await expect(get("stream")).not.toContainText("P14_SECRET_AUTH");
      await mode("auth print-api-key");
      await get("args").fill("--provider\nopenai");
      await app.evaluate(({ dialog }) => {
        let n = 0;
        dialog.showMessageBox = async () => ({ response: ++n === 2 ? 1 : 0, checkboxChecked: false });
      });
      await run();
      await expect(get("error")).toContainText(/授权|denied/);
      await expect(page.getByTestId("compatibility-screen")).toHaveCount(0);
      await mode("version");
      await page
        .locator("details")
        .filter({ has: page.getByTestId("cli-install") })
        .locator("summary")
        .click();
      const executable = join(fixture.workspace, "hadis-pi", "pi");
      const versions = [];
      let prior = "";
      for (const op of ["install", "update", "reinstall"]) {
        await page.getByTestId("cli-" + op).click();
        await expect
          .poll(async () => (existsSync(executable) ? await readFile(executable, "utf8") : ""), { timeout: 45000 })
          .not.toBe(prior);
        prior = await readFile(executable, "utf8");
        await expect(get("notice")).toContainText("Pi 1.8.0");
        const env = { PATH: "/usr/bin:/bin", HOME: fixture.workspace, PI_OFFLINE: "1" };
        const result = await exec(executable, ["--version"], { env, cwd: fixture.workspace });
        versions.push(result.stdout.trim());
      }
      expect(versions).toEqual(["1.8.0", "1.8.0", "1.8.0"]);
      await evidence(info, { versions, authPrintDenied: true, path: "/usr/bin:/bin" });
    },
    { environment: { OPENAI_API_KEY: "P14_SECRET_AUTH" } },
  );
});

test("P-A08 F30 F59 approved /llama opens the real local router menu without loading a model", async ({
  browserName: _browser,
}, info) => {
  const paths: string[] = [];
  const server = createServer((req, res) => {
    const path = req.url ?? "";
    paths.push(path);
    res.setHeader("content-type", "application/json");
    if (path === "/models")
      res.end(
        JSON.stringify({
          data: [
            { id: "alpha-hot", status: { value: "loaded" } },
            { id: "beta-cold", status: { value: "unloaded" } },
          ],
        }),
      );
    else if (path.startsWith("/props")) res.end(JSON.stringify({ models_autoload: true }));
    else {
      res.statusCode = 404;
      res.end("{}");
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing router address.");
  try {
    await m1Desktop(
      async ({ launch, provider }) => {
        const { page } = await launch();
        await page.getByTestId("session-menu").click();
        await page.getByRole("button", { name: /^(命令|Commands)$/ }).click();
        await page.getByRole("button", { name: "/llama · Pi TUI" }).click();
        const { get, run } = controls(page);
        await expect(get("slash")).toHaveValue("/llama");
        await page
          .locator("details")
          .filter({ has: get("env") })
          .locator("summary")
          .click();
        await get("env").fill("LLAMA_BASE_URL");
        await run();
        const screen = page.getByTestId("compatibility-screen");
        await expect(screen).toBeVisible();
        await page.getByTestId("insert-pi-draft").click();
        await expect(screen).toContainText("/llama");
        await page.keyboard.press("Enter");
        await expect(screen).toContainText("alpha-hot");
        await expect(screen).toContainText("beta-cold");
        expect(paths).toContain("/models");
        expect(paths).not.toContain("/models/load");
        expect(provider.requests).toHaveLength(0);
        await page.getByRole("button", { name: /Close terminal|关闭终端/ }).click();
        await expect(screen).toHaveCount(0);
        await evidence(info, {
          paths,
          approvedDraft: "/llama",
          loaded: "alpha-hot",
          unloaded: "beta-cold",
          providerCalls: 0,
        });
      },
      { environment: { LLAMA_BASE_URL: "http://127.0.0.1:" + address.port } },
    );
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
