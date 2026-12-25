import { expect, test } from '@playwright/test';

test('public header uses the supplied logo without phone chrome', async ({
  page,
}) => {
  await page.goto('/en');
  const logo = page.locator('header [data-academy-logo]');
  await expect(logo).toContainText('Luminol');
  const frame = logo.locator('[data-media-crop]');
  await expect(frame).toHaveCSS('overflow', 'hidden');
  await expect(frame).toHaveAttribute(
    'data-media-source',
    'user-upload:1000077217.jpg',
  );
  await expect
    .poll(() =>
      frame
        .locator('img')
        .evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        ),
    )
    .toBe(true);
});

test('hero photograph zooms inside its frame and reverses with native scroll', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const hero = page.locator('#top');
  const photo = hero.locator('figure');
  const image = photo.locator('img');
  const zoom = () =>
    image.evaluate((img) => Number(getComputedStyle(img).scale));
  const progress = () =>
    hero.evaluate((element) =>
      element.style.getPropertyValue('--photo-progress'),
    );
  await expect.poll(progress).not.toBe('');
  const before = (await photo.boundingBox())!.width;
  const restingZoom = await zoom();
  await page.evaluate(() => window.scrollTo({ top: 530, behavior: 'instant' }));
  await expect
    .poll(async () => Number(await progress()), { timeout: 10000 })
    .toBeGreaterThan(0.7);
  await expect.poll(zoom).toBeGreaterThan(restingZoom + 0.06);
  expect((await photo.boundingBox())!.width).toBeCloseTo(before);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect
    .poll(async () => Number(await progress()), { timeout: 10000 })
    .toBeLessThan(0.1);
  await expect.poll(zoom).toBeLessThan(restingZoom + 0.01);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(progress).toBe('');
  await expect(photo.locator('img')).toBeVisible();
});

test('hero and school photographs retain their source metadata', async ({
  page,
}) => {
  await page.goto('/en');
  const hero = page.locator('#top [data-media-source]');
  await expect(hero).toHaveAttribute(
    'data-media-source',
    /Owner-supplied photographs, December 2026.*photo_5294343350867667219_w\.jpg/,
  );
  await expect(hero.locator('img')).toHaveAttribute('alt', /round tables/);
  await expect(page.locator('#top canvas')).toHaveCount(0);
  const schoolPhotos = {
    psychology: 'home-psych.webp',
    languages: 'home-languages.webp',
    training: 'home-training.webp',
  };
  for (const [school, file] of Object.entries(schoolPhotos)) {
    const art = page.locator(`#${school} [data-media-source]`);
    await expect(art).toHaveAttribute(
      'data-media-source',
      'luminol-illustrative-photo',
    );
    const photo = art.locator('img[alt]:not([alt=""])');
    await expect(photo).toHaveAttribute(
      'src',
      new RegExp(file.replace('.', '\\.')),
    );
  }
  await expect(page.locator('#home-founder [data-media-source]')).toHaveCount(
    1,
  );
  await expect(
    page.locator('#home-founder [data-media-source]'),
  ).toHaveAttribute(
    'data-media-source',
    'luminol-owner-supplied-founder-photos',
  );
  await expect(page.locator('#home-founder img')).toHaveAttribute(
    'src',
    /founder-portrait-vertical\.webp/,
  );
  await expect(
    page.locator('[data-gallery-spread] img[src*="child-psychology-lesson"]'),
  ).toHaveAttribute('alt', /Kheddaoui Fettouma teaches/);
});
