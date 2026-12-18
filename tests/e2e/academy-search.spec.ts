import { expect, test } from '@playwright/test';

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

test('course outline suggestions link to the localized library entry', async ({
  page,
}) => {
  await page.goto('/fr/search');
  await page.getByRole('combobox').fill('techniques de therapie cognitivo');
  await page.getByRole('option').first().click();
  await expect(page).toHaveURL('/fr/psy-library#topic-cbt-techniques-course');
  await expect(page.locator('#topic-cbt-techniques-course h3')).toBeVisible();
});
