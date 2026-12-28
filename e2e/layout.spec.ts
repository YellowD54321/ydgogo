import { test, expect, Page } from '@playwright/test';
import { takeScreenshot } from './helpers/screenshot';

/**
 * Login page layout (issue #35)
 * The login page must fit under the header without any scrollbar,
 * neither on the page itself nor inside <main>.
 */
async function getOverflow(page: Page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const main = document.querySelector('main');
    return {
      page: root.scrollHeight - root.clientHeight,
      main: main ? main.scrollHeight - main.clientHeight : 0,
    };
  });
}

const viewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 390, height: 664 },
];

test.describe('Login page layout', () => {
  for (const viewport of viewports) {
    test(`no scrollbar on the login page (${viewport.name})`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto('/login');
      await expect(
        page.getByRole('heading', { name: 'Go Garret' }),
      ).toBeVisible();

      await expect.poll(() => getOverflow(page)).toEqual({ page: 0, main: 0 });
      await takeScreenshot(page, `06-login-${viewport.name}`);
    });
  }
});
