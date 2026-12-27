import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
test('Album and knowledge tree remain operable without motion', async ({
  page,
}) => {
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute(
    'data-motion-ready',
    'true',
  );
  const banner = page.locator('[data-slide]');
  await banner.locator('button').nth(1).click();
  await expect(banner).toHaveAttribute('data-slide', '1');
  const branch = page.locator('[data-brain-visual] button').nth(1);
  await branch.click();
  await expect(branch).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#knowledge-1 a')).toBeVisible();
  const first = page
    .locator('[data-gallery-staggered] button[aria-haspopup]')
    .first();
  await first.click();
  const album = page.locator('dialog[open]');
  await expect(album.locator('bdi')).toHaveText('1 / 4');
  await page.keyboard.press('ArrowRight');
  await expect(album.locator('bdi')).toHaveText('2 / 4');
  await page.keyboard.press('Escape');
  await expect(first).toBeFocused();
});
test('Language enquiry preserves the school without an enrolment', async ({
  page,
}) => {
  await page.goto('/fr/schools/languages');
  await page.locator('.study-path a').click();
  await page.waitForURL('/fr/contact?school=languages#contact-form');
  await expect(page.locator('#contact-form select[name=school]')).toHaveValue(
    'LANGUAGES',
  );
});
test('Reading paths move through a specific set and restore the catalogue', async ({
  page,
}) => {
  await page.goto('/en/psy-library/visual-resources');
  const path = page.getByRole('link', { name: /Values in action/ });
  if (!(await path.isVisible()))
    await page.getByText('Guided reading paths', { exact: true }).click();
  await expect(path).toHaveAttribute(
    'href',
    '/en/psy-library/visual-resources?resource=m02&trail=m02',
  );
  await path.click();
  await expect(page).toHaveURL(/resource=m02&trail=m02/);
  await expect(page.locator('[data-resource-paper=m02]')).toBeVisible();
  await page.locator('dialog[open] button').last().click();
  await expect(page.locator('[data-resource-paper=w02]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).not.toHaveURL(/resource=/);
});
test('Invalid verification link provides Arabic help and no record', async ({
  page,
}) => {
  const response = await page.goto('/ar/certificates/bad');
  expect(response?.status()).toBe(404);
  await expect(page.locator('[data-unverified] a')).toHaveAttribute(
    'href',
    '/ar/contact',
  );
});
test('The psychology lesson links directly to the two posts without loading Meta', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (
      /(^|\.)(facebook|instagram)\.com$/.test(new URL(request.url()).hostname)
    )
      requests.push(request.url());
  });
  await page.goto('/en/schools/psychology');
  const lesson = page.getByRole('region', {
    name: 'Child psychology in class',
  });
  await expect(
    lesson.getByRole('link', { name: /Watch on Facebook/ }),
  ).toHaveAttribute('href', 'https://www.facebook.com/reel/1734053738330952');
  await expect(lesson.getByRole('link', { name: /Instagram/ })).toHaveAttribute(
    'href',
    'https://www.instagram.com/luminol_academy_psy/reel/Dfsb3jag_xI/',
  );
  await expect(lesson.locator('iframe')).toHaveCount(0);
  expect(requests).toEqual([]);
});
