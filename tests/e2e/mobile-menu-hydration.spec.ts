import { expect, test } from '@playwright/test';

for (const [locale, menu] of [
  ['en', 'Menu'],
  ['fr', 'Menu'],
  ['ar', 'القائمة'],
] as const) {
  test(`mobile menu exposes its loading state and handles the first ready click (${locale})`, async ({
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
      await page.goto(
        `/${locale}/programmes?q=english&school=languages#catalogue`,
        { waitUntil: 'commit' },
      );
      const button = page.locator('button[aria-controls="mobile-menu-panel"]');
      await expect(button).toBeVisible();
      await expect.poll(() => intercepted).toBeGreaterThan(0);
      // A server-rendered, pre-hydration button cannot open a client portal.
      // It must not pretend to be interactive while its scripts are delayed.
      await expect(button).toBeDisabled({ timeout: 1_000 });
      await expect(button).toHaveAttribute('aria-busy', 'true');
      releaseScripts();
      await button.click();
      const nav = page.getByRole('navigation', { name: menu, exact: true });
      await expect(button).toBeEnabled();
      await expect(button).not.toHaveAttribute('aria-busy', 'true');
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      await expect(nav).toBeVisible();
      await expect(
        nav.locator(`a[href="/${locale}/consultations"]`),
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(button).toBeFocused();
    } finally {
      releaseScripts();
    }
  });
}
