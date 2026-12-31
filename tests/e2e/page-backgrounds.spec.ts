import { expect, test } from '@playwright/test';

const routes = [
  ['/ar', 'home', 390],
  ['/fr/about/founder', 'founder', 1440],
  ['/en/schools/psychology', 'psychology', 390],
  ['/ar/schools/languages', 'languages', 1440],
  ['/fr/schools/training', 'training', 390],
  ['/en/programmes', 'programmes', 1440],
  ['/ar/psy-library', 'library', 390],
  ['/fr/psy-library/visual-resources', 'library', 1440],
  ['/en/journal', 'journal', 390],
  ['/ar/events', 'events', 1440],
  ['/fr/contact', 'contact', 390],
  ['/en/privacy', 'privacy', 1440],
  ['/ar/consultations', 'psychology', 390],
  ['/en/about', 'about', 1920],
  ['/fr/approach', 'our-approach', 1920],
  ['/en/events', 'events', 1920],
  ['/ar/psy-library', 'library', 1920],
  ['/en/search', 'search', 1920],
  ['/fr/journal', 'journal', 1920],
  ['/en/consultations', 'psychology', 1920],
  ['/fr/schools/psychology', 'psychology', 1920],
  ['/en/schools/languages', 'languages', 1920],
  ['/ar/schools/training', 'training', 1920],
  ['/en/contact', 'contact', 1920],
  ['/ar/approach', 'our-approach', 320],
  ['/ar/search', 'search', 320],
  ['/en/schools', 'schools', 1440],
  ['/fr/schools', 'schools', 390],
  ['/ar/programmes', 'programmes', 320],
] as const;

for (const [route, art, width] of routes) {
  test(`${route} at ${width}px preserves the approved decorative background`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(route);
    const main = page.getByRole('main');
    await expect(main).toBeVisible();
    await expect(main).toHaveCSS(
      'background-image',
      new RegExp(`/media/page-backgrounds/continuous/${art}\\.svg`),
    );
    const readBackground = () =>
      main.evaluate((element) => {
        const styles = getComputedStyle(element);
        const location = document
          .querySelector('[data-site-location]')
          ?.getBoundingClientRect();
        return {
          image: styles.backgroundImage,
          position: styles.backgroundPositionY,
          display: styles.display,
          rect: {
            left: element.getBoundingClientRect().left,
            right: element.getBoundingClientRect().right,
            top: element.getBoundingClientRect().top,
            bottom: element.getBoundingClientRect().bottom,
          },
          viewport: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
          headerBottom: document
            .querySelector('header')
            ?.getBoundingClientRect().bottom,
          locationTop: location?.top,
          locationBottom: location?.bottom,
          footerTop: document.querySelector('footer')?.getBoundingClientRect()
            .top,
          sizes: styles.backgroundSize.split(',').map((size) => size.trim()),
          repeats: styles.backgroundRepeat
            .split(',')
            .map((repeat) => repeat.trim()),
        };
      });
    await expect
      .poll(async () => (await readBackground()).image)
      .toContain(`/media/page-backgrounds/continuous/${art}.svg`);
    const background = await readBackground();
    expect(background.repeats).toEqual(['no-repeat', 'repeat-y']);
    expect(background.sizes).toHaveLength(2);
    const [tileWidth, tileHeight] =
      background.sizes[1]!.split(' ').map(parseFloat);
    expect(parseFloat(background.position.split(',')[1]!)).toBeLessThan(0);
    expect(tileHeight! / tileWidth!).toBeCloseTo(3344 / 941, 3);
    expect(tileWidth).toBeGreaterThanOrEqual(background.viewport);
    expect(background.display).toBe('flow-root');
    expect(Math.abs(background.rect.left)).toBeLessThanOrEqual(1);
    expect(
      Math.abs(background.rect.right - background.viewport),
    ).toBeLessThanOrEqual(1);
    if (route === '/ar') {
      expect(background.locationTop).toBeUndefined();
    } else {
      expect(background.locationTop).toBeDefined();
      expect(background.locationBottom).toBeDefined();
      expect(
        Math.abs(background.locationTop! - background.headerBottom!),
      ).toBeLessThanOrEqual(1);
    }
    expect(
      Math.abs(
        background.rect.top -
          (background.locationBottom ?? background.headerBottom!),
      ),
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(background.rect.bottom - background.footerTop!),
    ).toBeLessThanOrEqual(1);
    expect(background.scrollWidth - background.viewport).toBeLessThanOrEqual(1);
    await expect(page.locator('html')).toHaveAttribute(
      'dir',
      route.startsWith('/ar') ? 'rtl' : 'ltr',
    );
    await page.emulateMedia({ media: 'print' });
    await expect(main).toHaveCSS('background-image', 'none');
  });
}

