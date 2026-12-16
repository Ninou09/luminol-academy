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
    .locator(
      '#top, #schools, #about, [data-academy-reviews], #next-chapter, #contact',
    )
    .evaluateAll((elements) =>
      elements.map((element) => element.id || 'reviews'),
    );
  expect(sectionOrder).toEqual([
    'top',
    'schools',
    'about',
    'reviews',
    'next-chapter',
    'contact',
  ]);

  await expect(page.locator('#pathway-title')).toHaveText(
    'Begin with the growth that matters now.',
  );
  const nextSteps = page.locator('#next-chapter a');
  await expect(nextSteps).toHaveCount(3);
  await expect(nextSteps.nth(0)).toHaveAttribute('href', '/en/consultations');
  await expect(nextSteps.nth(1)).toHaveAttribute(
    'href',
    '/en/schools/languages',
  );
  await expect(nextSteps.nth(2)).toHaveAttribute(
    'href',
    '/en/schools/training',
  );
  await expect(page.locator('#contact a')).toHaveAttribute(
    'href',
    '/en/contact',
  );
  await expect(page.locator('#contact img')).toHaveAttribute(
    'src',
    /ready-to-grow-with-purpose\.webp/,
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
