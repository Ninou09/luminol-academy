import { expect, test } from '@playwright/test';
const scenarios = [
  {
    locale: 'en',
    launcher: 'Ask Luminol Assistant',
    consent: 'I understand — start',
    stop: 'Stop reply',
    notice: 'Request stopped',
    draft: false,
  },
  {
    locale: 'fr',
    launcher: 'Demander à l’assistant Luminol',
    consent: 'J’ai compris — commencer',
    stop: 'Arrêter la réponse',
    notice: 'Demande arrêtée',
    draft: true,
  },
  {
    locale: 'ar',
    launcher: 'اسأل مساعد لومينول',
    consent: 'فهمت، لنبدأ',
    stop: 'إيقاف الرد',
    notice: 'تم إيقاف الطلب',
    draft: false,
  },
] as const;
for (const s of scenarios) {
  test(`Lumen stops a pending reply without losing conversation (${s.locale})`, async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL!).origin;
    const external: string[] = [];
    const unexpected: string[] = [];
    const errors: string[] = [];
    const requests: {
      allowExternalProvider: boolean;
      messages: { role: string; content: string }[];
    }[] = [];
    let oldSettled = false;
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        external.push(url.origin);
        return route.abort();
      }
      if (
        url.pathname === '/api/assistant' &&
        route.request().method() === 'POST'
      ) {
        requests.push(route.request().postDataJSON());
        const count = requests.length;
        if (count === 2) await gate;
        try {
          await route.fulfill({
            status: 200,
            contentType: 'text/plain',
            headers: { 'X-Luminol-Assistant-Mode': 'local' },
            body:
              count === 1
                ? 'Synthetic prior reply'
                : count === 2
                  ? 'Synthetic late cancelled reply'
                  : 'Synthetic new reply',
          });
        } catch {
          /* aborted by the browser */
        } finally {
          if (count === 2) oldSettled = true;
        }
        return;
      }
      if (!['GET', 'HEAD', 'OPTIONS'].includes(route.request().method())) {
        unexpected.push(url.pathname);
        return route.abort();
      }
      return route.continue();
    });
    try {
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
      await input.fill('Synthetic prior question');
      await input.press('Enter');
      await expect(
        dialog.getByText('Synthetic prior reply', { exact: true }),
      ).toBeVisible();
      await input.fill('Synthetic pending question');
      await input.press('Enter');
      await expect.poll(() => requests.length).toBe(2);
      if (s.draft) await input.fill('Synthetic replacement draft');
      const stop = dialog.getByRole('button', { name: s.stop, exact: true });
      await expect(stop).toBeVisible({ timeout: 4000 });
      for (const size of [
        { width: 320, height: 844 },
        { width: 390, height: 844 },
        { width: 768, height: 844 },
        { width: 1440, height: 844 },
        { width: 667, height: 375 },
      ]) {
        await page.setViewportSize(size);
        const box = await stop.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.height).toBeGreaterThanOrEqual(44);
        expect(box!.x).toBeGreaterThanOrEqual(-1);
        expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
        expect(box!.y + box!.height).toBeLessThanOrEqual(size.height + 1);
      }
      await page.setViewportSize({ width: 320, height: 844 });
      await stop.click();
      await expect(input).toHaveValue(
        s.draft ? 'Synthetic replacement draft' : 'Synthetic pending question',
      );
      await expect(input).toBeFocused();
      expect(requests.length).toBe(2);
      await expect(
        dialog.getByRole('status').filter({ hasText: s.notice }),
      ).toBeVisible();
      await expect(
        dialog.getByText('Synthetic prior reply', { exact: true }),
      ).toBeVisible();
      await expect(dialog.locator('[data-turn="assistant"]')).toHaveCount(1);
      await expect(dialog.locator('[data-turn="user"]')).toHaveCount(1);
      await input.fill('Synthetic new question');
      await input.press('Enter');
      await expect(
        dialog.getByText('Synthetic new reply', { exact: true }),
      ).toBeVisible();
      expect(requests[2].messages).toEqual([
        { role: 'user', content: 'Synthetic prior question' },
        { role: 'assistant', content: 'Synthetic prior reply' },
        { role: 'user', content: 'Synthetic new question' },
      ]);
      release();
      await expect.poll(() => oldSettled).toBe(true);
      await expect(
        dialog.getByText('Synthetic late cancelled reply', { exact: true }),
      ).toHaveCount(0);
      await expect(dialog.locator('[data-turn="assistant"]')).toHaveCount(2);
      expect(requests.every((r) => r.allowExternalProvider === false)).toBe(
        true,
      );
      expect(external).toEqual([]);
      expect(unexpected).toEqual([]);
      expect(errors).toEqual([]);
    } finally {
      release();
    }
  });
}
