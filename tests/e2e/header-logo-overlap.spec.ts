import { expect, test } from '@playwright/test';

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} smallest header preserves its full brand and floating assistant`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() =>
      localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
    );
    await page.goto('/' + locale);
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 740 });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.clientWidth))
        .toBe(width);
      const logo = page.locator('header [data-academy-logo]');
      const assistant = page.locator(
        '[data-site-dock] [data-assistant-launcher-root] > button',
      );
      await expect(page.locator('header [data-assistant-header]')).toHaveCount(
        0,
      );
      await expect(assistant).toHaveCount(1);
      await expect(logo).toBeVisible();
      await expect(assistant).toBeVisible();
      const boxes = await page.locator('header').evaluate((header) => {
        const coords = (node: Element) => {
          const r = node.getBoundingClientRect();
          return {
            left: r.left,
            right: r.right,
            width: r.width,
            height: r.height,
          };
        };
        const mark = header.querySelector('[data-academy-logo]')!;
        const controls = [
          ...header.querySelectorAll('.site-header-actions > *'),
        ].filter(
          (el) =>
            el.getClientRects().length &&
            getComputedStyle(el).visibility !== 'hidden',
        );
        return {
          logo: coords(mark),
          controls: controls.map(coords),
          viewport: document.documentElement.clientWidth,
          scroll: document.documentElement.scrollWidth,
        };
      });
      expect(boxes.scroll).toBe(width);
      expect(boxes.logo.left).toBeGreaterThanOrEqual(-1);
      expect(boxes.logo.right).toBeLessThanOrEqual(width + 1);
      // Actual mark is drawn outside its grid slot if it touches a control;
      // root scrollWidth alone misses this overlap.
      for (const control of boxes.controls) {
        expect(control.left).toBeGreaterThanOrEqual(-1);
        expect(control.right).toBeLessThanOrEqual(width + 1);
        expect(
          Math.min(control.right, boxes.logo.right) -
            Math.max(control.left, boxes.logo.left),
        ).toBeLessThanOrEqual(1);
      }
      const a = (await assistant.boundingBox())!;
      expect(a.width).toBeGreaterThanOrEqual(44);
      expect(a.height).toBeGreaterThanOrEqual(44);
      expect(a.y + a.height).toBeGreaterThanOrEqual(740 - 40);
      expect(a.y + a.height).toBeLessThanOrEqual(741);
      expect(
        locale === 'ar' ? a.x : width - (a.x + a.width),
      ).toBeLessThanOrEqual(28);
    }
  });
}
