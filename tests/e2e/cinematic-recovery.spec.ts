import { expect, test } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`page navigation starts at the top at ${width}px and anchors still work`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/ar');
    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
    await page
      .getByRole('contentinfo')
      .locator('a[href="/ar/consultations"]')
      .click();
    await expect(page).toHaveURL(/\/ar\/consultations$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
    await page.getByRole('contentinfo').locator('a[href="/ar/about"]').click();
    await expect(page).toHaveURL(/\/ar\/about$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    const headingLineRatio = await page.locator('h1').evaluate((heading) => {
      const style = getComputedStyle(heading);
      return parseFloat(style.lineHeight) / parseFloat(style.fontSize);
    });
    expect(headingLineRatio).toBeGreaterThanOrEqual(1.4);
    if (width < 901) {
      await page.locator('button[aria-controls="mobile-menu-panel"]').click();
      await page.locator('#mobile-menu-panel a[href="/ar/schools"]').click();
    } else {
      const banner = page.getByRole('banner');
      await banner.getByRole('button', { name: 'الدراسة في لومينول' }).click();
      await banner.locator('a[href="/ar/schools"]').click();
    }
    await expect(page).toHaveURL(/\/ar\/schools$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });
}

test('the home library film loops while visible and has a static poster in reduced motion', async ({
  page,
}) => {
  await page.goto('/en');
  const film = page.locator('[data-home-library-film]');
  const video = film.locator('video');
  await expect(video).toHaveCount(0);
  await film.scrollIntoViewIfNeeded();
  await expect(video).toHaveJSProperty('paused', false);
  await expect(video).toHaveJSProperty('muted', true);
  await expect(video).toHaveJSProperty('loop', true);
  await film.getByRole('button', { name: 'Pause background video' }).click();
  await expect(video).toHaveJSProperty('paused', true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(video).toHaveCount(0);
  await expect(film.locator('img')).toBeVisible();
});
