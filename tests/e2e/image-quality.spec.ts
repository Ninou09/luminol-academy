import { expect, test } from '@playwright/test';

function optimizedWidth(src: string) {
  return Number(new URL(src).searchParams.get('w'));
}

test('cropped founder, archive and content images request adequate pixels', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/en/about/founder');
  const portrait = page.locator('img[src*="founder-portrait-horizontal.webp"]');
  await portrait.evaluate((image: HTMLImageElement) => {
    image.loading = 'eager';
  });
  await expect
    .poll(() =>
      portrait.evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect
    .poll(() =>
      portrait.evaluate((image: HTMLImageElement) => image.currentSrc),
    )
    .toContain('founder-portrait-horizontal.webp');
  const width = await portrait.evaluate(
    (image: HTMLImageElement) => image.currentSrc,
  );
  expect(optimizedWidth(width)).toBeGreaterThanOrEqual(1080);
});

test.describe('high density mobile media', () => {
  test.use({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2 });
  test('full-height sections request crop-aware source candidates', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [route, name, minimum] of [
      ['/en', 'breathe.webp', 1600],
      ['/en/consultations', 'consult-hero.webp', 1600],
      ['/en/schools/languages', 'language-promise.webp', 1200],
      ['/en/privacy', 'privacy-confidentiality.webp', 1200],
    ] as const) {
      await page.goto(route);
      const photo = page.locator(`img[src*="${name}"]`).last();
      await photo.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          photo.evaluate((image: HTMLImageElement) => image.currentSrc),
        )
        .toContain(name);
      const src = await photo.evaluate(
        (image: HTMLImageElement) => image.currentSrc,
      );
      expect(optimizedWidth(src)).toBeGreaterThanOrEqual(minimum);
      expect(new URL(src).searchParams.get('q')).toBe('90');
    }
  });
});
