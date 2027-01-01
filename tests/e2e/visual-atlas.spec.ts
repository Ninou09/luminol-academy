import { expect, test } from '@playwright/test';

const atlas = '/psy-library/visual-resources';

test('the legacy Arabic atlas link still lands on the library', async ({
  page,
}) => {
  const response = await page.goto('/psy-library.html#library');
  expect(response?.ok()).toBe(true);
  await expect(page).toHaveURL(new RegExp(`/ar${atlas}#library$`));
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('[data-resource-card]')).toHaveCount(30);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'خرائط بصرية وأوراق عمل',
  );
});

test('one resource opens in each language and keeps its bookmark', async ({
  page,
}) => {
  await page.goto(`/en${atlas}`);
  const item = page.locator('[data-resource-card="m03"]');
  const title = 'Anxiety: what keeps the cycle going?';
  await item.getByRole('button', { name: `Favourite · ${title}` }).click();
  await item.getByRole('link', { name: `Open · ${title}` }).click();
  await expect(page).toHaveURL(/\?resource=m03$/);
  let reader = page.getByRole('dialog');
  await expect(reader.getByRole('heading')).toHaveText(title);
  await expect(reader.getByRole('heading')).toBeFocused();
  await reader
    .getByRole('navigation', { name: 'Resource language' })
    .getByRole('link', { name: 'Français' })
    .click();
  await expect(page).toHaveURL(new RegExp(`/fr${atlas}\\?resource=m03$`));
  reader = page.getByRole('dialog');
  await expect(reader.getByRole('heading')).toContainText(
    'qu’est-ce qui entretient le cercle',
  );
  await reader
    .getByRole('navigation')
    .getByRole('link', { name: 'العربية' })
    .click();
  await expect(page).toHaveURL(new RegExp(`/ar${atlas}\\?resource=m03$`));
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText(
    'القلق: كيف تستمر الدائرة؟',
  );
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(/\?resource=m04$/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`/ar${atlas}$`));
  await page.getByRole('button', { name: 'المفضلة فقط' }).click();
  await expect(page.locator('[data-resource-card]')).toHaveCount(1);
  await expect(item.locator('button')).toHaveAttribute('aria-pressed', 'true');
});

