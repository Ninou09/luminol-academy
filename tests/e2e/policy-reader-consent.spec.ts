import { expect, test } from '@playwright/test';

const choiceKey = 'luminol:analytics-choice:v1';
const cases = [
  {
    locale: 'en',
    dir: 'ltr',
    width: 1366,
    height: 900,
    manage: 'Manage cookie preferences',
    preview: 'Read full policy',
    term: 'Terms of service',
  },
  {
    locale: 'fr',
    dir: 'ltr',
    width: 375,
    height: 812,
    manage: 'Gérer mes préférences de cookies',
    preview: 'Lire le texte intégral',
    term: 'Conditions d’utilisation',
  },
  {
    locale: 'ar',
    dir: 'rtl',
    width: 320,
    height: 740,
    manage: 'إدارة تفضيلات ملفات تعريف الارتباط',
    preview: 'قراءة النص الكامل',
    term: 'شروط الاستخدام',
  },
] as const;

for (const item of cases) {
  test(
    item.locale +
      ': first-visit notice, reversible settings and footer policy reader',
    async ({ page }) => {
      await page.setViewportSize({ width: item.width, height: item.height });
      const prefix = '/' + item.locale;
      let analytics = 0;
      await page.route('**/_vercel/insights/**', (route) => {
        analytics++;
        return route.fulfill({
          contentType: 'application/javascript',
          body: '',
        });
      });
      await page.goto(prefix + '/legal/refunds');
      await expect(page.locator('html')).toHaveAttribute('dir', item.dir);
      const notice = page.locator('#luminol-cookie-preferences');
      await expect(notice).toBeVisible();
      await expect(notice).toHaveCount(1);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true);
      expect(
        await notice.evaluate((element) => {
          const box = element.getBoundingClientRect();
          return (
            box.bottom <= innerHeight &&
            box.bottom >= innerHeight - 36 &&
            box.left >= 0 &&
            box.right <= innerWidth &&
            element.scrollWidth <= element.clientWidth
          );
        }),
      ).toBe(true);
      expect(analytics).toBe(0);
      await notice.getByRole('button').first().focus();
      await page.keyboard.press('Escape');
      await expect(notice).toHaveCount(0);
      expect(
        await page.evaluate((key) => localStorage.getItem(key), choiceKey),
      ).toBe('declined');
      await page.reload();
      await expect(notice).toHaveCount(0);
      const footer = page.getByRole('contentinfo');
      const manage = footer.getByRole('button', { name: item.manage });
      await manage.focus();
      await page.keyboard.press('Enter');
      await expect(notice).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(manage).toBeFocused();
      expect(analytics).toBe(0);

      const term = footer.getByRole('link', { name: item.term, exact: true });
      await expect(term).toHaveAttribute('href', prefix + '/legal/terms');
      await term.focus();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: item.term });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('button')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(term).toBeFocused();
      await term.click();
      await dialog.getByRole('link', { name: item.preview }).click();
      await expect(page).toHaveURL(new RegExp(prefix + '/legal/terms$'));
      await expect(
        page
          .getByRole('main')
          .getByRole('heading', { name: item.term, level: 1 }),
      ).toBeVisible();
      await expect(
        page.getByRole('main').locator('a[aria-current="page"]'),
      ).toHaveAttribute('href', prefix + '/legal/terms');
      await expect(
        page.getByRole('main').locator('address a[href^="tel:"]'),
      ).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        new RegExp(prefix + '/legal/terms$'),
      );
    },
  );
}

test('the panel never grants tracking on dismissal and respects the provider switch', async ({
  page,
}) => {
  let requests = 0;
  await page.route('**/_vercel/insights/**', (route) => {
    requests++;
    return route.fulfill({ contentType: 'application/javascript', body: '' });
  });
  await page.goto('/en/contact');
  const panel = page.locator('#luminol-cookie-preferences');
  const manage = page
    .getByRole('contentinfo')
    .getByRole('button', { name: 'Manage cookie preferences' });
  await expect(panel).toBeVisible();
  expect(requests).toBe(0);
  const optional =
    (await panel.getAttribute('data-consent-mode')) === 'optional';
  if (!optional) {
    await expect(panel).toContainText('Optional analytics are off');
    await expect(
      panel.getByRole('button', { name: 'Allow analytics' }),
    ).toHaveCount(0);
    await panel.getByRole('button', { name: 'Got it' }).click();
    await expect(panel).toHaveCount(0);
    await page.reload();
    await expect(panel).toHaveCount(0);
    expect(requests).toBe(0);
    return;
  }
  await panel.getByRole('button', { name: 'Essential only' }).click();
  await expect(panel).toHaveCount(0);
  expect(requests).toBe(0);
  await manage.click();
  await panel.getByRole('button', { name: 'Allow analytics' }).click();
  await expect.poll(() => requests).toBe(1);
  await manage.click();
  await panel.getByRole('button', { name: 'Close cookie preferences' }).click();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), choiceKey),
  ).toBe('accepted');
  await manage.click();
  await panel.getByRole('button', { name: 'Essential only' }).click();
  await page.reload();
  await expect(manage).toBeAttached();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), choiceKey),
  ).toBe('declined');
  expect(requests).toBe(1);
});

test('an earlier opt-in can be withdrawn even when the provider is off', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('luminol:analytics-choice:v1', 'accepted');
  });
  await page.route('**/_vercel/insights/**', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' }),
  );
  await page.goto('/en/legal/terms');
  await page
    .getByRole('contentinfo')
    .getByRole('button', { name: 'Manage cookie preferences' })
    .click();
  const panel = page.locator('#luminol-cookie-preferences');
  await panel.getByRole('button', { name: 'Essential only' }).click();
  await expect(panel).toHaveCount(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), choiceKey),
  ).toBe('declined');
});

test('a blocked storage write still dismisses the notice for the current page', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'luminol:analytics-choice:v1')
        throw new DOMException('Storage unavailable', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await page.goto('/en/legal/terms');
  const panel = page.locator('#luminol-cookie-preferences');
  await panel.getByRole('button', { name: 'Close cookie preferences' }).click();
  await expect(panel).toHaveCount(0);
  expect(await page.locator('#luminol-analytics').count()).toBe(0);
});

test.describe('policy links without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the complete documents and canonical URLs remain directly available', async ({
    page,
  }) => {
    for (const locale of ['en', 'fr', 'ar']) {
      const prefix = '/' + locale;
      await page.goto(prefix + '/legal/terms');
      for (const path of [
        '/privacy',
        '/legal/cookies',
        '/legal/refunds',
        '/legal/terms',
      ]) {
        const link = page
          .getByRole('contentinfo')
          .locator('a[href="' + prefix + path + '"]')
          .last();
        await link.click();
        await expect(page).toHaveURL(new RegExp(prefix + path + '$'));
        await expect(
          page.getByRole('main').getByRole('heading', { level: 1 }),
        ).toBeVisible();
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
          'href',
          new RegExp(prefix + path + '$'),
        );
      }
    }
  });
});
