import { expect, test } from '@playwright/test';

for (const locale of ['ar', 'fr', 'en'] as const) {
  test(`${locale} minimal enquiry sends only essential answers`, async ({
    page,
  }) => {
    const submissions: Record<string, unknown>[] = [];
    await page.route('**/api/enquiries', async (route) => {
      submissions.push(
        route.request().postDataJSON() as Record<string, unknown>,
      );
      await route.fulfill({ status: 201, json: { submitted: true } });
    });
    await page.goto(`/${locale}/contact`);
    const form = page.locator('.enquiry-form');
    const entry = form.locator('[data-enquiry-account-entry]');
    await expect(entry).toBeVisible();
    await expect(entry.locator('a').first()).toHaveAttribute(
      'href',
      new RegExp('/' + locale + '/requests$'),
    );
    await expect(entry.locator('a').last()).toHaveAttribute(
      'href',
      new RegExp('/' + locale + '/sign-up[?]redirect_url='),
    );
    await expect(form.locator('[data-enquiry-account-next]')).toHaveCount(0);
    await form.locator('[name="name"]').fill('Enquiry browser test');
    await form.locator('[name="phone"]').fill('0555 12 34 56');
    await form.locator('[name="school"]').selectOption('PSYCHOLOGY');
    await expect(form.locator('details')).not.toHaveAttribute('open');
    // Explicit consent is still required; incomplete forms never reach the API.
    await form.locator('[type="submit"]').click();
    expect(submissions).toHaveLength(0);
    await form.locator('[name="consent"]').check();
    const name = form.locator('[name="name"]');
    await name.fill('   ');
    await form.locator('[type="submit"]').click();
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toHaveAttribute('aria-describedby', 'error-name');
    await expect(form.locator('#error-name')).toBeVisible();
    expect(submissions).toHaveLength(0);
    await name.fill(' A ');
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await name.fill('Enquiry browser test');
    await expect(name).toHaveAttribute('aria-invalid', 'false');
    await expect(form.locator('[name="phone"]')).toHaveValue('0555 12 34 56');
    await expect(form.locator('[name="consent"]')).toBeChecked();
    await form.locator('[type="submit"]').click();
    await expect(form.locator('.form-status-success')).toBeVisible();
    await expect(form.locator('[data-enquiry-account-entry]')).toHaveCount(0);
    const next = form.locator('[data-enquiry-account-next]');
    await expect(next).toBeVisible();
    await expect(next.locator('a').first()).toHaveAttribute(
      'href',
      new RegExp('/' + locale + '/requests$'),
    );
    expect(submissions).toHaveLength(1);
    expect(submissions[0]).toMatchObject({
      name: 'Enquiry browser test',
      phone: '0555 12 34 56',
      email: '',
      school: 'PSYCHOLOGY',
      preferredContact: 'WHATSAPP',
      locale,
      consent: true,
      city: '',
      message: '',
    });
    expect(submissions[0]).not.toHaveProperty('deliveryPreference');
    expect(submissions[0]).not.toHaveProperty('timingPreference');
    await expect(form.locator('[name="name"]')).toHaveValue('');
    await expect(form.locator('[name="consent"]')).not.toBeChecked();
  });
}

