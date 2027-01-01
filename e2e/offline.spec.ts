import { test, expect, Page } from '@playwright/test';
import {
  getBoard,
  placeStone,
  expectStoneCount,
  countStones,
} from './helpers/board';

/**
 * 斷網也能開網站（issue #29）
 * 這個檔案由 playwright.config.ts 的 `offline` project 執行，
 * 對象是 `vite preview` 的正式打包版，因為 Service Worker 只在正式版註冊。
 */

/** 等 Service Worker 安裝完成並接管目前頁面 */
async function waitForServiceWorker(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
}

/** 從頁面發一個沒被快取的請求，確認網路真的斷了 */
async function uncachedRequestFails(page: Page) {
  return page.evaluate(() =>
    fetch(`/not-cached-${Date.now()}.txt`).then(
      () => false,
      () => true,
    ),
  );
}

test.describe('Offline support', () => {
  test('the home page reloads offline and keeps the draft', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await expect(getBoard(page)).toBeVisible();
    await waitForServiceWorker(page);

    await placeStone(page, 3, 3);
    await expectStoneCount(page, 1);
    // 等草稿寫入 IndexedDB
    await page.waitForTimeout(300);

    await context.setOffline(true);
    expect(await uncachedRequestFails(page)).toBe(true);

    await page.reload();
    await expect(getBoard(page)).toBeVisible();
    // 草稿存在 IndexedDB，斷網重整後棋子還在
    await expect(async () => {
      expect(await countStones(page)).toBe(1);
    }).toPass();
  });

  test('other addresses open offline through the app shell', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await expect(getBoard(page)).toBeVisible();
    await waitForServiceWorker(page);

    await context.setOffline(true);
    expect(await uncachedRequestFails(page)).toBe(true);

    // 沒去過的網址也會拿到快取的 index.html，交給前端路由顯示登入頁
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Go Garret' })).toBeVisible();
  });
});
