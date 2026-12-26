import { expect, test } from '@playwright/test';

const expected = new Set([
  'act',
  'cbt',
  'eft',
  'marriage',
  'family',
  'schema',
  'learning-difficulties',
  'child',
  'parenting',
  'parents-teachers',
  'self-hypnosis',
  'short-term',
]);

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} catalogue preserves twelve distinct accessible themed covers`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    expect((await page.goto(`/${locale}/programmes`))?.ok()).toBe(true);
    const cards = page.locator('article[data-catalogue-theme]');
    await expect(cards).toHaveCount(12);
    const themes = new Set<string>();
    const covers = new Set<string>();
    for (const card of await cards.all()) {
      await card.scrollIntoViewIfNeeded();
      const image = card.locator('img').first();
      await expect(image).toHaveAttribute(
        'data-media-source',
        'luminol-owner-approved-catalogue-2026-12-26',
      );
      await expect(image).toHaveAttribute('alt', /.+/);
      await expect
        .poll(() =>
          image.evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
        )
        .toBe(true);
      const src = await image.getAttribute('src');
      const path = decodeURIComponent(src ?? '').match(
        /\/media\/programmes\/catalogue\/([a-z-]+)\.webp/,
      );
      expect(path).not.toBeNull();
      covers.add(path![1]!);
      const theme = await card.getAttribute('data-catalogue-theme');
      expect(theme).toBeTruthy();
      themes.add(theme!);
      await expect(card.locator('h3')).toBeVisible();
    }
    expect(covers).toEqual(expected);
    expect(themes.size).toBe(12);
    for (const width of [320, 768, 1024, 1920]) {
      await page.setViewportSize({ width, height: 850 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
      for (const card of await cards.all()) {
        const bounds = await card.boundingBox();
        expect(bounds).not.toBeNull();
        expect(bounds!.x).toBeGreaterThanOrEqual(-1);
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
        if ((await card.getAttribute('data-catalogue-feature')) === null) {
          const image = await card.locator('img').first().boundingBox();
          expect(image).not.toBeNull();
          expect(image!.width / image!.height).toBeGreaterThan(1.7);
          expect(image!.width / image!.height).toBeLessThan(1.86);
        }
      }
    }
  });
}
