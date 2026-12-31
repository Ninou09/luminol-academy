import { expect, test } from '@playwright/test';

const scenarios = [
  {
    locale: 'en',
    launcher: 'Ask Luminol Assistant',
    consent: 'I understand — start',
    turns: [
      ['When does the CBT course start?', 'next cohort date'],
      ['Is it online?', 'format of the next cohort'],
      ['How do I register for it?', 'request is not a confirmed enrolment'],
      ['Is it taught in English?', 'French and Arabic, not English'],
      ['When does it start?', 'Which programme'],
    ],
  },
  {
    locale: 'fr',
    launcher: 'Demander à l’assistant Luminol',
    consent: 'J’ai compris — commencer',
    turns: [
      ['Quand commence la formation TCC ?', 'date de la prochaine session'],
      ['Est-elle en ligne ?', 'format de la prochaine session'],
      [
        'Comment m’inscrire à cette formation ?',
        'demande ne constitue pas une inscription confirmée',
      ],
      [
        'Est-elle dispensée en anglais ?',
        'français et en arabe, pas en anglais',
      ],
      ['Quand commence-t-elle ?', 'Quel programme'],
    ],
  },
  {
    locale: 'ar',
    launcher: 'اسأل مساعد لومينول',
    consent: 'فهمت، لنبدأ',
    turns: [
      ['متى تبدأ دورة العلاج المعرفي السلوكي؟', 'موعد الفوج القادم'],
      ['هل هي عن بعد؟', 'صيغة الفوج القادم'],
      ['كيف أسجل فيها؟', 'الطلب لا يعني تأكيد التسجيل'],
      ['هل تدرس بالإنجليزية؟', 'بالفرنسية والعربية، وليس بالإنجليزية'],
      ['متى تبدأ؟', 'أي برنامج'],
    ],
  },
] as const;

for (const scenario of scenarios) {
  test(`Lumen clarifies programme logistics within bounded conversation context (${scenario.locale})`, async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL!).origin;
    const external: string[] = [];
    const submissions: string[] = [];
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        external.push(url.origin);
        return route.abort();
      }
      if (
        route.request().method() === 'POST' &&
        url.pathname !== '/api/assistant'
      ) {
        submissions.push(url.pathname);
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
    const courseHref = `/${scenario.locale}/programmes/cbt-techniques-course`;
    for (const [index, [question, answer]] of scenario.turns.entries()) {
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
        'course-orientation',
      );
      const turn = dialog.locator('[data-turn="assistant"]').last();
      await expect(turn).toContainText(answer, { timeout: 20000 });
      if (index < 4) {
        expect(response.headers()['x-luminol-pages']).toBe(
          '/programmes/cbt-techniques-course',
        );
        await expect(turn.locator(`a[href="${courseHref}"]`)).toBeVisible();
      } else {
        expect(response.headers()['x-luminol-pages']).toBe(
          '/programmes,/contact',
        );
        await expect(
          turn.locator(`a[href="/${scenario.locale}/programmes"]`),
        ).toBeVisible();
        await expect(turn.locator(`a[href="${courseHref}"]`)).toHaveCount(0);
        await expect(turn.locator('[data-assistant-guide-skill]')).toHaveCount(
          0,
        );
      }
    }
    expect(submissions).toEqual([]);
    // The test intercepts all outbound browser traffic; no provider call or external form is made.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(scenario.locale === 'ar' ? 320 : 390);
  });
}
