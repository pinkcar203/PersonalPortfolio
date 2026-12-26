import { defineConfig, devices } from "@playwright/test";

const gl = { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] };

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 20_000 },
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: "http://localhost:4173/PersonalPortfolio/" },
  webServer: { command: "node scripts/serve.mjs", url: "http://localhost:4173/PersonalPortfolio/", reuseExistingServer: !process.env.CI },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions: gl } },
    { name: "phone", use: { ...devices["Pixel 7"], launchOptions: gl } },
  ],
});
