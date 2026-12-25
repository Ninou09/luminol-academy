import { expect, test } from '@playwright/test';

const courses = [
  'cbt-techniques-course',
  'eft-training-course',
  'marriage-counseling-course',
  'family-counselor-course',
  'schema-therapy-course',
  'learning-difficulties-course',
  'child-psychology-diagnosis-intervention',
  'acceptance-commitment-therapy-act',
  'effective-parenting-program',
  'learning-difficulties-parents-teachers',
  'self-hypnosis',
  'short-term-therapies',
];
for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} programme collection is individually themed and responsive`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const themes = new Set<string>();
    const backgrounds = new Set<string>();
    for (const [index, slug] of courses.entries()) {
      await page.setViewportSize({
        width: [320, 768, 1920][index % 3]!,
        height: 850,
      });
      expect((await page.goto(`/${locale}/programmes/${slug}`))?.ok()).toBe(
        true,
      );
      const main = page.locator('main[data-programme-theme]');
      const art = main.locator('[data-programme-thematic-art]');
      await expect(art).toBeVisible();
      await expect(art.locator('[data-academy-logo]')).toBeVisible();
      await expect
        .poll(() =>
          art
            .locator('img')
            .first()
            .evaluate(
              (el: HTMLImageElement) => el.complete && el.naturalWidth > 0,
            ),
        )
        .toBe(true);
      const theme = await main.getAttribute('data-programme-theme');
      expect(theme).toBeTruthy();
      themes.add(theme!);
      const background = await main.evaluate(
        (el) => getComputedStyle(el).backgroundImage,
      );
      const image = background.match(/url\("?([^"\)]+)"?\)/)?.[1];
      expect(image).toMatch(
        /\/media\/page-backgrounds\/programmes\/[a-z-]+\.svg$/,
      );
      expect((await page.request.get(image!)).ok()).toBe(true);
      backgrounds.add(image!);
      expect(
        await main.evaluate((el) => getComputedStyle(el).backgroundRepeat),
      ).toBe('no-repeat, no-repeat, repeat-y');
      const dimensions = await page
        .locator('html')
        .evaluate((el) => [el.scrollWidth, el.clientWidth]);
      expect(dimensions[0]).toBeLessThanOrEqual(dimensions[1]! + 1);
    }
    expect(themes.size).toBe(courses.length);
    expect(backgrounds.size).toBe(courses.length);
  });
}
