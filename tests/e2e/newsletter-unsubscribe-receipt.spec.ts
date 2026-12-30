import { expect, test } from '@playwright/test';

const locales = {
  en: {
    done: 'Your subscription has been cancelled.',
    instructions:
      'To stop receiving academy news, send a request from the email address you subscribed with.',
  },
  fr: {
    done: 'Votre abonnement a été annulé.',
    instructions:
      'Pour ne plus recevoir nos actualités, envoyez une demande depuis votre adresse e-mail d’inscription.',
  },
  ar: {
    done: 'تم إلغاء اشتراكك.',
    instructions:
      'لإيقاف رسائل أخبار الأكاديمية، أرسل طلبًا من عنوان البريد الإلكتروني الذي اشتركت به.',
  },
} as const;

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`an unverified unsubscribe result does not claim success (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/newsletter/unsubscribe?done=1`);
    const main = page.getByRole('main');
    await expect(
      main.getByText(locales[locale].done, { exact: true }),
    ).toHaveCount(0);
    await expect(
      main.getByText(locales[locale].instructions, { exact: true }),
    ).toBeVisible();
    await page.goto(`/${locale}/newsletter/unsubscribe?receipt=invalid`);
    await expect(
      main.getByText(locales[locale].done, { exact: true }),
    ).toHaveCount(0);
  });
}
