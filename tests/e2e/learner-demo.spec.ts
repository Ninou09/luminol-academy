import { expect, test } from '@playwright/test';

const preview =
  process.env.VERCEL_ENV === 'preview' ||
  process.env.NODE_ENV === 'development';
for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale}: learner demo is isolated and can be reviewed`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const response = await page.goto(`/${locale}/account/demo`);
    if (!preview) {
      expect(response?.status()).toBe(404);
      await expect(page.locator('main form')).toHaveCount(0);
      return;
    }
    const form = page.locator('main form');
    await expect(form.locator('input[type=email]')).toHaveValue(
      'learner@example.test',
    );
    await expect(page.locator('main')).not.toContainText('GitHub');
    await form
      .getByRole('button', { name: /Continue|Continuer|متابعة/ })
      .click();
    await form.locator('input[inputmode=numeric]').fill('123456');
    await form.locator('button[type=submit]').click();
    await expect(form.getByRole('alert')).toBeVisible();
    await form.locator('input[inputmode=numeric]').fill('246810');
    await form.locator('button[type=submit]').click();
    await expect(page.locator('main article')).toHaveCount(5);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(321);
    await page
      .locator('main')
      .getByRole('button', { name: /Sign out|Se déconnecter|تسجيل الخروج/ })
      .click();
    await expect(form.locator('input[type=email]')).toBeVisible();
    await page
      .locator('main')
      .getByRole('button', {
        name: /Create account|Créer un compte|إنشاء حساب/,
        exact: true,
      })
      .first()
      .click();
    await form.locator('button[type=submit]').click();
    await form.locator('input[inputmode=numeric]').fill('246810');
    await form.locator('button[type=submit]').click();
    await expect(page.locator('main article')).toHaveCount(5);
  });
}