test('email enquiries preserve optional details after failure and can be retried', async ({
  page,
}) => {
  const submissions: Record<string, unknown>[] = [];
  const retryKeys: (string | null)[] = [];
  await page.route('**/api/enquiries', async (route) => {
    retryKeys.push(await route.request().headerValue('idempotency-key'));
    submissions.push(route.request().postDataJSON() as Record<string, unknown>);
    await route.fulfill({
      status: submissions.length === 1 ? 500 : 200,
      json:
        submissions.length === 1
          ? { error: 'Temporary failure' }
          : { submitted: true },
    });
  });
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto('/ar/consultations');
  const form = page.locator('.enquiry-form');
  await expect(
    form.locator('[data-enquiry-account-entry] a').first(),
  ).toHaveAttribute(
    'href',
    /\/ar\/requests\?programme=psychology-consultation$/,
  );
  await form.locator('[name="name"]').fill('Enquiry retry test');
  await form.locator('[name="preferredContact"]').selectOption('EMAIL');
  await expect(form.locator('[name="phone"]')).toHaveCount(0);
  await expect(form.locator('[name="email"]')).toHaveAttribute('required');
  await form.locator('[name="email"]').fill('test@example.com');
  const channel = form.locator('[name="preferredContact"]');
  await channel.selectOption('PHONE');
  await form.locator('[name="phone"]').fill('0555 12 34 56');
  await channel.selectOption('WHATSAPP');
  await expect(form.locator('[name="phone"]')).toHaveValue('0555 12 34 56');
  await channel.selectOption('EMAIL');
  await expect(form.locator('[name="email"]')).toHaveValue('test@example.com');
  await form.locator('summary').click();
  await form.locator('[name="city"]').fill('Blida');
  await form.locator('[name="deliveryPreference"]').selectOption('ONLINE');
  await form.locator('[name="timingPreference"]').selectOption('LATER');
  await form.locator('[name="consent"]').check();
  await form.locator('[type="submit"]').focus();
  await page.keyboard.press('Enter');
  await expect(form.locator('.form-status-error')).toBeVisible();
  await expect(form.locator('[name="email"]')).toHaveValue('test@example.com');
  await expect(form.locator('[name="city"]')).toHaveValue('Blida');
  await form.locator('[type="submit"]').click();
  await expect(form.locator('.form-status-success')).toBeVisible();
  expect(submissions).toHaveLength(2);
  expect(retryKeys[0]).toMatch(/^[a-f0-9-]{36}$/i);
  expect(retryKeys[1]).toBe(retryKeys[0]);
  expect(submissions[1]).toMatchObject({
    preferredContact: 'EMAIL',
    email: 'test@example.com',
    phone: '',
    city: 'Blida',
    deliveryPreference: 'ONLINE',
    timingPreference: 'LATER',
    school: 'PSYCHOLOGY',
  });
  expect(String(submissions[1]?.message)).toContain('استشارة');
});

test('phone-first enquiry shows an accessible correction before sending unusable numbers', async ({
  page,
}) => {
  const submissions: Record<string, unknown>[] = [];
  await page.route('**/api/enquiries', async (route) => {
    submissions.push(route.request().postDataJSON() as Record<string, unknown>);
    await route.fulfill({ status: 201, json: { submitted: true } });
  });
  await page.goto('/ar/contact');
  const form = page.locator('.enquiry-form');
  await form.locator('[name="name"]').fill('Fixture contact');
  const phone = form.locator('[name="phone"]');
  await phone.fill('abc');
  await form.locator('[name="consent"]').check();
  await form.locator('[type="submit"]').click();
  await expect(phone).toHaveAttribute('aria-invalid', 'true');
  await expect(form.locator('#error-phone')).toBeVisible();
  await expect(phone).toBeFocused();
  expect(submissions).toHaveLength(0);
  await phone.fill('٠٥٥٥ ١٢ ٣٤ ٥٦');
  await form.locator('[type="submit"]').click();
  await expect(form.locator('.form-status-success')).toBeVisible();
  expect(submissions).toHaveLength(1);
});

test('enquiry avoids private referrer identifiers and contact-like marketing values', async ({
  page,
  baseURL,
}) => {
  const submissions: Record<string, unknown>[] = [];
  await page.route('**/api/enquiries', async (route) => {
    submissions.push(route.request().postDataJSON() as Record<string, unknown>);
    await route.fulfill({ status: 201, json: { submitted: true } });
  });
  const referrer = new URL(
    '/en/certificates/SYNTHETIC-only-verification-id',
    baseURL!,
  ).href;
  await page.goto(
    '/en/contact?utm_source=instagram&utm_medium=paid_social&utm_campaign=Hiver-2026&utm_content=fixture%40example.test',
    { referer: referrer },
  );
  expect(await page.evaluate(() => document.referrer)).toBe(referrer);
  const form = page.locator('.enquiry-form');
  await form.locator('[name="name"]').fill('Synthetic attribution test');
  await form.locator('[name="phone"]').fill('0555 12 34 56');
  await form.locator('[name="school"]').selectOption('PSYCHOLOGY');
  await form.locator('[name="consent"]').check();
  await form.locator('[type="submit"]').click();
  await expect(form.locator('.form-status-success')).toBeVisible();
  expect(submissions).toHaveLength(1);
  expect(submissions[0]).toMatchObject({
    landingPath: '/en/contact',
    utmSource: 'instagram',
    utmMedium: 'paid_social',
    utmCampaign: 'Hiver-2026',
  });
  expect(submissions[0]).not.toHaveProperty('utmContent');
  expect(JSON.stringify(submissions)).not.toContain(
    'SYNTHETIC-only-verification-id',
  );
  expect(JSON.stringify(submissions)).not.toContain('fixture@example.test');
});
