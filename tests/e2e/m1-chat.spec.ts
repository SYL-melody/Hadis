import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";
import { MARKERS, userText } from "../support/pa11.js";

test("P-A02 queues through Pi, retries and reconnects, then discards late chunks after Stop", async () => {
  await m1Desktop(async ({ provider, launch }) => {
    const { page } = await launch();
    const status = page.getByTestId("status");
    const activity = page.getByTestId("tool-activity");
    const gate = Promise.withResolvers<void>();
    const read = provider.planRead("sample.txt", "First response after the fixture read", gate.promise);
    provider.planText("Steering was received");
    provider.planError(400, "The model is overloaded");
    provider.planText("Follow-up returned after one retry");
    await page.getByTestId("new").click();
    await send(page, "Start the queued conversation");
    await expect(page.getByTestId("stream")).toBeVisible();
    await page.getByTestId("prompt").fill("Steer with this message");
    await page.getByTestId("steer").click();
    await expect(page.getByTestId("queue-steering")).toContainText("Steer with this message");
    await page.getByTestId("prompt").fill("Send this after the current work");
    await page.getByTestId("follow-up").click();
    await expect(page.getByTestId("queue-followUp")).toContainText("Send this after the current work");
    await page.reload();
    await expect(page.getByTestId("queue-steering")).toContainText("Steer with this message");
    await expect(page.getByTestId("queue-followUp")).toContainText("Send this after the current work");
    gate.resolve();
    await expect(status).toHaveAttribute("data-activity", "retrying");
    await completed(page, "Follow-up returned after one retry");
    await expect(status).toHaveAttribute("data-retries", "1");
    const users = provider.requests.map(({ messages }) => messages.filter(({ role }) => role === "user").map(({ content }) => userText(content)));
    expect(users).toHaveLength(5);
    expect(users[2].at(-1)).toBe("Steer with this message");
    expect(users[3].at(-1)).toBe("Send this after the current work");
    expect(users[4]).toEqual(users[3]);
    const toolResult = provider.requests[1].messages.find(({ tool_call_id }) => tool_call_id === read.id);
    expect(toolResult?.content).toEqual(expect.stringContaining(MARKERS.file));
    await activity.locator("summary").first().click();
    await expect(activity).toContainText(MARKERS.file);

    const stop = Promise.withResolvers<void>();
    provider.planText("The model streams. M1_FORBIDDEN_LATE_CHUNK", stop.promise);
    await send(page, "Start the turn that will stop");
    await expect(page.getByTestId("stream")).toBeVisible();
    await page.getByTestId("prompt").fill("Return this to the draft on stop");
    await page.getByTestId("follow-up").click();
    await expect(page.getByTestId("queue-followUp")).toContainText("Return this to the draft on stop");
    await page.getByTestId("stop").click();
    await expect(status).toHaveAttribute("data-result", "cancelled");
    await expect(page.getByTestId("prompt")).toHaveValue("Return this to the draft on stop");
    stop.resolve();
    provider.planText("Fresh response after cancellation");
    await send(page, "Fresh turn");
    await completed(page, "Fresh response after cancellation");
    await expect(page.getByText("M1_FORBIDDEN_LATE_CHUNK")).toHaveCount(0);
    await expect(activity).toContainText(MARKERS.file);
    const lateWire = JSON.stringify(provider.requests.at(-1));
    expect(lateWire).not.toContain("M1_FORBIDDEN_LATE_CHUNK");
    expect(lateWire).not.toContain("Return this to the draft on stop");
    await evidence(test.info(), { users, retryAttempts: 1, toolResult, final: "completed", cancelledQueuedDraftRecovered: true });
  });
});

