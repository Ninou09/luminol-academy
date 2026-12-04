import { expect, test } from '@playwright/test';

test('homepage sections and the three school articles have accessible names', async ({
  page,
}) => {
  await page.goto('/en');

  await expect(page.locator('#schools')).toHaveAttribute(
    'aria-labelledby',
    'home-schools-title',
  );
  await expect(page.locator('#approach')).toHaveAttribute(
    'aria-labelledby',
    'home-approach-title',
  );
  await expect(page.locator('#about')).toHaveAttribute(
    'aria-labelledby',
    'home-about-title',
  );
  await expect(page.locator('#contact')).toHaveAttribute(
    'aria-labelledby',
    'home-contact-title',
  );

  const paths = page.locator('#schools a[href^="/en/schools/"]');
  await expect(paths).toHaveCount(3);
  await expect(paths.nth(0)).toHaveAttribute('href', '/en/schools/psychology');
  await expect(paths.nth(1)).toHaveAttribute('href', '/en/schools/languages');
  await expect(paths.nth(2)).toHaveAttribute('href', '/en/schools/training');
  const sectionOrder = await page
    .locator('#top, #schools, #about, [data-academy-reviews], #contact')
    .evaluateAll((elements) =>
      elements.map((element) => element.id || 'reviews'),
    );
  expect(sectionOrder).toEqual([
    'top',
    'schools',
    'about',
    'reviews',
    'contact',
  ]);

  const growthLinks = page.locator('nav[aria-labelledby="pathway-title"] a');
  await expect(growthLinks).toHaveCount(3);
  await expect(growthLinks.first()).toHaveAttribute(
    'href',
    '/en/consultations',
  );

  const schoolCards = page.locator('[data-school-card]');
  await expect(schoolCards).toHaveCount(3);

  for (let index = 0; index < (await schoolCards.count()); index += 1) {
    const card = schoolCards.nth(index);
    const labelId = await card.getAttribute('aria-labelledby');
    expect(labelId).toBeTruthy();

    const heading = page.locator(`#${labelId}`);
    await expect(heading).toHaveJSProperty('tagName', 'H3');
    const articleName = ((await heading.textContent()) ?? '').trim();
    expect(articleName).not.toBe('');
    await expect(
      page.getByRole('article', { name: articleName, exact: true }),
    ).toBeVisible();
  }
});
