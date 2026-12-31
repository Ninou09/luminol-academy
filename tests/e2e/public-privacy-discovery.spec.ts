import { expect, test } from '@playwright/test';

test('localised legal routes and changes to analytics consent', async ({
  page,
}) => {
  const script = '**/_vercel/insights/script.js';
  let requests = 0;
  await page.route(script, (route) => {
    requests += 1;
    return route.fulfill({ contentType: 'application/javascript', body: '' });
  });
  for (const locale of ['en', 'fr', 'ar']) {
    await page.goto(`/${locale}/legal/terms`);
    await expect(
      page.getByRole('main').getByRole('heading', { level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole('main').locator('a[href^="mailto:"]'),
    ).toHaveCount(2);
    await page.goto(`/${locale}/legal/refunds`);
    await expect(
      page.getByRole('main').getByRole('heading', { level: 1 }),
    ).toBeVisible();
  }
  await page.goto('/en/legal/cookies');
  expect(requests).toBe(0);
  const allow = page
    .getByRole('main')
    .getByRole('button', { name: 'Allow analytics' });
  if (await allow.count()) {
    await allow.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => requests).toBe(1);
    await page
      .getByRole('main')
      .getByRole('button', { name: 'Essential only' })
      .click();
    await page.reload();
    await expect(page.getByRole('main').getByRole('status')).toHaveText(
      'Essential only selected',
    );
    expect(requests).toBe(1);
  }
});

test('public search links to an Arabic atlas entry and compare is accessible', async ({
  page,
}) => {
  await page.goto('/ar/search?q=%D8%A7%D9%84%D9%82%D9%84%D9%82');
  await expect(
    page.getByRole('main').locator('a[href*="resource="]').first(),
  ).toBeVisible();
  await page.goto('/fr/programmes/compare');
  await expect(page.getByRole('main').getByRole('combobox')).toHaveCount(3);
  await page.goto('/en/newsletter/unsubscribe');
  await expect(page.getByRole('main').getByRole('link')).toHaveAttribute(
    'href',
    /^mailto:/,
  );
});

test('compare uses published course outlines and keeps the selected order', async ({
  page,
}) => {
  await page.goto('/en/programmes/compare');
  const main = page.getByRole('main');
  const first = main.getByRole('combobox').nth(0);
  await expect(
    first.locator('optgroup[label="Course outlines"] option').first(),
  ).toBeAttached();
  await first.selectOption('schema-therapy-course');
  await main.getByRole('combobox').nth(1).selectOption('cbt-techniques-course');
  await main.getByRole('button', { name: 'Show comparison' }).click();

  const cards = main.locator('[data-comparison-programme]');
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0).getByRole('heading')).toHaveText('Schema therapy');
  await expect(cards.nth(1).getByRole('heading')).toHaveText(
    'Cognitive behavioural therapy techniques',
  );
  await expect(cards.nth(0).getByRole('link')).toHaveAttribute(
    'href',
    '/en/programmes/schema-therapy-course',
  );

  await main
    .getByRole('link', { name: /Add to comparison · Couples counselling/ })
    .click();
  await expect(cards).toHaveCount(3);
  await expect(
    main.getByRole('link', { name: /Add to comparison/ }),
  ).toHaveCount(0);
  await main.getByRole('link', { name: 'Clear selection' }).click();
  await expect(cards).toHaveCount(0);
});

test('Arabic footer groups policies and data links at narrow widths', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/ar/programmes/compare');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  const footer = page.getByRole('contentinfo');
  await expect(
    footer.getByRole('navigation', { name: 'السياسات' }).getByRole('link'),
  ).toHaveCount(4);
  await expect(
    footer
      .getByRole('navigation', { name: 'بياناتك واشتراكاتك' })
      .getByRole('link'),
  ).toHaveCount(2);
  const dimensions = await page.locator('html').evaluate((element) => ({
    viewport: element.clientWidth,
    rendered: element.scrollWidth,
  }));
  expect(dimensions.rendered).toBeLessThanOrEqual(dimensions.viewport);
});

