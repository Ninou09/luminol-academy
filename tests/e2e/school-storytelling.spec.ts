import { expect, test } from '@playwright/test';

import { breadcrumbJsonLdSchema } from '../../packages/validation/test-support/breadcrumb-jsonld';

test('premium school storytelling preserves landmarks and governed media', async ({
  page,
}) => {
  await page.goto('/en/schools/psychology');

  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await expect(page.locator('[data-school-hero="psychology"]')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  for (const labelId of ['school-promise-title', 'school-cta-title']) {
    const label = page.locator(`#${labelId}`);
    await expect(label).toBeVisible();
    const regionName = ((await label.textContent()) ?? '').trim();
    expect(regionName).not.toBe('');
    await expect(
      page.getByRole('region', { name: regionName, exact: true }),
    ).toBeVisible();
  }

  const academyMedia = page.locator(
    '[data-school-hero="psychology"] [data-academy-media="psychology"]',
  );
  await expect(academyMedia).toBeVisible();
  await expect(academyMedia).toHaveAttribute(
    'data-media-source',
    'luminol-illustrative-photo',
  );
  await expect(
    academyMedia.getByRole('img', {
      name: 'A trainer leads a psychology lesson',
    }),
  ).toBeVisible();
  await expect(page.locator('[data-founder-media]')).toHaveCount(0);

  const programmeCards = page.locator('[data-programme-card]');
  await expect(programmeCards).not.toHaveCount(0);

  for (let index = 0; index < (await programmeCards.count()); index += 1) {
    const card = programmeCards.nth(index);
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

  const firstProgrammeCard = programmeCards.first();
  const firstProgrammeHeading = firstProgrammeCard.getByRole('heading', {
    level: 3,
  });
  const firstProgrammeTitle = (await firstProgrammeHeading.innerText()).trim();
  const detailLink = firstProgrammeHeading.getByRole('link');
  const action = firstProgrammeCard.locator(':scope > a');
  if ((await detailLink.count()) > 0) {
    const slug = (await detailLink.getAttribute('href'))?.split('/').at(-1);
    expect(slug).toBeTruthy();
    await expect(action).toHaveAttribute(
      'href',
      `/en/contact?programme=${slug}`,
    );
  } else {
    await expect(action).toHaveAttribute(
      'href',
      '/en/programmes?school=psychology',
    );
  }
  expect(await action.getAttribute('aria-label')).toContain(
    firstProgrammeTitle,
  );

  const mediaSources = await page
    .locator('[data-programme-card] [data-media-source]')
    .evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-media-source')),
    );

  expect(mediaSources.length).toBeGreaterThan(0);
  expect(
    mediaSources.every(
      (source) =>
        source === 'governed-fallback' ||
        source === 'sanity' ||
        source === 'illustrative',
    ),
  ).toBeTruthy();
});

test('school reduced motion keeps the editorial image in place', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/schools/languages');

  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await expect(page.locator('[data-founder-media]')).toHaveCount(0);
  const image = page.locator(
    '[data-school-hero="languages"] [data-academy-media="languages"] img',
  );
  await expect(image).toBeVisible();
  await expect(image).toHaveCSS('transform', 'none');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('Arabic school storytelling remains RTL and mobile-safe', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/ar/schools/training');

  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('[data-programme-card]').first()).toBeVisible();

  const horizontalOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(horizontalOverflow).toBeLessThanOrEqual(1);
});

test('Arabic school primary CTA keeps readable foreground contrast', async ({
  page,
}) => {
  await page.goto('/ar/schools/psychology');

  const primaryCta = page.getByRole('link', { name: /استكشف البرامج/ });
  await expect(primaryCta).toBeVisible();
  await expect(primaryCta).toContainText('استكشف البرامج');

  await expect(primaryCta).toHaveCSS('color', /^rgb\(/);
  const colors = await primaryCta.evaluate((element) => {
    const styles = window.getComputedStyle(element);
    return {
      foreground: styles.color,
      background: styles.backgroundColor,
    };
  });

  function relativeLuminance(color: string) {
    const channels = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color);
    if (!channels)
      throw new Error(`Expected an opaque RGB color, got ${color}`);
    const [red, green, blue] = channels.slice(1).map((channel) => {
      const value = Number(channel) / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  }

  const foreground = relativeLuminance(colors.foreground);
  const background = relativeLuminance(colors.background);
  const contrast =
    (Math.max(foreground, background) + 0.05) /
    (Math.min(foreground, background) + 0.05);
  expect(contrast).toBeGreaterThanOrEqual(4.5);
});

test('localized school pages publish matching breadcrumb structured data', async ({
  page,
}) => {
  for (const route of [
    '/en/schools/psychology',
    '/fr/schools/languages',
    '/ar/schools/training',
  ]) {
    const response = await page.goto(route);
    expect(response).not.toBeNull();
    expect(response!.ok()).toBeTruthy();

    const breadcrumbScript = page.locator('script[data-breadcrumb-jsonld]');
    await expect(breadcrumbScript).toHaveCount(1);
    const rawJsonLd = await breadcrumbScript.textContent();
    expect(rawJsonLd).toBeTruthy();

    const parsedJsonLd: unknown = JSON.parse(rawJsonLd!);
    const jsonLd = breadcrumbJsonLdSchema.parse(parsedJsonLd);

    expect(jsonLd.itemListElement).toHaveLength(3);
    expect(jsonLd.itemListElement.map((item) => item.position)).toEqual([
      1, 2, 3,
    ]);

    const expectedLocale = route.split('/')[1];
    const firstUrl = new URL(jsonLd.itemListElement[1]!.item);
    expect(new URL(jsonLd.itemListElement[0]!.item).pathname).toBe(
      `/${expectedLocale}`,
    );
    const currentUrl = new URL(jsonLd.itemListElement[2]!.item);

    expect(firstUrl.pathname).toBe(`/${expectedLocale}/schools`);
    expect(firstUrl.hash).toBe('');
    expect(currentUrl.pathname).toBe(route);
    expect(currentUrl.origin).toBe(firstUrl.origin);

    const visibleBreadcrumb = page.locator('[data-site-location]');
    const ancestorLink = visibleBreadcrumb.locator(
      `a[href="${firstUrl.pathname}${firstUrl.hash}"]`,
    );
    const currentCrumb = visibleBreadcrumb.locator('[aria-current="page"]');

    await expect(ancestorLink).toHaveText(jsonLd.itemListElement[1]!.name);
    await expect(currentCrumb).toContainText(jsonLd.itemListElement[2]!.name);
    await expect(currentCrumb).not.toHaveAttribute('href');
  }
});
