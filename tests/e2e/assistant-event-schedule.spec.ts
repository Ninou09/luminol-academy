import { expect, test } from '@playwright/test';
const scenarios = [
  {
    locale: 'en',
    launcher: 'Ask Luminol Assistant',
    consent: 'I understand — start',
    question: 'What is the next workshop?',
    realAnswer:
      /I cannot verify the current public events schedule|Upcoming dated events listed in the published schedule|No confirmed upcoming event is listed/,
    fixture: 'Synthetic published workshop',
    badge: 'Published academy information',
  },
  {
    locale: 'fr',
    launcher: 'Demander à l’assistant Luminol',
    consent: 'J’ai compris — commencer',
    question: 'Quel est le prochain atelier ?',
    realAnswer:
      /Je ne peux pas vérifier le calendrier public actuel|Événements à venir datés figurant dans le calendrier publié|Aucun événement à venir confirmé/,
    fixture: 'Atelier public synthétique',
    badge: 'Informations publiées par l’académie',
  },
  {
    locale: 'ar',
    launcher: 'اسأل مساعد لومينول',
    consent: 'فهمت، لنبدأ',
    question: 'ما هي الورشة القادمة؟',
    realAnswer:
      /لا أستطيع التحقق من جدول الفعاليات المنشور حاليًا|الفعاليات القادمة ذات التاريخ المنشور|لا توجد فعاليات قادمة مؤكدة/,
    fixture: 'ورشة منشورة تجريبية',
    badge: 'معلومات منشورة من الأكاديمية',
  },
] as const;
for (const scenario of scenarios) {
  test(`Lumen event schedule stays local and presents official navigation (${scenario.locale})`, async ({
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
      width: scenario.locale === 'ar' ? 320 : 390,
      height: 844,
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${scenario.locale}`);
    await page.getByRole('button', { name: scenario.launcher }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: scenario.consent }).click();
    const input = dialog.getByRole('textbox');
    const ask = async () => {
      await input.fill(scenario.question);
      const pending = page.waitForResponse(
        (r) =>
          r.url().endsWith('/api/assistant') && r.request().method() === 'POST',
      );
      await input.press('Enter');
      const response = await pending;
      expect(response.status()).toBe(200);
      expect(response.request().postDataJSON().allowExternalProvider).toBe(
        false,
      );
      expect(response.headers()['x-luminol-assistant-mode']).toBe('local');
      expect(response.headers()['x-luminol-pages']).toBe('/events,/contact');
      const turn = dialog.locator('[data-turn="assistant"]').last();
      await expect(
        turn.locator(`a[href="/${scenario.locale}/events"]`),
      ).toBeVisible();
      await expect(
        turn.locator(`a[href="/${scenario.locale}/contact"]`),
      ).toBeVisible();
      return turn;
    };
    const actual = await ask();
    // Verify the actual rendered answer, not the DevTools response-body cache.
    // Chromium can discard a consumed response body while the UI is settling.
    await expect(actual.locator('p[dir="auto"]')).toContainText(
      scenario.realAnswer,
    );
    // Real route is exercised above; separately verify the UI accepts the
    // exact published-schedule response contract with synthetic public text.
    await page.route('**/api/assistant', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/plain',
        headers: {
          'X-Luminol-Assistant-Mode': 'local',
          'X-Luminol-Assistant-Skill': 'event-schedule',
          'X-Luminol-Pages': '/events,/contact',
        },
        body: scenario.fixture,
      }),
    );
    const verified = await ask();
    await expect(verified).toContainText(scenario.fixture);
    await expect(verified).toContainText(scenario.badge);
    expect(external).toEqual([]);
    expect(unexpected).toEqual([]);
  });
}
