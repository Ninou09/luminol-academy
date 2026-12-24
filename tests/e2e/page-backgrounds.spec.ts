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
] as const;

for (const [route, art, width] of routes) {
  test(`${route} uses proportional, seam-free decorative artwork`, async ({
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
        sizes: styles.backgroundSize.split(',').map((size) => size.trim()),
        repeats: styles.backgroundRepeat
          .split(',')
          .map((repeat) => repeat.trim()),
        color: styles.backgroundColor,
      };
    });
    expect(background.image).toContain(`/media/page-backgrounds/${art}.webp`);
    expect(background.repeats.every((repeat) => repeat === 'no-repeat')).toBe(
      true,
    );
    expect(background.sizes[0]).toBe(background.sizes[1]);
    expect(background.sizes[1]).toBe(background.sizes[2]);
    const size = background.sizes[2]!.split(' ').map(parseFloat);
    expect(size[0]).toBeLessThanOrEqual(941);
    expect(size[1]! / size[0]!).toBeCloseTo(1672 / 941, 2);
    await expect(page.locator('html')).toHaveAttribute(
      'dir',
      route.startsWith('/ar') ? 'rtl' : 'ltr',
    );
    if (art === 'founder') {
      expect(background.color).toBe('rgb(32, 20, 44)');
    }
    await page.emulateMedia({ media: 'print' });
    await expect(main).toHaveCSS('background-image', 'none');
  });
}
