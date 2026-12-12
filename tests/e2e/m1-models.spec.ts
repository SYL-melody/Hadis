import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { startFakeProvider } from "../support/fake-provider.js";
import { completed, evidence, m1Desktop, send } from "../support/m1-desktop.js";
import { MARKERS, userText } from "../support/pa11.js";

test("P07 tests explicit profiles, keeps a working revision on failure and restores native model settings", async () => {
  const secondary = await startFakeProvider();
  try {
    await m1Desktop(async ({ fixture, provider, launch, close }) => {
      const { page } = await launch(false);
      const settings = page.getByTestId("model-settings");
      const profile = settings.getByTestId("model-profile");
      await expect(page.getByTestId("new")).toBeDisabled();
      await page.getByTestId("settings-menu").click();
      await page.getByTestId("models-menu").click();
      async function fill(name: string, endpoint: string) {
        await settings.getByTestId("profile-name").fill(name);
        await settings.getByTestId("profile-endpoint").fill(endpoint);
        await settings.getByTestId("profile-model").fill("shared-local-id");
      }
      await fill("First local model", provider.endpoint);
      await settings.getByLabel(/Accepts images|接受图片/).check();
      await settings.getByLabel(/Supports thinking levels|支持思考级别/).check();
      provider.planText("First connection confirmed");
      await settings.getByTestId("connect-model").click();
      const first = profile.locator("option", { hasText: "First local model" });
      await expect(first).toHaveCount(1);
      const firstId = await first.getAttribute("value") ?? "";
      await profile.selectOption(firstId);
      const verified = await settings.getByTestId("model-verified").textContent();
      const probe = provider.requests[0];
      expect(probe.model).toBe("shared-local-id");
      expect(probe.messages).toHaveLength(1);
      expect(userText(probe.messages[0].content)).toContain("Hadis connection test");
      expect(probe.tools).toBeUndefined();

      await fill("Failed edit", secondary.endpoint);
      secondary.planError(401, "Synthetic failed connection");
      await settings.getByTestId("connect-model").click();
      await expect(page.getByRole("alert")).toContainText("did not return a usable streaming reply");
      await expect(first).toHaveCount(1);
      await expect(settings.getByTestId("model-verified")).toHaveText(verified ?? "");
      await profile.selectOption("");
      await fill("Second local model", secondary.endpoint);
      secondary.planText("Second connection confirmed");
      await settings.getByTestId("connect-model").click();
      const second = profile.locator("option", { hasText: "Second local model" });
      await expect(second).toHaveCount(1);
      const secondId = await second.getAttribute("value") ?? "";
      expect(secondId).not.toBe(firstId);
      await settings.getByTestId("model-scope").fill(`${firstId}/shared-local-id:low\n${secondId}/shared-local-id`);
      await settings.getByTestId("save-model-scope").click();
      await expect.poll(async () => page.evaluate(() => window.hadis.invoke({ action: "snapshot" }))).toMatchObject({
        ok: true, library: { preferences: { enabledModels: [`${firstId}/shared-local-id:low`, `${secondId}/shared-local-id`] } },
      });
      await page.keyboard.press("Escape");
      await page.getByTestId("new").click();
      const selection = page.getByTestId("active-model");
      const thinking = page.getByTestId("thinking");
      await expect(selection).toHaveValue(firstId);
      await expect(thinking).toHaveValue("low");
      await thinking.selectOption("medium");
      await expect(thinking).toHaveValue("medium");
      const modelActions = page.locator(".model-controls summary");
      await modelActions.click();
      await page.getByTestId("save-model-default").click();
      await page.getByTestId("save-model-thinking").click();
      await modelActions.click();
      await expect(thinking).toHaveValue("medium");

      const image = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC";
      await page.getByTestId("attachment-input").setInputFiles({ name: "pixel.png", mimeType: "image/png", buffer: Buffer.from(image, "base64") });
      await expect(page.locator(".attachments")).toContainText("pixel.png");
      provider.planText("The configured image model replied");
      await send(page, "Inspect the synthetic pixel");
      await completed(page, "The configured image model replied");
      const actual = provider.requests[1];
      expect(actual.model).toBe("shared-local-id");
      expect(actual.reasoning_effort).toBe("medium");
      expect(JSON.stringify(actual.messages)).toContain(`data:image/png;base64,${image}`);
      expect(JSON.stringify(actual.messages)).toContain(MARKERS.agents);
      const id = await page.getByTestId("status").getAttribute("data-session-id");

      await modelActions.click();
      await page.getByTestId("cycle-model").click();
      await expect(selection).toHaveValue(secondId);
      await expect(thinking).toHaveValue("off");
      secondary.planText("The second endpoint received the chat");
      await send(page, "Use the second provider");
      await completed(page, "The second endpoint received the chat");
      expect(secondary.requests.at(-1)?.model).toBe("shared-local-id");
      await close();

      const reopened = await launch(false);
      await reopened.page.getByTestId("search-menu").click();
      await reopened.page.getByTestId("saved").selectOption(id ?? "");
      await reopened.page.getByTestId("restore").click();
      await expect(reopened.page.getByTestId("active-model")).toHaveValue(secondId);
      await close();

      const withoutSecond = await launch(false);
      const savedSettings = withoutSecond.page.getByTestId("model-settings");
      await withoutSecond.page.getByTestId("settings-menu").click();
      await withoutSecond.page.getByTestId("models-menu").click();
      await savedSettings.getByTestId("model-profile").selectOption(secondId);
      await savedSettings.getByTestId("remove-model").click();
      await expect(savedSettings.locator("option", { hasText: "Second local model" })).toHaveCount(0);
      await withoutSecond.page.keyboard.press("Escape");
      await withoutSecond.page.getByTestId("search-menu").click();
      await withoutSecond.page.getByTestId("restore").click();
      await expect(withoutSecond.page.getByTestId("active-model")).toHaveValue(firstId);
      await expect(withoutSecond.page.getByTestId("model-notice")).toContainText("Could not restore model");
      await withoutSecond.page.getByTestId("new").click();
      await expect(withoutSecond.page.getByTestId("thinking")).toHaveValue("medium");
      const storage = await readFile(join(fixture.appData, "m0-2", "workbench.sqlite"));
      expect(storage.includes("hadis-synthetic-key")).toBe(false);
      secondary.assertDrained();
      await evidence(test.info(), { probe, firstId, secondId, preservedVerifiedRevision: verified,
        actualModel: actual.model, reasoning: actual.reasoning_effort, imageReceived: true,
        restoredSavedSelection: true, fallbackReported: true, syntheticAuthStored: false });
    });
  } finally {
    await secondary.close();
  }
});
