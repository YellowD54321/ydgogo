import { test, expect, injectAuth } from './fixtures/auth';
import { Locator, Page } from '@playwright/test';
import { placeStone } from './helpers/board';
import { takeScreenshot } from './helpers/screenshot';

/**
 * Dark theme (issue #58)
 * The page is dark, so MUI text and icons must be light enough to read:
 * at least 4.5:1 contrast (WCAG AA) against the page background.
 */
const viewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 390, height: 664 },
];

const EMPTY_GAME_TREE = {
  nodes: {
    ROOT: {
      id: 'ROOT',
      x: -1,
      y: -1,
      color: 'empty',
      currentMoveNumber: 0,
      capturedGroups: [],
      parentId: null,
      childrenIds: [],
    },
  },
  rootNodeId: 'ROOT',
  pointer: { currentNodeId: 'ROOT', currentMoveNumber: 0, totalMoveNumber: 0 },
};

const RECORDS = [
  {
    recordId: 'rec-1',
    title: 'Study: Shusaku ear-reddening game',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-31T08:30:00.000Z',
  },
  {
    recordId: 'rec-2',
    title: 'Club game vs. Alex',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-20T14:05:00.000Z',
  },
];

async function mockRecordsApi(page: Page) {
  // Only intercept the API host, not the /records page navigation. `**`
  // because a single `*` stops at `/` and would miss /records/{recordId}.
  await page.route('http://localhost:3000/records**', async (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() !== 'GET') return route.continue();
    if (url.pathname === '/records') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ records: RECORDS, nextCursor: null }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...RECORDS[0], gameTree: EMPTY_GAME_TREE }),
    });
  });
}

/**
 * Contrast ratio between an element's color (text color, or the icon's fill)
 * and the page background, following the WCAG formula.
 */
async function contrastWithPage(locator: Locator): Promise<number> {
  return locator.evaluate((el) => {
    const parse = (value: string) => {
      const [r, g, b, a = 1] = (value.match(/[\d.]+/g) ?? []).map(Number);
      return { r, g, b, a };
    };
    const page = parse(getComputedStyle(document.body).backgroundColor).a
      ? parse(getComputedStyle(document.body).backgroundColor)
      : parse(getComputedStyle(document.documentElement).backgroundColor);
    const fg = parse(getComputedStyle(el).color);
    // Blend a translucent color over the page background.
    const blend = (c: number, p: number) => c * fg.a + p * (1 - fg.a);
    const luminance = (r: number, g: number, b: number) => {
      const lin = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    const l1 = luminance(
      blend(fg.r, page.r),
      blend(fg.g, page.g),
      blend(fg.b, page.b),
    );
    const l2 = luminance(page.r, page.g, page.b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  });
}

test.describe('Dark theme', () => {
  for (const viewport of viewports) {
    test(`My Games is readable (${viewport.name})`, async ({ page }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await injectAuth(page);
      await mockRecordsApi(page);

      await page.goto('/records');
      const title = page.getByText(RECORDS[0].title, { exact: true });
      await expect(title).toBeVisible();

      const item = page.getByRole('listitem').first();
      const date = item.locator('.MuiListItemText-secondary');
      const deleteIcon = page
        .getByRole('button', { name: `Delete ${RECORDS[0].title}` })
        .locator('svg');

      expect(await contrastWithPage(title)).toBeGreaterThanOrEqual(4.5);
      expect(await contrastWithPage(date)).toBeGreaterThanOrEqual(4.5);
      expect(await contrastWithPage(deleteIcon)).toBeGreaterThanOrEqual(4.5);
      await takeScreenshot(page, `09-dark-records-${viewport.name}`);

      await page
        .getByRole('button', { name: `Delete ${RECORDS[0].title}` })
        .click();
      await expect(
        page.getByRole('heading', { name: 'Delete game?' }),
      ).toBeVisible();
      await takeScreenshot(page, `10-dark-delete-dialog-${viewport.name}`);
    });

    test(`the game page is readable (${viewport.name})`, async ({ page }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await injectAuth(page);
      await mockRecordsApi(page);

      await page.goto('/records/rec-1');
      await expect(page.getByText(RECORDS[0].title)).toBeVisible();
      await placeStone(page, 3, 3);
      await placeStone(page, 15, 15);

      const editIcon = page
        .getByRole('button', { name: 'Edit title' })
        .locator('svg');
      const previousIcon = page
        .getByRole('button', { name: 'Previous move' })
        .locator('svg');
      expect(await contrastWithPage(editIcon)).toBeGreaterThanOrEqual(4.5);
      expect(await contrastWithPage(previousIcon)).toBeGreaterThanOrEqual(4.5);
      await takeScreenshot(page, `11-dark-game-${viewport.name}`);

      await page.getByRole('button', { name: 'Edit title' }).click();
      const input = page.getByRole('textbox', { name: 'Record title' });
      await expect(input).toBeVisible();
      expect(await contrastWithPage(input)).toBeGreaterThanOrEqual(4.5);
      await takeScreenshot(page, `12-dark-game-edit-title-${viewport.name}`);
    });

    test(`the home board looks right (${viewport.name})`, async ({ page }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto('/');
      await placeStone(page, 3, 3);
      await expect(page.getByTestId('move-controls')).toBeVisible();
      await takeScreenshot(page, `13-dark-home-${viewport.name}`);

      await page.getByRole('button', { name: 'Clear board' }).click();
      await expect(
        page.getByRole('heading', { name: 'Clear board?' }),
      ).toBeVisible();
      await takeScreenshot(page, `14-dark-clear-dialog-${viewport.name}`);
    });
  }
});
