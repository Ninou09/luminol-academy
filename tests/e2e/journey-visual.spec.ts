import { expect, test } from '@playwright/test';

for (const [url, width, height, name, selector] of [
  ['/fr', 1366, 650, 'fr-compact', '[data-home-hero]'],
  ['/ar', 390, 844, 'ar-phone', '[data-home-hero]'],
  ['/en', 1280, 900, 'en-gallery', '[data-gallery-staggered]'],
] as const) {
  test('Visual reference ' + name, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    const section = page.locator(selector).first();
    await section.scrollIntoViewIfNeeded();
    // Normalize fractional layout pixels so upstream section heights do not
    // change the screenshot dimensions by a single browser rounding pixel.
    if (name === 'en-gallery') {
      await section.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        element.style.boxSizing = 'border-box';
        if (Math.abs(bounds.height - 495) > 1.5) {
          throw new Error(`Unexpected gallery height: ${bounds.height}`);
        }
        element.style.height = '495px';
        element.style.transform = `translateY(${Math.round(bounds.top) - bounds.top}px)`;
        element.style.overflow = 'hidden';
      });
    }
    await section.locator('img').evaluateAll(async (images) => {
      await Promise.all(images.map((image) => image.decode()));
    });
    await expect(section).toHaveScreenshot(name + '.png', {
      animations: 'disabled',
      maxDiffPixelRatio: 0.045,
      timeout: 12000,
    });
  });
}

test('Compact catalogue keeps the submitted school and allows reset', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/fr/programmes');
  const toggle = page.locator('[data-filter-toggle]');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await page.locator('#programme-school').selectOption('languages');
  await page.locator('form[role=search] button[type=submit]').click();
  await expect(toggle).toContainText('(1)');
  await toggle.click();
  await expect(page.locator('#programme-school')).toHaveValue('languages');
  await page.locator('form[role=search] a').click();
  await expect(toggle).toContainText('(0)');
});
test('Motion can be paused and resumed from the banner', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en');
  const control = page.locator('[data-motion-control]');
  await control.click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await control.click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
});
for (const language of ['ar', 'fr', 'en']) {
  test(
    'First screen shows the three school names in ' + language,
    async ({ page }) => {
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/' + language + '/schools');
      await page.evaluate(() => document.fonts.ready);
      const titles = page.locator('h2[id^=schools-card-]');
      await expect(titles).toHaveCount(3);
      for (const title of await titles.all())
        await expect(title).toBeInViewport({ ratio: 1 });
    },
  );
}
test('Mobile catalogue keeps the first result clear of the dock', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/fr/programmes');
  await expect(page.locator('[data-filter-toggle]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const heading = page.locator('[data-programme-group] h3').first();
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect
    .poll(() =>
      heading.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return Array.from(
          document.querySelectorAll('[data-site-dock] > *'),
        ).some((item) => {
          const box = item.getBoundingClientRect();
          return (
            getComputedStyle(item).visibility === 'visible' &&
            box.width > 0 &&
            box.top < r.bottom &&
            box.bottom > r.top &&
            box.left < r.right &&
            box.right > r.left
          );
        });
      }),
    )
    .toBe(false);
});
