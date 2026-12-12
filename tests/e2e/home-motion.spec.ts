import { expect, test } from '@playwright/test';

test('premium home shell exposes core navigation and brand surfaces', async ({
  page,
}) => {
  await page.goto('/en');

  await expect(page.getByRole('banner')).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: /primary navigation/i }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Psychology, languages and professional training in Blida',
  );
  await expect(page.locator('[data-documentary-home]')).toHaveCount(1);
  await expect(page.getByRole('contentinfo')).toBeVisible();
});

test('motion controller honors reduced motion without hiding content', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');

  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await expect(page.locator('html')).toHaveAttribute(
    'data-motion-ready',
    'true',
  );
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('#top img')).toBeVisible();
  await expect(page.locator('#top canvas')).toHaveCount(0);
  await expect(page.locator('[data-school-trace]')).toHaveCSS(
    'stroke-dashoffset',
    '0px',
  );
  await expect(page.locator('[data-school-trace-spark]')).toHaveCSS(
    'opacity',
    '0',
  );
  await expect(page.locator('#top')).not.toHaveAttribute(
    'style',
    /--photo-progress/,
  );
});

test('scroll effects are bound after client navigation to home', async ({
  page,
}) => {
  await page.goto('/en/about');
  await page
    .getByRole('banner')
    .getByRole('link', { name: /^luminol\s+academy$/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/en\/?$/);
  await expect(page.locator('[data-home-chapter]')).toHaveAttribute(
    'style',
    /--river-progress/,
  );
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const schools = page.locator('#schools');
  await expect
    .poll(() =>
      schools.evaluate((el) =>
        Number.parseFloat(el.style.getPropertyValue('--threshold-offset')),
      ),
    )
    .toBeGreaterThan(0);
  await schools.evaluate((el) =>
    window.scrollBy({
      top: el.getBoundingClientRect().top - window.innerHeight * 0.72,
      behavior: 'instant',
    }),
  );
  await expect(schools.locator('[data-school-trace-spark]')).toHaveCSS(
    'opacity',
    '1',
  );
  await schools.evaluate((el) =>
    window.scrollBy({
      top: el.getBoundingClientRect().top - window.innerHeight * 0.25,
      behavior: 'instant',
    }),
  );
  await expect(schools.locator('[data-school-trace]')).toHaveCSS(
    'stroke-dashoffset',
    '0px',
  );
});

test('public headings animate without clipping and reflow at phone widths', async ({
  page,
}) => {
  for (const [route, sectionId] of [
    ['/en/about', 'about-origin-title'],
    ['/fr/programmes', 'programme-results-title'],
    ['/ar/contact', 'contact-direct-title'],
  ] as const) {
    await page.setViewportSize({ width: 1440, height: 850 });
    await page.goto(route);
    const title = page.getByRole('heading', { level: 1 });
    const section = page.locator(`#${sectionId}`);
    await expect(title).toHaveAttribute('data-title-arrived');
    await expect(title).toHaveCSS('animation-name', 'luminol-title-arrival');
    await expect(title.locator('div')).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    await section.scrollIntoViewIfNeeded();
    await expect(section).toHaveAttribute('data-title-arrived');
    await expect(section.locator('div')).toHaveCount(0);
    await expect(section).toBeInViewport();
    expect(
      await title.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
  }
});

test('school cards have native links with a visible keyboard focus', async ({
  page,
}) => {
  await page.goto('/en');
  const links = page.locator('[data-school-card] a');
  await expect(links).toHaveCount(3);
  await links.first().focus();
  await page.keyboard.press('Tab');
  await expect(links.nth(1)).toBeFocused();
  await expect(links.nth(1)).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/en\/schools\/languages$/);
});

test('home photos rise in steps and the archive enters from alternating directions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/en');

  const schools = page.locator('[data-school-card]');
  const gallery = page.locator('[data-gallery-staggered] figure');
  await expect(schools).toHaveCount(3);
  await expect(gallery).toHaveCount(4);
  await expect(schools.first()).toHaveAttribute('style', /--school-arrival-y/);
  const css = (element: HTMLElement, key: string) =>
    Number.parseFloat(element.style.getPropertyValue(key));

  expect(
    await schools
      .nth(1)
      .evaluate((el) => parseFloat(getComputedStyle(el).marginBlockStart)),
  ).toBeGreaterThan(0);
  expect(
    await schools
      .nth(2)
      .evaluate((el) => parseFloat(getComputedStyle(el).marginBlockStart)),
  ).toBeGreaterThan(
    await schools
      .nth(1)
      .evaluate((el) => parseFloat(getComputedStyle(el).marginBlockStart)),
  );
  expect(
    await gallery.first().evaluate(css, '--gallery-arrival-y'),
  ).toBeLessThan(0);
  expect(
    await gallery.nth(1).evaluate(css, '--gallery-arrival-y'),
  ).toBeGreaterThan(0);

  expect(
    await schools.first().evaluate(css, '--school-arrival-x'),
  ).toBeLessThan(0);
  expect(
    await schools.last().evaluate(css, '--school-arrival-x'),
  ).toBeGreaterThan(0);
  expect(
    await gallery.first().evaluate(css, '--gallery-arrival-x'),
  ).toBeLessThan(0);
  expect(
    await gallery.nth(1).evaluate(css, '--gallery-arrival-x'),
  ).toBeGreaterThan(0);

  await gallery.first().evaluate((el) =>
    window.scrollBy({
      top: el.getBoundingClientRect().top - window.innerHeight * 0.4,
      behavior: 'instant',
    }),
  );
  await expect
    .poll(() => gallery.nth(1).evaluate(css, '--gallery-arrival-y'))
    .toBe(0);
  await expect
    .poll(() => schools.last().evaluate(css, '--school-arrival-y'))
    .toBe(0);
});

