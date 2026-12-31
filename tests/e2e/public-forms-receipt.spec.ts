import { expect, test } from '@playwright/test';

for (const locale of ['en', 'fr', 'ar'] as const) {
  for (const kind of ['enquiry', 'newsletter'] as const) {
    test(`${locale} ${kind} requires an explicit valid receipt and retains retry key`, async ({
      page,
      baseURL,
    }) => {
      const enquiry = kind === 'enquiry';
      const endpoint = enquiry ? '/api/enquiries' : '/api/newsletter';
      const receiptKey = enquiry ? 'submitted' : 'subscribed';
      const calls: { key: string | null; body: string | null }[] = [];
      const origin = new URL(baseURL!).origin;
      await page.route('**/*', async (route) => {
        if (new URL(route.request().url()).origin === origin)
          await route.continue();
        else await route.abort();
      });
      await page.route(`**${endpoint}`, async (route) => {
        calls.push({
          key: await route.request().headerValue('idempotency-key'),
          body: route.request().postData(),
        });
        if (calls.length === 1) {
          // A gateway may incorrectly return successful HTTP with a string flag.
          await route.fulfill({ status: 200, json: { [receiptKey]: 'false' } });
        } else if (calls.length === 2) {
          await route.fulfill({
            status: 200,
            contentType: 'text/html',
            body: '<html>Temporary gateway page</html>',
          });
        } else if (calls.length === 3) {
          await route.fulfill({ status: 200, json: { [receiptKey]: false } });
        } else {
          await route.fulfill({ status: 200, json: { [receiptKey]: true } });
        }
      });
      // No request from the test is sent outside the isolated web server.
      await page.goto(`/${locale}/contact`);
      const form = page.locator(`form[action="${endpoint}"]`);
      if (enquiry) {
        await form.locator('[name="name"]').fill('Receipt fixture');
        await form.locator('[name="preferredContact"]').selectOption('EMAIL');
      }
      const email = form.locator('[name="email"]');
      const consent = form.locator('[name="consent"]');
      await email.fill('receipt-fixture@example.test');
      await consent.check();
      const submit = form.locator('button[type="submit"]');
      const status = enquiry
        ? form.locator('.form-status-error')
        : form.locator('[data-state="error"]');
      const success = enquiry
        ? form.locator('.form-status-success')
        : form.locator('[data-state="success"]');
      const unconfirmed = {
        en: 'We could not confirm receipt.',
        fr: 'Nous n’avons pas pu confirmer la réception.',
        ar: 'تعذّر تأكيد الاستلام.',
      }[locale];
      for (let attempt = 1; attempt <= 3; attempt++) {
        await submit.click();
        await expect(status).toContainText(unconfirmed, { timeout: 5000 });
        await expect(success).toHaveCount(0);
        await expect(submit).toBeEnabled();
        await expect(email).toHaveValue('receipt-fixture@example.test');
        await expect(consent).toBeChecked();
        expect(calls).toHaveLength(attempt);
        expect(calls[0]?.key).toMatch(/^[a-f0-9-]{36}$/i);
        expect(calls.at(-1)).toEqual(calls[0]);
      }
      await submit.click();
      await expect(success).toBeVisible();
      expect(calls).toHaveLength(4);
      expect(calls.at(-1)).toEqual(calls[0]);
      await expect(consent).not.toBeChecked();
    });
  }
}
