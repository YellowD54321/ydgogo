import { test, expect, injectAuth } from './fixtures/auth';
import { takeScreenshot } from './helpers/screenshot';

/**
 * Game list pagination (issue #38)
 * The list asks for 20 games at a time and shows "Load more" while the
 * server says there are more.
 */
function makeRecords(from: number, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const n = from + i;
    return {
      recordId: `rec-${n}`,
      title: `Game ${n}`,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
  });
}

const viewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 390, height: 664 },
];

test.describe('Game list pagination', () => {
  for (const viewport of viewports) {
    test(`loads more games with the cursor (${viewport.name})`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await injectAuth(page);

      const requests: URL[] = [];
      // Only intercept the API host, not the /records page navigation.
      await page.route('http://localhost:3000/records*', async (route) => {
        if (route.request().method() !== 'GET') return route.continue();
        const url = new URL(route.request().url());
        requests.push(url);
        const cursor = url.searchParams.get('cursor');
        const body = cursor
          ? { records: makeRecords(21, 3), nextCursor: null }
          : { records: makeRecords(1, 20), nextCursor: 'page-2' };
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(body),
        });
      });

      await page.goto('/records');
      await expect(page.getByText('Game 20', { exact: true })).toBeVisible();
      expect(requests[0].searchParams.get('limit')).toBe('20');
      expect(requests[0].searchParams.get('cursor')).toBeNull();

      const loadMore = page.getByRole('button', { name: 'Load more' });
      await expect(loadMore).toBeVisible();
      await takeScreenshot(page, `07-records-load-more-${viewport.name}`);

      await loadMore.click();
      await expect(page.getByText('Game 23', { exact: true })).toBeVisible();
      await expect(page.getByText('Game 1', { exact: true })).toBeVisible();
      expect(requests[requests.length - 1].searchParams.get('cursor')).toBe(
        'page-2',
      );
      await expect(loadMore).toHaveCount(0);
      await takeScreenshot(page, `08-records-all-loaded-${viewport.name}`);
    });
  }
});
