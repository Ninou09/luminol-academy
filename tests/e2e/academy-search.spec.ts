import { expect, test, type Locator } from '@playwright/test';

async function expectInert(locator: Locator, inert: boolean) {
  await expect
    .poll(() =>
      locator.evaluate((element) => Boolean(element.closest('[inert]'))),
    )
    .toBe(inert);
}

for (const [locale, text, pageTitle] of [
  ['en', 'Psychology consult', 'Psychology Consultations'],
  ['fr', 'consultations psychol', 'Consultations psychologiques'],
  ['ar', 'استشارات نفس', 'استشارات نفسية'],
] as const) {
  test(`suggestions keep the selected language and respect keyboard focus (${locale})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/' + locale + '/search');
    const input = page.getByRole('combobox');
    await expect(input).toHaveAccessibleName(/.+/);
    await input.fill('zzzzzzzzzx');
    await expect(page.locator('main form [role=status]')).not.toBeEmpty();
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await input.fill(text);
    const first = page.getByRole('option').first();
    await expect(first).toContainText(pageTitle);
    await input.press('ArrowDown');
    await expect(input).toHaveAttribute(
      'aria-activedescendant',
      'suggestion-0',
    );
    await expect(input).toBeFocused();
    await input.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(input).toHaveValue(text);
    await input.press('ArrowDown');
    await input.press('Enter');
    await expect(page).toHaveURL('/' + locale + '/consultations');
  });
}
test('Enter without a selection runs the full search, including with JS disabled', async ({
  browser,
  baseURL,
}) => {
  for (const javaScriptEnabled of [true, false]) {
    const page = await browser.newPage({ baseURL, javaScriptEnabled });
    await page.goto('/en/search');
    const input = page.getByRole('combobox');
    await input.fill('sleep');
    await input.press('Enter');
    await expect(page).toHaveURL('/en/search?q=sleep');
    await expect(
      page.locator('main a[href*="visual-resources?resource="]').first(),
    ).toBeVisible();
    await page.close();
  }
});
test('a public draft is marked as such and opens from suggestions on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en/search');
  await page.getByRole('combobox').fill('a gentler evening');
  const story = page.getByRole('option').first();
  await expect(story).toContainText('Draft for review');
  await story.click();
  await expect(page).toHaveURL(
    '/en/journal/a-gentler-evening-for-better-sleep',
  );
  await expect(page.locator('meta[name=robots]')).toHaveAttribute(
    'content',
    /noindex/,
  );
});

test('course suggestions link to the localized internal programme', async ({
  page,
}) => {
  await page.goto('/fr/search');
  await page.getByRole('combobox').fill('techniques de therapie cognitivo');
  await page.getByRole('option').first().click();
  await expect(page).toHaveURL('/fr/programmes/cbt-techniques-course');
  await expect(page.locator('#programme-detail-title')).toBeVisible();
});

for (const [locale, resources, search] of [
  ['en', 'Resources', 'Search the academy'],
  ['fr', 'Ressources', 'Rechercher dans l’académie'],
  ['ar', 'موارد', 'البحث في الأكاديمية'],
] as const) {
  test(`${locale} search is reachable through desktop and narrow navigation`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/${locale}/contact`);
    await page
      .locator('html[data-motion-ready]')
      .waitFor({ state: 'attached' });
    const desktopResources = page
      .getByRole('banner')
      .getByRole('button', { name: resources, exact: true });
    await desktopResources.press('Enter');
    await expect(
      page.getByRole('banner').getByRole('link', { name: search, exact: true }),
    ).toBeVisible();
    await page.keyboard.press('Escape');

    for (const width of [320, 820]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/${locale}/contact`);
      await page
        .locator('html[data-motion-ready]')
        .waitFor({ state: 'attached' });
      const toggle = page.locator('button[aria-controls="mobile-menu-panel"]');
      await toggle.press('Enter');
      const menu = page.locator('#mobile-menu-panel');
      await expect(menu).toBeVisible();
      const main = page.locator('main#main-content');
      const footer = page.locator('footer').last();
      await expectInert(main, true);
      await expectInert(footer, true);
      await expectInert(toggle, false);
      await expectInert(menu, false);
      await expect(menu).toHaveCSS(
        'direction',
        locale === 'ar' ? 'rtl' : 'ltr',
      );
      const searchLink = menu.getByRole('link', { name: search, exact: true });
      await expect(searchLink).toHaveAttribute('href', `/${locale}/search`);
      await expect(searchLink).toHaveCSS('min-height', '44px');
      for (
        let index = 0;
        index < (await menu.getByRole('link').count());
        index++
      ) {
        if (
          await searchLink.evaluate((link) => link === document.activeElement)
        )
          break;
        await page.keyboard.press('Tab');
      }
      await expect(searchLink).toBeFocused();
      await expect(searchLink).toBeInViewport();
      expect(
        await menu.evaluate((panel) => panel.scrollWidth - panel.clientWidth),
      ).toBeLessThanOrEqual(1);
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(`/${locale}/search`);
      await expect(page.getByRole('combobox')).toBeVisible();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expectInert(main, false);
      await expectInert(footer, false);

      await page.evaluate(() => {
        const existing = document.createElement('div');
        existing.id = 'menu-existing-inert-fixture';
        existing.inert = true;
        document.body.append(existing);
      });
      const existing = page.locator('#menu-existing-inert-fixture');
      await toggle.press('Enter');
      await expect(searchLink).toHaveAttribute('aria-current', 'page');
      await expectInert(main, true);
      await page.evaluate(() => {
        const late = document.createElement('div');
        late.id = 'menu-late-inert-fixture';
        document.body.append(late);
      });
      const late = page.locator('#menu-late-inert-fixture');
      await expectInert(late, true);
      await page.keyboard.press('Escape');
      await expect(toggle).toBeFocused();
      await expectInert(main, false);
      await expectInert(footer, false);
      await expectInert(late, false);
      await expectInert(existing, true);

      await toggle.press('Enter');
      await expectInert(main, true);
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(menu).toBeHidden();
      await expectInert(main, false);
      await expectInert(footer, false);
      await expectInert(late, false);
      await expectInert(existing, true);
      await expect(main).toBeFocused();
      await page.evaluate(() => {
        document.getElementById('menu-existing-inert-fixture')?.remove();
        document.getElementById('menu-late-inert-fixture')?.remove();
      });
    }
  });
}
