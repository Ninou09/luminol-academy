import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() =>
    localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
  );
});

test('mobile cover avoids promotional badge and credits below controls', async ({
  page,
}) => {
  await page.goto('/fr');
  const hero = page.locator('[data-home-hero]');
  const credit = hero.locator('[data-hero-photo-credit]');
  const controls = hero.locator('[data-slide] [role=group]');
  await expect(hero.getByText('Luminol Academy', { exact: true })).toBeHidden();
  await expect(credit).toContainText('Archives de Luminol Academy');
  await expect(credit).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const [creditBox, controlBox] = await Promise.all([
    credit.boundingBox(),
    controls.boundingBox(),
  ]);
  expect(creditBox!.y).toBeGreaterThanOrEqual(
    controlBox!.y + controlBox!.height + 3,
  );
});

test('mobile programme keeps primary action full width and secondary actions side by side', async ({
  page,
}) => {
  await page.goto('/fr/programmes/cbt-techniques-course');
  const hero = page.locator('main section').first();
  const primary = hero.getByRole('link', { name: /Demander des informations/ });
  const school = hero.getByRole('link', { name: /Découvrir cette école/ });
  const compare = hero.getByRole('link', { name: /Comparer les formations/ });
  await expect(primary).toBeVisible();
  const [a, b, c] = await Promise.all([
    primary.boundingBox(),
    school.boundingBox(),
    compare.boundingBox(),
  ]);
  expect(a!.width).toBeGreaterThan(300);
  expect(Math.abs(b!.y - c!.y)).toBeLessThan(2);
  expect(b!.height).toBeGreaterThanOrEqual(44);
  expect(c!.height).toBeGreaterThanOrEqual(44);
  expect(b!.width + c!.width).toBeLessThanOrEqual(a!.width);
});

test('mobile founder team cards use compact row for monogram and name', async ({
  page,
}) => {
  await page.goto('/fr/about');
  const team = page.locator('[aria-labelledby=team-title]');
  const card = team.locator('li').first();
  const mark = card.locator('[aria-hidden=true]').first();
  const name = card.locator('strong');
  const [a, b] = await Promise.all([mark.boundingBox(), name.boundingBox()]);
  expect(Math.abs(a!.y - b!.y)).toBeLessThanOrEqual(a!.height);
  expect(b!.x).toBeGreaterThan(a!.x + a!.width);
});

test('invalid certificate mobile page stays compact with reachable contact', async ({
  page,
}) => {
  await page.goto('/fr/certificates/fixture-not-real');
  const main = page.locator('main');
  const contact = main.getByRole('link', { name: /Contacter l’académie/ });
  const [a, b] = await Promise.all([main.boundingBox(), contact.boundingBox()]);
  expect(a!.height).toBeLessThan(500);
  expect(b!.height).toBeGreaterThanOrEqual(44);
});

test('unsubscribe page does not immediately offer resubscription', async ({
  page,
}) => {
  await page.goto('/fr/newsletter/unsubscribe');
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.locator('footer').locator('input[type=email]')).toHaveCount(
    0,
  );
});

test('archived workshop fits event information in two compact columns on phone', async ({
  page,
}) => {
  await page.goto('/fr/workshops/family-after-trauma');
  const items = page.locator('main dl').first().locator(':scope > div');
  await expect(items).toHaveCount(4);
  const a = await items.nth(0).boundingBox(),
    b = await items.nth(1).boundingBox();
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(2);
  expect(a!.width + b!.width).toBeLessThanOrEqual(390);
});
