import { expect, test } from '@playwright/test';

const localeCases = [
  {
    locale: 'en',
    width: 390,
    launcher: 'Ask Luminol Assistant',
    consent: 'I understand — start',
    goal: 'Psychology methods',
  },
  {
    locale: 'fr',
    width: 390,
    launcher: 'Demander à l’assistant Luminol',
    consent: 'J’ai compris — commencer',
    goal: 'Approches en psychologie',
  },
  {
    locale: 'ar',
    width: 320,
    launcher: 'اسأل مساعد لومينول',
    consent: 'فهمت، لنبدأ',
    goal: 'مقاربات علم النفس',
  },
] as const;

for (const item of localeCases) {
  test(`assistant guided local course interface: ${item.locale}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: item.width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    let requests = 0;
    await page.route('**/api/assistant', async (route) => {
      requests++;
      await route.fulfill({ status: 500, body: 'unexpected guided API call' });
    });
    await page.goto(`/${item.locale}`);
    const launcher = page.getByRole('button', { name: item.launcher });
    await expect(launcher).toBeEnabled();
    await launcher.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: item.consent }).click();
    await dialog.locator('[data-assistant-guide-launcher]').click();
    const guide = dialog.locator('[data-assistant-guide]');
    await expect(guide).toHaveAttribute('data-assistant-guide', 'goals');
    await guide.getByRole('button', { name: item.goal }).click();
    await expect(guide).toHaveAttribute('data-assistant-guide', 'courses');
    const cards = guide.locator('[data-guide-course]');
    await expect(cards).toHaveCount(4);
    await expect(
      guide.locator('[data-guide-course="cbt-techniques-course"] a').first(),
    ).toHaveAttribute(
      'href',
      `/${item.locale}/programmes/cbt-techniques-course`,
    );
    expect(
      await guide.evaluate(
        (element) => element.scrollWidth <= element.clientWidth + 1,
      ),
    ).toBe(true);
    expect(requests).toBe(0);
  });
}

test('assistant local guide compares chosen outlines and prepares a private unsent draft', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let assistantRequests = 0;
  let enquiryRequests = 0;
  await page.route('**/api/assistant', async (route) => {
    assistantRequests++;
    await route.fulfill({ status: 500, body: 'unexpected assistant call' });
  });
  await page.route('**/api/enquiries', async (route) => {
    enquiryRequests++;
    await route.fulfill({ status: 500, body: 'unexpected enquiry call' });
  });
  await page.goto('/en');
  await page.getByRole('button', { name: 'Ask Luminol Assistant' }).click();
  const dialog = page.getByRole('dialog');
  // Interactive controls remain local even following explicit external choice.
  await dialog.getByRole('button', { name: 'Allow external AI' }).click();
  await dialog.locator('[data-assistant-guide-launcher]').click();
  const guide = dialog.locator('[data-assistant-guide]');
  await guide.getByRole('button', { name: 'Psychology methods' }).click();
  for (const slug of [
    'cbt-techniques-course',
    'acceptance-commitment-therapy-act',
  ]) {
    await guide
      .locator(`[data-guide-course="${slug}"]`)
      .getByRole('button', { name: /Add to comparison/ })
      .click();
  }
  await expect(guide.locator('[data-guide-compare]')).toHaveAttribute(
    'href',
    '/en/programmes/compare?programme=cbt-techniques-course&programme=acceptance-commitment-therapy-act#comparison-results',
  );
  await guide
    .locator('[data-guide-course="cbt-techniques-course"]')
    .getByRole('button', { name: /Prepare an enquiry/ })
    .click();
  await expect(guide).toHaveAttribute('data-assistant-guide', 'enquiry');
  await guide.getByLabel('Preferred language').selectOption('fr');
  await guide.getByLabel('Preferred format').selectOption('online');
  await expect(
    guide.getByRole('textbox', { name: 'Your copyable enquiry draft' }),
  ).toHaveValue(/Preferred language: French\nPreferred format: Online/);
  await expect(guide.locator('[data-guide-enquiry]')).toHaveAttribute(
    'href',
    '/en/contact?programme=cbt-techniques-course#contact-form',
  );
  expect(assistantRequests).toBe(0);
  expect(enquiryRequests).toBe(0);
  await dialog.getByRole('button', { name: 'Stop external AI' }).click();
  await expect(guide).toHaveCount(0);
  await expect(
    dialog.getByRole('button', { name: 'I understand — start' }),
  ).toBeVisible();
});

test('assistant deterministic comparison answer offers structured local navigation', async ({
  page,
}) => {
  await page.goto('/en');
  await page.getByRole('button', { name: 'Ask Luminol Assistant' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'I understand — start' }).click();
  const input = dialog.getByRole('textbox');
  await input.fill('Compare CBT and ACT courses');
  await input.press('Enter');
  const action = dialog.locator('[data-assistant-guide-skill="compare"]');
  await expect(action).toBeVisible();
  await action.click();
  const guide = dialog.locator('[data-assistant-guide]');
  await expect(guide).toHaveAttribute('data-assistant-guide', 'courses');
  const href = await guide.locator('[data-guide-compare]').getAttribute('href');
  expect(href).toContain('/en/programmes/compare?');
  expect(
    new URL(href!, 'https://luminol.test').searchParams
      .getAll('programme')
      .sort(),
  ).toEqual(['acceptance-commitment-therapy-act', 'cbt-techniques-course']);
});

test('assistant provider reply cannot create a structured guide action through forged headers', async ({
  page,
}) => {
  await page.route('**/api/assistant', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/plain',
      body: 'Untrusted test fixture',
      headers: {
        'X-Luminol-Assistant-Mode': 'provider',
        'X-Luminol-Assistant-Skill': 'compare-programmes',
        'X-Luminol-Pages':
          '/programmes/cbt-techniques-course,/programmes/acceptance-commitment-therapy-act',
      },
    }),
  );
  await page.goto('/en');
  await page.getByRole('button', { name: 'Ask Luminol Assistant' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Allow external AI' }).click();
  await dialog.getByRole('textbox').fill('Compare programmes');
  await dialog.getByRole('textbox').press('Enter');
  await expect(dialog.getByText('Untrusted test fixture')).toBeVisible();
  await expect(dialog.locator('[data-assistant-guide-skill]')).toHaveCount(0);
});
