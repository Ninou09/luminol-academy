import { expect, test } from '@playwright/test';

const slug = 'acceptance-commitment-therapy-act';
const certificateTitles = {
  ar: 'شهادة حضور',
  fr: 'Attestation de présence',
  en: 'Attendance certificate',
} as const;

for (const locale of ['ar', 'fr', 'en'] as const) {
  for (const width of [320, 1280]) {
    test(`${locale} course enquiry stays readable and contextual at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const response = await page.goto(`/${locale}/programmes/${slug}`);
      expect(response?.ok()).toBe(true);
      const card = page.locator('[data-programme-enquiry-card]');
      await expect(card).toBeVisible();
      await expect(card).toHaveAttribute(
        'aria-labelledby',
        'programme-enquiry-title',
      );
      await expect(card.getByRole('heading', { level: 3 })).toHaveText(
        certificateTitles[locale],
      );
      await expect(
        card.locator('[data-programme-certificate] p'),
      ).not.toBeEmpty();

      const action = card.locator('[data-programme-panel-action]');
      await expect(action).toHaveAttribute(
        'href',
        `/${locale}/contact?programme=${slug}`,
      );
      const bounds = await action.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.height).toBeGreaterThanOrEqual(48);
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);

      const headings = await page
        .locator('main h1, main h2, main h3')
        .evaluateAll((elements) =>
          elements.map((element) => {
            const rect = element.getBoundingClientRect();
            return {
              left: rect.left,
              right: rect.right,
              overflow: element.scrollWidth - element.clientWidth,
            };
          }),
        );
      for (const heading of headings) {
        expect(heading.left).toBeGreaterThanOrEqual(-1);
        expect(heading.right).toBeLessThanOrEqual(width + 1);
        expect(heading.overflow).toBeLessThanOrEqual(1);
      }
      if (locale === 'ar') {
        const headingStyle = await page
          .getByRole('heading', { level: 1 })
          .evaluate((element) => {
            const style = getComputedStyle(element);
            return {
              ratio: parseFloat(style.lineHeight) / parseFloat(style.fontSize),
              font: style.fontFamily,
            };
          });
        expect(headingStyle.ratio).toBeGreaterThanOrEqual(1.5);
        expect(headingStyle.font.toLowerCase()).toContain('arabic');
      }
      await action.click();
      await expect(page).toHaveURL(
        new RegExp(`/${locale}/contact\\?programme=${slug}$`),
      );
      await expect(page.locator('[data-contact-form]')).toBeVisible();
    });
  }
}

test('published programme variants redirect to one localized canonical', async ({
  request,
  baseURL,
}) => {
  for (const locale of ['en', 'fr', 'ar'] as const) {
    const expectedPath = `/${locale}/programmes/${slug}`;
    const response = await request.get(
      `/${locale}/programmes/${slug.toUpperCase()}`,
      { maxRedirects: 0 },
    );
    expect(response.status()).toBe(308);
    const destination = new URL(response.headers().location!, baseURL);
    expect(destination.pathname).toBe(expectedPath);
    const published = await request.get(expectedPath);
    expect(published.status()).toBe(200);
    const html = await published.text();
    expect(html).toContain('data-programme-enquiry-card');
    const canonicalLinks = html.match(/<link[^>]+rel="canonical"[^>]+>/g) ?? [];
    expect(canonicalLinks).toHaveLength(1);
    const canonicalLink = canonicalLinks[0];
    expect(canonicalLink).toContain(`${expectedPath}"`);
  }
});

test('programme enquiry remains a usable native link without JavaScript', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL: baseURL!,
    javaScriptEnabled: false,
    viewport: { width: 390, height: 1000 },
  });
  try {
    const page = await context.newPage();
    await page.goto(`/ar/programmes/${slug}`);
    await expect(page.locator('[data-programme-certificate]')).toContainText(
      certificateTitles.ar,
    );
    await page.locator('[data-programme-panel-action]').click();
    await expect(page).toHaveURL(
      new RegExp(`/ar/contact\\?programme=${slug}$`),
    );
  } finally {
    await context.close();
  }
});

