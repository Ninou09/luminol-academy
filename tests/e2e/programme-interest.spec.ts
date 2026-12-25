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
    await expect(page.locator('[data-native-programme]')).toHaveCount(0);
  });
}
