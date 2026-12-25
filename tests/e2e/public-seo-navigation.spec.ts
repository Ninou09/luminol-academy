import { expect, test } from '@playwright/test';

const publicPages = [
  ['/en/about/founder', '/en/about'],
  ['/fr/consultations', '/fr/schools/psychology'],
  ['/ar/psy-library/visual-resources', '/ar/psy-library'],
  ['/en/contact', '/en'],
  ['/fr/events', '/fr'],
  ['/ar/legal/terms', '/ar'],
] as const;

for (const [route, parent] of publicPages) {
  test(`${route} has one structured trail matching visible navigation`, async ({
    page,
  }) => {
    const response = await page.goto(route);
    expect(response?.ok()).toBe(true);
    const html = await response!.text();
    expect(html).toMatch(/<script[^>]+data-breadcrumb-jsonld[^>]*>/);
    const markup = page.locator('script[data-breadcrumb-jsonld]');
    await expect(markup).toHaveCount(1);
    const trail = page.locator('[data-site-location]');
    const items = JSON.parse((await markup.textContent())!).itemListElement as {
      position: number;
      name: string;
      item: string;
    }[];
    expect(items.map((entry) => entry.position)).toEqual(
      items.map((_, index) => index + 1),
    );
    expect(new URL(items.at(-1)!.item).pathname).toBe(route);
    expect(new URL(items.at(-2)!.item).pathname).toBe(parent);
    await expect(trail.locator('a')).toHaveText(
      items.slice(0, -1).map((entry) => entry.name),
    );
    await expect(trail.locator('[aria-current="page"]')).toHaveText(
      items.at(-1)!.name,
    );
    expect(new URL(items.at(-1)!.item).origin).toBe(
      new URL(
        (await page.locator('link[rel="canonical"]').getAttribute('href'))!,
      ).origin,
    );
    await expect(page).toHaveTitle(/Luminol Academy/);
  });
}

for (const [route, title] of [
  ['/en/search?q=synthetic', 'Search the academy'],
  ['/fr/programmes/compare', 'Comparer les formations'],
  ['/ar/newsletter/unsubscribe', 'إلغاء الاشتراك في أخبار الأكاديمية'],
] as const) {
  test(`${route} has a specific title but stays out of search`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(page).toHaveTitle(`${title} | Luminol Academy`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      /noindex/,
    );
    await expect(page.locator('script[data-breadcrumb-jsonld]')).toHaveCount(0);
  });
}

test('editorial draft is not indexed or added to breadcrumb structured data', async ({
  page,
}) => {
  await page.goto('/en/journal/a-gentler-evening-for-better-sleep');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  );
  await expect(page.locator('script[data-breadcrumb-jsonld]')).toHaveCount(0);
  await expect(page.locator('[data-site-location]')).toHaveCount(1);
});

test('direct multilingual link preserves route, query and fragment', async ({
  page,
}) => {
  await page.goto('/en/schools/psychology?source=qa#school-hero-title');
  await page.getByRole('link', { name: 'Français FR', exact: true }).click();
  await expect(page).toHaveURL(
    /\/fr\/schools\/psychology\?source=qa#school-hero-title$/,
  );
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await page.goBack();
  await expect(page).toHaveURL(
    /\/en\/schools\/psychology\?source=qa#school-hero-title$/,
  );
});

test('locale activation preserves the live fragment after history changes without hashchange', async ({
  page,
}) => {
  await page.goto('/en/schools/psychology?source=qa#school-hero-title');
  const french = page.getByRole('link', { name: 'Français FR', exact: true });
  await expect(french).toHaveAttribute('href', /#school-hero-title$/);
  // replaceState changes the browser fragment without dispatching hashchange.
  await page.evaluate(() =>
    history.replaceState(history.state, '', '#programs'),
  );
  await french.click();
  await expect(page).toHaveURL(
    /\/fr\/schools\/psychology\?source=qa#programs$/,
  );
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});
