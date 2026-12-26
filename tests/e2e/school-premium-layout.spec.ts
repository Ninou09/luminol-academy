import { expect, test } from '@playwright/test';

for (const [locale, school, width] of [
  ['en', 'psychology', 1440],
  ['fr', 'languages', 1024],
  ['ar', 'training', 320],
] as const) {
  test(`${locale} ${school} school decision journey remains compact and accessible`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/schools/${school}`);
    const notice = page.locator('#luminol-cookie-preferences');
    if (await notice.isVisible()) {
      await notice
        .getByRole('button', {
          name: /Got it|Essential only|Compris|Essentiels uniquement|حسنًا|الضروري فقط/,
        })
        .click();
    }
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
    const nav = page.locator('[data-school-navigation]');
    await expect(nav.getByRole('link')).toHaveCount(4);
    for (const link of await nav.getByRole('link').all()) {
      const target = await link.getAttribute('href');
      await expect(main.locator(target!)).toHaveCount(1);
    }
    await nav.getByRole('link').last().click();
    await expect(page).toHaveURL(/#school-answers$/);
    const answers = main.locator('#school-answers');
    const question = answers.locator('details').nth(1);
    const trigger = question.locator('summary');
    await trigger.focus();
    await trigger.press('Enter');
    await expect(question).toHaveAttribute('open', '');
    await expect(question.getByRole('link')).toBeVisible();
    await trigger.press('Space');
    await expect(question).not.toHaveAttribute('open', '');
    await expect(question.getByRole('link')).not.toBeVisible();
    await expect(trigger).toBeFocused();
    await expect(main.getByRole('heading', { level: 2 }).first()).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1);
    if (locale === 'ar')
      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });
}

test('school FAQs animate open and closed only with permitted motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en/schools/psychology');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  const item = page.locator('#school-answers details').nth(1);
  const summary = item.locator('summary');
  const supports = await page.evaluate(
    () =>
      CSS.supports('interpolate-size: allow-keywords') &&
      CSS.supports('selector(details::details-content)'),
  );
  if (supports) {
    expect(
      await item.evaluate(
        (element) =>
          getComputedStyle(element, '::details-content').transitionDuration,
      ),
    ).toContain('0.32s');
  }
  await summary.focus();
  await summary.press('Enter');
  await expect(item).toHaveAttribute('open', '');
  await summary.press('Space');
  await expect(item).not.toHaveAttribute('open', '');
  await page.evaluate(() => {
    localStorage.setItem('luminol-calm-mode', '1');
    window.dispatchEvent(new Event('luminol:calm-mode'));
  });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  if (supports) {
    expect(
      await item.evaluate(
        (element) =>
          getComputedStyle(element, '::details-content').transitionDuration,
      ),
    ).toBe('0s');
  }
  await summary.focus();
  await summary.press('Enter');
  await expect(item.getByRole('link')).toBeVisible();
});
