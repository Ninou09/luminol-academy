import { expect, test } from '@playwright/test';

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`journal keeps unreviewed articles private in ${locale}`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/journal`);
    const edition = page.locator('main [data-paper]');
    await expect(edition.locator('a[href$="/psy-library"]')).toBeVisible();
    await expect(edition.locator('a[href*="/journal/"]')).toHaveCount(0);
    const draft = await page.goto(
      `/${locale}/journal/small-rituals-with-teenagers`,
    );
    expect(draft?.status()).toBe(404);
  });
}
