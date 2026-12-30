import { defineConfig, devices } from '@playwright/test'

const PORT = 4181

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // Without this, Linux gets the notifications of the tests and sometimes closes them before the check
    launchOptions: { env: { ...(process.env as Record<string, string>), DBUS_SESSION_BUS_ADDRESS: 'disabled:' } },
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chromium' }, testIgnore: /touch\.spec\.ts/ },
    { name: 'android', use: { ...devices['Pixel 7'] }, testMatch: /touch\.spec\.ts/ },
    { name: 'iphone', use: { ...devices['iPhone 14'] }, testMatch: /touch\.spec\.ts/ },
  ],
})
