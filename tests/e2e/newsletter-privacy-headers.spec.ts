import { expect, test } from '@playwright/test';

for (const locale of ['en', 'fr', 'ar']) {
  test(`${locale} newsletter opt-out responses keep signed links private`, async ({
    request,
  }) => {
    for (const query of [
      '',
      '?token=SYNTHETIC-only',
      '?receipt=SYNTHETIC-only',
    ]) {
      const response = await request.get(
        `/${locale}/newsletter/unsubscribe${query}`,
      );
      expect(response.status()).toBe(200);
      const headers = response.headers();
      expect(headers['referrer-policy']).toBe('no-referrer');
      expect(headers['cache-control']).toContain('no-store');
      expect(headers['x-robots-tag']).toBe('noindex, nofollow');
    }
  });
}

test('newsletter opt-out privacy applies to the unlocalized redirect but not the landing page', async ({
  request,
}) => {
  const redirect = await request.get(
    '/newsletter/unsubscribe?token=SYNTHETIC-only',
    { maxRedirects: 0 },
  );
  expect([200, 307, 308]).toContain(redirect.status());
  expect(redirect.headers()['referrer-policy']).toBe('no-referrer');
  expect(redirect.headers()['cache-control']).toContain('no-store');
  expect(redirect.headers()['x-robots-tag']).toBe('noindex, nofollow');
  const home = await request.get('/en');
  expect(home.headers()['referrer-policy']).toBe(
    'strict-origin-when-cross-origin',
  );
});
