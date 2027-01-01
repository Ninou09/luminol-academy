import { expect, test } from '@playwright/test';

for (const locale of ['ar', 'fr', 'en'] as const) {
  for (const [width, height] of [
    [320, 844],
    [360, 844],
    [390, 844],
    [768, 844],
    [1366, 650],
    [1440, 844],
    [1870, 865],
  ] as const) {
    test(`${locale} homepage stays readable at ${width}×${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/${locale}`);
      const title = page.getByRole('heading', { level: 1 });
      await expect(title).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute(
        'dir',
        locale === 'ar' ? 'rtl' : 'ltr',
      );

      const metrics = await title.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          lineRatio: parseFloat(style.lineHeight) / parseFloat(style.fontSize),
          font: style.fontFamily,
          fits: element.scrollWidth <= element.clientWidth + 1,
        };
      });
      expect(metrics.fits).toBe(true);
      if (locale === 'ar') {
        expect(metrics.lineRatio).toBeGreaterThanOrEqual(1.45);
        expect(metrics.font.toLowerCase()).toContain('arabic');
      } else {
        expect(metrics.lineRatio).toBeGreaterThanOrEqual(1.09);
        await expect(title.locator('em')).not.toHaveCSS(
          'background-clip',
          'text',
        );
      }

      const actions = page.locator(
        '#top a[href*="/programmes"], #top a[href*="/consultations"]',
      );
      await expect(actions).toHaveCount(2);
      await expect(actions.first()).toHaveAttribute(
        'href',
        `/${locale}/consultations`,
      );
      for (const action of await actions.all()) {
        const box = await action.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.height).toBeGreaterThanOrEqual(48);
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
        expect(box!.y + box!.height).toBeLessThanOrEqual(height);
      }
      const firstCard = page.locator('[data-school-card]').first();
      if (width <= 700) {
        await expect(firstCard).toHaveCSS('min-height', 'auto');
      } else {
        const secondCard = page.locator('[data-school-card]').nth(1);
        const [feature, companion] = await Promise.all([
          firstCard.boundingBox(),
          secondCard.boundingBox(),
        ]);
        const third = await page
          .locator('[data-school-card]')
          .nth(2)
          .boundingBox();
        expect(feature!.y).toBeCloseTo(companion!.y, 0);
        expect(companion!.y).toBeCloseTo(third!.y, 0);
        expect(feature!.width).toBeCloseTo(third!.width, 0);
        expect(feature!.y + feature!.height).toBeCloseTo(
          third!.y + third!.height,
          0,
        );
      }
      await expect(firstCard.locator('a[href*="/schools/"]')).toHaveCSS(
        'min-height',
        '44px',
      );
      expect(
        await page.locator('main').evaluate((element) => {
          return Array.from(element.querySelectorAll('h1, h2, h3')).every(
            (heading) => {
              return heading.scrollWidth <= heading.clientWidth + 1;
            },
          );
        }),
      ).toBe(true);
    });
  }
}

const expectedHeroTitles = {
  ar: 'علم النفس واللغات والتكوين المهني في البليدة',
  fr: 'Psychologie, langues et formation professionnelle à Blida',
  en: 'Psychology, languages and professional training in Blida',
} as const;

for (const locale of ['ar', 'fr', 'en'] as const) {
  test(`${locale} homepage exposes a separated hero heading`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: expectedHeroTitles[locale],
        exact: true,
      }),
    ).toBeVisible();
  });
}

test('Arabic desktop hero preserves its poster under reduced motion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/ar');
  await expect(page.locator('#top img').first()).toBeVisible();
  await expect(page.locator('#top video')).toHaveCount(0);
  await expect(page.locator('#top [data-motion-control]')).toHaveCount(0);
  const slides = page.locator('#top [data-slide]');
  await expect(slides).toHaveAttribute('data-slide', '0');
  await expect(slides.locator('img')).toHaveCSS('animation-name', 'none');
  await expect(slides.getByRole('button', { name: /^01/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await slides.getByRole('button', { name: /^02/ }).click();
  await expect(slides).toHaveAttribute('data-slide', '1');
  await expect(slides.locator('img')).toHaveCSS('animation-name', 'none');
});

test('mobile training and consultation links work without JavaScript', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 390, height: 900 },
  });
  try {
    const page = await context.newPage();
    await page.goto('/ar');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.locator('#top a[href*="/programmes"]').click();
    await expect(page).toHaveURL(/\/ar\/programmes$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  } finally {
    await context.close();
  }
});

