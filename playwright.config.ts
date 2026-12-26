import { defineConfig, devices } from "@playwright/test";

const gl = { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] };

export default defineConfig({
  testDir: "tests/e2e",
  timeout: process.env.CI ? 120_000 : 60_000,
  expect: { timeout: process.env.CI ? 40_000 : 20_000 },
  // CI has no graphics card, so it draws one city at a time.
  workers: process.env.CI ? 1 : 2,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: "http://localhost:4173/PersonalPortfolio/" },
  webServer: { command: "node scripts/serve.mjs", url: "http://localhost:4173/PersonalPortfolio/", reuseExistingServer: !process.env.CI },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions: gl } },
    { name: "phone", use: { ...devices["Pixel 7"], launchOptions: gl } },
  ],
});