for (const locale of ['ar', 'fr', 'en'] as const) {
  test(`${locale} single programme leads from the catalogue to the ACT diagram and enquiry`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${locale}/programmes?q=ACT&school=psychology`);
    const card = page.locator('[data-programme-card]');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText(
      /waitlist|liste d’attente|قائمة الانتظار/i,
    );
    const [cardBounds, searchBounds] = await Promise.all([
      card.boundingBox(),
      page.getByRole('search').boundingBox(),
    ]);
    expect(cardBounds!.y).toBeGreaterThan(
      searchBounds!.y + searchBounds!.height,
    );
    await expect(page.locator('#programme-results-title')).toBeVisible();
    await card.locator('[data-programme-primary-action]').click();
    await expect(
      page.locator('section[aria-labelledby="act-hexaflex-title"] li'),
    ).toHaveCount(6);
    await page.locator('[data-programme-panel-action]').click();
    await expect(page).toHaveURL(
      new RegExp(`/${locale}/contact\\?programme=${slug}`),
    );
    await expect(page.locator('[data-contact-form] form')).toBeVisible();
  });
}

test('reading history remembers a public course by ID only and can be disabled', async ({
  page,
}) => {
  const runtimeErrors: string[] = [];
  page.on('pageerror', (error) => {
    runtimeErrors.push(error.message);
    console.error('Programme fixture browser error:', error.message);
  });
  // React/Next may catch an exception in their global error boundary instead
  // of emitting pageerror; preserve that diagnostic in the CI log as well.
  page.on('console', (message) => {
    if (message.type() === 'error')
      console.error('Programme fixture console error:', message.text());
  });
  // Exercise the real full-motion deep link, including the anchor and query.
  // A decorative scroll enhancement must never prevent access to the course.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const response = await page.goto(
    '/en/programmes/' + slug + '?source=example#programme-outline',
  );
  expect(response?.ok()).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  await expect(page.locator('#programme-outline')).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/(?:^|\s)lenis(?:\s|$)/);
  await page.locator('html[data-motion-ready]').waitFor({ state: 'attached' });
  const cookie = page.getByRole('button', {
    name: /Got it|Essential only/,
  });
  if (await cookie.isVisible()) await cookie.click();
  const preference = page.locator('[data-reading-preference] input');
  await preference.focus();
  await page.keyboard.press('Space');
  await expect(preference).toBeChecked();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('luminol-reading-v1')))
    .toBe(JSON.stringify(['p:' + slug]));
  await page.goto('/fr/programmes');
  await expect(page.locator('[data-recent] a')).toHaveAttribute(
    'href',
    '/fr/programmes/' + slug,
  );
  await preference.uncheck();
  await expect(page.locator('[data-recent]')).toHaveCount(0);
  expect(
    await page.evaluate(() => localStorage.getItem('luminol-reading-v1')),
  ).toBeNull();
  expect(runtimeErrors).toEqual([]);
});

for (const [locale, width, reducedMotion] of [
  ['en', 1440, 'no-preference'],
  ['fr', 390, 'reduce'],
  ['ar', 320, 'reduce'],
] as const) {
  test(`${locale} ACT editorial cover and model respect motion and keyboard input at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion });
    await page.goto(`/${locale}/programmes/${slug}`);
    const main = page.getByRole('main');
    const cover = main.locator('[data-act-cover] figure');
    await expect(cover).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute(
      'data-motion',
      reducedMotion === 'reduce' ? 'reduced' : 'full',
    );
    // The frame stays still while the photo alone opens on entry. Scroll
    // it into view explicitly because its position varies by locale/viewport.
    await cover.scrollIntoViewIfNeeded();
    const photo = cover.locator('> img');
    await expect(photo).toHaveAttribute('src', /thematic(?:%2F|\/)act\.webp/);
    await expect(cover).toHaveCSS('animation-name', 'none');
    await expect(cover).toHaveCSS('transform', 'none');
    await expect(cover).toHaveCSS('opacity', '1');
    await expect(photo).toBeVisible();
    await expect(cover).toHaveAttribute('data-programme-photo-reveal', 'true');
    if (reducedMotion === 'reduce') {
      await expect(photo).toHaveCSS('animation-name', 'none');
      await expect(photo).toHaveCSS('opacity', '1');
    } else {
      await expect(cover).toHaveAttribute('data-photo-revealed', '');
      await expect(photo).toHaveCSS(
        'animation-name',
        /programme-photo-arrival/,
      );
      await expect(photo).toHaveCSS('animation-duration', '1.7s');
      await expect(photo).toHaveCSS('opacity', '1');
    }
    const model = main.locator('section[aria-labelledby="act-hexaflex-title"]');
    await expect(model.locator('[data-act-model-photo] > img')).toHaveAttribute(
      'src',
      /act-flexibility\.webp/,
    );
    await expect(
      main.locator('[data-curated-media] img[src*="act-course-books.webp"]'),
    ).toHaveCount(1);
    const radios = model.getByRole('radio');
    await expect(radios).toHaveCount(6);
    await radios.first().focus();
    await page.keyboard.press('ArrowDown');
    await expect(radios.nth(1)).toBeChecked();
    await expect(model.locator('#act-process-description-1')).toBeVisible();
    await expect(model.locator('#act-process-description-0')).toBeHidden();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width + 1);
    await expect(main.locator('[data-programme-panel-action]')).toHaveAttribute(
      'href',
      `/${locale}/contact?programme=${slug}`,
    );
  });
}

test('programme view and acknowledged enquiry are counted only with consent', async ({
  page,
}) => {
  await page.route('**/_vercel/insights/script.js', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' }),
  );
  await page.route('**/api/enquiries', (route) =>
    route.fulfill({ status: 201, json: { submitted: true } }),
  );
  await page.goto(`/en/programmes/${slug}`);
  const allow = page.getByRole('button', { name: 'Allow analytics' });
  test.skip(
    !(await allow.count()),
    'Optional analytics not enabled in this test build',
  );
  await allow.click();
  const events = () =>
    page.evaluate(() =>
      (window as Window & { vaq?: unknown[][] }).vaq?.filter(
        (item) => item[0] === 'event',
      ),
    );
  await expect.poll(events).toEqual([['event', { name: 'Programme viewed' }]]);
  await page.locator('[data-programme-panel-action]').click();
  await expect(page).toHaveURL(new RegExp(`/en/contact\\?programme=${slug}$`));
  const form = page.locator('.enquiry-form');
  await form.locator('[name="name"]').fill('Fixture enquiry');
  await form.locator('[name="phone"]').fill('0555 12 34 56');
  await form.locator('[name="consent"]').check();
  await form.locator('[type="submit"]').click();
  await expect(form.locator('.form-status-success')).toBeVisible();
  expect((await events())?.slice(-3)).toEqual([
    ['event', { name: 'Enquiry started' }],
    ['event', { name: 'Enquiry submitted' }],
    ['event', { name: 'Programme enquiry submitted' }],
  ]);
});
