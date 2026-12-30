import { expect, test } from '@playwright/test';
import { contactSchema } from '../../packages/validation/src/index';

const source = 'reviewed-outline';
const slug = 'cbt-techniques-course';
const gated =
  process.env.LUMINOL_NATIVE_WAITLIST_ENABLED === '1' &&
  process.env.LUMINOL_CRM_INTAKE_CAPTURE_ENABLED === '1' &&
  process.env.LUMINOL_CRM_INTAKE_DELIVERY_ENABLED === '1' &&
  process.env.LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED === '1' &&
  process.env.LUMINOL_CRM_GENERAL_ENQUIRIES_VERIFIED === '1' &&
  process.env.LUMINOL_CRM_WORKER_VERIFIED === '1' &&
  Boolean(process.env.LUMINOL_CRM_INTAKE_TOKEN);

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} reviewed programme intake retains its own context and stays responsive`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/programmes/${slug}`);
    // Exercise the hydrated dialog, not the native fallback link or a
    // first-visit cookie notice that can overlap the mobile CTA.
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
    const trigger = page.locator('[data-programme-enquiry-action]').first();
    await expect(trigger).toHaveAttribute(
      'href',
      `/${locale}/contact?programme=${slug}&intake=programme&source=${source}#contact-form`,
    );
    await trigger.click();
    const dialog = page
      .locator(`dialog[data-programme-interest="${slug}"]`)
      .filter({ visible: true });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute(
      'dir',
      locale === 'ar' ? 'rtl' : 'ltr',
    );
    const form = dialog.locator('[data-native-programme]');
    const close = dialog.getByRole('button', { name: /Close|Fermer|إغلاق/ });
    await expect(close).toBeFocused();
    await expect(
      form.locator(
        '[name="waitlistRole"], [name="city"], [name="message"], [name="timingPreference"]',
      ),
    ).toHaveCount(0);
    await expect(form.locator('[name="deliveryPreference"]')).toBeVisible();
    await form.locator('[name="name"]').fill('Synthetic Course Interest');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(form.locator('[name="name"]')).toHaveValue(
      'Synthetic Course Interest',
    );
    const scroller = dialog.locator('[data-waitlist-scroll]');
    for (const viewport of [
      { width: 320, height: 320 },
      { width: 760, height: 430 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await expect(close).toBeInViewport();
      await expect
        .poll(
          async () =>
            await scroller.evaluate((el) => el.scrollWidth - el.clientWidth),
        )
        .toBeLessThanOrEqual(1);
      await scroller.evaluate((el) => (el.scrollTop = el.scrollHeight));
      await expect(form.locator('button[type="submit"]')).toBeInViewport();
    }
    const heading = dialog.getByRole('heading', { level: 2 }).first();
    // Existing reviewed photography appears only in the desktop sidebar,
    // alongside the selected course, not as background behind labels.
    await expect(heading).toBeVisible();
    await expect(dialog.locator('[data-enquiry-intent]')).toBeVisible();
    const context = dialog.locator('[data-enquiry-context]');
    await expect(context).toBeVisible();
    await expect(
      context.locator(
        'figure[data-media-source][data-media-license][data-media-crop]',
      ),
    ).toHaveCount(1);
    await expect(context.locator('img')).toHaveAttribute('alt', /.+/);
    await expect(context.locator('figcaption')).toHaveCount(0);
    await expect(context).not.toContainText(
      /AI-generated artwork|AI-assisted scene|Création visuelle par IA|عمل بصري مولّد بالذكاء الاصطناعي/i,
    );
    await expect(
      context.locator('[data-programme-form-media-note]'),
    ).toHaveCount(0);
    await expect(context.locator('figure')).not.toHaveAttribute(
      'aria-describedby',
      /.+/,
    );
    const desktopColumns = await dialog.evaluate((el) => {
      const context = el.querySelector('[data-enquiry-context]')!;
      const form = el.querySelector('[data-native-programme]')!;
      const left = context.getBoundingClientRect();
      const right = form.getBoundingClientRect();
      return {
        disjoint: left.right <= right.left || right.right <= left.left,
        verticalOverlap:
          Math.min(left.bottom, right.bottom) > Math.max(left.top, right.top),
      };
    });
    expect(desktopColumns).toEqual({ disjoint: true, verticalOverlap: true });
    // Simulate reduced visual viewport while layout viewport remains wide.
    // This verifies the actual JS viewport listener used for mobile keyboards.
    await page.evaluate(() => {
      const vv = window.visualViewport!;
      Object.defineProperty(vv, 'height', {
        configurable: true,
        get: () => 305,
      });
      Object.defineProperty(vv, 'offsetTop', {
        configurable: true,
        get: () => 36,
      });
      vv.dispatchEvent(new Event('resize'));
    });
    await expect(dialog).toHaveAttribute('data-compact-height', 'true');
    await expect(context).not.toBeVisible();
    await expect(close).toBeInViewport();
    await expect
      .poll(() =>
        dialog.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return rect.top >= 35 && rect.bottom <= 342;
        }),
      )
      .toBe(true);
    await scroller.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await expect(form.locator('button[type="submit"]')).toBeInViewport();
    await page.evaluate(() => {
      const vv = window.visualViewport!;
      Reflect.deleteProperty(vv, 'height');
      Reflect.deleteProperty(vv, 'offsetTop');
      vv.dispatchEvent(new Event('resize'));
    });
    await expect(dialog).toHaveAttribute('data-compact-height', 'false');
    await expect(context).toBeVisible();
    let requests = 0;
    await page.route('**/api/enquiries', async (route) => {
      requests++;
      const payload = route.request().postDataJSON();
      expect(contactSchema.safeParse(payload).success).toBe(true);
      expect(payload).toMatchObject({
        locale,
        programmeSlug: slug,
        programmeInterest: source,
        school: 'PSYCHOLOGY',
        consent: true,
      });
      expect(payload.waitlistSlug).toBeUndefined();
      expect(payload.waitlistRole).toBeUndefined();
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ submitted: true }),
      });
    });
    const submit = form.locator('button[type="submit"]');
    if (gated) {
      await form.locator('[name="preferredContact"]').selectOption('EMAIL');
      await form.locator('[name="email"]').fill('synthetic@example.test');
      await form.locator('[name="deliveryPreference"]').selectOption('ONLINE');
      await form.locator('[name="consent"]').check();
      const name = form.locator('[name="name"]');
      await name.fill('   ');
      await submit.click();
      await expect(name).toBeFocused();
      await expect(name).toHaveAttribute('aria-invalid', 'true');
      await expect(name).toHaveAttribute('aria-describedby', /error-name$/);
      await expect(form.locator('[id$="error-name"]')).toBeVisible();
      expect(requests).toBe(0);
      await name.fill('Synthetic Course Interest');
      await expect(name).toHaveAttribute('aria-invalid', 'false');
      await expect(form.locator('[name="email"]')).toHaveValue(
        'synthetic@example.test',
      );
      await submit.click();
      await expect(form.locator('.form-status')).toHaveClass(
        /form-status-success/,
      );
      await expect(form.locator('.form-status')).toBeFocused();
      await expect(submit).not.toBeVisible();
      expect(requests).toBe(1);
    } else {
      await expect(submit).toBeDisabled();
      expect(requests).toBe(0);
    }
    await page.unroute('**/api/enquiries');
    await page.goto(
      `/${locale}/contact?programme=${slug}&intake=programme&source=${source}#contact-form`,
    );
    await expect(page.locator('[data-native-programme]')).toBeVisible();
    await expect(
      page.locator('[data-native-waitlist-unavailable]'),
    ).toHaveCount(0);
    await expect(
      page.locator('a[href="https://tally.so/r/Ek9gVA"]'),
    ).toHaveCount(0);
    await page.goto(
      `/${locale}/contact?programme=short-term-therapies&intake=programme&source=${source}#contact-form`,
    );
    if (source === 'reviewed-outline') {
      await expect(page.locator('[data-native-programme]')).toBeVisible();
    } else {
      await expect(page.locator('[data-native-programme]')).toHaveCount(0);
    }
  });
}
