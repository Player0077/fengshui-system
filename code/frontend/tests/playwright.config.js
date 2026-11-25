import { defineConfig } from '@playwright/test';

const CHROMIUM = process.env.CHROMIUM_PATH
  || `${process.env.HOME}/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome`;

export default defineConfig({
  testDir: '.',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:8321',
    headless: true,
    launchOptions: { executablePath: CHROMIUM },
  },
  webServer: {
    command: 'python3 -m http.server 8321',
    url: 'http://127.0.0.1:8321/',
    reuseExistingServer: true,
    cwd: '..',
    timeout: 15_000,
  },
});
