import { expect, test } from '@playwright/test';

const courses = [
  'cbt-techniques-course',
  'eft-training-course',
  'marriage-counseling-course',
  'family-counselor-course',
  'schema-therapy-course',
  'learning-difficulties-course',
  'child-psychology-diagnosis-intervention',
  'acceptance-commitment-therapy-act',
  'effective-parenting-program',
  'learning-difficulties-parents-teachers',
  'self-hypnosis',
  'short-term-therapies',
];
for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} programme collection is individually themed and responsive`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const themes = new Set<string>();
    const backgrounds = new Set<string>();
    const emblems = new Set<string>();
    const galleryImages = new Set<string>();
    const galleryLayouts = new Set<string>();
    for (const [index, slug] of courses.entries()) {
      await page.setViewportSize({
        width: [320, 768, 1920][index % 3]!,
        height: 850,
      });
      expect((await page.goto(`/${locale}/programmes/${slug}`))?.ok()).toBe(
        true,
      );
      const main = page.locator('main[data-programme-theme]');
      const art = main.locator('[data-programme-thematic-art]');
      await expect(art).toBeVisible();
      await expect(art.locator('[data-academy-logo]')).toBeVisible();
      await expect(art).toHaveAttribute('data-media-source', /AI-generated/);
      await expect(art.locator('figcaption')).toHaveText(/^Luminol\s*Academy$/);
      await expect(art).toHaveAttribute('data-media-license', /.+/);
      await expect(art).toHaveAttribute('data-media-crop', /.+/);
      await expect(main).not.toContainText(
        /Thematic illustration|Illustrative image|Educational illustration|AI-generated artwork|AI-assisted scene|Illustration thématique|Illustration pédagogique|Création visuelle par IA|Scène créée avec IA|صورة توضيحية للموضوع|صورة تعليمية توضيحية|عمل بصري مولّد بالذكاء الاصطناعي|مشهد أُنشئ بمساعدة الذكاء الاصطناعي/i,
      );

      await expect
        .poll(() =>
          art
            .locator('img')
            .first()
            .evaluate(
              (el: HTMLImageElement) => el.complete && el.naturalWidth > 0,
            ),
        )
        .toBe(true);
      const theme = await main.getAttribute('data-programme-theme');
      expect(theme).toBeTruthy();
      themes.add(theme!);
      const background = await main.evaluate(
        (el) => getComputedStyle(el).backgroundImage,
      );
      const image = background.match(/url\("?([^"\)]+)"?\)/)?.[1];
      expect(image).toMatch(
        /\/media\/page-backgrounds\/programmes\/[a-z-]+\.svg$/,
      );
      expect((await page.request.get(image!)).ok()).toBe(true);
      backgrounds.add(image!);
      expect(
        await main.evaluate((el) => getComputedStyle(el).backgroundRepeat),
      ).toBe('no-repeat, no-repeat, repeat-y');
      for (const width of [320, 768, 1920]) {
        await page.setViewportSize({ width, height: 850 });
        const dimensions = await page
          .locator('html')
          .evaluate((el) => [el.scrollWidth, el.clientWidth]);
        expect(dimensions[0]).toBeLessThanOrEqual(dimensions[1]! + 1);
      }
      const chapters = main.locator('[data-programme-chapters]');
      await expect(chapters).toBeVisible();
      const emblem = chapters.locator('[data-programme-emblem]');
      await expect(emblem).toHaveAttribute('aria-hidden', 'true');
      emblems.add((await emblem.getAttribute('data-programme-emblem'))!);
      const links = chapters.getByRole('link');
      await expect(links).toHaveCount(3);
      for (const link of await links.all()) {
        const target = await link.getAttribute('href');
        expect(target).toMatch(/^#programme-/);
        await expect(main.locator(target!)).toHaveCount(1);
      }
      const gallery = main.locator('[data-programme-practice-gallery]');
      await expect(gallery).toBeVisible();
      const note = main.locator('[data-programme-media-note]');
      await expect(note).toHaveCount(1);
      await expect(note).toHaveCSS('position', 'absolute');
      await expect(note).toHaveCSS('clip-path', 'inset(50%)');
      await expect(note).toContainText(
        {
          en: 'Example learning scenes',
          fr: 'Exemples de situations d’apprentissage',
          ar: 'أمثلة على مواقف التعلّم',
        }[locale],
      );
      const photos = main.locator('figure[data-programme-photo-slot]');
      await expect(photos).toHaveCount(3);
      const syllabus = main.locator('[data-reviewed-syllabus]');
      await expect(syllabus).toHaveAttribute(
        'data-programme-photo-layout',
        /feature|triptych|spread/,
      );
      galleryLayouts.add(
        (await syllabus.getAttribute('data-programme-photo-layout'))!,
      );
      const chaptersWithPhotos = syllabus.locator('[data-editorial-chapter]');
      await expect(chaptersWithPhotos).toHaveCount(3);
      for (const [index, chapter] of (
        await chaptersWithPhotos.all()
      ).entries()) {
        await expect(
          chapter.locator('figure[data-programme-photo-slot]'),
        ).toHaveCount(1);
        await expect(
          chapter.locator('figure[data-programme-photo-slot]'),
        ).toHaveAttribute(
          'data-programme-photo-slot',
          ['lead', 'detail', 'practice'][index]!,
        );
        await expect(
          chapter.getByRole('heading', { level: 2 }).first(),
        ).toBeVisible();
      }
      const photoSources = await photos.locator('> img').evaluateAll((images) =>
        images.map((image) => {
          const src = image.getAttribute('src') ?? '';
          return decodeURIComponent(src);
        }),
      );
      expect(new Set(photoSources).size).toBe(3);
      photoSources.forEach((source) => galleryImages.add(source));
      for (const [index, photo] of (await photos.all()).entries()) {
        await expect(photo).toHaveAttribute('data-photo-origin', 'ai-assisted');
        await expect(photo).toHaveAttribute(
          'data-media-source',
          /owner-approved/,
        );
        await expect(photo).toHaveAttribute('data-media-crop', /original-3:2/);
        await expect(photo.locator('> img')).toHaveAttribute('alt', /.+/);
        expect(photoSources[index]).toMatch(
          /\/media\/programmes\/editorial\/[a-z-]+-0[1-3]\.webp/,
        );
      }
      if (slug === 'acceptance-commitment-therapy-act') {
        const actHero = main.locator('[data-act-cover] figure > img');
        const actModel = main.locator('[data-act-model-photo] > img');
        await expect(actHero).toHaveCount(1);
        await expect(actHero).toHaveAttribute(
          'src',
          /thematic(?:%2F|\/)act\.webp/,
        );
        await expect(actModel).toHaveCount(1);
        await expect(actModel).toHaveAttribute('src', /act-flexibility\.webp/);
        await expect(
          main.locator(
            '[data-curated-media] img[src*="act-course-books.webp"]',
          ),
        ).toHaveCount(1);
      }
    }
    expect(themes.size).toBe(courses.length);
    expect(backgrounds.size).toBe(courses.length);
    expect(emblems.size).toBe(courses.length);
    expect(galleryImages.size).toBe(36);
    expect(galleryLayouts.size).toBe(3);
  });
}

test('strong-colour programme keeps exposed text legible, artwork and extensible gallery at mobile and desktop sizes', async ({
  page,
}) => {
  for (const locale of ['en', 'fr', 'ar'] as const) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const slug of [
      'self-hypnosis',
      'schema-therapy-course',
      'family-counselor-course',
    ]) {
      await page.goto(`/${locale}/programmes/${slug}`);
      const main = page.locator('main[data-programme-theme]');
      const heading = main.getByRole('heading', { level: 1 });
      await expect(heading).toBeVisible();
      await expect(heading).not.toHaveCSS('text-shadow', 'none');
      await expect(
        main.locator('[data-programme-practice-gallery]'),
      ).toBeVisible();
      await expect(
        main.locator('figure[data-programme-photo-slot] > img'),
      ).toHaveCount(3);
      await expect(main.locator('[data-programme-media-note]')).toHaveCSS(
        'clip-path',
        'inset(50%)',
      );
      for (const width of [320, 390, 1024, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        const metrics = await page.locator('html').evaluate((el) => ({
          width: el.clientWidth,
          scroll: el.scrollWidth,
        }));
        expect(metrics.scroll).toBeLessThanOrEqual(metrics.width + 1);
      }
      await expect(main.getByRole('heading', { level: 1 })).not.toHaveCSS(
        'text-shadow',
        'none',
      );
    }
  }
});

test('programme editorial photographs reveal once, respect reduced motion and Calm Mode', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en/programmes/self-hypnosis');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  const main = page.locator('main[data-programme-theme]');
  const hero = main.locator('[data-programme-thematic-art] > img');
  await expect(hero).toHaveCSS('animation-duration', '1.85s');
  const photo = main.locator('[data-programme-photo-slot]').first();
  await photo.scrollIntoViewIfNeeded();
  await expect(photo).toHaveAttribute('data-photo-revealed', '');
  const visual = photo.locator('> img');
  // The hero retains its original cinematic timing; editorial photos now
  // receive one of four explicit entrance families rather than one duration.
  const entrance = await photo.getAttribute('data-photo-entrance');
  const timings = {
    aperture: '0.95s',
    lift: '0.85s',
    depth: '1s',
    glide: '0.85s',
  } as const;
  expect(Object.keys(timings)).toContain(entrance);
  await expect(visual).toHaveCSS(
    'animation-duration',
    timings[entrance as keyof typeof timings],
  );
  await expect(visual).not.toHaveCSS('animation-name', 'none');
  await expect(visual).toHaveCSS('opacity', '1');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(hero).toHaveCSS('animation-name', 'none');
  await expect(visual).toHaveCSS('animation-name', 'none');
  await expect(visual).toHaveCSS('opacity', '1');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    localStorage.setItem('luminol-calm-mode', '1');
    window.dispatchEvent(new Event('luminol:calm-mode'));
  });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await expect(hero).toHaveCSS('animation-name', 'none');
  await expect(visual).toHaveCSS('animation-name', 'none');
  await expect(photo.first()).toBeVisible();
});

test('chapter links stay usable by keyboard on the Arabic mobile course', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/ar/programmes/self-hypnosis');
  await expect(page.locator('html')).toHaveAttribute(
    'data-motion-ready',
    'true',
  );
  const notice = page.locator('#luminol-cookie-preferences');
  if (await notice.isVisible()) {
    await notice.getByRole('button', { name: /حسنًا|الضروري فقط/ }).click();
  }
  const link = page
    .locator('[data-programme-chapters]')
    .getByRole('link')
    .nth(1);
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#programme-context-title$/);
  await expect(page.locator('#programme-context-title')).toBeInViewport();
  expect(
    await link.evaluate((el) => el.getBoundingClientRect().height),
  ).toBeGreaterThanOrEqual(44);
  await expect(
    page
      .locator('[data-programme-practice-gallery] [data-programme-emblem] path')
      .last(),
  ).toHaveCSS('animation-name', 'none');
});

test('catalogue request information and view programme share dimensions and fit on mobile', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const locale of ['en', 'fr', 'ar'] as const) {
    await page.goto(`/${locale}/programmes`);
    const card = page.locator('[data-programme-outline-card]').first();
    const view = card.locator('a[data-editorial-primary]').first();
    const request = card.locator('[data-programme-enquiry-action]');
    await expect(view).toBeVisible();
    await expect(request).toBeVisible();
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const first = await view.boundingBox();
      const second = await request.boundingBox();
      expect(first).not.toBeNull();
      expect(second).not.toBeNull();
      expect(first!.height).toBeGreaterThanOrEqual(44);
      expect(second!.height).toBeGreaterThanOrEqual(44);
      expect(Math.abs(first!.width - second!.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(first!.height - second!.height)).toBeLessThanOrEqual(1);
      const rect = await card.boundingBox();
      expect(first!.x).toBeGreaterThanOrEqual(rect!.x - 1);
      expect(second!.x + second!.width).toBeLessThanOrEqual(
        rect!.x + rect!.width + 1,
      );
    }
    await expect(request).toHaveAttribute('aria-haspopup', 'dialog');
  }
});

test('approved supplemental photos fill existing course gaps; brief layouts use full-width information rows', async ({
  page,
}) => {
  // Traverses 36 localized routes at four widths; allow cold CI navigation time.
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const withPhotos = new Set(
    courses.filter(
      (slug) => !['self-hypnosis', 'short-term-therapies'].includes(slug),
    ),
  );
  for (const locale of ['en', 'fr', 'ar'] as const) {
    for (const slug of courses) {
      await page.setViewportSize({ width: 1366, height: 900 });
      await page.goto(`/${locale}/programmes/${slug}`);
      const main = page.locator('main[data-programme-theme]');
      const photo = main.locator('[data-programme-supplemental-photo]');
      const audiencePhoto = main.locator(
        '[data-supplemental-placement="act-audience"]',
      );
      const audienceCount = await audiencePhoto.count();
      await expect(photo).toHaveCount(
        withPhotos.has(slug) ? 1 + audienceCount : 0,
      );
      if (slug !== 'acceptance-commitment-therapy-act')
        expect(audienceCount).toBe(0);
      if (withPhotos.has(slug)) {
        await expect(photo.first().locator('img')).toHaveAttribute('alt', /.+/);
        await expect(photo.first()).toHaveAttribute('data-media-source', /.+/);
        await expect(photo.first()).toBeVisible();
      } else {
        const detail = main.locator(
          '[data-editorial-detail-visual] figure[data-programme-photo-slot="detail"]',
        );
        expect((await detail.boundingBox())!.width).toBeGreaterThan(450);
      }
      for (const width of [390, 768, 1366, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        expect(
          await page
            .locator('html')
            .evaluate((e) => e.scrollWidth - e.clientWidth),
        ).toBeLessThanOrEqual(1);
      }
    }
  }
});

test('brief information panels and compact closing gallery are aligned on desktop', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const locale of ['en', 'fr', 'ar'] as const) {
    await page.setViewportSize({ width: 1790, height: 900 });
    for (const slug of ['self-hypnosis', 'short-term-therapies']) {
      await page.goto(`/${locale}/programmes/${slug}`);
      const row = page.locator('[data-editorial-chapter="syllabus"]');
      const study = row.locator('[data-programme-detail-region="syllabus"]');
      const image = row.locator('[data-programme-photo-slot="detail"]');
      const data = await study.boundingBox();
      const photo = await image.boundingBox();
      expect(data!.width).toBeLessThan(1100);
      expect(photo!.width).toBeGreaterThan(500);
      expect(Math.abs(data!.y - photo!.y)).toBeLessThan(160);
      const tiles = row.locator(
        '[data-programme-detail-region="facts"] dl > div',
      );
      const first = await tiles.nth(0).boundingBox(),
        second = await tiles.nth(1).boundingBox(),
        third = await tiles.nth(2).boundingBox(),
        fourth = await tiles.nth(3).boundingBox();
      expect(Math.round(first!.y)).toBe(Math.round(second!.y));
      expect(Math.round(third!.y)).toBe(Math.round(fourth!.y));
    }
    for (const slug of [
      'family-counselor-course',
      'child-psychology-diagnosis-intervention',
      'effective-parenting-program',
      'learning-difficulties-parents-teachers',
    ]) {
      await page.goto(`/${locale}/programmes/${slug}`);
      const closing = page.locator('[data-programme-finish]');
      await expect(closing).toHaveCount(1);
      const dimensions = await closing
        .locator('figure')
        .evaluateAll((elements) =>
          elements.map((e) => ({
            h: e.getBoundingClientRect().height,
            y: e.getBoundingClientRect().top,
          })),
        );
      for (const size of dimensions) expect(size.h).toBeLessThan(390);
      if (slug === 'effective-parenting-program') {
        expect(dimensions).toHaveLength(2);
        expect(Math.abs(dimensions[0]!.h - dimensions[1]!.h)).toBeLessThan(2);
        expect(Math.abs(dimensions[0]!.y - dimensions[1]!.y)).toBeLessThan(2);
      }
    }
  }
});