test('the static neuron tree uses a frame of the original model', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');

  const tree = page.locator('[data-brain-visual]');
  await tree.scrollIntoViewIfNeeded();
  await expect(tree.locator('[data-tree-poster]')).toBeVisible();
  await expect(tree.locator('[data-tree-poster]')).toHaveAttribute(
    'src',
    /neuron-tree-scene\.webp/,
  );
  await expect(tree.locator('canvas')).toBeHidden();
});

test('the Home founder heading keeps the dark panel text color', async ({
  page,
}) => {
  await page.goto('/en');
  const founder = page.locator('#home-founder');
  const textColor = await founder.evaluate(
    (element) => getComputedStyle(element).color,
  );
  await expect(founder.getByRole('heading', { level: 2 })).toHaveCSS(
    'color',
    textColor,
  );
});

test('the framed home film keeps its original source and the shared settings stay available off Home', async ({
  page,
}) => {
  await page.goto('/en');
  const film = page.locator('#about [data-home-film]');
  await film.scrollIntoViewIfNeeded();
  await expect(film.locator('video')).toHaveCount(1);
  await expect(film.locator('video')).toHaveAttribute(
    'src',
    '/media/cinematic/hero-loop.mp4',
  );
  await expect(
    page.getByRole('button', { name: 'Display settings' }),
  ).toHaveCount(0);
  await page.goto('/en/about');
  await expect(
    page.getByRole('button', { name: 'Display settings' }),
  ).toBeVisible();
});

test('school photographs and card copy lead to their school pages', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  for (const [school, part] of [
    ['psychology', 'img'],
    ['languages', 'h3'],
    ['training', 'p'],
  ] as const) {
    await page.goto('/en');
    await page.locator(`[data-school-card][id="${school}"] ${part}`).click();
    await expect(page).toHaveURL(`/en/schools/${school}`);
  }
});

