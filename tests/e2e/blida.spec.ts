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
  await page.locator('.atlas-trails summary').click();
  await page.locator('.atlas-trails button').nth(1).click();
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
test('The psychology lesson contacts Facebook only after the visitor chooses the player', async ({
  page,
}) => {
  let loads = 0;
  await page.route('https://www.facebook.com/plugins/video.php*', (route) => {
    loads++;
    return route.fulfill({ contentType: 'text/html', body: '<p>Preview</p>' });
  });
  await page.goto('/en/schools/psychology');
  const frame = page.locator('#lesson-player iframe');
  await expect(page.locator('#lesson-title')).toBeVisible();
  await expect(frame).toHaveCount(0);
  expect(loads).toBe(0);
  await page.getByRole('button', { name: 'Load Facebook player' }).click();
  await expect(frame).toBeVisible();
  await expect.poll(() => loads).toBe(1);
  await page.getByRole('button', { name: 'Close player' }).click();
  await expect(frame).toHaveCount(0);
});
