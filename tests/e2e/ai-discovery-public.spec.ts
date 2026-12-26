import { expect, test } from '@playwright/test';

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} consultation answers and service identity are server rendered`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({
      width: locale === 'en' ? 1440 : 390,
      height: 844,
    });
    const response = await page.goto(`/${locale}/consultations`);
    expect(response?.ok()).toBe(true);
    const html = await response!.text();
    expect(html).toContain('data-consultation-service-jsonld');
    expect(html).toContain('consultation-faq-title');
    const markup = JSON.parse(
      (await page
        .locator('script[data-consultation-service-jsonld]')
        .textContent())!,
    );
    expect(markup['@type']).toBe('Service');
    expect(markup.name).toBe(await page.locator('h1').innerText());
    const canonical = await page
      .locator('link[rel="canonical"]')
      .getAttribute('href');
    expect(markup.url).toBe(canonical);
    const faq = page.locator('#consultation-faq');
    await expect(faq.locator('summary')).toHaveCount(3);
    await faq.locator('summary').first().focus();
    await page.keyboard.press('Enter');
    await expect(faq.locator('details').first()).toHaveAttribute('open', '');
    await expect(faq.locator('details p').first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBeLessThanOrEqual(1);
  });
}

test('unapproved drafts remain excluded from article schema and sitemap', async ({
  page,
  request,
}) => {
  await page.goto('/en/journal/a-gentler-evening-for-better-sleep');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  );
  await expect(page.locator('script[data-journal-jsonld]')).toHaveCount(0);
  const response = await request.get('/sitemap.xml');
  expect(response.ok()).toBe(true);
  expect(await response.text()).not.toContain(
    'a-gentler-evening-for-better-sleep',
  );
});

for (const [locale, school, width] of [
  ['en', 'psychology', 1440],
  ['fr', 'languages', 390],
  ['ar', 'training', 320],
] as const) {
  test(`${locale} ${school} decision answers are visible and link to local routes`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 844 });
    const response = await page.goto(`/${locale}/schools/${school}`);
    expect(response?.ok()).toBe(true);
    expect(await response!.text()).toContain('school-answers-title');
    const answers = page.locator('#school-answers');
    await expect(answers.locator('h3')).toHaveCount(3);
    await expect(answers.locator('details p')).toHaveCount(3);
    const items = answers.locator('details');
    await expect(items).toHaveCount(3);
    await expect(items.first()).toHaveAttribute('open', '');
    await expect(items.nth(1)).not.toHaveAttribute('open', '');
    for (const item of await items.all()) {
      const summary = item.locator('summary');
      if (
        !(await item.evaluate(
          (element) => (element as HTMLDetailsElement).open,
        ))
      ) {
        await summary.focus();
        await summary.press('Enter');
      }
      await expect(item).toHaveAttribute('open', '');
      const link = item.getByRole('link');
      await expect(link).toBeVisible();
      expect(await link.getAttribute('href')).toMatch(
        new RegExp(`^/${locale}/`),
      );
      await summary.focus();
      await summary.press('Space');
      await expect(item).not.toHaveAttribute('open', '');
      await expect(link).not.toBeVisible();
      await expect(summary).toBeFocused();
    }
    expect(
      await answers.evaluate(
        (section) => section.scrollWidth - section.clientWidth,
      ),
    ).toBeLessThanOrEqual(1);
  });
}
