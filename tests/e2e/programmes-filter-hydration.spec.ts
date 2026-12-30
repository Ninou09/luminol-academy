import { expect, test } from '@playwright/test';

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} catalogue filters remain compact before hydration on a phone`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() =>
      localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
    );
    let release!: () => void;
    const scripts = new Promise<void>((resolve) => {
      release = resolve;
    });
    const pattern = '**/_next/static/chunks/*.js';
    await page.route(pattern, async (route) => {
      await scripts;
      await route.continue().catch(() => undefined);
    });
    try {
      await page.goto(`/${locale}/programmes`, { waitUntil: 'commit' });
      const toggle = page.locator('[data-filter-toggle]');
      const school = page.locator('#programme-school');
      await expect(toggle).toBeVisible();
      await expect(toggle).toBeDisabled();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(school).toBeHidden();
      await page.evaluate(() => document.fonts.ready);
      const results = page.locator('#programme-results-title');
      const before = await results.boundingBox();
      expect(before).not.toBeNull();
      release();
      await expect(toggle).toBeEnabled();
      await expect(school).toBeHidden();
      const after = await results.boundingBox();
      expect(after).not.toBeNull();
      expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(24);
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await expect(school).toBeVisible();
    } finally {
      release();
      await page.unroute(pattern);
    }
  });
}

test.describe('catalogue with scripting disabled', () => {
  test.use({ javaScriptEnabled: false });
  for (const locale of ['en', 'fr', 'ar'] as const) {
    test(`${locale} phone can still filter programmes using a regular GET form`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/${locale}/programmes`);
      await expect(page.locator('[data-filter-toggle]')).toBeHidden();
      const school = page.locator('#programme-school');
      await expect(school).toBeVisible();
      await school.selectOption('languages');
      await page.locator('form[role=search] button[type=submit]').click();
      await expect(page).toHaveURL(/school=languages/);
      await expect(school).toHaveValue('languages');
    });
  }
});