test('manual calm mode persists before any WebGL scene starts on reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ar/about');
  await page.locator('button[aria-controls="a11y-panel"]').click();
  const calm = page.getByRole('checkbox', {
    name: 'تقليل المؤثرات ثلاثية الأبعاد',
  });
  await calm.check();
  await expect(calm).toBeChecked();
  await expect(
    page.locator('[data-scene="live"], [data-field="live"], video'),
  ).toHaveCount(0);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(original, {
      apply(fn, target, args) {
        if (String(args[0]).includes('webgl'))
          document.documentElement.dataset.triedWebgl = 'true';
        return Reflect.apply(fn, target, args);
      },
    });
  });
  await page.goto('/ar');
  await expect(page.locator('button[aria-controls="a11y-panel"]')).toHaveCount(
    0,
  );
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  for (const id of [
    'home-schools-title',
    'mind-title',
    'home-about-title',
    'home-contact-title',
  ]) {
    await page
      .locator(`section[aria-labelledby="${id}"]`)
      .first()
      .scrollIntoViewIfNeeded();
  }
  await expect(page.locator('html')).not.toHaveAttribute('data-tried-webgl');
  await expect(page.locator('video')).toHaveCount(0);
});

test('data saver keeps school links and posters available', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', {
      value: Object.assign(new EventTarget(), { saveData: true }),
    });
  });
  await page.goto('/fr');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await page.locator('#about').scrollIntoViewIfNeeded();
  await expect(
    page.locator('video, [data-field="live"], [data-scene="live"]'),
  ).toHaveCount(0);
  await expect(page.locator('#about img').first()).toBeVisible();
  await page.locator('[data-school-card] a').last().click();
  await expect(page).toHaveURL(/\/fr\/schools\/training$/);
});

test('without WebGL mobile photography and school links work by touch', async ({
  browser,
  baseURL,
}) => {
  const ctx = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    await ctx.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = new Proxy(
        HTMLCanvasElement.prototype.getContext,
        {
          apply(fn, target, args) {
            return String(args[0]).includes('webgl')
              ? null
              : Reflect.apply(fn, target, args);
          },
        },
      );
    });
    const page = await ctx.newPage();
    await page.goto('/en');
    await expect(page.locator('#top img')).toBeVisible();
    await expect(page.locator('#about img').first()).toBeVisible();
    await page.locator('[data-school-card] a').nth(1).tap();
    await expect(page).toHaveURL(/\/en\/schools\/languages$/);
  } finally {
    await ctx.close();
  }
});

for (const locale of ['en', 'ar']) {
  test(`${locale} reviews scroll both ways and keep the original screenshot visible`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 850 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}`);
    const reviews = page.locator('[data-academy-reviews]');
    const buttons = reviews.getByRole('button');
    await expect(buttons.first()).toBeDisabled();
    await buttons.last().click();
    await expect(buttons.first()).toBeEnabled();
    const rail = reviews.getByRole('region');
    const scrollPosition = () => rail.evaluate((element) => element.scrollLeft);
    await expect
      .poll(async () => Math.abs(await scrollPosition()))
      .toBeGreaterThan(0);
    expect(Math.sign(await scrollPosition())).toBe(locale === 'ar' ? -1 : 1);
    await buttons.first().click();
    await expect(buttons.first()).toBeDisabled();
    const original = rail.getByRole('link', { name: /Anfel Boutelis/ });
    const screenshot = original.getByRole('img');
    await expect(screenshot).toBeVisible();
    await expect(screenshot).toHaveAttribute(
      'data-media-crop',
      'author-and-comment',
    );
    await expect
      .poll(() =>
        screenshot.evaluate((element: HTMLImageElement) => [
          element.naturalWidth,
          element.naturalHeight,
        ]),
      )
      .toEqual([520, 232]);
    await expect(original).toHaveAttribute('href', /review-learning\.webp$/);
  });
}

test('the compact breathing exercise is idle until requested', async ({
  page,
}) => {
  await page.goto('/en');
  const exercise = page.locator('[data-breathing]');
  await expect(exercise).toHaveAttribute('data-breathing', 'idle');
  await exercise.getByRole('button', { name: 'Start breathing' }).click();
  await expect(exercise).not.toHaveAttribute('data-breathing', 'idle');
  await expect(exercise.locator('canvas')).toBeVisible();
  await exercise.getByRole('button', { name: /pause/i }).click();
  await expect(exercise).toHaveAttribute('data-breathing', 'idle');
  await expect(exercise.locator('canvas')).toHaveCount(0);
});
