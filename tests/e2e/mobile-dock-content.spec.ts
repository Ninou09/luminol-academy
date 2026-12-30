import { expect, test } from '@playwright/test';

test('phone dock gives the course cover and nearby content priority', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() =>
    localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
  );
  await page.goto('/fr/programmes/cbt-techniques-course');
  const cover = page
    .locator('main [data-programme-detail-region=hero] figure img')
    .first();
  await expect(cover).toBeVisible();
  const dock = page.locator('[data-site-dock]');
  await expect(dock).toBeAttached();
  // Scroll to a position where the lower-right floating dock overlaps the
  // image. The source remains fully visible instead of an overlaid button.
  await cover.evaluate((img) => {
    const box = img.getBoundingClientRect();
    window.scrollBy(0, box.bottom - window.innerHeight + 30);
  });
  await expect(dock).toHaveAttribute('data-obscures-control', '', {
    timeout: 10_000,
  });
  await expect(dock).toHaveCSS('visibility', 'hidden');
  await expect(cover).toBeVisible();
});
