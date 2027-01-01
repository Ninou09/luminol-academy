import { expect, test } from '@playwright/test';
const scenarios = [
  {
    locale: 'en',
    launcher: 'Ask Luminol Assistant',
    consent: 'I understand — start',
    question: 'Practice English present tenses',
    check: 'Check answer',
    answer: 'Answer: 1) go',
    label: 'Guided learning · local practice',
  },
  {
    locale: 'fr',
    launcher: 'Demander à l’assistant Luminol',
    consent: 'J’ai compris — commencer',
    question: 'Pratiquer les temps du présent en anglais',
    check: 'Vérifier la réponse',
    answer: 'Réponse : 1) go',
    label: 'Apprentissage guidé · exercice local',
  },
  {
    locale: 'ar',
    launcher: 'اسأل مساعد لومينول',
    consent: 'فهمت، لنبدأ',
    question: 'تدرب على أزمنة المضارع في الإنجليزية',
    check: 'تحقق من الإجابة',
    answer: 'الإجابة: 1) go',
    label: 'تعلم موجّه · تمرين محلي',
  },
] as const;
for (const s of scenarios) {
  test(`local learning exercise and direct answer check (${s.locale})`, async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL!).origin,
      external: string[] = [],
      unexpected: string[] = [];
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
      width: s.locale === 'ar' ? 320 : s.locale === 'fr' ? 768 : 390,
      height: 844,
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${s.locale}`);
    await page.getByRole('button', { name: s.launcher }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: s.consent }).click();
    const first = page.waitForResponse(
      (r) =>
        r.url().endsWith('/api/assistant') && r.request().method() === 'POST',
    );
    await dialog.getByRole('button', { name: s.question }).click();
    const lesson = await first;
    expect(lesson.status()).toBe(200);
    expect(lesson.request().postDataJSON().allowExternalProvider).toBe(false);
    expect(lesson.headers()['x-luminol-assistant-mode']).toBe('local');
    expect(lesson.headers()['x-luminol-assistant-skill']).toBe(
      'learning-practice',
    );
    expect(lesson.headers()['x-luminol-pages']).toBeUndefined();
    const turns = dialog.locator('[data-turn="assistant"]');
    await expect(turns.last()).toContainText('every Monday');
    await expect(turns.last()).toContainText(s.label);
    const check = dialog.getByRole('button', { name: s.check, exact: true });
    await expect(check).toBeVisible();
    expect((await check.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const second = page.waitForResponse(
      (r) =>
        r.url().endsWith('/api/assistant') && r.request().method() === 'POST',
    );
    await check.click();
    const checked = await second;
    expect(checked.status()).toBe(200);
    expect(checked.request().postDataJSON().allowExternalProvider).toBe(false);
    expect(checked.headers()['x-luminol-assistant-skill']).toBe(
      'learning-practice-answer',
    );
    await expect(turns.last()).toContainText(s.answer);
    await expect(turns.last()).toContainText(s.label);
    await expect(check).toHaveCount(0);
    expect(await turns.last().locator('a').count()).toBe(0);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
    }
    expect(external).toEqual([]);
    expect(unexpected).toEqual([]);
  });
}
