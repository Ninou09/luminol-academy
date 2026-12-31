import { expect, test } from '@playwright/test';

for (const [locale, add, tray] of [
  ['en', 'Add to shortlist', 'Your comparison shortlist'],
  ['fr', 'Ajouter à la sélection', 'Votre sélection à comparer'],
  ['ar', 'أضف إلى قائمة المقارنة', 'قائمتك للمقارنة'],
] as const) {
  test(`${locale} catalogue shortlist is visibly unavailable before hydration and accepts the first ready tap`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 812 });
    let releaseScripts: () => void = () => {};
    const scriptsHeld = new Promise<void>((resolve) => {
      releaseScripts = resolve;
    });
    let intercepted = 0;
    await page.route('**/_next/static/**/*.js', async (route) => {
      intercepted += 1;
      await scriptsHeld;
      await route.continue();
    });
    try {
      await page.goto(`/${locale}/programmes#catalogue`, {
        waitUntil: 'commit',
      });
      const button = page
        .getByRole('button', { name: new RegExp(`^${add} · `) })
        .first();
      await expect(button).toBeVisible();
      await expect.poll(() => intercepted).toBeGreaterThan(0);
      await expect(button).toBeDisabled({ timeout: 1_000 });
      await expect(button).toHaveAttribute('aria-busy', 'true');
      releaseScripts();
      await button.click();
      await expect(button).toBeEnabled();
      await expect(button).not.toHaveAttribute('aria-busy', 'true');
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      const region = page.getByRole('region', { name: tray });
      await expect(region).toBeVisible();
      await expect(region.getByRole('listitem')).toHaveCount(1);
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      await expect(region).toHaveCount(0);
    } finally {
      releaseScripts();
    }
  });
}

test('shortlist works in memory when browser storage is blocked and enforces the three-programme limit', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const read = Storage.prototype.getItem;
    const write = Storage.prototype.setItem;
    Storage.prototype.getItem = function (key) {
      if (key === 'luminol-programme-shortlist')
        throw new DOMException('Synthetic storage blocked', 'SecurityError');
      return read.call(this, key);
    };
    Storage.prototype.setItem = function (key, value) {
      if (key === 'luminol-programme-shortlist')
        throw new DOMException('Synthetic storage blocked', 'SecurityError');
      return write.call(this, key, value);
    };
  });
  await page.goto('/en/programmes');
  const buttons = page.getByRole('button', { name: /^Add to shortlist · / });
  await expect.poll(() => buttons.count()).toBeGreaterThanOrEqual(4);
  for (let index = 0; index < 3; index++) await buttons.nth(index).click();
  const tray = page.getByRole('region', { name: 'Your comparison shortlist' });
  await expect(tray.getByRole('listitem')).toHaveCount(3);
  await buttons.nth(3).click();
  await expect(
    page.getByText('Remove a programme before adding another.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(buttons.nth(3)).toHaveAttribute('aria-pressed', 'false');
  await tray
    .getByRole('button', { name: /^Remove from shortlist · / })
    .first()
    .click();
  await buttons.nth(3).click();
  await expect(tray.getByRole('listitem')).toHaveCount(3);
  await expect(buttons.nth(3)).toHaveAttribute('aria-pressed', 'true');
  await tray.getByRole('button', { name: 'Clear shortlist' }).click();
  await expect(tray).toHaveCount(0);
});
