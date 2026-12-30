import { expect, test } from '@playwright/test';

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} phone Home leads with title, photo then actions, with a bottom assistant`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() =>
      localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
    );
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/' + locale);
    await page.evaluate(() => document.fonts.ready);
    const hero = page.locator('#top');
    const title = hero.getByRole('heading', { level: 1 });
    const lead = hero.locator('[data-home-hero-title] + p');
    const assistant = page.locator(
      '[data-site-dock] [data-assistant-launcher-root] > button',
    );
    const actions = hero.locator(
      'a[href*="/consultations"],a[href*="/programmes"]',
    );
    for (const [width, height] of [
      [320, 568],
      [320, 740],
      [360, 800],
      [390, 844],
      [430, 932],
    ]) {
      await page.setViewportSize({ width, height });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.clientWidth))
        .toBe(width);
      const h = (await hero.boundingBox())!;
      const t = (await title.boundingBox())!;
      const l = (await lead.boundingBox())!;
      expect(t.y - h.y).toBeLessThanOrEqual(42);
      expect(
        await title.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      expect(l.y - (t.y + t.height)).toBeGreaterThanOrEqual(
        height <= 640 ? 36 : 88,
      );
      await expect(assistant).toHaveCount(1);
      await expect(assistant).toBeVisible();
      await expect(page.locator('header [data-assistant-header]')).toHaveCount(
        0,
      );
      const a = (await assistant.boundingBox())!;
      expect(a.width).toBeGreaterThanOrEqual(44);
      expect(a.height).toBeGreaterThanOrEqual(44);
      expect(a.y + a.height).toBeGreaterThanOrEqual(height - 36);
      expect(a.y + a.height).toBeLessThanOrEqual(height + 1);
      expect(
        locale === 'ar' ? a.x : width - (a.x + a.width),
      ).toBeLessThanOrEqual(28);
      for (const action of await actions.all()) {
        const c = (await action.boundingBox())!;
        const overlapX =
          Math.min(a.x + a.width, c.x + c.width) - Math.max(a.x, c.x);
        const overlapY =
          Math.min(a.y + a.height, c.y + c.height) - Math.max(a.y, c.y);
        expect(
          overlapX > 1 && overlapY > 1,
          JSON.stringify({ width, height, assistant: a, action: c }),
        ).toBe(false);
      }
      if (width <= 359) {
        const proofText = page.locator('#top + dl :is(dt,dd)');
        await expect(proofText).toHaveCount(6);
        for (const text of await proofText.all()) {
          const c = (await text.boundingBox())!;
          const overlapX =
            Math.min(a.x + a.width, c.x + c.width) - Math.max(a.x, c.x);
          const overlapY =
            Math.min(a.y + a.height, c.y + c.height) - Math.max(a.y, c.y);
          expect(
            overlapX > 1 && overlapY > 1,
            JSON.stringify({ width, height, assistant: a, proofText: c }),
          ).toBe(false);
        }
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      await expect(hero.locator('[data-hero-photo-credit]')).toBeVisible();
    }
  });
}
