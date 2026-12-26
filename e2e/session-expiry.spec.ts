import { test, expect, Page } from '@playwright/test';

/**
 * 登入過期處理
 * 後端 JWT 7 天到期。前端要能發現過期，清掉登入狀態並導回 /login，
 * 而不是停在「載入失敗」。這裡只用測試專用的假 token。
 */

const AUTH_STORAGE_KEYS = {
  TOKEN: 'ydgogo_token',
  USER: 'ydgogo_user',
} as const;

const TEST_USER = { userId: 'e2e-test-user', email: 'e2e@example.com' };

function base64Url(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

/** 產生只有 payload 有意義的假 JWT（簽章是假的，前端也不驗證） */
function fakeJwt(expSeconds: number): string {
  return [
    base64Url({ alg: 'HS256', typ: 'JWT' }),
    base64Url({ ...TEST_USER, exp: expSeconds }),
    'e2e-fake-signature',
  ].join('.');
}

async function injectToken(page: Page, token: string) {
  // 只在第一次載入時寫入，避免之後的導航又把 token 塞回去
  await page.addInitScript(
    ({ keys, token, user }) => {
      if (sessionStorage.getItem('e2e-auth-injected')) return;
      sessionStorage.setItem('e2e-auth-injected', '1');
      localStorage.setItem(keys.TOKEN, token);
      localStorage.setItem(keys.USER, JSON.stringify(user));
    },
    { keys: AUTH_STORAGE_KEYS, token, user: TEST_USER },
  );
}

const nowSeconds = () => Math.floor(Date.now() / 1000);
const EXPIRED_MESSAGE = 'Your session has expired. Please sign in again';

test.describe('登入過期', () => {
  test('本機 token 已過期：開 /records 會導回 /login 並提示', async ({ page }) => {
    await injectToken(page, fakeJwt(nowSeconds() - 60));

    await page.goto('/records');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText(EXPIRED_MESSAGE)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
    expect(
      await page.evaluate((key) => localStorage.getItem(key), AUTH_STORAGE_KEYS.TOKEN),
    ).toBeNull();
  });

  test('後端回 401：從棋譜清單導回 /login 並提示', async ({ page }) => {
    await injectToken(page, fakeJwt(nowSeconds() + 3600));

    // 只攔 API host，不可攔到前端導航的 /records HTML 請求
    await page.route('http://localhost:3000/records*', (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Unauthorized' }),
      }),
    );

    await page.goto('/records');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText(EXPIRED_MESSAGE)).toBeVisible();
    await expect(page.getByText("Couldn't load your games")).toHaveCount(0);
  });

  test('手動登出不會顯示過期提示', async ({ page }) => {
    await injectToken(page, fakeJwt(nowSeconds() + 3600));
    await page.route('http://localhost:3000/records*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ records: [] }),
      }),
    );

    await page.goto('/records');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.getByRole('link', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText(EXPIRED_MESSAGE)).toHaveCount(0);
  });
});