test('course shortlist survives filters and compares verified syllabus facts', async ({
  page,
}) => {
  await page.goto('/en/programmes');
  const first = page.getByRole('button', {
    name: /Add to shortlist · Cognitive behavioural therapy techniques/,
  });
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/en/programmes?q=schema');
  const tray = page.getByRole('region', { name: 'Your comparison shortlist' });
  await expect(tray).toContainText('Cognitive behavioural therapy techniques');
  await page
    .getByRole('button', { name: /Add to shortlist · Schema therapy/ })
    .click();
  await tray.getByRole('link', { name: 'Compare programmes' }).click();
  const cbt = page.locator(
    '[data-comparison-programme="cbt-techniques-course"]',
  );
  const schema = page.locator(
    '[data-comparison-programme="schema-therapy-course"]',
  );
  await expect(cbt).toContainText('In person · 40 hours');
  await expect(cbt).toContainText('Online · 40 hours');
  await expect(schema).toContainText('In person · 18 hours');
});

test('assistant loads on request and restores launcher focus after closing', async ({
  page,
}) => {
  await page.goto('/en');
  const launcher = page.getByRole('button', { name: 'Ask Luminol Assistant' });
  if (!(await launcher.count())) return;
  await expect(
    page.getByRole('dialog', { name: 'Luminol Assistant' }),
  ).toHaveCount(0);
  await launcher.click();
  const dialog = page.getByRole('dialog', { name: 'Luminol Assistant' });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'I understand — start' }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(launcher).toBeFocused();
});

test('public search can open an outline and start a comparison', async ({
  page,
}) => {
  await page.goto('/en/search?q=schema%20therapy');
  const main = page.getByRole('main');
  await expect(
    main.getByRole('link', { name: 'Schema therapy', exact: true }),
  ).toHaveAttribute('href', '/en/programmes/schema-therapy-course');
  await main
    .getByRole('link', { name: 'Compare programmes · Schema therapy' })
    .click();
  await expect(
    page.locator('[data-comparison-programme="schema-therapy-course"]'),
  ).toBeVisible();
});

test('assistant keeps a bounded conversation and restores a draft after a rejected send', async ({
  page,
}) => {
  await page.goto('/en');
  const launcher = page.getByRole('button', { name: 'Ask Luminol Assistant' });
  await launcher.click();
  const dialog = page.getByRole('dialog', { name: 'Luminol Assistant' });
  await dialog.getByRole('button', { name: 'I understand — start' }).click();
  const input = dialog.getByRole('textbox');
  const send = dialog.getByRole('button', { name: 'Send' });
  const reply = 'A'.repeat(1_250);
  const histories: Array<Array<{ role: string; content: string }>> = [];
  let rejected = false;

  await page.route('**/api/assistant', async (route) => {
    histories.push(route.request().postDataJSON().messages);
    await route.fulfill({
      status: rejected ? 429 : 200,
      contentType: 'text/plain',
      // Successful fixtures must use the same explicit mode as the real API.
      ...(rejected ? {} : { headers: { 'X-Luminol-Assistant-Mode': 'local' } }),
      body: rejected ? 'Too many requests' : reply,
    });
  });
  for (let turn = 1; turn <= 7; turn += 1) {
    await input.fill(`Question ${turn}`);
    await send.click();
    await expect(dialog.getByText(reply, { exact: true })).toHaveCount(turn);
  }
  expect(histories.at(-1)).toHaveLength(11);
  expect(histories.at(-1)?.[0]?.role).toBe('user');
  expect(histories.at(-1)?.[1]?.content).toHaveLength(1_200);

  rejected = true;
  await input.fill('Keep this draft');
  await send.click();
  await expect(dialog.getByRole('status')).toContainText('Too many messages');
  await expect(input).toHaveValue('Keep this draft');
  await expect(
    dialog.locator('p').filter({ hasText: /^Keep this draft$/ }),
  ).toHaveCount(0);
});

test('public health is independent of sessions and stays responsive on concurrent probes', async ({
  request,
}) => {
  const responses = await Promise.all(
    Array.from({ length: 10 }, () => request.get('/api/health')),
  );
  for (const response of responses) {
    expect(response.status()).toBe(200);
    expect(response.headers()['cache-control']).toContain('no-store');
    expect(response.headers()['x-request-id']).toBeTruthy();
    await expect(response.json()).resolves.toEqual({ status: 'ok' });
  }
});