for (const [locale, width, height] of [
  ['en', 1920, 900],
  ['fr', 1366, 650],
  ['ar', 390, 844],
] as const) {
  test(`${locale} school chapter and founder card keep artwork visible at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}`);
    const schools = page.locator('#schools');
    await schools.scrollIntoViewIfNeeded();
    const cards = schools.locator('[data-school-card]');
    await expect(cards).toHaveCount(3);
    for (const card of await cards.all()) {
      await expect(card.locator('img')).toHaveCSS('object-fit', 'cover');
      await expect(card.locator('h3')).toBeVisible();
      const dimensions = await card.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return {
          width: rect.width,
          height: rect.height,
          clientWidth: document.documentElement.clientWidth,
        };
      });
      expect(dimensions.width).toBeLessThanOrEqual(
        width > 1000 ? width / 3 : width,
      );
      if (width > 1000)
        expect(dimensions.height).toBeLessThanOrEqual(height * 0.82);
    }
    if (width > 700) {
      const alignment = await schools
        .locator('[data-school-branches]')
        .evaluate((svg) => {
          const box = svg.getBoundingClientRect();
          const cards = Array.from(
            svg.parentElement!.querySelectorAll('[data-school-card]'),
          ).map((card) => card.getBoundingClientRect());
          return {
            width: box.width,
            centers: cards.map((card, index) =>
              Math.abs(
                card.x +
                  card.width / 2 -
                  (box.x +
                    (box.width *
                      ((svg.matches(':dir(rtl)') ? 2 - index : index) * 2 +
                        1)) /
                      6),
              ),
            ),
          };
        });
      expect(alignment.width).toBeGreaterThan(width * 0.92);
      expect(Math.max(...alignment.centers)).toBeLessThan(12);
    }
    const about = page.locator('#about');
    const background = await about.evaluate((el) => ({
      wrapper: getComputedStyle(el.parentElement!.parentElement!)
        .backgroundImage,
      main: getComputedStyle(el.closest('main')!).backgroundImage,
    }));
    expect(background.wrapper).toBe('none');
    expect(background.main).toContain(
      '/media/page-backgrounds/continuous/home.svg',
    );
    const founder = page.locator('#home-founder');
    await expect(founder.locator('img')).toHaveCSS('object-fit', 'contain');
    await expect(founder.locator('a')).toHaveAttribute(
      'href',
      `/${locale}/about/founder`,
    );
    await expect(founder.locator('h2')).toBeVisible();
    await expect(founder.locator('svg[data-corner]')).toHaveCount(2);
    const contact = page.locator('#contact');
    const action = contact.locator('a[href$="/contact"]');
    await expect(action).toBeVisible();
    expect(
      await action.evaluate((el) => el.parentElement?.querySelector('h2')?.id),
    ).toBe('home-contact-title');
  });
}

