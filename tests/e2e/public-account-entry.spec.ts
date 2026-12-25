import { expect, test } from '@playwright/test';

const cases = {
  en: [
    'My account',
    'Your learning account',
    'Portal in preparation',
    'Contact the academy',
  ],
  fr: [
    'Mon espace',
    'Votre espace apprenant',
    'Portail en préparation',
    'Contacter l’académie',
  ],
  ar: [
    'حسابي',
    'مساحتك التعليمية',
    'الفضاء قيد الإعداد',
    'تواصل مع الأكاديمية',
  ],
} as const;

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} provides an honest account entry before registration`, async ({
    page,
  }) => {
    const [label, heading, state, contact] = cases[locale];
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(`/${locale}`);
    await expect(
      page.getByRole('link', { name: label, exact: true }).first(),
    ).toHaveAttribute('href', `/${locale}/account`);
    await page.goto(`/${locale}/account`);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: heading })).toBeVisible();
    await expect(main.getByRole('heading', { name: state })).toBeVisible();
    await expect(
      main.getByRole('link', { name: contact, exact: true }),
    ).toHaveAttribute('href', `/${locale}/contact`);
    await expect(
      main.locator('a[href*="/sign-up"], a[href*="/sign-in"]'),
    ).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      /noindex/,
    );
    await expect(page.locator('html')).toHaveAttribute(
      'dir',
      locale === 'ar' ? 'rtl' : 'ltr',
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  });
}