test('public enquiries accept the visible same origin and reject a foreign origin before a write', async ({
  request,
  baseURL,
}) => {
  const post = (origin: string) =>
    request.post('/api/enquiries', {
      headers: { origin, 'content-type': 'application/json' },
      // A Buffer sends raw bytes. Playwright JSON-encodes invalid strings.
      data: Buffer.from('{'),
    });
  const sameOrigin = await post(new URL(baseURL!).origin);
  expect(sameOrigin.status()).toBe(400);
  const foreignOrigin = await post('https://unrelated.example');
  expect(foreignOrigin.status()).toBe(403);
});

test('opt-in conversion events never include form values and stop on withdrawal', async ({
  page,
}) => {
  await page.route('**/_vercel/insights/script.js', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' }),
  );
  await page.route('**/api/enquiries', (route) =>
    route.fulfill({ status: 201, json: { submitted: true } }),
  );
  await page.goto('/en/legal/cookies');
  const allow = page
    .getByRole('main')
    .getByRole('button', { name: 'Allow analytics' });
  test.skip(
    !(await allow.count()),
    'Optional analytics not enabled in this test build',
  );
  await allow.click();
  await page.goto('/en/contact');
  const form = page.locator('.enquiry-form');
  await form.locator('[name="name"]').fill('Private synthetic name');
  await form.locator('[name="phone"]').fill('0555 12 34 56');
  await form.locator('[name="consent"]').check();
  await form.locator('[type="submit"]').click();
  await expect(form.locator('.form-status-success')).toBeVisible();
  const events = await page.evaluate(() =>
    (window as Window & { vaq?: unknown[][] }).vaq?.filter(
      (item) => item[0] === 'event',
    ),
  );
  expect(events).toEqual([
    ['event', { name: 'Enquiry started' }],
    ['event', { name: 'Enquiry submitted' }],
  ]);
  await page.evaluate(() =>
    localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
  );
  await form.locator('[name="name"]').fill('Another private name');
  const after = await page.evaluate(() =>
    (window as Window & { vaq?: unknown[][] }).vaq?.filter(
      (item) => item[0] === 'event',
    ),
  );
  expect(after).toEqual(events);
});

test('comparison deduplicates entries and ignores invalid selections before applying the three-course limit', async ({
  page,
}) => {
  for (const [locale, width] of [
    ['en', 1440],
    ['fr', 768],
    ['ar', 320],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(
      '/' +
        locale +
        '/programmes/compare?programme=invalid-selection&programme=schema-therapy-course&programme=schema-therapy-course&programme=cbt-techniques-course',
    );
    await expect(page.locator('[data-comparison-programme]')).toHaveCount(2);
    await expect(page.locator('[data-comparison-count]')).toBeVisible();
    await expect(page.locator('main')).toHaveCSS(
      'background-image',
      /compare\.svg/,
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

// The public documents must describe the actual information-only workflow in
// all three languages. The regulator and provider links are inspected, not
// opened: no external request or transfer occurs in this browser fixture.
test('current privacy rights and non-binding terms are accessible in EN FR AR', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() =>
    localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
  );
  for (const locale of ['en', 'fr', 'ar'] as const) {
    await page.goto(`/${locale}/privacy`);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(main).toContainText('25-11');
    await expect(main).toContainText('18-07');
    await expect(main).toContainText('luminolacademy09@gmail.com');
    await expect(
      main.locator('a[href="https://plaintes.anpdp.dz/"]'),
    ).toBeVisible();
    await expect(
      main.locator(
        'a[href="https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data"]',
      ),
    ).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute(
      'dir',
      locale === 'ar' ? 'rtl' : 'ltr',
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
    await page.goto(`/${locale}/legal/terms`);
    await expect(main).toContainText(
      {
        en: 'without commitment or payment',
        fr: 'sans engagement ni paiement',
        ar: 'دون التزام أو دفع',
      }[locale],
    );
    await expect(main).not.toContainText(
      /\d+\s*(?:DZD\b|DA\b|دج(?:\s|$)|دينار(?:\s|$))/iu,
    );
  }
});
