import { expect, test } from '@playwright/test';

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} workshops use one accessible gallery preserving existing images`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({
      width: locale === 'fr' ? 1440 : 390,
      height: 900,
    });
    await page.goto(`/${locale}/events`);
    const section = page.locator(
      'section[aria-labelledby="event-settings-title"]',
    );
    await expect(section).toHaveCount(1);
    await section.scrollIntoViewIfNeeded();
    await expect(section.locator('[data-media-note]')).toHaveCount(0);
    await expect(
      section.getByText(
        {
          en: 'Example learning scenes',
          fr: 'Exemples de situations d’apprentissage',
          ar: 'أمثلة على مواقف التعلّم',
        }[locale],
        { exact: true },
      ),
    ).toHaveCount(0);
    await expect(page.locator('main [data-curated-media]')).toHaveCount(0);
    const albums = section.locator('[data-workshop-setting]');
    await expect(albums).toHaveCount(2);
    const files = [
      ['event-online', 'online-course-flatlay'],
      ['event-inperson', 'about-event-blida'],
    ];
    for (let i = 0; i < files.length; i++) {
      const album = albums.nth(i);
      const toggle = album.getByRole('button');
      const image = album.locator('figure img');
      await expect(image).toHaveAttribute('src', new RegExp(files[i]![0]!));
      await expect(album.locator('figure')).toHaveAttribute(
        'data-media-source',
        'luminol-illustrative-photo',
      );
      await toggle.focus();
      await page.keyboard.press('Enter');
      await expect(image).toHaveAttribute('src', new RegExp(files[i]![1]!));
      await expect(album.locator('figure')).toHaveAttribute(
        'data-media-source',
        'luminol-illustrative-photo',
      );
      if (i === 1) {
        await expect(image).toHaveAttribute(
          'alt',
          {
            en: /Illustrative scene/,
            fr: /Scène illustrative/,
            ar: /مشهد توضيحي/,
          }[locale],
        );
      }
      await expect
        .poll(() =>
          image.evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
        )
        .toBe(true);
      await expect(toggle).toBeFocused();
      await expect(album.getByRole('status')).toContainText('2');
      await page.keyboard.press('Enter');
      await expect(image).toHaveAttribute('src', new RegExp(files[i]![0]!));
      expect(
        await album.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
    }
  });
}

test('About editorial image no longer carries decorative title or repeated per-photo credit', async ({
  page,
}) => {
  await page.goto('/en/about');
  const collection = page.locator('main [data-curated-media]');
  await expect(collection).toHaveCount(1);
  await expect(collection.getByRole('heading')).toHaveCount(0);
  await expect(collection.locator('figure img')).toHaveCount(1);
  await expect(collection.locator('figcaption')).toHaveCount(0);
  await expect(collection.locator('[data-media-note]')).toContainText(
    'Example learning scenes',
  );
});
