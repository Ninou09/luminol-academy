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
    const card = page.locator(
      '[aria-labelledby="catalogue-reference-short-term-therapies"]',
    );
    const generalFlagsEnabled =
      process.env.LUMINOL_NATIVE_WAITLIST_ENABLED === '1' &&
      process.env.LUMINOL_CRM_INTAKE_CAPTURE_ENABLED === '1' &&
      process.env.LUMINOL_CRM_INTAKE_DELIVERY_ENABLED === '1' &&
      process.env.LUMINOL_CRM_WORKER_VERIFIED === '1' &&
      process.env.LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED === '1' &&
      process.env.LUMINOL_CRM_GENERAL_ENQUIRIES_VERIFIED === '1' &&
      Boolean(process.env.LUMINOL_CRM_INTAKE_TOKEN);
    const detailHref = `/${locale}/programmes/short-term-therapies`;
    const enquiryHref = `/${locale}/contact?programme=short-term-therapies&intake=programme&source=reviewed-outline#contact-form`;
    await expect(card.locator('a').first()).toHaveAttribute('href', detailHref);
    const action = card.locator('[data-programme-enquiry-action]');
    await expect(action).toHaveAttribute('href', enquiryHref);
    await action.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const enquiryForm = dialog.locator('form[action="/api/enquiries"]');
    await expect(enquiryForm.locator('[name="waitlistRole"]')).toHaveCount(0);
    await expect(
      enquiryForm.locator('[name="deliveryPreference"]'),
    ).toBeVisible();
    const submit = enquiryForm.locator('button[type="submit"]');
    if (!generalFlagsEnabled) {
      await expect(submit).toBeDisabled();
    } else {
      await expect(submit).toBeEnabled();
      await enquiryForm.locator('[name="name"]').fill('Synthetic Training');
      await enquiryForm.locator('[name="phone"]').fill('+213555123456');
      await enquiryForm.locator('[name="consent"]').check();
      let requests = 0;
      await page.route('**/api/enquiries', async (route) => {
        const body = route.request().postDataJSON();
        requests++;
        expect(contactSchema.safeParse(body).success).toBe(true);
        expect(body).toMatchObject({
          locale,
          programmeSlug: 'short-term-therapies',
          programmeInterest: 'reviewed-outline',
          school: 'TRAINING',
          consent: true,
        });
        expect(body.waitlistSlug).toBeUndefined();
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ submitted: true }),
        });
      });
      await submit.click();
      await expect(enquiryForm.locator('.form-status')).toHaveClass(
        /form-status-success/,
      );
      expect(requests).toBe(1);
      await page.unroute('**/api/enquiries');
    }
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(action).toBeFocused();
    await page.setViewportSize({ width: 320, height: 800 });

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
    const name = form.locator('[name="name"]');
    const submitWaitlist = form.getByRole('button', {
      name: /Join the waitlist|Rejoindre la liste d’attente|انضم إلى قائمة الانتظار/,
    });
    await name.fill(' A ');
    await submitWaitlist.click();
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(form.locator('#error-name')).toBeVisible();
    expect(requests).toBe(0);
    await name.fill('Synthetic Waitlist');
    await expect(name).toHaveAttribute('aria-invalid', 'false');
    await submitWaitlist.click();
    await expect(form.locator('.form-status')).toHaveClass(
      /form-status-success/,
    );
    expect(requests).toBe(1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(321);
  });
}
