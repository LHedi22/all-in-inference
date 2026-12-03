import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { playGame } from "./helpers";

/** WCAG 2.1 A/AA rules; any violation fails with a readable list. */
async function expectNoViolations(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const report = violations.map(
    (v) => `${v.id} (${v.impact}): ${v.help}\n${v.nodes.slice(0, 5).map((n) => `   ${n.target.join(" ")} — ${n.failureSummary?.split("\n")[1]?.trim() ?? ""}`).join("\n")}`,
  );
  expect(report, `${label}\n${report.join("\n")}`).toEqual([]);
}

test.describe("accessibility (axe, WCAG 2.1 AA)", () => {
  test.use({ reducedMotion: "reduce" }); // scan settled states, not mid-animation colours

  for (const [path, label] of [
    ["/", "lobby"],
    ["/host/login", "host login"],
    ["/styleguide", "styleguide"],
    ["/no-such-room", "404"],
  ] as const) {
    test(`${label} (${path})`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expectNoViolations(page, label);
    });
  }

  test("player flow: seat, hand, result (phone)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/play/DEMO");
    await expect(page.getByRole("button", { name: "Yes" })).toBeVisible();
    await expectNoViolations(page, "seat");
    await page.getByRole("button", { name: "Yes" }).click();
    await expect(page.getByRole("heading", { name: "Practice hand" })).toBeVisible();
    await expectNoViolations(page, "practice hand");
    await page.getByRole("button", { name: "Skip practice" }).click();
    await expect(page.getByRole("heading", { name: "Hand 1 of 5" })).toBeVisible();
    await page.waitForTimeout(800);
    await expectNoViolations(page, "hand 1");
    await playGame(page, "DEMO");
    await page.waitForTimeout(800);
    await expectNoViolations(page, "result card");
  });

  test("board and close-table dialog", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/host/DEMO");
    await expect(page.getByText("SCAN TO PLAY")).toBeVisible();
    await expectNoViolations(page, "board");
    await page.getByRole("button", { name: "Close table" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoViolations(page, "close dialog");
  });

  test("back room, all three doors", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/host/DEMO/lab");
    await expect(page.getByText(/intervals captured the true mean/).first()).toBeVisible();
    await expectNoViolations(page, "coverage");
    await page.getByRole("tab", { name: /False Alarms/ }).click();
    await expect(page.getByText(/one-sided t tests rejected/)).toBeVisible();
    await expectNoViolations(page, "false alarms");
    await page.getByRole("tab", { name: /House Odds/ }).click();
    await expect(page.getByText(/simulated deals against a random hand/)).toBeVisible({ timeout: 30_000 });
    await expectNoViolations(page, "house odds");
  });
});

test("a whole game can be played with the keyboard alone", async ({ page }) => {
  await playGame(page, "DEMO", { keyboardOnly: true });
  // focus lands on the result heading so screen readers start there
  await expect(page.locator(":focus")).toHaveText(/Calibrated Pro|Overconfident Shark|Cautious Rock|Lucky Gambler/);
});

test("focus is always visible on interactive elements (lobby)", async ({ page }) => {
  await page.goto("/");
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    const visible = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return true;
      const s = getComputedStyle(el);
      return s.outlineStyle !== "none" || s.boxShadow !== "none";
    });
    expect(visible, `focus ring on tab stop ${i + 1}`).toBe(true);
  }
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("no flicker, chase or pulse animations run", async ({ page }) => {
    await page.goto("/host/DEMO");
    await expect(page.getByText("SCAN TO PLAY")).toBeVisible();
    const running = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("*")]
        .map((el) => getComputedStyle(el))
        .filter((s) => s.animationName !== "none" && s.animationDuration !== "0s" && s.animationPlayState === "running")
        .map((s) => `${s.animationName} ${s.animationDuration} ×${s.animationIterationCount}`),
    );
    // only finite, near-instant animations may remain
    expect(running.filter((r) => r.includes("infinite"))).toEqual([]);
  });
});
