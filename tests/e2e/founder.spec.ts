import { expect, test } from '@playwright/test';

test('founder milestones work by keyboard and the violet theme follows the profile only', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/about/founder');

  await expect(page.getByRole('banner')).toHaveAttribute(
    'data-founder-theme',
    'true',
  );
  await expect(page.getByRole('contentinfo')).toHaveAttribute(
    'data-founder-theme',
    'true',
  );
  await expect(
    page.getByRole('main').locator('img[src*="founder-fettouma-wide.webp"]'),
  ).toBeVisible();
  const chapters = page.getByRole('navigation', { name: 'On this page' });
  await chapters.getByRole('link', { name: 'Career' }).click();
  await expect(page).toHaveURL(/#founder-career$/);

  const entry = page
    .locator('summary')
    .filter({ hasText: 'Postgraduate diploma' });
  await entry.focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByText('Specialisation in psychopathology.'),
  ).toBeVisible();

  await page.goto('/en/consultations');
  await expect(page.getByRole('banner')).not.toHaveAttribute(
    'data-founder-theme',
  );
  await expect(page.getByRole('contentinfo')).not.toHaveAttribute(
    'data-founder-theme',
  );
});

test('the mobile founder menu is violet and the Arabic profile stays within the viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/ar/about/founder');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('button', { name: 'القائمة', exact: true }).click();
  const panel = page.locator('#mobile-menu-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute('data-founder-theme', 'true');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  const overflow = await page
    .getByRole('main')
    .evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} illuminated founder portrait preserves photos, reading and responsive layout`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/about/founder`);
    const main = page.getByRole('main');
    const hero = main.locator('[data-founder-portrait-edition]');
    await expect(hero).toBeVisible();
    await expect(hero.locator('svg[aria-hidden="true"]')).toHaveCount(2);
    await expect(hero.locator('canvas')).toHaveCount(0);
    const portrait = main.locator('[data-founder-portrait-frame] img');
    await expect(portrait).toHaveAttribute(
      'src',
      /founder-fettouma-wide\.webp/,
    );
    await expect(portrait).toHaveCSS('animation-name', 'none');
    const ceremony = main.locator('[data-founder-archive-photo]');
    await expect(ceremony.locator('img')).toHaveAttribute(
      'src',
      /recognition-ceremony-dec2026\.webp/,
    );
    await expect(ceremony.locator('img')).toHaveCSS('object-fit', 'contain');
    await expect(ceremony.locator('figcaption')).toHaveCount(0);
    await expect(ceremony.locator('img')).toHaveAttribute('alt', /.+/);
    await expect(ceremony.locator('img')).toHaveCSS('animation-name', 'none');
    for (const width of [320, 390, 768, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page
          .locator('html')
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      const bounds = await hero
        .getByRole('heading', { level: 1 })
        .boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
    }
    await expect(
      main.locator('section[aria-labelledby="founder-training-title"]'),
    ).toBeVisible();
    await expect(
      main.locator(
        'section[aria-labelledby="founder-contact"] a[href^="mailto:"]',
      ),
    ).toBeVisible();
  });
}

test('founder photographs unfold on scroll and respect calm mode', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en/about/founder');
  const main = page.getByRole('main');
  const pictures = main.locator('[data-founder-photo-reveal]');
  await expect(pictures).toHaveCount(5);
  for (const picture of await pictures.all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).toHaveAttribute(
      'data-founder-photo-state',
      'arrived',
    );
    await expect(picture.locator('img')).toHaveCSS(
      'animation-duration',
      '2.45s',
    );
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(pictures.first().locator('img')).toHaveCSS(
    'animation-name',
    'none',
  );
});
