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

test('light follows native scrolling in both directions and clears in reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const schools = page.locator('#schools');
  const flow = () =>
    schools.evaluate((el) => Number(el.style.getPropertyValue('--flow')));
  await expect
    .poll(() => schools.evaluate((el) => el.style.getPropertyValue('--flow')))
    .not.toBe('');
  await schools.evaluate((el) =>
    el.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await expect.poll(flow).toBeGreaterThan(0.25);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(flow, { timeout: 10_000 }).toBeLessThan(0.1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() => schools.evaluate((el) => el.style.getPropertyValue('--flow')))
    .toBe('');
});

test('hero and school artwork retain their source metadata', async ({
  page,
}) => {
  await page.goto('/en');
  const hero = page.locator('#top [data-academy-sculpture]');
  await expect(hero.locator('img')).toHaveAttribute('src', /academy-sculpture/);
  for (const school of ['psychology', 'languages', 'training']) {
    const art = page.locator(`#${school} [data-academy-media="${school}"]`);
    await expect(art).toHaveAttribute(
      'data-media-source',
      'luminol-illustrative-photo',
    );
    await expect(art.locator('img[alt]:not([alt=""])')).toHaveCount(1);
    await expect(art.locator('img')).toHaveCount(1);
  }
  await expect(page.locator('#about [data-media-source]')).toHaveCount(2);
});
