import { expect, type Page } from "@playwright/test";

/**
 * Plays a full game at /play/<code>: seat, skip the practice hand, five hands with a set
 * estimate and a call/fold, then waits for the result card. Waits ~1.8 s per hand so the
 * row is not flagged as rushed.
 */
export async function playGame(page: Page, code: string, opts: { estimates?: number[]; keyboardOnly?: boolean } = {}) {
  const estimates = opts.estimates ?? [70, 40, 30, 55, 45];
  await page.goto(`/play/${code}`);
  if (opts.keyboardOnly) {
    await page.getByRole("button", { name: "Yes" }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Skip practice" }).focus();
    await page.keyboard.press("Enter");
  } else {
    await page.getByRole("button", { name: "Yes" }).click();
    await page.getByRole("button", { name: "Skip practice" }).click();
  }
  for (let h = 0; h < 5; h++) {
    await expect(page.getByRole("heading", { name: `Hand ${h + 1} of 5` })).toBeVisible();
    const slider = page.locator('input[type="range"]');
    await slider.focus();
    // keyboard sets the estimate: Home → 0, then ArrowUp to the target
    await page.keyboard.press("Home");
    for (let i = 0; i < estimates[h]; i++) await page.keyboard.press("ArrowUp");
    const call = page.getByRole("button", { name: "Call", exact: true });
    await expect(call).toBeEnabled();
    await page.waitForTimeout(1800);
    if (opts.keyboardOnly) {
      await call.focus();
      await page.keyboard.press("Enter");
    } else {
      await (h % 2 ? page.getByRole("button", { name: "Fold", exact: true }) : call).click();
    }
  }
  await expect(page.getByText("Your profile", { exact: true })).toBeVisible({ timeout: 30_000 });
}
