import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E 設定
 * - 自動啟動 Vite dev server（本地重用既有 server，CI 則全新啟動）
 * - 初期僅涵蓋 Chromium，之後可擴充 Firefox / WebKit
 */
const PORT = 5173;
const BASE_URL = `http://localhost:${PORT}`;

// 離線測試（issue #29）要用正式打包版，dev server 不會啟用 Service Worker
const PREVIEW_PORT = 4173;
const PREVIEW_URL = `http://localhost:${PREVIEW_PORT}`;
const OFFLINE_SPEC = /offline\.spec\.ts/;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: OFFLINE_SPEC,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'offline',
      testMatch: OFFLINE_SPEC,
      use: { ...devices['Desktop Chrome'], baseURL: PREVIEW_URL },
    },
  ],
  webServer: [
    {
      command: 'npm run dev',
      url: BASE_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
    {
      command: `npm run build && npx vite preview --port ${PREVIEW_PORT} --strictPort`,
      url: PREVIEW_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 180 * 1000,
    },
  ],
});
