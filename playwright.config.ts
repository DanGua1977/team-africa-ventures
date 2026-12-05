import { defineConfig, devices } from '@playwright/test';

const chrome = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {};

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://127.0.0.1:4322', ...chrome },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, ...chrome } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, ...chrome } },
  ],
  // The site on 4322 sends contact messages to a local stand-in for the email API (tests never call
  // the real one). The site on 4323 has no email key, to test what happens before it is set. The site
  // on 4324 talks to a stricter stand-in that refuses some messages with 422, as Resend does.
  webServer: [
    {
      command: 'node tests/stubs/email-api.mjs',
      url: 'http://127.0.0.1:4399/healthz',
      reuseExistingServer: !process.env.CI,
    },
    {
      command:
        'PORT=4322 RESEND_API_KEY=test-key EMAIL_API_URL=http://127.0.0.1:4399 CONTACT_RATE_LIMIT=1000 node server.mjs',
      url: 'http://127.0.0.1:4322/healthz',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'PORT=4323 CONTACT_RATE_LIMIT=3 node server.mjs',
      url: 'http://127.0.0.1:4323/healthz',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'STUB_PORT=4398 node tests/stubs/email-api-strict.mjs',
      url: 'http://127.0.0.1:4398/healthz',
      reuseExistingServer: !process.env.CI,
    },
    {
      command:
        'PORT=4324 RESEND_API_KEY=test-key EMAIL_API_URL=http://127.0.0.1:4398 CONTACT_RATE_LIMIT=1000 node server.mjs',
      url: 'http://127.0.0.1:4324/healthz',
      reuseExistingServer: !process.env.CI,
    },
  ],
});
