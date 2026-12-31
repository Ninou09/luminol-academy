import { expect, test } from '@playwright/test';

const scenarios = [
  [
    'en',
    'Ask Luminol Assistant',
    'I understand — start',
    'Which courses are offered?',
    'Your message could not be sent.',
  ],
  [
    'fr',
    'Demander à l’assistant Luminol',
    'J’ai compris — commencer',
    'Quelles formations proposez-vous ?',
    'Votre message n’a pas pu être envoyé.',
  ],
  [
    'ar',
    'اسأل مساعد لومينول',
    'فهمت، لنبدأ',
    'ما هي الدورات المتاحة؟',
    'تعذّر إرسال رسالتك.',
  ],
] as const;

for (const [locale, launcher, consent, question, error] of scenarios) {
  test(`assistant rejects non-answer gateway responses and preserves local draft (${locale})`, async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL!).origin;
    await page.route('**/*', async (route) => {
      if (new URL(route.request().url()).origin === origin)
        await route.continue();
      else await route.abort();
    });
    let count = 0;
    const bodies: unknown[] = [];
    await page.route('**/api/assistant', async (route) => {
      count++;
      bodies.push(route.request().postDataJSON());
      const common = {
        status: 200,
        headers: {
          'X-Luminol-Assistant-Skill': 'compare-programmes',
          'X-Luminol-Pages':
            '/programmes/cbt-techniques-course,/programmes/acceptance-commitment-therapy-act',
        },
      };
      if (count === 1) {
        await route.fulfill({
          ...common,
          contentType: 'text/html',
          body: '<html>BOGUS_GATEWAY_REPLY</html>',
          headers: { ...common.headers, 'X-Luminol-Assistant-Mode': 'local' },
        });
      } else if (count === 2) {
        await route.fulfill({
          ...common,
          contentType: 'text/plain',
          body: 'BOGUS_MISSING_MODE',
        });
      } else if (count === 3) {
        await route.fulfill({
          ...common,
          contentType: 'text/plain',
          body: 'BOGUS_PROVIDER_WITHOUT_PERMISSION',
          headers: {
            ...common.headers,
            'X-Luminol-Assistant-Mode': 'provider',
          },
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'text/plain; charset=utf-8',
          body: 'Verified synthetic assistant answer',
          headers: { 'X-Luminol-Assistant-Mode': 'local' },
        });
      }
    });
    await page.setViewportSize({
      width: locale === 'ar' ? 320 : 390,
      height: 844,
    });
    await page.goto(`/${locale}`);
    await page.getByRole('button', { name: launcher }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: consent }).click();
    const input = dialog.getByRole('textbox');
    await input.fill(question);
    for (let i = 1; i <= 3; i++) {
      await input.press('Enter');
      await expect(dialog.getByRole('status')).toContainText(error);
      await expect(input).toHaveValue(question);
      await expect(dialog.getByText(/BOGUS_/)).toHaveCount(0);
      await expect(dialog.locator('[data-assistant-guide-skill]')).toHaveCount(
        0,
      );
      expect(count).toBe(i);
      expect(bodies.at(-1)).toEqual(bodies[0]);
    }
    await input.press('Enter');
    await expect(
      dialog.getByText('Verified synthetic assistant answer'),
    ).toBeVisible();
    expect(count).toBe(4);
    expect(bodies[0]).toMatchObject({ locale, allowExternalProvider: false });
    expect(bodies.at(-1)).toEqual(bodies[0]);
    await expect(input).toHaveValue('');
  });
}
