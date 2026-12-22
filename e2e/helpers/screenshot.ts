import { Page } from '@playwright/test';

/**
 * 重要畫面截圖 helper
 *
 * 截圖存到專案根目錄的 e2e-screenshots/，CI 跑完會上傳成 workflow 附件
 * （Artifacts → e2e-screenshots），方便在 PR 上直接看畫面長怎樣。
 * 檔名固定，重跑（retry）會覆寫成最新一次的畫面。
 */
export const SCREENSHOT_DIR = 'e2e-screenshots';

export async function takeScreenshot(page: Page, name: string): Promise<void> {
  await page.screenshot({
    path: `${SCREENSHOT_DIR}/${name}.png`,
    fullPage: true,
  });
}
