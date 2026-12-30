import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('founder milestones work by keyboard and the violet theme follows the profile only', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/about/founder');

  await expect(page.getByRole('banner')).toHaveAttribute(
    'data-founder-theme',
    'true',
  );
  await expect(page.getByRole('contentinfo')).toHaveAttribute(
    'data-founder-theme',
    'true',
  );
  await expect(
    page.getByRole('main').locator('img[src*="founder-fettouma-wide.webp"]'),
  ).toBeVisible();
  const chapters = page.getByRole('navigation', { name: 'On this page' });
  await chapters.getByRole('link', { name: 'Career' }).click();
  await expect(page).toHaveURL(/#founder-career$/);

  const entry = page
    .locator('summary')
    .filter({ hasText: 'Postgraduate diploma' });
  await entry.focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByText('Specialisation in psychopathology.'),
  ).toBeVisible();

  await page.goto('/en/consultations');
  await expect(page.getByRole('banner')).not.toHaveAttribute(
    'data-founder-theme',
  );
  await expect(page.getByRole('contentinfo')).not.toHaveAttribute(
    'data-founder-theme',
  );
});

test('the mobile founder menu is violet and the Arabic profile stays within the viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/ar/about/founder');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('button', { name: 'القائمة', exact: true }).click();
  const panel = page.locator('#mobile-menu-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute('data-founder-theme', 'true');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  const overflow = await page
    .getByRole('main')
    .evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} illuminated founder portrait preserves photos, reading and responsive layout`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/about/founder`);
    const main = page.getByRole('main');
    const hero = main.locator('[data-founder-portrait-edition]');
    await expect(hero).toBeVisible();
    await expect(hero.locator('svg[aria-hidden="true"]')).toHaveCount(2);
    await expect(hero.locator('canvas')).toHaveCount(0);
    const portrait = main.locator('[data-founder-portrait-frame] img');
    await expect(portrait).toHaveAttribute(
      'src',
      /founder-fettouma-wide\.webp/,
    );
    await expect(portrait).toHaveCSS('animation-name', 'none');
    const ceremony = main.locator('[data-founder-archive-photo]');
    await expect(ceremony.locator('img')).toHaveAttribute(
      'src',
      /recognition-ceremony-dec2026\.webp/,
    );
    await expect(ceremony.locator('img')).toHaveCSS('object-fit', 'contain');
    await expect(ceremony.locator('figcaption')).toHaveCount(0);
    await expect(ceremony.locator('img')).toHaveAttribute('alt', /.+/);
    await expect(ceremony.locator('img')).toHaveCSS('animation-name', 'none');
    for (const width of [320, 390, 768, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page
          .locator('html')
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      const bounds = await hero
        .getByRole('heading', { level: 1 })
        .boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
    }
    const chapters = main.locator('nav').first();
    const chapterLinks = chapters.getByRole('link');
    await expect(chapterLinks).toHaveCount(4);
    for (const link of await chapterLinks.all()) {
      const target = await link.getAttribute('href');
      await expect(main.locator(target!)).toHaveCount(1);
    }
    const career = main.locator('section[aria-labelledby="founder-career"]');
    const education = main.locator(
      'section[aria-labelledby="founder-education"]',
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    const [careerBox, educationBox] = await Promise.all([
      career.boundingBox(),
      education.boundingBox(),
    ]);
    expect(Math.abs(careerBox!.width - educationBox!.width)).toBeLessThan(2);
    expect(educationBox!.y - careerBox!.y - careerBox!.height).toBeLessThan(45);
    await page.setViewportSize({ width: 320, height: 900 });
    const [careerTitle, careerPhoto] = await Promise.all([
      career.getByRole('heading').boundingBox(),
      career.locator('figure').boundingBox(),
    ]);
    expect(careerPhoto!.y).toBeGreaterThan(
      careerTitle!.y + careerTitle!.height,
    );
    for (const path of ['/schools/psychology', '/approach', '/consultations']) {
      await expect(
        main.locator(
          `section[aria-labelledby="founder-editorial-title"] a[href="/${locale}${path}"]`,
        ),
      ).toHaveCount(1);
    }
    await expect(
      main.locator('section[aria-labelledby="founder-training-title"]'),
    ).toBeVisible();
    await expect(
      main.locator(
        'section[aria-labelledby="founder-contact"] a[href^="mailto:"]',
      ),
    ).toBeVisible();
  });
}

