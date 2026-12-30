import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // No real provider requests from these local browser checks.
  await page.route(
    /^https?:\/\/(?!(?:127\.0\.0\.1|localhost)(?::\d+)?(?:\/|$))/,
    (route) => route.abort(),
  );
});

const localized = {
  en: 'The map could not load.',
  fr: 'La carte n’a pas pu se charger.',
  ar: 'تعذّر تحميل الخريطة.',
} as const;

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`unavailable external map tiles leave a clear status and readable address (${locale})`, async ({
    page,
  }) => {
    await page.route('https://tile.openstreetmap.org/**', (route) =>
      route.abort(),
    );
    if (locale === 'en') {
      await page.route('https://photon.komoot.io/api/**', (route) =>
        route.fulfill({
          json: {
            features: [
              {
                geometry: { coordinates: [3.05, 36.75] },
                properties: { name: 'Alger', countrycode: 'DZ' },
              },
            ],
          },
        }),
      );
      await page.route(
        'https://routing.openstreetmap.de/routed-car/**',
        (route) =>
          route.fulfill({
            json: {
              routes: [
                {
                  distance: 40900,
                  duration: 2220,
                  geometry: {
                    coordinates: [
                      [3.05, 36.75],
                      [2.91, 36.58],
                      [2.8340435028076, 36.487462285152],
                    ],
                  },
                },
              ],
            },
          }),
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/contact`);
    const map = page.locator('[data-visit-map]');
    await map.scrollIntoViewIfNeeded();
    await expect(map.getByRole('status')).toHaveText(localized[locale], {
      timeout: 15000,
    });
    await expect(map.getByRole('status')).toBeVisible();
    await expect(page.locator('address').first()).toBeVisible();
    await expect(page.locator('#route-origin')).toBeVisible();
    if (locale === 'en') {
      await page.getByLabel('Plan your route').fill('Alger');
      await page.getByRole('button', { name: 'Show route' }).click();
      await expect(page.locator('[data-visit-route-summary]')).toHaveText(
        'By car · 40.9 km · 37 min',
      );
      await expect(
        map.locator('.leaflet-overlay-pane path[stroke="#156bd5"]'),
      ).toHaveCount(1);
    }
  });
}

test('available external map tiles do not report a failure', async ({
  page,
}) => {
  const tile = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRysAAAAASUVORK5CYII=',
    'base64',
  );
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: tile }),
  );
  await page.goto('/en/contact');
  const map = page.locator('[data-visit-map]');
  await map.scrollIntoViewIfNeeded();
  await expect(map.locator('.leaflet-tile-loaded').first()).toBeAttached({
    timeout: 15000,
  });
  await expect(map.getByText(localized.en, { exact: true })).toHaveCount(0);
});
