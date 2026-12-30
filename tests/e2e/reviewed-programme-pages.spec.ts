import { expect, test } from '@playwright/test';

const courseSlugs = [
  'cbt-techniques-course',
  'eft-training-course',
  'marriage-counseling-course',
  'family-counselor-course',
  'schema-therapy-course',
  'learning-difficulties-course',
  'child-psychology-diagnosis-intervention',
  'acceptance-commitment-therapy-act',
  'effective-parenting-program',
  'learning-difficulties-parents-teachers',
  'self-hypnosis',
] as const;

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} reviewed courses open internally with complete syllabus, metadata and related programmes`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: locale === 'ar' ? 320 : 1280,
      height: 900,
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const slug of courseSlugs) {
      const path = `/${locale}/programmes/${slug}`;
      expect((await page.goto(path))?.ok()).toBe(true);
      await expect(
        page.getByRole('main').getByRole('heading', { level: 1 }),
      ).toBeVisible();
      await expect(page.locator('[data-reviewed-syllabus]')).toBeVisible();
      if (slug !== 'self-hypnosis')
        await expect(
          page.locator('[data-programme-detail-region="syllabus"] li').first(),
        ).toBeVisible();
      else {
        await expect(page.getByRole('main')).toContainText(
          { en: 'Linda Guesmi', fr: 'Linda Guesmi', ar: 'ليندا قاسمي' }[locale],
        );
        await expect(
          page.locator('[data-programme-detail-region="syllabus"] li'),
        ).toHaveCount(0);
        const action = page.locator('[data-programme-enquiry-action]').first();
        await expect(action).toHaveAttribute(
          'href',
          `/${locale}/contact?programme=self-hypnosis&intake=programme&source=reviewed-outline#contact-form`,
        );
      }
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        new RegExp(`${path}$`),
      );
      for (const language of ['en', 'fr', 'ar'])
        await expect(
          page.locator(`link[rel="alternate"][hreflang="${language}"]`),
        ).toHaveAttribute(
          'href',
          new RegExp(`/${language}/programmes/${slug}$`),
        );
      const json = JSON.parse(
        (await page.locator('[data-course-jsonld]').textContent())!,
      );
      expect(json['@type']).toBe('Course');
      expect(new URL(json.url).pathname).toBe(path);
      expect(json.offers).toBeUndefined();
      await expect(page.locator('#related-programmes-title')).toBeVisible();
      const rendered = await page
        .locator('html')
        .evaluate((element) => [element.clientWidth, element.scrollWidth]);
      expect(rendered[1]).toBeLessThanOrEqual(rendered[0]! + 1);
    }
    await page.goto(`/${locale}/programmes/act-therapy-techniques-course`);
    await expect(page).toHaveURL(
      new RegExp(`/${locale}/programmes/acceptance-commitment-therapy-act$`),
    );
  });
}

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} programme case variants resolve to one canonical detail route`, async ({
    request,
    baseURL,
  }) => {
    const query = '?utm_source=synthetic&utm_medium=qa';
    for (const [alias, canonical] of [
      ['SCHEMA-THERAPY-COURSE', 'schema-therapy-course'],
      ['ACT-THERAPY-TECHNIQUES-COURSE', 'acceptance-commitment-therapy-act'],
    ]) {
      const expectedPath = `/${locale}/programmes/${canonical}`;
      const response = await request.get(
        `/${locale}/programmes/${alias}${query}`,
        { maxRedirects: 0 },
      );
      expect(response.status()).toBe(308);
      const destination = new URL(response.headers().location!, baseURL);
      expect(destination.pathname).toBe(expectedPath);
      expect(destination.search).toBe(query);

      const detail = await request.get(
        destination.pathname + destination.search,
      );
      expect(detail.status()).toBe(200);
      const html = await detail.text();
      const canonicalLinks =
        html.match(/<link[^>]+rel="canonical"[^>]+>/g) ?? [];
      expect(canonicalLinks).toHaveLength(1);
      const canonicalLink = canonicalLinks[0];
      expect(canonicalLink).toContain(`${expectedPath}"`);
      expect(canonicalLink).not.toContain('utm_source');
    }
  });
}

test('catalogue outline routes use internal programme details and no fake waitlist', async ({
  page,
}) => {
  await page.goto('/en/programmes');
  const card = page
    .locator('[data-programme-outline-card]')
    .filter({ hasText: 'Schema therapy' });
  await expect(
    card.getByRole('link', { name: /View programme/ }),
  ).toHaveAttribute('href', '/en/programmes/schema-therapy-course');
  await expect(
    card.getByRole('link', { name: /Request information/ }),
  ).toHaveAttribute(
    'href',
    '/en/contact?programme=schema-therapy-course&intake=programme&source=reviewed-outline#contact-form',
  );
  await expect(
    card.getByRole('link', { name: /Join the waitlist/ }),
  ).toHaveCount(0);
  const data = JSON.parse(
    (await page.locator('[data-programme-list-jsonld]').textContent())!,
  );
  expect(
    data.itemListElement.filter((entry: { item: { url: string } }) =>
      entry.item.url.endsWith('/acceptance-commitment-therapy-act'),
    ),
  ).toHaveLength(1);
});
