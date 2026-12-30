import { expect, test } from '@playwright/test';

test('native cursor enhancement stops updating when the mouse rests and clears on blur', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    localStorage.setItem('luminol:analytics-choice:v1', 'declined');
    const w = window as Window & { __cursorFrameCount?: number };
    w.__cursorFrameCount = 0;
    const native = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => {
      const code = String(callback);
      if (
        code.includes('translate3d(') &&
        code.includes('requestAnimationFrame') &&
        code.includes('.style.transform')
      )
        w.__cursorFrameCount = (w.__cursorFrameCount ?? 0) + 1;
      return native(callback);
    };
  });
  await page.goto('/fr/about');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-motion', 'full');
  // The enhancement augments, never replaces, the native mouse pointer.
  // The baseline CSS Module's production classname is minified. Identify the
  // actual fixed 38px pointer ring from its style before it expands on hover.
  const found = await page.evaluate(() => {
    const ring =
      document.querySelector<HTMLElement>('[data-cursor-ring]') ??
      [
        ...document.querySelectorAll<HTMLElement>('div[aria-hidden="true"]'),
      ].find((item) => {
        const css = getComputedStyle(item);
        return (
          css.position === 'fixed' &&
          css.pointerEvents === 'none' &&
          css.zIndex === '200' &&
          css.width === '38px'
        );
      });
    if (!ring) return false;
    ring.dataset.testCursorRing = 'true';
    return true;
  });
  expect(found).toBe(true);
  const ring = page.locator('[data-test-cursor-ring]');
  await expect(ring).toBeAttached();
  await page.waitForTimeout(300);
  expect(
    await page.evaluate(
      () =>
        (window as Window & { __cursorFrameCount?: number }).__cursorFrameCount,
    ),
  ).toBe(0);
  await page.mouse.move(90, 90);
  await page.mouse.move(180, 160, { steps: 4 });
  await expect(root).toHaveAttribute('data-cursor', 'on');
  // Wait for the exponential follow to settle before counting style writes.
  await page.waitForTimeout(1400);
  const mutations = await ring.evaluate(async (element) => {
    let count = 0;
    const observer = new MutationObserver((items) => {
      count += items.length;
    });
    observer.observe(element, { attributeFilter: ['style'] });
    await new Promise((resolve) => setTimeout(resolve, 350));
    observer.disconnect();
    return count;
  });
  expect(mutations).toBe(0);
  await page.mouse.move(230, 180);
  // Resume is checked via the app's scheduled frame callback rather than relying
  // on a particular GPU/animation throughput in the browser test environment.
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            (window as Window & { __cursorFrameCount?: number })
              .__cursorFrameCount ?? 0,
        ),
      { timeout: 10_000 },
    )
    .toBeGreaterThan(0);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(root).not.toHaveAttribute('data-cursor', 'on');
});

test('reduced motion never exposes the cursor decoration', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/fr/about');
  await page.mouse.move(200, 190);
  await expect(page.locator('html')).not.toHaveAttribute('data-cursor', 'on');
});
