import { expect, test } from '@playwright/test';

const routes = [
  ['/ar', 'home', 390],
  ['/fr/about/founder', 'founder', 1440],
  ['/en/schools/psychology', 'psychology', 390],
  ['/ar/schools/languages', 'languages', 1440],
  ['/fr/schools/training', 'training', 390],
  ['/en/programmes', 'training', 1440],
  ['/ar/psy-library', 'library', 390],
  ['/fr/psy-library/visual-resources', 'library', 1440],
  ['/en/journal', 'library', 390],
  ['/ar/events', 'events', 1440],
  ['/fr/contact', 'contact', 390],
  ['/en/privacy', 'contact', 1440],
  ['/ar/consultations', 'psychology', 390],
  ['/en/about', 'home', 1920],
  ['/fr/approach', 'home', 1920],
  ['/en/events', 'events', 1920],
  ['/ar/psy-library', 'library', 1920],
  ['/en/search', 'library', 1920],
  ['/fr/journal', 'library', 1920],
  ['/en/consultations', 'psychology', 1920],
  ['/fr/schools/psychology', 'psychology', 1920],
  ['/en/schools/languages', 'languages', 1920],
  ['/ar/schools/training', 'training', 1920],
  ['/en/contact', 'contact', 1920],
  ['/ar/approach', 'home', 320],
  ['/ar/search', 'library', 320],
] as const;

for (const [route, art, width] of routes) {
  test(`${route} at ${width}px preserves the original approved decorative background`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(route);
    const main = page.getByRole('main');
    await expect(main).toBeVisible();
    const background = await main.evaluate((element) => {
      const styles = getComputedStyle(element);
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
        headerBottom: document.querySelector('header')?.getBoundingClientRect()
          .bottom,
        footerTop: document.querySelector('footer')?.getBoundingClientRect()
          .top,
        sizes: styles.backgroundSize.split(',').map((size) => size.trim()),
        repeats: styles.backgroundRepeat
          .split(',')
          .map((repeat) => repeat.trim()),
      };
    });
    expect(background.image).toContain(
      `/media/page-backgrounds/continuous/${art}.svg`,
    );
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
    expect(
      Math.abs(background.rect.top - background.headerBottom!),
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

for (const route of ['/en/search', '/fr/approach', '/ar/contact'] as const) {
  test(`${route} protects exposed headings and keeps the art beneath the header`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(route);
    const heading = page.getByRole('main').getByRole('heading', { level: 1 });
    await expect(heading).toBeVisible();
    const result = await heading.evaluate((el) => {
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
    expect(result.shadow).not.toBe('none');
    expect(result.halo).not.toContain('radial-gradient');
    expect(result.veil).toBe('30%');
    expect(parseFloat(result.position.split(',')[1]!)).toBeLessThan(0);
  });
}
