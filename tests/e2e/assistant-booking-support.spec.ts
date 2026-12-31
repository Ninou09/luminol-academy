import { expect, test } from '@playwright/test';
const scenarios = [
  {
    locale: 'en',
    launcher: 'Ask Luminol Assistant',
    consent: 'I understand — start',
    question: 'How do I request a refund?',
    answer: 'written booking conditions',
    heading: 'Bookings, cancellations and refunds',
  },
  {
    locale: 'fr',
    launcher: 'Demander à l’assistant Luminol',
    consent: 'J’ai compris — commencer',
    question: 'Comment reporter mon rendez-vous ?',
    answer: 'Je ne peux pas annuler',
    heading: 'Réservations, annulations et remboursements',
  },
  {
    locale: 'ar',
    launcher: 'اسأل مساعد لومينول',
    consent: 'فهمت، لنبدأ',
    question: 'كيف أطلب استرداد المبلغ؟',
    answer: 'الشروط المكتوبة',
    heading: 'الحجز والإلغاء والاسترداد',
  },
] as const;
for (const s of scenarios) {
  test(`Lumen opens the official booking support policy safely (${s.locale})`, async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL!).origin;
    const external: string[] = [];
    const unexpected: string[] = [];
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        external.push(url.origin);
        return route.abort();
      }
      if (
        !['GET', 'HEAD', 'OPTIONS'].includes(route.request().method()) &&
        url.pathname !== '/api/assistant'
      ) {
        unexpected.push(url.pathname);
        return route.abort();
      }
      return route.continue();
    });
    await page.setViewportSize({
      width: s.locale === 'ar' ? 320 : 390,
      height: 844,
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${s.locale}`);
    await page.getByRole('button', { name: s.launcher }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: s.consent }).click();
    const input = dialog.getByRole('textbox');
    await input.fill(s.question);
    const pending = page.waitForResponse(
      (r) =>
        r.url().endsWith('/api/assistant') && r.request().method() === 'POST',
    );
    await input.press('Enter');
    const response = await pending;
    expect(response.status()).toBe(200);
    expect(response.request().postDataJSON().allowExternalProvider).toBe(false);
    expect(response.headers()['x-luminol-assistant-mode']).toBe('local');
    expect(response.headers()['x-luminol-assistant-skill']).toBe(
      'booking-support',
    );
    expect(response.headers()['x-luminol-pages']).toBe(
      '/legal/refunds,/contact',
    );
    const turn = dialog.locator('[data-turn="assistant"]').last();
    await expect(turn.locator('p[dir="auto"]')).toContainText(s.answer);
    const policy = turn.locator(`a[href="/${s.locale}/legal/refunds"]`);
    await expect(policy).toContainText(s.heading);
    await expect(turn.locator(`a[href="/${s.locale}/contact"]`)).toBeVisible();
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
    }
    await policy.click();
    await expect(page).toHaveURL(new RegExp(`/${s.locale}/legal/refunds$`));
    await expect(
      page.getByRole('heading', { name: s.heading, exact: true }),
    ).toBeVisible();
    expect(external).toEqual([]);
    expect(unexpected).toEqual([]);
  });
}
