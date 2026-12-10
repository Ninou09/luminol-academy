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
