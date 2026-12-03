import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { playGame } from "./helpers";

/**
 * The real flow against Supabase: host creates a table → a player plays → the row appears on the
 * live board. Opt-in: needs .env.local plus E2E_HOST_EMAIL (an existing host account). The host is
 * signed in with a one-time admin link (no email is sent); the table is deleted afterwards.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.E2E_HOST_EMAIL;

test.describe("live table (Supabase)", () => {
  test.skip(!url || !serviceKey || !email, "set E2E_HOST_EMAIL and the Supabase keys in .env.local to run");
  const admin = createClient(url ?? "http://x", serviceKey ?? "x", { auth: { persistSession: false } });
  const created: string[] = [];

  test.afterAll(async () => {
    for (const code of created) await admin.from("sessions").delete().eq("code", code);
  });

  test("create a table → play → it appears on the board; offline switch works", async ({ browser }) => {
    const host = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: email! });
    expect(error).toBeNull();
    await host.goto(`/auth/confirm?token_hash=${data.properties!.hashed_token}&type=magiclink&next=/host`);
    await expect(host.getByRole("button", { name: "Open a new table" })).toBeVisible();

    await host.getByLabel("Table name").fill(`E2E ${new Date().toISOString().slice(0, 16)}`);
    await host.getByRole("button", { name: "Open a new table" }).click();
    await host.waitForURL(/\/host\?new=/);
    const code = new URL(host.url()).searchParams.get("new")!;
    created.push(code);

    await host.goto(`/host/${code}`);
    await expect(host.getByRole("status").filter({ hasText: "Live" })).toBeVisible({ timeout: 20_000 });
    await expect(host.getByText(/Waiting for the first player/)).toBeVisible();

    const player = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await playGame(player, code);
    const submittedAt = Date.now();

    const tile = host.locator("text=players").first().locator("..");
    await expect(tile.locator(".sr-only")).toHaveText(/players: 1/);
    expect(Date.now() - submittedAt).toBeLessThan(5_000);
    await expect(host.getByText(/Waiting for the first player/)).toHaveCount(0);

    // Wi-Fi drops on the host: the board says so at once
    await host.context().setOffline(true);
    await expect(host.getByRole("alert").filter({ hasText: "Lost the live connection" })).toBeVisible();

    // an answer arrives while the host is offline (Realtime won't replay it)…
    const player2 = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await player2.setExtraHTTPHeaders({ "x-forwarded-for": "203.0.113.77" });
    await playGame(player2, code, { estimates: [20, 80, 50, 50, 50] });

    // …and the board catches up when the Wi-Fi is back
    await host.context().setOffline(false);
    await expect(tile.locator(".sr-only")).toHaveText(/players: 2/, { timeout: 20_000 });
    await expect(host.getByRole("alert").filter({ hasText: "Lost the live connection" })).toHaveCount(0);

    // the offline rehearsal class can be switched in, clearly labelled, and back out
    await host.getByRole("button", { name: "Offline rehearsal" }).click();
    await expect(host.getByText("Offline rehearsal data — not this table")).toBeVisible();
    await expect(host.getByRole("note")).toContainText("not this room");
    await expect(host.getByRole("link", { name: "Export CSV" })).toHaveCount(0);
    await host.getByRole("button", { name: "Live table" }).click();
    await expect(tile.locator(".sr-only")).toHaveText(/players: 2/);
  });
});
