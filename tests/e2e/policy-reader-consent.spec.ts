import { expect, test } from '@playwright/test';

const choiceKey = 'luminol:analytics-choice:v1';
const cases = [
  {
    locale: 'en',
    dir: 'ltr',
    width: 1366,
    height: 900,
    preview: 'Read full policy',
    term: 'Terms of service',
  },
  {
    locale: 'fr',
    dir: 'ltr',
    width: 375,
    height: 812,
    preview: 'Lire le texte intégral',
    term: 'Conditions d’utilisation',
  },
  {
    locale: 'ar',
    dir: 'rtl',
    width: 320,
    height: 740,
    preview: 'قراءة النص الكامل',
    term: 'شروط الاستخدام',
  },
] as const;

for (const item of cases) {
  test(
    item.locale + ': centered first-visit notice and footer policy reader',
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
            Math.abs((box.left + box.right) / 2 - innerWidth / 2) <= 10 &&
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
      await expect(
        footer.getByRole('button', { name: /cookie|ملفات تعريف الارتباط/i }),
      ).toHaveCount(0);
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
  await page.goto('/en/legal/cookies#cookie-preferences');
  const controls = page.locator('#cookie-preferences');
  await controls.getByRole('button', { name: 'Allow analytics' }).click();
  await expect.poll(() => requests).toBe(1);
  await controls.getByRole('button', { name: 'Essential only' }).click();
  await page.reload();
  await expect(
    controls.getByRole('button', { name: 'Essential only' }),
  ).toHaveAttribute('aria-pressed', 'true');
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
  await page.goto('/en/legal/cookies#cookie-preferences');
  await page
    .locator('#cookie-preferences')
    .getByRole('button', { name: 'Essential only' })
    .click();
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

for (const width of [320, 375, 768, 1366, 1920]) {
  test(`privacy and footer layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/ar/privacy');
    const notice = page.locator('#luminol-cookie-preferences');
    await expect(notice).toBeVisible();
    const box = await notice.boundingBox();
    expect(box).not.toBeNull();
    expect(Math.abs(box!.x + box!.width / 2 - width / 2)).toBeLessThan(12);
    await notice.getByRole('button').first().click();
    const contents = page.getByRole('main').getByRole('navigation');
    await expect(contents).toBeVisible();
    expect(
      await contents.evaluate(
        (element) => element.scrollHeight <= element.clientHeight + 1,
      ),
    ).toBe(true);
    const footer = page.getByRole('contentinfo');
    await footer.scrollIntoViewIfNeeded();
    const input = footer.locator('input[type="email"]');
    await expect(input).toBeVisible();
    expect(
      await input.evaluate((element) => element.getBoundingClientRect().width),
    ).toBeGreaterThan(180);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(
      await footer
        .locator('[aria-hidden="true"] > span[dir="ltr"]')
        .evaluate((element) => getComputedStyle(element).animationName),
    ).toBe('none');
  });
}

// A sticky declaration alone is not proof: scroll the document instantly
// through several independent positions, including short laptop windows.
for (const [locale, width, height] of [
  ['en', 1366, 900],
  ['en', 1440, 690],
  ['fr', 1280, 720],
  ['ar', 1366, 650],
  ['fr', 1024, 600],
  ['en', 1024, 600],
  ['ar', 1024, 600],
] as const) {
  test(`${locale} privacy index stays vertically centered at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() =>
      localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
    );
    await page.goto('/' + locale + '/privacy');
    await page.evaluate(() => document.fonts.ready);
    const index = page.getByRole('main').getByRole('navigation');
    await expect(index.locator('..')).toHaveCSS('position', 'sticky');
    const samples = [];
    for (const y of [900, 1200, 1500]) {
      await page.evaluate(
        (top) => window.scrollTo({ top, behavior: 'instant' }),
        y,
      );
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeCloseTo(y, 0);
      const box = (await index.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(60);
      expect(box.y + box.height).toBeLessThanOrEqual(height + 1);
      const center = box.y + box.height / 2;
      expect(Math.abs(center - (height + 80) / 2)).toBeLessThan(12);
      samples.push(center);
    }
    expect(Math.max(...samples) - Math.min(...samples)).toBeLessThan(3);
    expect(
      await index.evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
    ).toBe(true);
    const targets = await index
      .locator('a')
      .evaluateAll((links) =>
        links.map((link) => Math.round(link.getBoundingClientRect().height)),
      );
    expect(targets.length).toBe(11);
    expect(Math.min(...targets)).toBeGreaterThanOrEqual(44);
    await index.locator('a[href="#cookies"]').click();
    await expect(page).toHaveURL(/#cookies$/);
  });
}

test('footer unsubscribe is a direct email action and the existing signed-link route remains available', async ({
  page,
}) => {
  await page.goto('/en/newsletter/unsubscribe');
  await expect(
    page.getByRole('main').getByRole('link', { name: 'Unsubscribe by email' }),
  ).toHaveAttribute('href', /^mailto:/);
  await expect(
    page
      .getByRole('contentinfo')
      .getByRole('link', { name: 'Unsubscribe by email' }),
  ).toHaveAttribute('href', /^mailto:/);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute(
    'content',
    /noindex/,
  );
});
