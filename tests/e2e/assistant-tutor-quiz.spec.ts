import { expect, test } from '@playwright/test';

const cases = [
  {
    locale: 'en',
    width: 390,
    launcher: 'Ask Luminol Assistant',
    consent: 'I understand — start',
    menu: 'More learning exercises',
    research: 'Practice research literacy',
    communication: 'Practice professional communication',
    optionA: 'Choose option A',
    optionB: 'Choose option B',
    group: 'Choose an answer',
    correct: 'Correct.',
    incorrect: 'Not quite.',
  },
  {
    locale: 'fr',
    width: 768,
    launcher: 'Demander à l’assistant Luminol',
    consent: 'J’ai compris — commencer',
    menu: 'Plus d’exercices',
    research: 'Pratiquer la lecture critique des études',
    communication: 'Pratiquer la communication professionnelle',
    optionA: 'Choisir la réponse A',
    optionB: 'Choisir la réponse B',
    group: 'Choisissez une réponse',
    correct: 'Bonne réponse.',
    incorrect: 'Pas tout à fait.',
  },
  {
    locale: 'ar',
    width: 320,
    launcher: 'اسأل مساعد لومينول',
    consent: 'فهمت، لنبدأ',
    menu: 'المزيد من التمارين',
    research: 'تدرب على قراءة البحوث نقديًا',
    communication: 'تدرب على التواصل المهني',
    optionA: 'اختر الإجابة أ',
    optionB: 'اختر الإجابة ب',
    group: 'اختر إجابة',
    correct: 'إجابة صحيحة.',
    incorrect: 'ليست الإجابة الأدق.',
  },
] as const;

for (const s of cases) {
  test(`two local quiz rounds with correct and corrective feedback (${s.locale})`, async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL!).origin;
    const external: string[] = [];
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        external.push(url.origin);
        return route.abort();
      }
      if (
        !['GET', 'HEAD', 'OPTIONS'].includes(route.request().method()) &&
        url.pathname !== '/api/assistant'
      )
        return route.abort();
      return route.continue();
    });
    await page.setViewportSize({ width: s.width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${s.locale}`);
    await page.getByRole('button', { name: s.launcher }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: s.consent }).click();
    const menu = dialog.getByText(s.menu, { exact: true });
    const first = dialog.getByRole('button', { name: s.research, exact: true });
    await expect(first).toBeHidden();
    await menu.click();
    await expect(first).toBeVisible();

    async function send(
      button: ReturnType<typeof dialog.getByRole>,
      skill: string,
    ) {
      const pending = page.waitForResponse(
        (r) =>
          r.url().endsWith('/api/assistant') && r.request().method() === 'POST',
      );
      await button.click();
      const response = await pending;
      expect(response.status()).toBe(200);
      expect(response.request().postDataJSON().allowExternalProvider).toBe(
        false,
      );
      expect(response.headers()['x-luminol-assistant-mode']).toBe('local');
      expect(response.headers()['x-luminol-assistant-skill']).toBe(skill);
      expect(response.headers()['x-luminol-pages']).toBeUndefined();
    }

    await send(first, 'learning-quiz');
    const group = dialog.getByRole('group', { name: s.group });
    const a = group.getByRole('button', { name: s.optionA, exact: true });
    const b = group.getByRole('button', { name: s.optionB, exact: true });
    for (const choice of [a, b]) {
      await expect(choice).toBeVisible();
      expect((await choice.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await send(a, 'learning-quiz-feedback');
    await expect(
      dialog.locator('[data-turn="assistant"]').last(),
    ).toContainText(s.correct);
    await expect(group).toHaveCount(0);
    await expect(menu).toBeVisible();
    await menu.click();
    await send(
      dialog.getByRole('button', { name: s.communication, exact: true }),
      'learning-quiz',
    );
    await send(
      group.getByRole('button', { name: s.optionA, exact: true }),
      'learning-quiz-feedback',
    );
    await expect(
      dialog.locator('[data-turn="assistant"]').last(),
    ).toContainText(s.incorrect);
    await expect(group).toHaveCount(0);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
      expect(
        await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
    }
    expect(external).toEqual([]);
  });
}