for (const [route, width] of [
  ['/en/approach', 1440],
  ['/fr/about', 390],
  ['/ar/journal', 320],
  ['/en/privacy', 1920],
  ['/fr/search', 1440],
  ['/ar/programmes', 390],
  ['/en/schools', 1440],
] as const) {
  test(`${route} softens bright artwork behind exposed text at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(route);
    const main = page.getByRole('main');
    const heading = main.getByRole('heading', { level: 1 });
    await expect(heading).toBeVisible();
    await expect(heading).not.toHaveCSS('text-shadow', 'none');
    // The wider, lower-opacity 4px + 10px pair preserves contrast without
    // the previous concentrated dark halo around the glyphs.
    const softShadow = /\/ 0\.7\) 0px 1px 4px, .*\/ 0\.35\) 0px 2px 10px/;
    await expect(heading).toHaveCSS('text-shadow', softShadow);
    await expect(main).toHaveCSS('--academy-art-veil', '30%');
    const intro = heading.locator('xpath=following-sibling::p[1]');
    if (await intro.count()) {
      await expect(intro).toHaveCSS('text-shadow', softShadow);
    }
    await page.emulateMedia({ media: 'print' });
    await expect(main).toHaveCSS('background-image', 'none');
    await expect(heading).toHaveCSS('text-shadow', 'none');
  });
}

for (const route of ['/en/search', '/fr/approach', '/ar/contact'] as const) {
  test(`${route} protects exposed headings and keeps the art beneath the header`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(route);
    const heading = page.getByRole('main').getByRole('heading', { level: 1 });
    await expect(heading).toBeVisible();
    const readResult = () =>
      heading.evaluate((el) => {
        const style = getComputedStyle(el);
        const halo = getComputedStyle(el, '::after');
        const main = getComputedStyle(el.closest('main')!);
        return {
          shadow: style.textShadow,
          halo: halo.backgroundImage,
          position: main.backgroundPositionY,
          veil: main.getPropertyValue('--academy-art-veil').trim(),
        };
      });
    await expect.poll(async () => (await readResult()).veil).toBe('30%');
    const result = await readResult();
    expect(result.shadow).not.toBe('none');
    expect(result.halo).not.toContain('radial-gradient');
    expect(result.veil).toBe('30%');
    expect(parseFloat(result.position.split(',')[1]!)).toBeLessThan(0);
  });
}

for (const [locale, width] of [
  ['en', 1920],
  ['en', 1024],
  ['fr', 768],
  ['fr', 390],
  ['ar', 1440],
  ['ar', 320],
] as const) {
  test(`${locale} consultation hero contrast and editorial events introduction at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/consultations`);
    const consultationTitle = page.locator('#consultation-title');
    await expect(consultationTitle).toBeVisible();
    const readContrast = () =>
      consultationTitle.evaluate((heading) => {
        const section = heading.closest('section')!;
        const copy = heading.parentElement!;
        return {
          gradient: getComputedStyle(copy, '::before').backgroundImage,
          position: getComputedStyle(copy, '::before').position,
          inlineInset: parseFloat(
            getComputedStyle(copy, '::before').insetInlineStart,
          ),
          otherSection: getComputedStyle(
            section.nextElementSibling!,
            '::before',
          ).backgroundImage,
          overflow:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        };
      });
    await expect
      .poll(async () => (await readContrast()).gradient)
      .toContain('radial-gradient');
    const contrast = await readContrast();
    expect(contrast.gradient).toContain('100%');
    expect(contrast.inlineInset).toBeLessThan(0);
    expect(contrast.position).toBe('absolute');
    expect(contrast.otherSection).not.toEqual(contrast.gradient);
    expect(contrast.overflow).toBeLessThanOrEqual(1);
    await page.goto(`/${locale}/events`);
    const title = page.locator('#events-page-title');
    await expect(title).toBeVisible();
    const hero = page.getByRole('region', { name: await title.innerText() });
    await expect(hero).toHaveCSS('background-image', 'none');
    await expect(hero).toHaveCSS('border-top-width', '0px');
    await expect(hero.getByRole('img')).toBeVisible();
    expect(
      await title
        .locator('span')
        .last()
        .evaluate((el) => getComputedStyle(el).color),
    ).not.toEqual(
      await title
        .locator('span')
        .first()
        .evaluate((el) => getComputedStyle(el).color),
    );
    await expect(hero.locator('a[href="#events-recent"]')).toBeVisible();
    const footer = page.locator('footer');
    for (const [network, href] of [
      ['Instagram', 'https://www.instagram.com/luminol_academy_psy/'],
      ['Facebook', 'https://www.facebook.com/luminol.academy'],
    ] as const) {
      const social = footer.getByRole('link', { name: network, exact: true });
      await expect(social).toHaveAttribute('href', href);
      expect(
        await social
          .locator('svg')
          .evaluate((element) => element.getBoundingClientRect().width),
      ).toBeGreaterThanOrEqual(26);
      await expect(social.locator('svg path')).toHaveAttribute(
        'fill',
        'currentColor',
      );
      expect(
        await social.evaluate(
          (element) => element.getBoundingClientRect().width,
        ),
      ).toBeGreaterThanOrEqual(44);
    }
    await expect(
      footer.getByRole('link', { name: 'Facebook', exact: true }),
    ).toHaveCSS('background-color', 'rgb(8, 102, 255)');
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1);
  });
}

for (const [locale, width, reducedMotion] of [
  ['en', 1440, 'no-preference'],
  ['ar', 390, 'no-preference'],
  ['fr', 320, 'reduce'],
] as const) {
  test(`${locale} event photo entrance respects motion preferences at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion });
    await page.goto(`/${locale}/events`);
    const frame = page.locator('[data-events-photo-arrival]');
    await expect(frame).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute(
      'data-motion',
      reducedMotion === 'reduce' ? 'reduced' : 'full',
    );
    const motion = await frame.evaluate(
      (el) => getComputedStyle(el).animationName,
    );
    if (reducedMotion === 'reduce') {
      expect(motion).toBe('none');
    } else {
      expect(motion).toContain('event-cover-arrival');
      await expect(frame).toHaveCSS('animation-duration', '2.7s');
      const presentation = await frame.evaluate((el) => {
        const animation = el
          .getAnimations()
          .find(
            (item) =>
              item instanceof CSSAnimation &&
              item.animationName.includes('event-cover-arrival'),
          );
        if (!animation) return null;
        animation.pause();
        animation.currentTime = 850;
        const intermediate = getComputedStyle(el).transform;
        animation.currentTime = 2700;
        const final = getComputedStyle(el).transform;
        animation.play();
        return { intermediate, final };
      });
      expect(presentation?.intermediate).not.toBe('none');
      expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(
        presentation?.final,
      );
      expect(presentation?.intermediate).not.toEqual(presentation?.final);
      await expect(frame).toHaveCSS('opacity', '1');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(page.locator('html')).toHaveAttribute(
        'data-motion',
        'reduced',
      );
      await expect(frame).toHaveCSS('animation-name', 'none');
    }
    await expect(frame.getByRole('img')).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1);
  });
}
