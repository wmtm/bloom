import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: 4, timeout: 25_000, reporter: 'list',
  use: { baseURL: 'http://localhost:4173', viewport: { width: 375, height: 760 }, hasTouch: true, timezoneId: 'Europe/Paris', trace: 'off', reducedMotion: 'reduce' },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: true },
})
