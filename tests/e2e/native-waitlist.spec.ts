import { expect, test } from '@playwright/test';
import { contactSchema } from '../../packages/validation/src/index';

const flagsEnabled =
  process.env.LUMINOL_NATIVE_WAITLIST_ENABLED === '1' &&
  process.env.LUMINOL_CRM_INTAKE_CAPTURE_ENABLED === '1' &&
  process.env.LUMINOL_CRM_INTAKE_DELIVERY_ENABLED === '1' &&
  process.env.LUMINOL_CRM_WORKER_VERIFIED === '1' &&
  process.env.LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED === '1' &&
  process.env.LUMINOL_CRM_WAITLIST_CONTRACT_VERIFIED === '1' &&
  Boolean(process.env.LUMINOL_CRM_INTAKE_TOKEN);
for (const [locale, title] of [
  ['en', 'Your waitlist request'],
  ['fr', 'Votre demande de liste d’attente'],
  ['ar', 'طلب الانضمام إلى قائمة الانتظار'],
] as const) {
  test(`${locale} short-term waitlist has safe localized entry and preserves context`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/programmes`);
    const card = page.locator(
      '[aria-labelledby="catalogue-reference-short-term-therapies"]',
    );
    const preview = process.env.VERCEL_ENV === 'preview' && !flagsEnabled;
    const href =
      flagsEnabled || preview
        ? `/${locale}/contact?waitlist=short-term-therapies#contact-form`
        : 'https://tally.so/r/Ek9gVA';
    const action = card.locator('a').first();
    await expect(action).toHaveAttribute('href', href);
    if (preview || flagsEnabled) {
      await action.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      const form = dialog.locator('form[action="/api/enquiries"]');
      await expect(form.locator('[name="waitlistRole"]')).toBeVisible();
      await expect(
        form.locator(
          '[name="message"], [name="city"], [name="timingPreference"]',
        ),
      ).toHaveCount(0);
      const scroller = dialog.locator('[data-waitlist-scroll]');
      const close = dialog.getByRole('button', { name: /Close|Fermer|إغلاق/ });
      await expect(close).toBeVisible();
      await expect(dialog).toHaveAttribute(
        'dir',
        locale === 'ar' ? 'rtl' : 'ltr',
      );
      for (const viewport of [
        { width: 320, height: 640 },
        { width: 760, height: 430 },
        { width: 1440, height: 900 },
      ]) {
        await page.setViewportSize(viewport);
        const metrics = await scroller.evaluate((el) => ({
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
        }));
        expect(metrics.scrollWidth).toBeLessThanOrEqual(
          metrics.clientWidth + 1,
        );
        expect(metrics.clientHeight).toBeGreaterThan(100);
        await scroller.evaluate((el) => (el.scrollTop = el.scrollHeight));
        if (metrics.scrollHeight > metrics.clientHeight)
          expect(await scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(
            0,
          );
        await expect(close).toBeInViewport();
        await expect(form.locator('button[type="submit"]')).toBeInViewport();
      }
      if (preview)
        await expect(form.locator('button[type="submit"]')).toBeDisabled();
      else {
        await expect(form.locator('button[type="submit"]')).toBeEnabled();
        await form.locator('[name="name"]').fill('Synthetic Waitlist');
        await form.locator('[name="phone"]').fill('+213555123456');
        await form
          .locator('[name="waitlistRole"]')
          .selectOption('PRACTITIONER');
        await form
          .locator('[name="deliveryPreference"]')
          .selectOption('ONLINE');
        await form.locator('[name="consent"]').check();
        let modalRequests = 0;
        await page.route('**/api/enquiries', async (route) => {
          const body = route.request().postDataJSON();
          modalRequests++;
          expect(contactSchema.safeParse(body).success).toBe(true);
          expect(body).toMatchObject({
            locale,
            waitlistSlug: 'short-term-therapies',
            consent: true,
          });
          expect(body.city).toBeUndefined();
          await route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify({ submitted: true }),
          });
        });
        await form.locator('button[type="submit"]').click();
        await expect(form.locator('.form-status')).toHaveClass(
          /form-status-success/,
        );
        expect(modalRequests).toBe(1);
        await page.unroute('**/api/enquiries');
      }
      expect(new URL(page.url()).pathname).toBe(`/${locale}/programmes`);
      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();
      await expect(action).toBeFocused();
      if (preview) return;
      await page.setViewportSize({ width: 320, height: 800 });
    }
    await page.goto(
      `/${locale}/contact?waitlist=short-term-therapies#contact-form`,
    );
    if (!flagsEnabled) {
      await expect(
        page.locator('[data-native-waitlist-unavailable]'),
      ).toBeVisible();
      await expect(
        page.locator('[data-native-waitlist-unavailable] a'),
      ).toHaveAttribute('href', 'https://tally.so/r/Ek9gVA');
      const previewForm = page.locator('form[action="/api/enquiries"]');
      await expect(
        previewForm.getByRole('button', {
          name: /Join the waitlist|Rejoindre la liste d’attente|انضم إلى قائمة الانتظار/,
        }),
      ).toBeDisabled();
      await expect(previewForm.locator('[name="waitlistRole"]')).toBeVisible();
      return;
    }
    const form = page.locator('form[action="/api/enquiries"]');
    await expect(form.getByRole('heading', { name: title })).toBeVisible();
    await expect(form.locator('[name="waitlistRole"]')).toBeVisible();
    await expect(form.locator('[name="deliveryPreference"]')).toBeVisible();
    await expect(form.locator('[name="email"]')).not.toHaveAttribute(
      'required',
      '',
    );
    await form.locator('[name="name"]').fill('Synthetic Waitlist');
    await form.locator('[name="phone"]').fill('+213555123456');
    await form.locator('[name="email"]').fill('synthetic@example.test');
    await form.locator('[name="waitlistRole"]').selectOption('PRACTITIONER');
    await form.locator('[name="deliveryPreference"]').selectOption('ONLINE');
    await form.locator('[name="consent"]').check();
    let requests = 0;
    await page.route('**/api/enquiries', async (route) => {
      const body = route.request().postDataJSON();
      requests++;
      expect(body).toMatchObject({
        locale,
        waitlistSlug: 'short-term-therapies',
        waitlistRole: 'PRACTITIONER',
        deliveryPreference: 'ONLINE',
        school: 'TRAINING',
        consent: true,
      });
      expect(body.programmeSlug).toBeUndefined();
      expect(body.city).toBeUndefined();
      expect(contactSchema.safeParse(body).success).toBe(true);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ submitted: true }),
      });
    });
    await form
      .getByRole('button', {
        name: /Join the waitlist|Rejoindre la liste d’attente|انضم إلى قائمة الانتظار/,
      })
      .click();
    await expect(form.locator('.form-status')).toHaveClass(
      /form-status-success/,
    );
    expect(requests).toBe(1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(321);
  });
}
