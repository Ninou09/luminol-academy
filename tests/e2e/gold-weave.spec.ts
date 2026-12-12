import { expect, test } from '@playwright/test';

test('decorative ribbons respect calm mode and keep the photograph accessible', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem('luminol-calm-mode', '1'),
  );
  await page.goto('/ar');
  const river = page.locator('[data-weave="river"]');
  await expect(river).toHaveAttribute('aria-hidden', 'true');
  await expect(river).toHaveAttribute('data-drawn', '');
  const canvas = river.locator('canvas');
  const pixels = () =>
    canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  const before = await pixels();
  await page.mouse.move(50, 150);
  await page.mouse.move(850, 280, { steps: 10 });
  expect((await pixels()) === before).toBe(true);
  await expect(page.locator('[data-home-hero] img')).toBeVisible();
});

test('the engraved line and hero actions survive without JavaScript', async ({
  browser,
}) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 375, height: 812 },
  });
  try {
    await page.goto('/fr');
    await expect(page.locator('[data-weave="river"] svg')).toBeVisible();
    await expect(page.locator('[data-home-hero] a')).toHaveCount(2);
  } finally {
    await page.close();
  }
});
