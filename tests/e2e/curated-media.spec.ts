import { expect, test } from '@playwright/test';

const curated = {
  'programmes/acceptance-commitment-therapy-act': ['act-course-books.webp'],
  'programmes/child-psychology-diagnosis-intervention': [
    'about-family.webp',
    'child-anxiety-hands.webp',
  ],
  'programmes/effective-parenting-program': [
    'parenting-article.webp',
    'journal-teen-communication.webp',
  ],
  'programmes/learning-difficulties-parents-teachers': [
    'cons-learning-blida.webp',
    'events-homework.webp',
  ],
  'programmes/family-counselor-course': ['therapy-family.webp'],
  about: ['about-window-preparation.webp'],
  events: ['about-event-blida.webp', 'online-course-flatlay.webp'],
  'psy-library': ['about-library-shelving.webp'],
};

for (const locale of ['en', 'fr', 'ar']) {
  test(`${locale} selected photos are additional and load without overflow`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [route, assets] of Object.entries(curated)) {
      await page.goto(`/${locale}/${route}`);
      const section = page.locator('[data-curated-media]');
      await expect(section.locator('img')).toHaveCount(assets.length);
      await page.setViewportSize({ width: 390, height: 900 });
      for (const asset of assets) {
        const photo = section.locator(`img[src*="${asset}"]`);
        await photo.scrollIntoViewIfNeeded();
        await expect
          .poll(() =>
            photo.evaluate((img: HTMLImageElement) => img.naturalWidth),
          )
          .toBeGreaterThan(0);
        await expect(photo).toHaveAttribute('src', /q=90/);
        await expect(page.locator(`img[src*="${asset}"]`)).toHaveCount(1);
      }
      const viewport = await page
        .locator('html')
        .evaluate((el) => ({ width: el.clientWidth, scroll: el.scrollWidth }));
      expect(viewport.scroll).toBeLessThanOrEqual(viewport.width + 1);
    }
  });
}