test("P-A03 rejects stale and denied writes, applies reviewed bytes and checks undo conflicts", async () => {
  await m1Desktop(async ({ fixture, provider, launch }) => {
    const { app, page } = await launch();
    const status = page.getByTestId("status");
    const file = join(fixture.workspace, "sample.txt");
    const before = "M1 original UTF-8 text\n";
    const reviewed = "M1 approved UTF-8 text\n";
    const external = "M1 externally edited text\n";
    await writeFile(file, before);
    await page.getByTestId("new-menu").click();
    await page.getByTestId("new-edit").click();
    const previews: string[] = [];
    async function request(content: string, response: number, change?: string, path = "sample.txt") {
      await app.evaluate(({ dialog }) => {
        const state = globalThis as typeof globalThis & { m1Preview?: string; m1Decide?: (response: number) => void };
        state.m1Preview = undefined;
        dialog.showMessageBox = (...args: unknown[]) => {
          state.m1Preview = (args.at(-1) as Electron.MessageBoxOptions).detail;
          return new Promise((resolve) => { state.m1Decide = (response) => resolve({ response, checkboxChecked: false }); });
        };
      });
      const round = provider.planTool("write", { path, content }, "Finished checking the write result");
      await send(page, "Propose writing the named fixture");
      await expect(status).toHaveAttribute("data-activity", "approval");
      await expect.poll(async () => app.evaluate(() => (globalThis as { m1Preview?: string }).m1Preview)).toContain(JSON.stringify(content));
      if (change) await writeFile(file, change);
      const detail = await app.evaluate((_, decision) => {
        const state = globalThis as typeof globalThis & { m1Preview?: string; m1Decide?: (response: number) => void };
        state.m1Decide?.(decision);
        return state.m1Preview ?? "";
      }, response);
      previews.push(detail);
      expect(detail).toContain(JSON.stringify(path));
      await completed(page, round.response);
      const wire = provider.requests.at(-1)?.messages.at(-1);
      expect(wire?.tool_call_id).toBe(round.id);
      return wire?.content;
    }
    const stale = await request(reviewed, 0, external);
    expect(stale).toEqual(expect.stringContaining("version has changed"));
    expect(await readFile(file, "utf8")).toBe(external);
    const denied = await request(reviewed, 1);
    expect(denied).toEqual(expect.stringMatching(/denied|rejected/i));
    expect(await readFile(file, "utf8")).toBe(external);
    const applied = await request(reviewed, 0);
    expect(applied).toEqual(expect.stringMatching(/Successfully wrote/i));
    expect(await readFile(file, "utf8")).toBe(reviewed);
    const changes = page.locator(".file-change");
    await changes.first().locator("summary").click();
    await expect(changes.first()).toContainText(external);
    await expect(changes.first()).toContainText(reviewed);
    await changes.first().getByTestId("undo-change").click();
    await expect(changes.first().getByTestId("undo-change")).toHaveCount(0);
    expect(await readFile(file, "utf8")).toBe(external);

    await request(reviewed, 0);
    await writeFile(file, before);
    await changes.last().locator("summary").click();
    await changes.last().getByTestId("undo-change").click();
    await expect(page.getByRole("alert")).toContainText("Undo conflict");
    expect(await readFile(file, "utf8")).toBe(before);

    const created = join(fixture.workspace, "new-fixture.txt");
    const createdResult = await request(reviewed, 0, undefined, "new-fixture.txt");
    expect(createdResult).toEqual(expect.stringMatching(/Successfully wrote/i));
    expect(await readFile(created, "utf8")).toBe(reviewed);
    await changes.last().locator("summary").click();
    await changes.last().getByTestId("undo-change").click();
    await expect(changes.last().getByTestId("undo-change")).toHaveCount(0);
    await expect(readFile(created, "utf8")).rejects.toHaveProperty("code", "ENOENT");
    await evidence(test.info(), { previews, stale, denied, applied, conflictPreserved: before, createdResult, createdRemovedOnUndo: true });
  });
});

test("P02 previews selected attachments and preserves a draft when the model rejects an image", async () => {
  await m1Desktop(async ({ provider, launch }) => {
    const { page } = await launch();
    await page.getByTestId("new").click();
    await expect(page.getByTestId("status")).toHaveAttribute("data-session-id", /[0-9a-f-]{36}/);
    const input = page.getByTestId("attachment-input");
    const text = "M1 attached fixture content";
    await input.setInputFiles([
      { name: "fixture.txt", mimeType: "text/plain", buffer: Buffer.from(text) },
      { name: "fixture.png", mimeType: "image/png", buffer: Buffer.from([137, 80, 78, 71]) },
    ]);
    const attachments = page.locator(".attachments");
    await attachments.getByText("fixture.txt").click();
    await expect(attachments).toContainText(text);
    await send(page, "Read my attachment");
    await expect(page.getByRole("alert")).toContainText("do not allow image attachments");
    await expect(page.getByTestId("prompt")).toHaveValue("Read my attachment");
    expect(provider.requests).toHaveLength(0);
    await attachments.getByRole("button", { name: /fixture.png/ }).click();
    provider.planText("The model received the explicit text attachment");
    await page.getByTestId("send").click();
    await completed(page, "The model received the explicit text attachment");
    const content = userText(provider.requests[0].messages.at(-1)?.content);
    expect(content).toEqual(expect.stringContaining(text));
    await evidence(test.info(), { content, imageRejectedBeforeNetwork: true });
  });
});