// Mobile editorial hierarchy uses a full-width, one-column CTA stack in every locale.
// The photographic credit has its own quiet line below the bottom controls.
for (const locale of ['en', 'fr', 'ar'] as const) {
  for (const width of [320, 360, 390, 430]) {
    test(`${locale} mobile hero aligns actions and preserves archive credit at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() =>
        localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
      );
      await page.goto(`/${locale}`);
      await page.evaluate(() => document.fonts.ready);
      const hero = page.locator('[data-home-hero]');
      const actions = hero.locator(
        'a[href*="/programmes"], a[href*="/consultations"]',
      );
      await expect(actions).toHaveCount(2);
      const [first, second] = await Promise.all([
        actions.nth(0).boundingBox(),
        actions.nth(1).boundingBox(),
      ]);
      expect(first).not.toBeNull();
      expect(second).not.toBeNull();
      expect(first!.width).toBeGreaterThanOrEqual(width - 48);
      expect(Math.abs(first!.x - second!.x)).toBeLessThan(1);
      expect(Math.abs(first!.width - second!.width)).toBeLessThan(1);
      expect(second!.y).toBeGreaterThanOrEqual(first!.y + first!.height + 5);
      const slide = hero.locator('[data-home-orbit] [data-slide]');
      const photo = slide.locator('img').first();
      await expect(photo).toBeVisible();
      const credit = slide.locator('[data-hero-photo-credit]');
      await expect(credit).toBeVisible();
      const controls = slide.getByRole('group');
      const [captionBox, controlBox, slideBox] = await Promise.all([
        credit.boundingBox(),
        controls.boundingBox(),
        slide.boundingBox(),
      ]);
      expect(captionBox!.y).toBeGreaterThanOrEqual(slideBox!.y);
      expect(captionBox!.y).toBeGreaterThanOrEqual(
        controlBox!.y + controlBox!.height + 3,
      );
      expect(captionBox!.x).toBeGreaterThanOrEqual(0);
      expect(captionBox!.x + captionBox!.width).toBeLessThanOrEqual(width);

      // The mobile first screen is one full-bleed photographic composition,
      // not a standalone copy panel followed by a separate image.
      const [heroBox, imageBox, titleBox] = await Promise.all([
        hero.boundingBox(),
        photo.boundingBox(),
        hero.getByRole('heading', { level: 1 }).boundingBox(),
      ]);
      expect(Math.abs(slideBox!.y - heroBox!.y)).toBeLessThanOrEqual(1);
      expect(slideBox!.height).toBeGreaterThanOrEqual(heroBox!.height - 1);
      expect(imageBox!.y).toBeLessThanOrEqual(heroBox!.y + 1);
      expect(imageBox!.y + imageBox!.height).toBeGreaterThan(titleBox!.y);
      expect(captionBox!.y).toBeGreaterThanOrEqual(
        titleBox!.y + titleBox!.height + 8,
      );
      expect(captionBox!.y + captionBox!.height).toBeLessThanOrEqual(
        heroBox!.y + heroBox!.height,
      );
      expect(controlBox!.y).toBeGreaterThan(second!.y + second!.height + 8);
      expect(second!.y + second!.height).toBeLessThanOrEqual(844);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (width === 320) {
        const proof = hero.locator('xpath=following-sibling::dl[1]');
        const rows = await proof.locator('div').all();
        expect(rows).toHaveLength(3);
        const boxes = await Promise.all(rows.map((row) => row.boundingBox()));
        expect(boxes[1]!.y).toBeGreaterThan(boxes[0]!.y);
        expect(boxes[2]!.y).toBeGreaterThan(boxes[1]!.y);
        await expect(proof.locator('dd').first()).toHaveCSS(
          'overflow-wrap',
          'normal',
        );
      }
    });
  }
}

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} mobile cover switches scenes without moving the hero or actions`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript(() =>
      localStorage.setItem('luminol:analytics-choice:v1', 'declined'),
    );
    await page.goto(`/${locale}`);
    await expect(page.locator('html')).toHaveAttribute(
      'data-motion-ready',
      'true',
      { timeout: 20_000 },
    );
    const hero = page.locator('[data-home-hero]');
    const action = hero.locator('a[href*="/consultations"]');
    const controls = hero.locator('[data-slide] [role="group"] button');
    const slide = hero.locator('[data-slide]');
    const pause = hero.locator('[data-motion-control]');
    await expect(pause).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
    await expect(slide.locator('img')).toHaveCSS(
      'animation-name',
      /mobile-cover-dissolve/,
    );
    await expect(hero.locator('[data-hero-jewels]')).toHaveCSS(
      'animation-name',
      'none',
    );
    await pause.click();
    await expect(page.locator('html')).toHaveAttribute(
      'data-motion',
      'reduced',
    );
    const initial = await action.boundingBox();
    expect(initial).not.toBeNull();
    for (const index of [1, 2, 0]) {
      const control = controls.nth(index);
      await expect(control).toBeVisible();
      const box = await control.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
      await control.click();
      await expect(slide).toHaveAttribute('data-slide', String(index));
      await expect(control).toHaveAttribute('aria-pressed', 'true');
      await expect(slide.locator('img')).toHaveCSS('animation-name', 'none');
      expect(
        await slide.locator('img').evaluate((image, mirrored) => {
          const style = getComputedStyle(image);
          const transform = style.transform;
          // Arabic mirrors the photograph only. No rotating, growing
          // parallax zoom or translation is allowed here.
          const matrix =
            transform === 'none'
              ? new DOMMatrixReadOnly()
              : new DOMMatrixReadOnly(transform);
          return (
            matrix.a === (mirrored ? -1 : 1) &&
            matrix.d === 1 &&
            matrix.b === 0 &&
            matrix.c === 0 &&
            matrix.e === 0 &&
            matrix.f === 0 &&
            (style.scale === 'none' ||
              style.scale
                .split(/\s+/)
                .every(
                  (value) => Number(value) >= 1 && Number(value) <= 1.05,
                )) &&
            (style.translate === 'none' ||
              style.translate
                .split(/\s+/)
                .every((value) => Number.parseFloat(value) === 0))
          );
        }, locale === 'ar'),
      ).toBe(true);
      const after = await action.boundingBox();
      expect(Math.abs(after!.y - initial!.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(after!.height - initial!.height)).toBeLessThanOrEqual(1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(390);
    }
  });
}
