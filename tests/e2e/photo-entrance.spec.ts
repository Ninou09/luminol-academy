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

for (const [locale, width] of [
  ['en', 1440],
  ['ar', 390],
] as const) {
  test(`Learning archive restores the original framed photo presentation (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(`/${locale}`);
    const gallery = page.locator('[aria-labelledby="home-archive-title"]');
    const photos = gallery.locator('figure');
    await expect(photos).toHaveCount(4);
    await expect(gallery.locator('img[data-editorial-photo]')).toHaveCount(0);
    // The middle frame comes down from above, while its neighbors enter
    // diagonally. Assert the real frame transform and opacity, not a marker.
    const from = photos.nth(1);
    await expect(from).toHaveCSS('opacity', '0.16', { timeout: 20_000 });
    const initialY = await from.evaluate(
      (el) => new DOMMatrix(getComputedStyle(el).transform).m42,
    );
    expect(initialY).toBeLessThan(-15);
    const start = from.evaluate(
      (frame) =>
        new Promise<string>((resolve) => {
          const onStart = (event: Event) => {
            const animation = event as AnimationEvent;
            // Ignore the pre-existing scroll-driven photo sheen pseudo-element.
            if (event.target !== frame || animation.pseudoElement) return;
            if (animation.animationName !== 'archive-frame-presentation')
              return;
            frame.removeEventListener('animationstart', onStart);
            resolve(animation.animationName);
          };
          frame.addEventListener('animationstart', onStart);
          window.setTimeout(() => {
            frame.removeEventListener('animationstart', onStart);
            resolve('missing');
          }, 8000);
        }),
    );
    await from.evaluate((el) =>
      window.scrollBy({
        top: el.getBoundingClientRect().top - window.innerHeight * 0.35,
        behavior: 'instant',
      }),
    );
    await expect(from).toBeInViewport();
    expect(await start).toBe('archive-frame-presentation');
    await expect(from).toHaveCSS('animation-delay', '0.24s');
    await expect(from).toHaveCSS('opacity', '1', { timeout: 8000 });
    await expect(from).toHaveCSS('transform', 'none');
    await expect(photos.first()).toHaveCSS('opacity', '1');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(from).toHaveCSS('opacity', '0.16');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(from).toHaveCSS('opacity', '1');
    await expect(from).toHaveCSS('transform', 'none');
    await expect(gallery).toHaveCSS('isolation', 'isolate');
    expect(
      await gallery.evaluate(
        (section) => getComputedStyle(section, '::before').backgroundImage,
      ),
    ).toContain('radial-gradient');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
}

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
