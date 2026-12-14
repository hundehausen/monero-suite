import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

/** Repo root (parent of this e2e/ directory). */
const repoRoot = path.join(__dirname, "..");
const localUrl = `http://localhost:${process.env.PORT ?? 3000}`;

export default defineConfig({
  testDir: __dirname,
  testMatch: "**/*.e2e.spec.ts",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  outputDir: path.join(__dirname, "test-results"),
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? localUrl,
    trace: "on-first-retry",
    ...devices["Desktop Chrome"],
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "pnpm start",
    cwd: repoRoot,
    url: localUrl,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
