import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

for (const locale of ['ar', 'fr', 'en'] as const) {
  test(`${locale} private forms offer a usable alternative without JavaScript`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/contact`);
    for (const action of ['/api/enquiries', '/api/newsletter']) {
      const form = page.locator(`form[action="${action}"]`);
      await expect(form).toHaveAttribute('method', /^post$/i);
      await expect(form.locator('button[type="submit"]')).toBeDisabled();
      const fallback = form.locator('[data-public-form-fallback] a');
      await expect(fallback).toBeVisible();
      await expect(fallback).toHaveAttribute(
        'href',
        `/${locale}/contact#contact-direct-title`,
      );
    }
    await expect(page.locator('#contact-direct-title')).toHaveCount(1);
  });
}
