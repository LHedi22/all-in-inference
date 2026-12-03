import { defineConfig } from "@playwright/test";

// Secrets for the opt-in live test (never printed). Missing file = demo-only run.
try {
  process.loadEnvFile(".env.local");
} catch {}

const PORT = Number(process.env.E2E_PORT ?? 3100);

/**
 * End-to-end tests run against a production build with the DEMO table enabled.
 *   pnpm test:e2e                       demo + accessibility specs (no backend needed)
 *   E2E_HOST_EMAIL=… pnpm test:e2e      also the live spec against Supabase (.env.local)
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 2,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  webServer: {
    command: `pnpm build && pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: { ALLOW_DEMO_TABLE: "1" },
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
