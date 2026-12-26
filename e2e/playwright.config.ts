import { defineConfig, devices } from '@playwright/test';
import * as os from 'node:os';
import { env } from './src/config/env';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    [
      'allure-playwright',
      {
        resultsDir: 'allure-results',
        detail: true,
        suiteTitle: true,
        environmentInfo: {
          ENV: env.envName,
          BASE_URL: env.baseUrl,
          OS: `${os.platform()} ${os.release()}`,
          NODE: process.version,
        },
        categories: [
          { name: 'Timeouts', messageRegex: '.*(Timeout|timed out).*' },
          { name: 'Locator issues', messageRegex: '.*(waiting for locator|strict mode violation).*' },
          { name: 'Product defects', matchedStatuses: ['failed'] },
          { name: 'Test defects', matchedStatuses: ['broken'] },
        ],
        links: {
          issue: { urlTemplate: `${env.issueTrackerUrl}/%s`, nameTemplate: 'Issue %s' },
          tms: { urlTemplate: `${env.tmsUrl}/%s`, nameTemplate: 'TC %s' },
        },
      },
    ],
  ],

  use: {
    baseURL: env.baseUrl,
    testIdAttribute: 'data-testid',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },

  // The app lives in the repo root (Next.js). Playwright starts it unless START_SERVER=false.
  webServer: env.startServer
    ? {
        command: process.env.CI ? 'npm run build && npm run start' : 'npm run dev',
        cwd: '..',
        url: env.baseUrl,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      }
    : undefined,

  // When authentication exists, add a 'setup' project (tests/setup/auth.setup.ts)
  // and use storageState + dependencies: ['setup'] in the browser projects.
  projects: [
    { name: 'chromium', testDir: './tests/e2e', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', testDir: './tests/e2e', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testDir: './tests/e2e', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', testDir: './tests/e2e', use: { ...devices['Pixel 7'] } },
  ],
});
