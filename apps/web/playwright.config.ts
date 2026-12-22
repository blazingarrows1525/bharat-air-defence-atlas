import fs from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const windowsChromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const useLocalChrome = fs.existsSync(windowsChromePath);

// Set E2E_PORT when another program already holds 3005: a server found there is reused as is.
const port = process.env.E2E_PORT ?? "3005";
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    ...(useLocalChrome
      ? {
          launchOptions: {
            executablePath: windowsChromePath,
          },
        }
      : {}),
  },
  projects: [
    {
      name: "desktop-chrome",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 5"], viewport: { width: 360, height: 800 } },
    },
  ],
  webServer: {
    command: `pnpm start -p ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
