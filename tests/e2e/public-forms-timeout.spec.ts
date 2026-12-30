import { expect, test } from '@playwright/test';

for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} enquiry and newsletter recover from unconfirmed receipt`, async ({
    page,
  }) => {
    // Shorten the actual production deadline in this isolated browser only.
    await page.addInitScript(() => {
      const original = AbortSignal.timeout.bind(AbortSignal);
      AbortSignal.timeout = (milliseconds) =>
        original(milliseconds === 20_000 ? 3000 : milliseconds);
    });
    await page.goto(`/${locale}/contact`);

    for (const action of ['/api/enquiries', '/api/newsletter']) {
      const form = page.locator(`form[action="${action}"]`);
      const submit = form.locator('button[type="submit"]');
      const enquiry = action === '/api/enquiries';
      if (enquiry) {
        await form.locator('[name="name"]').fill('Timeout fixture');
        await form.locator('[name="preferredContact"]').selectOption('EMAIL');
      }
      const email = form.locator('[name="email"]');
      const consent = form.locator('[name="consent"]');
      await email.fill('timeout-fixture@example.test');
      await consent.check();

      const attempts: { key: string | null; body: string | null }[] = [];
      let releaseFirst!: () => void;
      const held = new Promise<void>((resolve) => {
        releaseFirst = resolve;
      });
      const pattern = `**${action}`;
      await page.route(pattern, async (route) => {
        attempts.push({
          key: await route.request().headerValue('idempotency-key'),
          body: route.request().postData(),
        });
        if (attempts.length === 1) {
          await held;
          await route.abort().catch(() => undefined);
          return;
        }
        await route.fulfill({
          status: 201,
          json: enquiry ? { submitted: true } : { subscribed: true },
        });
      });
      try {
        await submit.click();
        await expect(form).toHaveAttribute('aria-busy', 'true');
        await expect(submit).toBeDisabled();
        const error = enquiry
          ? form.locator('.form-status-error')
          : form.locator('[data-state="error"]');
        await expect(error).toBeVisible();
        const message = {
          en: 'We could not confirm receipt.',
          fr: 'Nous n’avons pas pu confirmer la réception.',
          ar: 'تعذّر تأكيد الاستلام.',
        }[locale];
        await expect(error).toContainText(message);
        await expect(submit).toBeEnabled();
        await expect(form).toHaveAttribute('aria-busy', 'false');
        await expect(email).toHaveValue('timeout-fixture@example.test');
        await expect(consent).toBeChecked();
        expect(attempts).toHaveLength(1);
        await submit.click();
        const success = enquiry
          ? form.locator('.form-status-success')
          : form.locator('[data-state="success"]');
        await expect(success).toBeVisible();
        expect(attempts).toHaveLength(2);
        expect(attempts[0]?.key).toMatch(/^[a-f0-9-]{36}$/i);
        expect(attempts[1]).toEqual(attempts[0]);
        if (enquiry) {
          await expect(form.locator('[name="preferredContact"]')).toHaveValue(
            'WHATSAPP',
          );
          await expect(form.locator('[name="phone"]')).toHaveValue('');
          await expect(form.locator('[name="name"]')).toHaveValue('');
          await expect(email).toHaveCount(0);
        } else {
          await expect(email).toHaveValue('');
        }
        await expect(consent).not.toBeChecked();
      } finally {
        releaseFirst();
        await page.unroute(pattern);
      }
    }
  });
}
