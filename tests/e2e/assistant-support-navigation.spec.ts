import { expect, test } from '@playwright/test';

const scenarios = [
  {
    locale: 'en',
    launcher: 'Ask Luminol Assistant',
    consent: 'I understand — start',
    turns: [
      ['I want to delete my personal data', 'Privacy', true],
      ['I forgot my password', 'My account', false],
      ['How can I verify my certificate?', 'verification link', false],
    ],
  },
  {
    locale: 'fr',
    launcher: 'Demander à l’assistant Luminol',
    consent: 'J’ai compris — commencer',
    turns: [
      [
        'Comment demander la suppression de mes données personnelles ?',
        'Confidentialité',
        true,
      ],
      ['Comment accéder à mon espace étudiant ?', 'Mon espace', false],
      ['Comment vérifier mon attestation ?', 'lien de vérification', false],
    ],
  },
  {
    locale: 'ar',
    launcher: 'اسأل مساعد لومينول',
    consent: 'فهمت، لنبدأ',
    turns: [
      ['كيف أطلب حذف بياناتي الشخصية؟', 'الخصوصية', true],
      ['كيف أدخل إلى حسابي؟', 'حسابي', false],
      ['كيف أتحقق من شهادتي؟', 'رابط التحقق', false],
    ],
  },
] as const;

for (const scenario of scenarios) {
  test(`Lumen routes public support locally with safe links (${scenario.locale})`, async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL!).origin;
    const external: string[] = [];
    const unexpectedWrites: string[] = [];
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
        unexpectedWrites.push(url.pathname);
        return route.abort();
      }
      return route.continue();
    });
    await page.setViewportSize({
      width: scenario.locale === 'ar' ? 320 : 390,
      height: 844,
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${scenario.locale}`);
    await page.getByRole('button', { name: scenario.launcher }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: scenario.consent }).click();
    const input = dialog.getByRole('textbox');
    for (const [question, answer, privacy] of scenario.turns) {
      await input.fill(question);
      const pending = page.waitForResponse(
        (response) =>
          response.url().endsWith('/api/assistant') &&
          response.request().method() === 'POST',
      );
      await input.press('Enter');
      const response = await pending;
      expect(response.status()).toBe(200);
      expect(response.request().postDataJSON().allowExternalProvider).toBe(
        false,
      );
      expect(response.headers()['x-luminol-assistant-mode']).toBe('local');
      expect(response.headers()['x-luminol-assistant-skill']).toBe(
        'support-navigation',
      );
      expect(response.headers()['x-luminol-pages']).toBe(
        privacy ? '/privacy,/contact' : '/contact',
      );
      const turn = dialog.locator('[data-turn="assistant"]').last();
      await expect(turn).toContainText(answer, { timeout: 20000 });
      await expect(
        turn.locator(`a[href="/${scenario.locale}/contact"]`),
      ).toBeVisible();
      if (privacy)
        await expect(
          turn.locator(`a[href="/${scenario.locale}/privacy"]`),
        ).toBeVisible();
      else
        await expect(
          turn.locator(`a[href="/${scenario.locale}/privacy"]`),
        ).toHaveCount(0);
    }
    expect(external).toEqual([]);
    expect(unexpectedWrites).toEqual([]);
  });
}
