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
    await expect(section).toBeVisible();
    await expect
      .poll(async () => {
        try {
          await section.scrollIntoViewIfNeeded({ timeout: 2500 });
          return true;
        } catch {
          return false;
        }
      })
      .toBe(true);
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

test('saved calm preference persists before any WebGL scene starts on reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() =>
    localStorage.setItem('luminol-calm-mode', '1'),
  );
  await page.goto('/ar');
  await expect(page.locator('[aria-controls="a11y-panel"]')).toHaveCount(0);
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
  const flower = exercise.locator('[data-breath-flower]');
  await expect(flower).toBeVisible();
  await expect(flower.locator('[data-flower-petal]')).toHaveCount(20);
  await expect(exercise.locator('canvas')).toHaveCount(0);
  await exercise.getByRole('button', { name: /pause/i }).click();
  await expect(exercise).toHaveAttribute('data-breathing', 'idle');
  await expect(flower).toBeVisible();
});

test('breathing petals follow the exercise and remain static in reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en');
  const exercise = page.locator('[data-breathing]');
  const petal = exercise.locator('[data-flower-petal]').first();
  const before = await petal.evaluate((el) => getComputedStyle(el).transform);
  await exercise.getByRole('button', { name: 'Start breathing' }).click();
  await expect
    .poll(() => petal.evaluate((el) => getComputedStyle(el).transform))
    .not.toBe(before);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(petal).toHaveCSS('transform', 'none');
  await expect(exercise.locator('[aria-live]')).toContainText(
    /Breathe in|Hold|Breathe out/,
  );
});

test('full-width hero moves at rest and the four archive photographs align', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en');
  const banner = page.locator('[data-home-orbit]');
  await expect(banner).toHaveCSS('width', '1440px');
  const wave = banner.locator('[data-flowing] svg');
  await expect(wave).toBeVisible();
  const initial = await wave.evaluate((e) => getComputedStyle(e).transform);
  await expect
    .poll(() => wave.evaluate((e) => getComputedStyle(e).transform))
    .not.toBe(initial);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(banner.locator('[data-flowing]')).toHaveCount(0);
  const photos = page.locator('[data-gallery-staggered] figure');
  await expect(photos).toHaveCount(4);
  const boxes = await photos.evaluateAll((elements) =>
    elements.map((e) => e.getBoundingClientRect().toJSON()),
  );
  for (const box of boxes) expect(box.width).toBeCloseTo(box.height, 0);
  expect(boxes[0].y).toBeCloseTo(boxes[2].y, 0);
  expect(boxes[1].y).toBeCloseTo(boxes[3].y, 0);
  expect(boxes[1].y).toBeCloseTo(boxes[0].y, 0);
  await expect(page.locator('[data-tree-poster]')).toHaveAttribute(
    'src',
    /neuron-tree-scene/,
  );
  await expect(page.locator('[data-brain-visual] canvas')).toBeHidden();
});

test('gold ornament motion follows calm mode and the breathing photograph spans the viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en');
  const tree = page.locator('[data-tree-frame]');
  await tree.scrollIntoViewIfNeeded();
  await expect(tree).toBeVisible();
  await expect(page.locator('[data-brain-visual]')).toHaveCSS(
    'box-shadow',
    'none',
  );
  const exercise = page.locator('[data-breathing]');
  await expect(exercise).toHaveCSS('width', '1440px');
  await expect(exercise.locator('img')).toHaveCSS('width', '1440px');
  const star = page.locator('[data-founder-stars] svg').first();
  await page.locator('#home-founder').scrollIntoViewIfNeeded();
  await expect
    .poll(() => star.evaluate((el) => getComputedStyle(el).animationDuration))
    .toContain('3s');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(star).toHaveCSS('animation-name', 'none');
  await expect(tree.locator('g').first()).toHaveCSS('animation-name', 'none');
});

test('school connectors animate without disturbing the mobile layout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en');
  const schools = page.locator('#schools');
  await schools.scrollIntoViewIfNeeded();
  const signals = schools.locator('[data-branch-light]');
  await expect(signals).toHaveCount(3);
  await expect
    .poll(() =>
      signals.first().evaluate((el) => getComputedStyle(el).animationDuration),
    )
    .toBe('4s');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(signals.first()).toHaveCSS('animation-name', 'none');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(schools.locator('[data-school-branches]')).toBeHidden();
  await expect(schools.locator('[data-school-card]')).toHaveCount(3);
});

test('home retains its original decorative thread without a duplicate progress line', async ({
  page,
}) => {
  await page.goto('/en');
  await expect(page.locator('[data-journey-thread]')).toHaveCount(0);
  await expect(page.locator('[data-home-thread]')).toHaveCount(3);
  await expect(page.locator('[data-school-trace]')).toBeVisible();
});

test('home pearl halo and continuous gold accents respect calm mode and narrow RTL screens', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en');
  const header = page.locator('header[data-home-accents]');
  const logo = header.locator('[data-academy-logo]');
  const jewels = page.locator('[data-hero-jewels]');
  const wave = page.locator('[data-school-trace-lustre]');
  const visual = page.locator('[data-brain-visual]');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  await expect(logo.locator('svg')).toBeVisible();
  expect(
    await logo.evaluate(
      (el) => getComputedStyle(el, '::before').backgroundImage,
    ),
  ).toContain('rgb(255, 254, 250)');
  await expect
    .poll(() =>
      header.evaluate(
        (el) => getComputedStyle(el, '::after').animationIterationCount,
      ),
    )
    .toBe('infinite');
  expect(
    await header.evaluate((el) =>
      parseFloat(getComputedStyle(el, '::after').width),
    ),
  ).toBeCloseTo(1440, 0);
  await expect(jewels).toHaveCSS('animation-iteration-count', 'infinite');
  await expect(wave).toHaveCSS('animation-iteration-count', 'infinite');
  await page.screenshot({
    path: testInfo.outputPath('home-pearl-header-desktop.png'),
    animations: 'disabled',
  });
  await visual.scrollIntoViewIfNeeded();
  expect(
    await visual.evaluate(
      (el) => getComputedStyle(el, '::before').backgroundImage,
    ),
  ).toContain('radial-gradient');
  await expect(visual.locator('[data-tree-frame]')).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('home-pearl-mind-desktop.png'),
    animations: 'disabled',
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  expect(
    await header.evaluate(
      (el) => getComputedStyle(el, '::after').animationName,
    ),
  ).toBe('none');
  await expect(jewels).toHaveCSS('animation-name', 'none');
  await expect(wave).toHaveCSS('animation-name', 'none');
  expect(
    await visual.evaluate(
      (el) => getComputedStyle(el, '::before').animationName,
    ),
  ).toBe('none');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(header).toBeVisible();
  expect(
    await header.evaluate((el) =>
      parseFloat(getComputedStyle(el, '::after').width),
    ),
  ).toBeCloseTo(390, 0);
  await expect(page.locator('[data-school-card]')).toHaveCount(3);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(391);
  await page.screenshot({
    path: testInfo.outputPath('home-pearl-header-rtl.png'),
    animations: 'disabled',
  });
  await visual.scrollIntoViewIfNeeded();
  await expect(visual.locator('[data-tree-poster]')).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('home-pearl-mind-rtl.png'),
    animations: 'disabled',
  });
  await page.goto('/en/about');
  await expect(page.locator('header[data-home-accents]')).toHaveCount(0);
  await expect(page.locator('header [data-academy-logo] svg')).toBeVisible();
});
