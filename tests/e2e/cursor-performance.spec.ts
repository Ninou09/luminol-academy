import { expect, test } from '@playwright/test';

const asset = /compass-cursor\.svg/;

test('Compass pointer uses the approved shape and bounded gold motion effects', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    localStorage.setItem('luminol:analytics-choice:v1', 'declined');
  });
  await page.goto('/fr/about');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-motion', 'full');
  await page.mouse.move(90, 90);
  await page.mouse.move(180, 160, { steps: 4 });
  await expect(root).toHaveAttribute('data-cursor', 'on');
  await expect(page.locator('body')).toHaveCSS('cursor', asset);
  await expect(page.locator('header a[href]').first()).toHaveCSS(
    'cursor',
    asset,
  );
  const visual = await page.evaluate(async () => {
    const cursor = new Image();
    cursor.src = '/media/brand/compass-cursor.svg';
    await cursor.decode();
    return { width: cursor.naturalWidth, height: cursor.naturalHeight };
  });
  expect(visual).toEqual({ width: 32, height: 32 });
  const layer = page.locator('[data-cursor-effects]');
  await expect(layer).toHaveAttribute('aria-hidden', 'true');
  await expect(layer).toHaveCSS('pointer-events', 'none');
  await page.waitForTimeout(500);
  await expect(layer.locator('[data-cursor-effect]')).toHaveCount(0);
  await page.mouse.move(220, 180);
  await expect(layer.locator('[data-cursor-effect="trail"]')).toBeAttached();
  await page.mouse.down();
  await expect(layer.locator('[data-cursor-effect="spark"]')).toBeAttached();
  await page.mouse.up();
  expect(
    await layer.locator('[data-cursor-effect]').count(),
  ).toBeLessThanOrEqual(8);
  await page.waitForTimeout(500);
  await expect(layer.locator('[data-cursor-effect]')).toHaveCount(0);
  const mutations = await layer.evaluate(async (element) => {
    let count = 0;
    const observer = new MutationObserver((items) => {
      count += items.length;
    });
    observer.observe(element, {
      childList: true,
      subtree: true,
      attributes: true,
    });
    await new Promise((resolve) => setTimeout(resolve, 350));
    observer.disconnect();
    return count;
  });
  expect(mutations).toBe(0);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(root).not.toHaveAttribute('data-cursor', 'on');
  await expect(page.locator('body')).not.toHaveCSS('cursor', asset);
});

test('Compass preserves the native text cursor and respects Calm mode', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/fr/contact');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  await page.mouse.move(190, 180);
  await page.mouse.move(200, 190);
  await expect(page.locator('html')).toHaveAttribute('data-cursor', 'on');
  const field = page
    .locator(
      'main input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"])',
    )
    .first();
  await expect(field).toBeVisible();
  await expect(field).toHaveCSS('cursor', 'text');
  await field.hover();
  await expect(page.locator('[data-cursor-effect]')).toHaveCount(0);
  await page.evaluate(() => {
    localStorage.setItem('luminol-calm-mode', '1');
    window.dispatchEvent(new Event('luminol:calm-mode'));
  });
  await expect(page.locator('html')).not.toHaveAttribute('data-cursor', 'on');
  await expect(page.locator('body')).not.toHaveCSS('cursor', asset);
});

test('reduced motion never exposes the Compass decoration or custom cursor', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/fr/about');
  await page.mouse.move(200, 190);
  await expect(page.locator('html')).not.toHaveAttribute('data-cursor', 'on');
  await expect(page.locator('body')).not.toHaveCSS('cursor', asset);
  await expect(page.locator('[data-cursor-effect]')).toHaveCount(0);
});

test.describe('touch device', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  test('touch input never activates Compass or its effects', async ({
    page,
  }) => {
    await page.goto('/fr/about');
    await page.touchscreen.tap(155, 275);
    await expect(page.locator('html')).not.toHaveAttribute('data-cursor', 'on');
    await expect(page.locator('body')).not.toHaveCSS('cursor', asset);
    await expect(page.locator('[data-cursor-effect]')).toHaveCount(0);
  });
});
