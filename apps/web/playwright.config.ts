import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

if (existsSync('../../.env')) {
  process.loadEnvFile('../../.env')
}

const WEB_PORT = 3200
const AUTH_PORT = 4100
const DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://loanly:loanly@localhost:5433/loanly'
const ACCESS_SECRET = 'e2e-access-secret'
const REFRESH_SECRET = 'e2e-refresh-secret'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command:
        'pnpm --filter @loanly/shared build && pnpm --filter @loanly/auth build && pnpm --filter @loanly/auth start',
      cwd: '../..',
      url: `http://localhost:${AUTH_PORT}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        AUTH_PORT: String(AUTH_PORT),
        DATABASE_URL,
        JWT_ACCESS_SECRET: ACCESS_SECRET,
        JWT_REFRESH_SECRET: REFRESH_SECRET,
        AUTH_RATE_LIMIT_MAX: '1000',
      },
    },
    {
      command: 'NUXT_BUILD_DIR=.nuxt-e2e pnpm build && node .output/server/index.mjs',
      url: `http://localhost:${WEB_PORT}/rates`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: {
        PORT: String(WEB_PORT),
        NUXT_JWT_ACCESS_SECRET: ACCESS_SECRET,
        NUXT_DATABASE_URL: DATABASE_URL,
        NUXT_AUTH_URL: `http://localhost:${AUTH_PORT}`,
      },
    },
  ],
})
