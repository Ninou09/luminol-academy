import { expect, test } from '@playwright/test';

const seminar = 'seminar-room-dec2026.webp';
const ceremony = 'recognition-ceremony-dec2026.webp';

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} uses the owner-supplied photographs on the intended pages`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    const check = async (selector: string, file: string) => {
      const photo = page.locator(selector).first();
      await expect(photo).toHaveAttribute('src', new RegExp(file));
      await expect(photo).toHaveAttribute('alt', /.+/);
      expect(
        (await page.request.get('/media/academy-archive/' + file)).ok(),
      ).toBe(true);
    };
    await page.goto(`/${locale}`);
    await check('[data-home-hero] [data-slide="0"] img', seminar);
    await check(
      'section[aria-labelledby="home-archive-title"] figure:first-child img',
      ceremony,
    );
    await page.goto(`/${locale}/about`);
    await check(
      'main figure[data-media-crop="full-frame"] img[src*="seminar-room-dec2026"]',
      seminar,
    );
    await check(
      'main figure[data-media-crop="full-frame"] img[src*="recognition-ceremony-dec2026"]',
      ceremony,
    );
    await page.goto(`/${locale}/about/founder`);
    await check('[aria-labelledby="founder-career"] figure img', ceremony);
    await page.goto(`/${locale}/events`);
    await check('[data-events-photo-arrival] img', seminar);
    for (const width of [320, 390, 1280, 1920]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page
          .locator('html')
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
    }
  });
}
