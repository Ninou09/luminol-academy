import { expect, test } from '@playwright/test';

const cases = [
  {
    locale: 'en',
    width: 320,
    launcher: 'Ask Luminol Assistant',
    consent: 'I understand — start',
    menu: 'More learning exercises',
    title: 'Plan a focused study session',
    group: 'Choose a session length',
    choice: '10 minutes of study',
    result: '10-minute session',
  },
  {
    locale: 'fr',
    width: 390,
    launcher: 'Demander à l’assistant Luminol',
    consent: 'J’ai compris — commencer',
    menu: 'Plus d’exercices',
    title: 'Planifier une séance de révision',
    group: 'Choisissez la durée de la séance',
    choice: '20 minutes de révision',
    result: 'Séance de 20 minutes',
  },
  {
    locale: 'ar',
    width: 768,
    launcher: 'اسأل مساعد لومينول',
    consent: 'فهمت، لنبدأ',
    menu: 'المزيد من التمارين',
    title: 'خطط لجلسة مراجعة مركزة',
    group: 'اختر مدة الجلسة',
    choice: '40 دقيقة للمراجعة',
    result: 'جلسة لمدة 40 دقيقة',
  },
] as const;

for (const s of cases) {
  test(`focused local study plan in ${s.locale}`, async ({ page, baseURL }) => {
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
    await page.setViewportSize({ width: s.width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${s.locale}`);
    await page.getByRole('button', { name: s.launcher }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: s.consent }).click();
    const menu = dialog.getByText(s.menu, { exact: true });
    await menu.click();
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
    await send(
      dialog.getByRole('button', { name: s.title, exact: true }),
      'learning-plan',
    );
    const group = dialog.getByRole('group', { name: s.group });
    await expect(group.getByRole('button')).toHaveCount(3);
    for (const choice of await group.getByRole('button').all()) {
      await expect(choice).toBeVisible();
      expect((await choice.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await send(
      group.getByRole('button', { name: s.choice, exact: true }),
      'learning-plan-result',
    );
    await expect(
      dialog.locator('[data-turn="assistant"]').last(),
    ).toContainText(s.result);
    await expect(group).toHaveCount(0);
    await expect(menu).toBeVisible();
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