test('founder photographs unfold on scroll and respect calm mode', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en/about/founder');
  const main = page.getByRole('main');
  const pictures = main.locator('[data-founder-photo-reveal]');
  await expect(pictures).toHaveCount(5);
  for (const picture of await pictures.all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).toHaveAttribute(
      'data-founder-photo-state',
      'arrived',
    );
    await expect(picture.locator('img')).toHaveCSS(
      'animation-duration',
      '2.45s',
    );
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(pictures.first().locator('img')).toHaveCSS(
    'animation-name',
    'none',
  );
});

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} biography has a local, accessible audio recording and transcript`, async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${locale}/about/founder`);
    await expect(page.locator('html')).toHaveAttribute(
      'data-motion-ready',
      'true',
    );
    const cookieNotice = page.locator('#luminol-cookie-preferences');
    if (await cookieNotice.isVisible()) {
      await cookieNotice
        .getByRole('button', {
          name: /Got it|Essential only|Compris|Essentiels uniquement|حسنًا|الضروري فقط/,
        })
        .click();
      await expect(cookieNotice).toHaveCount(0);
    }
    const player = page.locator('[data-founder-voice]');
    const audio = player.locator('audio');
    const path = `/media/founder/founder-biography-${locale}.mp3`;
    const alternate = path.replace(/\.mp3$/, '.ogg');
    await expect(audio.locator('source[type="audio/mpeg"]')).toHaveAttribute(
      'src',
      path,
    );
    await expect(audio.locator('source[type^="audio/ogg"]')).toHaveAttribute(
      'src',
      alternate,
    );
    await expect(audio).toHaveAttribute('preload', 'none');
    await expect(audio).not.toHaveAttribute('autoplay', '');
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain('audio/mpeg');
    expect((await response.body()).length).toBeGreaterThan(80_000);
    const alternateResponse = await request.get(alternate, { maxRedirects: 0 });
    expect(alternateResponse.ok()).toBe(true);
    expect(alternateResponse.headers()['content-type']).toContain('audio/ogg');
    expect((await alternateResponse.body()).length).toBeGreaterThan(80_000);
    const range = await request.get(alternate, {
      maxRedirects: 0,
      headers: { Range: 'bytes=0-4095' },
    });
    expect(range.status()).toBe(206);
    expect(range.headers()['content-range']).toMatch(/^bytes 0-4095\/\d+$/);
    expect((await range.body()).length).toBe(4096);
    await audio.evaluate((el: HTMLAudioElement) => {
      el.load();
    });
    await expect
      .poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration))
      .toBeGreaterThan(20);
    expect(
      await audio.evaluate((el: HTMLAudioElement) => el.currentSrc),
    ).toMatch(/founder-biography-(en|fr|ar)\.(ogg|mp3)$/);
    await expect
      .poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration))
      .toBeLessThan(60);
    await expect(player).toHaveAttribute('data-enhanced', 'true');
    const playToggle = player.getByRole('button');
    await expect(playToggle).toBeVisible();
    const seek = player.getByRole('slider');
    await expect(seek).toBeEnabled();
    await expect(audio).not.toBeVisible();
    await expect(player).not.toHaveAttribute('data-playing', 'true');
    await playToggle.focus();
    await page.keyboard.press('Enter');
    await expect
      .poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime))
      .toBeGreaterThan(0);
    await expect(player).toHaveAttribute('data-playing', 'true');
    await page.keyboard.press('Enter');
    await expect(player).not.toHaveAttribute('data-playing', 'true');
    expect(await audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(
      true,
    );
    await seek.focus();
    await seek.press('Home');
    await seek.press('ArrowRight');
    await expect
      .poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime))
      .toBeGreaterThanOrEqual(1);
    await expect(seek).toHaveAttribute('aria-valuetext', /0:01/);
    await expect(player.locator('small')).toHaveText(
      { en: 'Synthesized voice', fr: 'Voix de synthèse', ar: 'صوت اصطناعي' }[
        locale
      ],
    );
    const transcript = player.locator('details');
    await transcript.locator('summary').click();
    await expect(transcript.locator('p')).not.toBeEmpty();
    await expect(transcript.locator('p')).toBeVisible();
    expect(
      await player.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
  });
}

test('biography exposes native audio controls without JavaScript', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto('/en/about/founder');
    const player = page.locator('[data-founder-voice]');
    await expect(player.locator('audio[controls]')).toBeVisible();
    await expect(player).not.toHaveAttribute('data-enhanced', 'true');
    await expect(player.locator('small')).toHaveText('Synthesized voice');
  } finally {
    await context.close();
  }
});

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`founder continuation links are labelled navigation (${locale})`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: locale === 'fr' ? 360 : 390,
      height: 844,
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/about/founder`);
    const scope = page.locator(
      'section[aria-labelledby="founder-editorial-title"]',
    );
    const label = {
      en: 'Continue exploring',
      fr: 'Poursuivre la découverte',
      ar: 'واصل الاستكشاف',
    }[locale];
    const navigation = scope.getByRole('navigation', {
      name: label,
      exact: true,
    });
    await expect(navigation).toHaveCount(1);
    await expect(navigation.getByRole('link')).toHaveCount(3);
    const audit = await new AxeBuilder({ page })
      .include('section[aria-labelledby="founder-editorial-title"]')
      .withRules(['aria-prohibited-attr'])
      .analyze();
    expect(audit.violations).toEqual([]);
    expect(audit.incomplete.flatMap((result) => result.nodes)).toEqual([]);
  });
}

for (const [locale, expected] of [
  ['en', 'French and Arabic'],
  ['fr', 'Français et arabe'],
  ['ar', 'الفرنسية والعربية'],
] as const) {
  test(`${locale} founder profile and her published programme communicate teaching languages`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/about/founder`);
    await expect(
      page.locator('[data-founder-teaching-languages]'),
    ).toContainText(expected);
    await page.goto(`/${locale}/programmes/cbt-techniques-course`);
    const note = page.locator('[data-founder-teaching-languages]');
    await expect(note).toBeVisible();
    await expect(note).toContainText(
      locale === 'fr'
        ? 'français et en arabe'
        : locale === 'ar'
          ? 'الفرنسية والعربية'
          : 'French and Arabic',
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
  });
}
