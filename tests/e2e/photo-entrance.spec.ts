import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() =>
    localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
  );
});

test('home photos use varied editorial entrances, not one repeated movement', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/fr');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  await page.locator('#schools').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-home-photo-entrance]').first()).toBeAttached(
    { timeout: 20_000 },
  );
  const sequence = await page
    .locator('[data-home-photo-entrance]')
    .evaluateAll((nodes) =>
      nodes.map((n) => n.getAttribute('data-home-photo-entrance')),
    );
  expect(sequence.length).toBeGreaterThan(2);
  expect(new Set(sequence).size).toBeGreaterThanOrEqual(3);
  expect(
    sequence.every(
      (style, index) => index === 0 || style !== sequence[index - 1],
    ),
  ).toBe(true);
});

test('individual course photos use multiple entrance families while the hero keeps its original treatment', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/ar/programmes/child-psychology-diagnosis-intervention');
  const photos = page.locator('main [data-photo-entrance]');
  await expect(photos.first()).toBeAttached({ timeout: 20_000 });
  const sequence = await photos.evaluateAll((nodes) =>
    nodes.map((n) => n.getAttribute('data-photo-entrance')),
  );
  expect(new Set(sequence).size).toBeGreaterThanOrEqual(2);
  expect(
    sequence.every(
      (style, index) => index === 0 || style !== sequence[index - 1],
    ),
  ).toBe(true);
  await expect(
    page.locator('[data-programme-detail-region=hero] [data-photo-entrance]'),
  ).toHaveCount(0);
  await photos.first().scrollIntoViewIfNeeded();
  await expect(photos.first()).toHaveAttribute('data-photo-revealed', '');
  await expect(photos.first().locator('> img')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});

test('reduced motion keeps photo content static and does not add dynamic entrance attributes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/fr/programmes/cbt-techniques-course');
  const photo = page
    .locator('main [data-programme-photo-reveal] > img')
    .first();
  await photo.scrollIntoViewIfNeeded();
  await expect(photo).toBeVisible();
  await expect(photo).toHaveCSS('animation-name', 'none');
  await expect(page.locator('[data-photo-entrance]')).toHaveCount(0);
});

test('Learning archive photographs actually animate as they enter and keep their layout', async ({
  page,
}) => {
  await page.goto('/en');
  const gallery = page.locator('[aria-labelledby="home-archive-title"]');
  const photos = gallery.locator('img[data-editorial-photo]');
  await expect(photos).toHaveCount(4);
  expect(
    new Set(
      await photos.evaluateAll((images) =>
        images.map((image) => image.getAttribute('data-editorial-photo')),
      ),
    ).size,
  ).toBe(4);
  const first = photos.first();
  const started = first.evaluate(
    (image) =>
      new Promise<string>((resolve) => {
        image.addEventListener(
          'animationstart',
          (event) => resolve((event as AnimationEvent).animationName),
          { once: true },
        );
        window.setTimeout(() => resolve('missing'), 5000);
      }),
  );
  await first.scrollIntoViewIfNeeded();
  await expect(first).toHaveAttribute('data-editorial-photo-arrived', '');
  expect(await started).toMatch(/^editorial-photo-/);
  await expect(first).toBeVisible();
  await expect(gallery).toHaveCSS('isolation', 'isolate');
  expect(
    await gallery.evaluate(
      (section) => getComputedStyle(section, '::before').backgroundImage,
    ),
  ).toContain('radial-gradient');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});

test('catalogue cards use editorial motion for covers and reduced motion remains immediately readable', async ({
  page,
}) => {
  await page.goto('/fr/programmes');
  const card =
    ':is([data-programme-card], [data-programme-outline-card], [data-paid-training-card])';
  const covers = page.locator(`${card} img[data-editorial-photo]`);
  await expect(covers.first()).toBeAttached();
  await covers.first().scrollIntoViewIfNeeded();
  await expect(covers.first()).toHaveAttribute(
    'data-editorial-photo-arrived',
    '',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await expect(page.locator('img[data-editorial-photo]')).toHaveCount(0);
  await expect(page.locator(`${card} img`).first()).toBeVisible();
});
