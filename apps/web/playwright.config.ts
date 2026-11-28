import fs from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const windowsChromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const useLocalChrome = fs.existsSync(windowsChromePath);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3005",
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
    command: "pnpm start -p 3005",
    url: "http://127.0.0.1:3005",
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
