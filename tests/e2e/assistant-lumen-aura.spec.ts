import { expect, test } from '@playwright/test';

const variants = [
  ['en', 'Ask Luminol Assistant', 'I understand — start', 1440, 900],
  [
    'fr',
    'Demander à l’assistant Luminol',
    'J’ai compris — commencer',
    390,
    844,
  ],
  ['ar', 'اسأل مساعد لومينول', 'فهمت، لنبدأ', 320, 568],
  ['en', 'Ask Luminol Assistant', 'I understand — start', 768, 1024],
] as const;

for (const [locale, label, consent, width, height] of variants) {
  test(`Lumen badge and Aura wallpaper render without changing chat behaviour (${locale}, ${width})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    let externalRequests = 0;
    await page.route('**/api/assistant', async (route) => {
      externalRequests++;
      await route.fulfill({ status: 500, body: 'unexpected request' });
    });
    await page.goto(`/${locale}`);
    const launcher = page.getByRole('button', { name: label });
    await expect(launcher).toBeEnabled();
    const launcherImage = launcher.locator('img');
    await expect(launcherImage).toHaveAttribute('src', /luminol-lumen-badge/);
    await expect(launcherImage).toHaveAttribute('alt', '');
    await expect
      .poll(() =>
        launcherImage.evaluate(
          (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
        ),
      )
      .toBe(true);
    await launcher.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveCSS(
      'background-image',
      /luminol-aura-wallpaper\.webp/,
    );
    const decoded = await dialog.evaluate(async (element) => {
      const image = new Image();
      const path =
        getComputedStyle(element).backgroundImage.match(
          /url\("?([^"\)]+)"?\)/,
        )?.[1];
      if (!path) return false;
      image.src = path;
      await image.decode();
      return (
        image.naturalWidth > 0 && new URL(image.src).origin === location.origin
      );
    });
    expect(decoded).toBe(true);
    const avatar = dialog.locator('header img');
    await expect(avatar).toHaveAttribute('src', /luminol-lumen-badge/);
    await expect
      .poll(() =>
        avatar.evaluate(
          (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
        ),
      )
      .toBe(true);
    await expect(dialog).toHaveAttribute(
      'dir',
      locale === 'ar' ? 'rtl' : 'ltr',
    );
    await expect(dialog.getByRole('button', { name: consent })).toBeVisible();
    await dialog.getByRole('button', { name: consent }).click();
    await expect(dialog.getByRole('textbox')).toBeFocused();
    await dialog.locator('[data-assistant-guide-launcher]').click();
    await expect(dialog.locator('[data-assistant-guide]')).toBeVisible();
    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(height + 1);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(launcher).toBeFocused();
    expect(externalRequests).toBe(0);
  });
}