test('mobile atlas filters and the print view display the selected worksheet', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/fr${atlas}`);
  await page.getByLabel('Rechercher des ressources').fill('humeur, sommeil');
  await page
    .getByRole('combobox', { name: 'Format', exact: true })
    .selectOption('worksheet');
  await expect(page.locator('[data-resource-card]')).toHaveCount(1);
  await page.getByText('Filtrer par thème', { exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Thème', exact: true })
    .selectOption({ label: 'Auto-observation' });
  await page.locator('[data-resource-card="w03"]').getByRole('link').click();
  await expect(
    page.getByRole('columnheader', { name: 'Activité de soutien' }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('[data-resource-paper="w03"]')).toBeHidden();
  const printSheet = page.locator('[data-print-resource="w03"]');
  await expect(printSheet).toBeVisible();
  await expect(printSheet).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(printSheet.locator('[data-academy-logo]')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Imprimer la ressource' }),
  ).toBeHidden();
  await expect(page.locator('[data-resource-card]').first()).toBeHidden();
  await expect(
    printSheet.locator('th[scope=row]').filter({ hasText: 'Samedi' }),
  ).toBeVisible();
});

for (const width of [390, 768, 1440]) {
  test(`owner-supplied seminar photograph mirrors Arabic orientation at ${width}px`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 930 });
    await page.goto('/ar');
    const hero = page.locator('[data-home-hero]');
    await expect(hero.getByRole('heading')).toBeVisible();
    expect(
      await hero.locator('img').evaluate((image) => {
        const transform = getComputedStyle(image).transform;
        return (
          transform !== 'none' &&
          new DOMMatrixReadOnly(transform).a === -1 &&
          new DOMMatrixReadOnly(transform).d === 1
        );
      }),
    ).toBe(true);
    const photoBounds = await hero.locator('[data-home-orbit]').boundingBox();
    const textBounds = await hero.getByRole('heading').boundingBox();
    expect(photoBounds).not.toBeNull();
    expect(textBounds).not.toBeNull();
    if (width === 1440) {
      expect(photoBounds!.x).toBeLessThan(textBounds!.x);
    } else {
      const heroBounds = await hero.boundingBox();
      expect(Math.abs(photoBounds!.y - heroBounds!.y)).toBeLessThanOrEqual(1);
      expect(photoBounds!.height).toBeGreaterThanOrEqual(
        heroBounds!.height - 1,
      );
      expect(photoBounds!.y).toBeLessThan(textBounds!.y);
      expect(photoBounds!.y + photoBounds!.height).toBeGreaterThan(
        textBounds!.y + textBounds!.height,
      );
      const creditBounds = await hero
        .locator('[data-hero-photo-credit]')
        .boundingBox();
      expect(creditBounds).not.toBeNull();
      expect(creditBounds!.height).toBeLessThan(80);
      const controlsBounds = await hero
        .locator('[data-slide] [role=group]')
        .boundingBox();
      expect(creditBounds!.y).toBeGreaterThanOrEqual(
        controlsBounds!.y + controlsBounds!.height + 3,
      );
      expect(creditBounds!.y + creditBounds!.height).toBeLessThanOrEqual(
        heroBounds!.y + heroBounds!.height,
      );
    }
    await expect(hero.getByRole('link')).toHaveCount(2);
  });
}

for (const locale of ['en', 'fr']) {
  test(`owner-supplied seminar photograph preserves ${locale} orientation`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 930 });
    await page.goto(`/${locale}`);
    expect(
      await page.locator('[data-home-hero] img').evaluate((image) => {
        const transform = getComputedStyle(image).transform;
        return (
          transform === 'none' || new DOMMatrixReadOnly(transform).isIdentity
        );
      }),
    ).toBe(true);
  });
}

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} hero gold river spans the cover and every slide retains its locale orientation`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/${locale}`);
    const hero = page.locator('[data-home-hero]');
    const slides = hero.locator('[data-slide]');
    const river = hero.locator('.gold-river');
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(river).toHaveCSS('mask-image', 'none');
      const [cover, gold] = await Promise.all([
        hero.boundingBox(),
        river.boundingBox(),
      ]);
      expect(cover).not.toBeNull();
      expect(gold).not.toBeNull();
      expect(gold!.x).toBeLessThanOrEqual(cover!.x + 1);
      expect(gold!.x + gold!.width).toBeGreaterThanOrEqual(
        cover!.x + cover!.width - 1,
      );
      for (const index of [0, 1, 2]) {
        await slides
          .getByRole('button', { name: new RegExp(`^0${index + 1}`) })
          .click();
        await expect(slides).toHaveAttribute('data-slide', String(index));
        const photo = slides.locator('img');
        await expect(photo).toBeVisible();
        const matrix = await photo.evaluate((image) => {
          const transform = getComputedStyle(image).transform;
          const m =
            transform === 'none'
              ? new DOMMatrixReadOnly()
              : new DOMMatrixReadOnly(transform);
          return [m.a, m.b, m.c, m.d, m.e, m.f];
        });
        expect(matrix).toEqual([locale === 'ar' ? -1 : 1, 0, 0, 1, 0, 0]);
      }
      await expect(hero.getByRole('heading', { level: 1 })).toHaveCSS(
        'transform',
        'none',
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  });
}

test('library final image is wide and programme link stays internal', async ({
  page,
}) => {
  for (const [locale, width] of [
    ['en', 1440],
    ['fr', 768],
    ['ar', 390],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/' + locale + '/psy-library');
    const closing = page.locator('[data-editorial-closing]');
    await expect(closing.locator('img')).toHaveCount(1);
    await expect(closing.locator('[data-media-note]')).toHaveCount(0);
    await expect(page.locator('main a[href*="luminolacademy.nl"]')).toHaveCount(
      0,
    );
    await expect(
      page.locator('main a[href="/' + locale + '/programmes"]'),
    ).not.toHaveCount(0);
    const box = await closing.locator('figure').boundingBox();
    expect(box!.width).toBeGreaterThan(width * 0.8);
  }
});
test('editorial resource covers and favourites survive reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/en' + atlas);
  const card = page.locator('[data-resource-card="m03"]');
  await expect(card).toContainText('Luminol Academy');
  await expect(
    page.locator('[data-photographic-cover="true"] img'),
  ).toHaveCount(30);
  const covers = await page
    .locator('[data-resource-card]')
    .evaluateAll((cards) =>
      cards.map((card) => card.getAttribute('data-resource-card')),
    );
  for (const id of covers) {
    const response = await page.request.get(
      `/images/psy-library/covers/${id}.webp`,
    );
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain('image/webp');
  }
  await card.getByRole('button').click();
  await page.reload();
  await expect(card.getByRole('button')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator('[class*="libraryBook"] svg')).toBeVisible();
});

test('favourites are browser-local and can be cleared in every language', async ({
  page,
}) => {
  for (const [locale, clear] of [
    ['en', 'Clear favourites'],
    ['fr', 'Effacer les favoris'],
    ['ar', 'مسح المفضلة'],
  ] as const) {
    await page.goto('/' + locale + atlas);
    const card = page.locator('[data-resource-card="m03"]');
    const bookmark = card.getByRole('button');
    const clearButton = page.getByRole('button', { name: clear, exact: true });
    await expect(clearButton).toBeDisabled();
    await bookmark.click();
    await expect(clearButton).toBeEnabled();
    await page.reload();
    await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
    await clearButton.click();
    await expect(bookmark).toHaveAttribute('aria-pressed', 'false');
    await expect(clearButton).toBeDisabled();
    expect(
      await page.evaluate(() => localStorage.getItem('luminol-psy-favs')),
    ).toBeNull();
    await page.reload();
    await expect(bookmark).toHaveAttribute('aria-pressed', 'false');
  }
});
