import { expect, test } from '@playwright/test';

test('public header uses the supplied blue artwork on a transparent mark', async ({
  page,
  request,
}) => {
  const response = await request.get('/media/luminol-logo-original.jpg');
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toContain('image/jpeg');
  expect((await response.body()).length).toBeGreaterThan(60_000);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [locale, width] of [
    ['en', 320],
    ['fr', 1440],
    ['ar', 390],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${locale}`);
    const logo = page.locator('header [data-academy-logo]');
    await expect(logo).toContainText('Luminol');
    const mark = logo.locator('svg[data-media-crop]');
    await expect(mark).toBeVisible();
    await expect(mark).toHaveAttribute('viewBox', '0 0 440 490');
    await expect(mark).toHaveCSS('overflow', 'hidden');
    await expect(mark).toHaveAttribute(
      'data-media-source',
      'user-upload:1000077217.jpg',
    );
    await expect(mark).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(mark).toHaveAttribute(
      'data-media-crop',
      'vector-reconstruction',
    );
    await expect(mark.locator('image')).toHaveCount(0);
    await expect(mark.locator('[fill="#0b435e"]')).toHaveCount(3);
    await expect(mark.locator('[fill="#1b96cf"]')).toHaveCount(4);
    await expect(mark).toHaveCSS('filter', 'none');
    await expect(logo).toHaveCSS('direction', 'ltr');
    await expect(page.locator('footer [data-academy-logo] img')).toHaveCount(1);
    expect(
      await logo.evaluate((el) => {
        const a = el.getBoundingClientRect();
        return a.left >= 0 && a.right <= window.innerWidth;
      }),
    ).toBe(true);
  }
});

test('hero photograph zooms inside its frame and reverses with native scroll', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const hero = page.locator('#top');
  const photo = hero.locator('figure');
  const image = photo.locator('img');
  const zoom = () =>
    image.evaluate((img) => Number(getComputedStyle(img).scale));
  const progress = () =>
    hero.evaluate((element) =>
      element.style.getPropertyValue('--photo-progress'),
    );
  await expect.poll(progress).not.toBe('');
  const before = (await photo.boundingBox())!.width;
  const restingZoom = await zoom();
  await page.evaluate(() => window.scrollTo({ top: 530, behavior: 'instant' }));
  await expect
    .poll(async () => Number(await progress()), { timeout: 10000 })
    .toBeGreaterThan(0.7);
  await expect.poll(zoom).toBeGreaterThan(restingZoom + 0.06);
  expect((await photo.boundingBox())!.width).toBeCloseTo(before);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect
    .poll(async () => Number(await progress()), { timeout: 10000 })
    .toBeLessThan(0.1);
  await expect.poll(zoom).toBeLessThan(restingZoom + 0.01);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(progress).toBe('');
  await expect(photo.locator('img')).toBeVisible();
});

test('hero and school photographs retain their source metadata', async ({
  page,
}) => {
  await page.goto('/en');
  const hero = page.locator('#top [data-media-source]');
  await expect(hero).toHaveAttribute(
    'data-media-source',
    /Owner-supplied photographs, December 2026.*photo_5294343350867667219_w\.jpg/,
  );
  await expect(hero.locator('img')).toHaveAttribute('alt', /round tables/);
  await expect(page.locator('#top canvas')).toHaveCount(0);
  const schoolPhotos = {
    psychology: 'home-psych.webp',
    languages: 'home-languages.webp',
    training: 'home-training.webp',
  };
  for (const [school, file] of Object.entries(schoolPhotos)) {
    const art = page.locator(`#${school} [data-media-source]`);
    await expect(art).toHaveAttribute(
      'data-media-source',
      'luminol-illustrative-photo',
    );
    const photo = art.locator('img[alt]:not([alt=""])');
    await expect(photo).toHaveAttribute(
      'src',
      new RegExp(file.replace('.', '\\.')),
    );
  }
  await expect(page.locator('#home-founder [data-media-source]')).toHaveCount(
    1,
  );
  await expect(
    page.locator('#home-founder [data-media-source]'),
  ).toHaveAttribute(
    'data-media-source',
    'luminol-owner-supplied-founder-photos',
  );
  await expect(page.locator('#home-founder img')).toHaveAttribute(
    'src',
    /founder-portrait-vertical\.webp/,
  );
  await expect(
    page.locator('[data-gallery-spread] img[src*="child-psychology-lesson"]'),
  ).toHaveAttribute('alt', /Kheddaoui Fettouma teaches/);
});

test('approved school covers and Founder milestones keep their provenance and load', async ({
  page,
  request,
}) => {
  for (const file of [
    'school-psychology-seminar',
    'school-languages-flags',
    'founder-milestones-moonlight',
    'founder-classroom-modest',
    'school-professional-training',
  ]) {
    const response = await request.get('/media/refresh-2026/' + file + '.webp');
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain('image/webp');
    expect((await response.body()).length).toBeGreaterThan(100_000);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [locale, width] of [
    ['en', 1440],
    ['fr', 900],
    ['ar', 390],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/' + locale + '/contact');
    for (const [school, file] of [
      ['psychology', 'home-psych'],
      ['languages', 'home-languages'],
      ['training', 'home-training'],
    ] as const) {
      await expect(
        page.locator(`[data-contact-path="${school}"] img`),
      ).toHaveAttribute('src', new RegExp(file));
    }
    await page.goto('/' + locale + '/schools');
    for (const [school, file] of [
      ['psychology', 'school-psychology-seminar'],
      ['languages', 'school-languages-flags'],
      ['training', 'school-professional-training'],
    ] as const) {
      const cover = page.locator('[data-school-cover="' + school + '"]');
      await expect(cover).toHaveAttribute(
        'data-media-source',
        'luminol-illustrative-photo',
      );
      await expect(cover.locator('img')).toHaveAttribute(
        'src',
        new RegExp(file),
      );
      await expect(cover.locator('img')).toHaveAttribute('alt', /.+/);
      expect(
        await cover.evaluate((node) => {
          const box = node.getBoundingClientRect();
          return (
            box.width > box.height &&
            box.left >= 0 &&
            box.right <= innerWidth + 1
          );
        }),
      ).toBe(true);
    }
    await page.goto('/' + locale + '/about/founder', { timeout: 60000 });
    const milestone = page.locator(
      'figure[data-media-crop="moonlit-desk-center"]',
    );
    await expect(milestone).toHaveAttribute(
      'data-media-source',
      'luminol-illustrative-photo',
    );
    await expect(milestone.locator('img')).toHaveAttribute(
      'src',
      /founder-milestones-moonlight/,
    );
    const teaching = page.locator(
      'figure[data-media-crop="speaker-and-learners"]',
    );
    await expect(teaching).toHaveAttribute(
      'data-media-source',
      'luminol-illustrative-photo',
    );
    await expect(teaching.locator('img')).toHaveAttribute(
      'src',
      /founder-classroom-modest/,
    );
    await expect(teaching.locator('img')).toHaveAttribute('alt', /.+/);
  }
});
