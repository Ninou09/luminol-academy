import { expect, test } from '@playwright/test';

const catalogueCard =
  'article:is([data-programme-card], [data-programme-outline-card], [data-paid-training-card])';

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} programmes hero, search, results and cards have accessible names`, async ({
    page,
  }) => {
    const response = await page.goto(`/${locale}/programmes`);
    expect(response).not.toBeNull();
    expect(response!.ok()).toBeTruthy();

    const heading = page.locator('#programmes-hero-title');
    await expect(heading).toBeVisible();
    await expect(heading).toHaveRole('heading');

    const regionName = ((await heading.textContent()) ?? '').trim();
    expect(regionName).not.toBe('');
    await expect(
      page.getByRole('region', { name: regionName, exact: true }),
    ).toBeVisible();

    const searchLabel = page.locator('label[for="programme-query"] span');
    const searchName = ((await searchLabel.textContent()) ?? '').trim();
    expect(searchName).not.toBe('');
    await expect(
      page.getByRole('search', { name: searchName, exact: true }),
    ).toBeVisible();

    const programmeCards = page.locator(catalogueCard);
    await expect(page.locator('html')).toHaveAttribute('data-motion-ready');
    const programmeCardCount = await programmeCards.count();

    if (programmeCardCount === 0) {
      await expect(
        page.locator('main [role="status"], main [aria-live="polite"]').first(),
      ).toBeVisible();
      await expect(page.locator('#programme-results-title')).toHaveCount(0);
      return;
    }

    const resultsHeading = page.locator('#programme-results-title');
    await expect(resultsHeading).toBeVisible();
    const resultsName = ((await resultsHeading.textContent()) ?? '').trim();
    expect(resultsName).not.toBe('');
    await expect(
      page.getByRole('region', { name: resultsName, exact: true }),
    ).toBeVisible();

    const cardLabels = await programmeCards.evaluateAll((cards) =>
      cards.map((card) => {
        const id = card.getAttribute('aria-labelledby');
        const heading = id ? document.getElementById(id) : null;
        return {
          id,
          tag: heading?.tagName,
          name: heading?.textContent?.trim(),
        };
      }),
    );
    expect(cardLabels.length).toBeGreaterThan(0);
    expect(new Set(cardLabels.map(({ id }) => id)).size).toBe(
      cardLabels.length,
    );
    for (const { id, tag, name } of cardLabels) {
      expect(id).toBeTruthy();
      expect(tag).toBe('H3');
      expect(name).toBeTruthy();
      await expect(
        page.getByRole('article', { name: name!, exact: true }),
      ).toBeVisible();
    }
  });

  test(`${locale} programme detail sections have accessible names`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/programmes`);

    const programmeLink = page.locator('[data-programme-card] h3 a').first();
    if ((await programmeLink.count()) === 0) {
      await expect(
        page.locator('main [role="status"], main [aria-live="polite"]').first(),
      ).toBeVisible();
      return;
    }

    await expect(programmeLink).toBeVisible();
    const programmeHref = await programmeLink.getAttribute('href');
    expect(programmeHref).toMatch(
      new RegExp(`^/${locale}/programmes/[^/?#]+$`),
    );

    await page.goto(programmeHref!);

    const regions = page.locator('[data-programme-detail-region]');
    expect(await regions.count()).toBeGreaterThanOrEqual(3);

    for (let index = 0; index < (await regions.count()); index += 1) {
      const region = regions.nth(index);
      const labelId = await region.getAttribute('aria-labelledby');
      expect(labelId).toBeTruthy();

      const heading = page.locator(`#${labelId}`);
      await expect(heading).toHaveRole('heading');
      const regionName = ((await heading.textContent()) ?? '').trim();
      expect(regionName).not.toBe('');
      await expect(
        page.getByRole('region', { name: regionName, exact: true }),
      ).toBeVisible();
    }
  });
}

for (const locale of ['en', 'fr'] as const) {
  test(`${locale} ACT detail content does not leak Arabic outcomes or audience`, async ({
    page,
  }) => {
    const response = await page.goto(
      `/${locale}/programmes/acceptance-commitment-therapy-act`,
    );

    expect(response?.ok()).toBe(true);
    // When the CMS is unavailable, the reviewed editorial outline provides
    // localized informational content without implying an open cohort.
    if (await page.locator('[data-reviewed-programme]').count()) {
      const syllabus = page.locator('[data-reviewed-syllabus]');
      await expect(syllabus).toBeVisible();
      expect(await syllabus.locator('li').count()).toBeGreaterThan(0);
      expect(await syllabus.textContent()).not.toMatch(/[\u0600-\u06FF]/);
      return;
    }

    const detailText = await page
      .locator(
        '[data-programme-detail-region="outcomes"], [data-programme-detail-region="audience"]',
      )
      .allTextContents();
    expect(detailText.length).toBe(2);
    expect(detailText.join(' ')).not.toMatch(/[\u0600-\u06FF]/);

    if (locale === 'en') {
      await expect(
        page.getByText(/core principles of Acceptance/i),
      ).toBeVisible();
    } else {
      await expect(
        page.getByText(/principes fondamentaux de la thérapie/i),
      ).toBeVisible();
    }
  });
}

test('catalogue restores filters from the URL after browser Back', async ({
  page,
}) => {
  await page.goto('/en/programmes?language=fr');
  const filters = page.getByRole('search');
  await expect(filters.locator('select[name="language"]')).toHaveValue('fr');
  await filters.locator('select[name="language"]').selectOption('ar');
  await filters.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/[?&]language=ar(?:&|$)/);
  await page.goBack();
  await expect(page).toHaveURL(/[?&]language=fr(?:&|$)/);
  await expect(filters.locator('select[name="language"]')).toHaveValue('fr');
});

test.describe('catalogue with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });

  test('matches a paid programme with a school and keyword in reverse order', async ({
    page,
  }) => {
    await page.goto('/en/programmes');
    const filters = page.getByRole('search');
    await filters.getByRole('searchbox').fill('hypnosis self');
    await filters.locator('select[name="school"]').selectOption('psychology');
    await filters.getByRole('button', { name: 'Apply filters' }).click();

    await expect(page).toHaveURL(/[?&]q=hypnosis\+self(?:&|$)/);
    const results = page.locator(catalogueCard);
    await expect(results).toHaveCount(1);
    await expect(results.first()).toContainText('Self-hypnosis');
  });
});
