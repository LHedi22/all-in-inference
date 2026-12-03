import { expect, test } from "@playwright/test";
import { playGame } from "./helpers";

// The DEMO table needs no backend (ALLOW_DEMO_TABLE=1 in playwright.config.ts).

test.describe("rehearsal (DEMO) — no backend", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("a player plays a full game on a phone and gets a result card", async ({ page }) => {
    await playGame(page, "DEMO");
    await expect(page.getByRole("button", { name: /Share my card|Printing your card/ })).toBeVisible();
    // nothing on the page scrolls sideways
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});

test("the hand screen fits a 320 px phone and has a mute toggle", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/play/DEMO");
  await page.getByRole("button", { name: "Yes" }).click();
  await page.getByRole("button", { name: "Skip practice" }).click();
  await expect(page.getByRole("heading", { name: "Hand 1 of 5" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Sound (off|on)/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("the rehearsal board streams players in", async ({ page }) => {
  await page.goto("/host/DEMO");
  await expect(page.getByText("SCAN TO PLAY")).toBeVisible();
  const tile = page.locator("text=players").first().locator("..");
  const count = async () => Number((await tile.locator(".sr-only").innerText()).replace(/\D+/g, ""));
  const before = await count();
  await expect.poll(count, { timeout: 10_000 }).toBeGreaterThan(before);
  await page.getByRole("button", { name: "Include flagged responses" }).click();
  await expect(page.getByText(/incl\. \d+ flagged|n = \d+/).first()).toBeVisible();
});

test("the back room's three doors each run a simulation", async ({ page }) => {
  await page.goto("/host/DEMO/lab");
  await expect(page.getByText(/intervals captured the true mean/).first()).toBeVisible();
  await page.getByRole("tab", { name: /False Alarms/ }).click();
  await expect(page.getByText(/one-sided t tests rejected/)).toBeVisible();
  await page.getByRole("tab", { name: /House Odds/ }).click();
  await expect(page.getByText(/simulated deals against a random hand/)).toBeVisible({ timeout: 30_000 });
});

test("an unknown page shows the casino 404", async ({ page }) => {
  const res = await page.goto("/no-such-room");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "WRONG DOOR" })).toBeAttached();
  await expect(page.getByRole("heading", { level: 2, name: /This room doesn.t exist/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to the lobby" })).toBeVisible();
});
