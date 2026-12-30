import { expect, test } from '@playwright/test';

const origin = 'http://127.0.0.1:3000';

test.use({
  serviceWorkers: 'block',
  storageState: { cookies: [], origins: [] },
  reducedMotion: 'reduce',
  deviceScaleFactor: 1,
});

const pages = [
  {
    path: '/en',
    viewport: { width: 1440, height: 900 },
    name: 'en-home-desktop',
  },
  {
    path: '/en/events',
    viewport: { width: 1440, height: 900 },
    name: 'en-events-desktop',
  },
  {
    path: '/fr/about/founder',
    viewport: { width: 1440, height: 900 },
    name: 'fr-founder-desktop',
  },
  {
    path: '/ar/programmes',
    viewport: { width: 1440, height: 900 },
    name: 'ar-catalogue-desktop',
  },
  {
    path: '/en/schools',
    viewport: { width: 390, height: 844 },
    name: 'en-schools-mobile',
  },
  {
    path: '/fr/programmes/cbt-techniques-course',
    viewport: { width: 390, height: 844 },
    name: 'fr-programme-mobile',
  },
  {
    path: '/fr/consultations',
    viewport: { width: 390, height: 844 },
    name: 'fr-consultations-mobile',
  },
  {
    path: '/ar/about/founder',
    viewport: { width: 390, height: 844 },
    name: 'ar-founder-mobile',
  },
] as const;

for (const scenario of pages) {
  test(
    'Public screenshot evidence ' + scenario.name,
    async ({ page, context }, testInfo) => {
      // No authenticated storage, submissions, outbound browser requests or live URL.
      await context.route('**/*', (route) => {
        const request = route.request();
        return new URL(request.url()).origin === origin &&
          ['GET', 'HEAD'].includes(request.method())
          ? route.continue()
          : route.abort();
      });
      await page.setViewportSize(scenario.viewport);
      await page.addInitScript(() =>
        localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
      );
      expect((await page.goto(origin + scenario.path))?.ok()).toBe(true);
      expect(page.url()).toBe(origin + scenario.path);
      await expect(
        page.getByRole('main').getByRole('heading', { level: 1 }),
      ).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute(
        'dir',
        scenario.path.startsWith('/ar') ? 'rtl' : 'ltr',
      );
      await page.evaluate(() => document.fonts.ready);
      // Wait for images actually visible in the viewport, including the hero.
      await page.evaluate(async () => {
        const visible = Array.from(document.images).filter((image) => {
          const bounds = image.getBoundingClientRect();
          return (
            bounds.width > 0 &&
            bounds.height > 0 &&
            bounds.top < innerHeight &&
            bounds.bottom > 0 &&
            bounds.left < innerWidth &&
            bounds.right > 0 &&
            getComputedStyle(image).visibility === 'visible'
          );
        });
        await Promise.all(visible.map((image) => image.decode()));
      });
      await page.screenshot({
        path: testInfo.outputPath(scenario.name + '.png'),
        animations: 'disabled',
        caret: 'hide',
        fullPage: false,
        scale: 'css',
      });
    },
  );
}
