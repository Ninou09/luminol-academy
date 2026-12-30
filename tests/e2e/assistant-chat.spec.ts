import { expect, test } from '@playwright/test';

const scenarios = [
  {
    locale: 'en',
    launcher: 'Ask Luminol Assistant',
    consent: 'I understand — start',
    quick: 'Where is the academy?',
    question: 'Who founded Luminol, and when did the academy open?',
    error: 'Your message could not be sent.',
    founder: /2019/,
    direction: 'ltr',
  },
  {
    locale: 'fr',
    launcher: 'Demander à l’assistant Luminol',
    consent: 'J’ai compris — commencer',
    quick: 'Où se trouve l’académie ?',
    question: 'Qui a fondé Luminol et en quelle année ?',
    error: 'Votre message n’a pas pu être envoyé.',
    founder: /2019/,
    direction: 'ltr',
  },
  {
    locale: 'ar',
    launcher: 'اسأل مساعد لومينول',
    consent: 'فهمت، لنبدأ',
    quick: 'أين تقع الأكاديمية؟',
    question: 'من أسست أكاديمية لومينول وفي أي سنة تأسست؟',
    error: 'تعذّر إرسال رسالتك.',
    founder: /2019|٢٠١٩/,
    direction: 'rtl',
  },
] as const;

for (const scenario of scenarios) {
  test(`assistant fallback, links, retry and direction (${scenario.locale})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${scenario.locale}`);
    const launcher = page.getByRole('button', { name: scenario.launcher });
    await expect(launcher).toBeEnabled();
    await launcher.click();
    await expect(
      page.locator('button[aria-controls="luminol-assistant"]'),
    ).toHaveAttribute('aria-expanded', 'true');
    const dialog = page.getByRole('dialog');
    await expect(
      dialog.getByRole('button', { name: scenario.consent }),
    ).toBeVisible();
    await expect(
      dialog.locator('img[src*="assistant-speech-bubble"]'),
    ).toHaveCount(0);
    await dialog.getByRole('button', { name: scenario.consent }).click();
    await expect(dialog).toHaveAttribute('dir', scenario.direction);
    await dialog.getByRole('button', { name: scenario.quick }).click();
    const turns = dialog.locator('[data-turn="assistant"]');
    await expect(turns.last().locator('a').first()).toHaveAttribute(
      'href',
      new RegExp(`^/${scenario.locale}/contact`),
    );
    const input = dialog.getByRole('textbox');
    for (let turn = 0; turn < 2; turn++) {
      await input.fill(scenario.question);
      await input.press('Enter');
      await expect(turns.last()).toContainText(scenario.founder);
      await expect(turns.last().locator('a').first()).toHaveAttribute(
        'href',
        `/${scenario.locale}/about/founder`,
      );
    }
    await page.route('**/api/assistant', async (route) =>
      route.fulfill({ status: 503, body: 'test fixture failure' }),
    );
    await input.fill(scenario.question);
    await input.press('Enter');
    await expect(dialog.getByRole('status')).toContainText(scenario.error);
    await expect(input).toHaveValue(scenario.question);
    await page.unroute('**/api/assistant');
    await input.press('Enter');
    await expect(turns.last()).toContainText(scenario.founder);
  });
}

for (const [locale, width, height] of [
  ['en', 1440, 900],
  ['fr', 390, 844],
  ['ar', 320, 568],
  ['en', 844, 390],
] as const) {
  test(`assistant editorial layout and keyboard controls (${locale}, ${width}×${height})`, async ({
    page,
  }) => {
    const scenario = scenarios.find((item) => item.locale === locale)!;
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}`);
    const launcher = page.getByRole('button', { name: scenario.launcher });
    await launcher.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('dir', scenario.direction);
    await expect(dialog).toHaveCSS('animation-name', 'none');
    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(height + 1);
    await expect(
      dialog.getByRole('button', { name: scenario.consent }),
    ).toBeFocused();
    await dialog.getByRole('button', { name: scenario.consent }).click();
    const input = dialog.getByRole('textbox');
    await expect(input).toBeFocused();
    await expect(
      dialog.getByRole('button', { name: scenario.quick }),
    ).toBeVisible();
    expect((await input.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(launcher).toBeFocused();
  });
}

for (const [locale, modeLabel, restartLabel, question] of [
  [
    'en',
    'Website guide · fallback answer',
    'New conversation',
    'What is your official Instagram?',
  ],
  [
    'fr',
    'Guide du site · réponse de secours',
    'Nouvelle conversation',
    'Vos réseaux sociaux Facebook',
  ],
  ['ar', 'دليل الموقع · إجابة بديلة', 'محادثة جديدة', 'حسابكم على إنستغرام'],
] as const) {
  test(`assistant honestly identifies fallback and can clear conversation (${locale})`, async ({
    page,
  }) => {
    const scenario = scenarios.find((item) => item.locale === locale)!;
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(`/${locale}`);
    const launcher = page.getByRole('button', { name: scenario.launcher });
    await expect(launcher).toBeEnabled();
    // One stable floating launcher on mobile; secondary controls may yield.
    await expect(
      page
        .locator('[data-site-dock]')
        .getByRole('button', { name: scenario.launcher }),
    ).toBeVisible();
    await expect(
      page.locator('header').getByRole('button', { name: scenario.launcher }),
    ).toHaveCount(0);
    const launcherBox = (await launcher.boundingBox())!;
    expect(launcherBox.width).toBeGreaterThanOrEqual(44);
    expect(launcherBox.x).toBeGreaterThanOrEqual(0);
    expect(launcherBox.x + launcherBox.width).toBeLessThanOrEqual(320);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await launcher.click();
    await expect(
      page.locator('button[aria-controls="luminol-assistant"]'),
    ).toHaveAttribute('aria-expanded', 'true');
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: scenario.consent }).click();
    const input = dialog.getByRole('textbox');
    await input.fill(question);
    await input.press('Enter');
    const answer = dialog.locator('[data-turn="assistant"]').last();
    await expect(answer.getByText(modeLabel)).toBeVisible();
    await expect(answer.locator('a').first()).toHaveAttribute(
      'href',
      `/${locale}/contact`,
    );
    await dialog.getByRole('button', { name: restartLabel }).click();
    await expect(dialog.locator('[data-turn="user"]')).toHaveCount(0);
    await expect(input).toHaveValue('');
    await expect(input).toBeFocused();
    await expect(
      dialog.getByRole('button', { name: scenario.quick }),
    ).toBeVisible();
  });
}

test('assistant launcher cannot silently accept an early click without JavaScript', async ({
  browser,
}) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  try {
    await page.goto('/ar');
    await expect(
      page.getByRole('button', { name: scenarios[2].launcher }),
    ).toBeDisabled();
    await expect(page.locator('#luminol-assistant')).toHaveCount(0);
  } finally {
    await page.close();
  }
});

test('assistant links to a specific reviewed course rather than an external catalogue', async ({
  page,
}) => {
  await page.goto('/en');
  const launcher = page.getByRole('button', { name: 'Ask Luminol Assistant' });
  await expect(launcher).toBeEnabled();
  await launcher.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'I understand — start' }).click();
  await dialog.getByRole('textbox').fill('Do you offer CBT training?');
  await dialog.getByRole('textbox').press('Enter');
  const link = dialog
    .locator('[data-turn="assistant"]')
    .last()
    .getByRole('link', { name: /Cognitive behavioural therapy techniques/ });
  await expect(link).toHaveAttribute(
    'href',
    '/en/programmes/cbt-techniques-course',
  );
  await link.click();
  await expect(page).toHaveURL('/en/programmes/cbt-techniques-course');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

for (const [locale, question, expectedLabel, expectedPaths] of [
  [
    'en',
    'Compare CBT and ACT courses',
    'Published academy information',
    [
      '/programmes/cbt-techniques-course',
      '/programmes/acceptance-commitment-therapy-act',
    ],
  ],
  [
    'fr',
    'Où trouver les ressources visuelles de l’académie ?',
    'Informations publiées par l’académie',
    ['/psy-library/visual-resources', '/psy-library'],
  ],
  [
    'ar',
    'هل تدرس فطومة علم النفس باللغة الإنجليزية؟',
    'معلومات منشورة من الأكاديمية',
    ['/about/founder'],
  ],
  [
    'en',
    'Which course for child development in English?',
    'Published academy information',
    ['/contact', '/programmes'],
  ],
  [
    'fr',
    'Quels sont les modules de la formation EFT ?',
    'Informations publiées par l’académie',
    ['/programmes/eft-training-course'],
  ],
  [
    'ar',
    'أي دورة تناسب تعلم نمو الطفل باللغة العربية؟',
    'معلومات منشورة من الأكاديمية',
    [
      '/programmes/child-psychology-diagnosis-intervention',
      '/programmes/learning-difficulties-course',
    ],
  ],
] as const) {
  test(`assistant shows verified skills and internal links (${locale}): ${question}`, async ({
    page,
  }) => {
    const scenario = scenarios.find((item) => item.locale === locale)!;
    await page.setViewportSize({
      width: locale === 'ar' ? 320 : 390,
      height: 844,
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}`);
    const launcher = page.getByRole('button', { name: scenario.launcher });
    await expect(launcher).toBeEnabled({ timeout: 20000 });
    await launcher.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: scenario.consent }).click();
    const input = dialog.getByRole('textbox');
    await input.fill(question);
    await input.press('Enter');
    const answer = dialog.locator('[data-turn="assistant"]').last();
    await expect(answer.getByText(expectedLabel)).toBeVisible({
      timeout: 20000,
    });
    expect(
      await answer
        .locator('a')
        .evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href'))),
    ).toEqual(expectedPaths.map((path) => `/${locale}${path}`));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(locale === 'ar' ? 320 : 390);
  });
}

for (const [locale, disclosure, consentWarning, replyWarning] of [
  [
    'en',
    'fixture+course@example.test',
    'personal email addresses or phone numbers',
    'personal contact details',
  ],
  [
    'fr',
    '+1 202 555 0143',
    'coordonnées personnelles',
    'coordonnées personnelles',
  ],
  [
    'ar',
    '٠٥٥٥ ١٢ ٣٤ ٥٦',
    'بريدك الإلكتروني أو رقم هاتفك الشخصي',
    'معلومات الاتصال الشخصية',
  ],
] as const) {
  test(`assistant protects unlabelled personal contact details (${locale})`, async ({
    page,
  }) => {
    const scenario = scenarios.find((item) => item.locale === locale)!;
    await page.setViewportSize({
      width: locale === 'ar' ? 320 : 390,
      height: 844,
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}`);
    const launcher = page.getByRole('button', { name: scenario.launcher });
    await expect(launcher).toBeEnabled({ timeout: 20_000 });
    await launcher.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText(consentWarning);
    await dialog.getByRole('button', { name: scenario.consent }).click();
    const input = dialog.getByRole('textbox');
    await input.fill(disclosure);
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/assistant') &&
        response.request().method() === 'POST',
    );
    await input.press('Enter');
    const response = await responsePromise;
    expect(response.status()).toBe(200);
    expect(response.headers()['x-luminol-assistant-mode']).toBe('local');
    const answer = dialog.locator('[data-turn="assistant"]').last();
    await expect(answer).toContainText(replyWarning);
    await expect(answer).not.toContainText(disclosure);
    await expect(answer.locator('a').first()).toHaveAttribute(
      'href',
      `/${locale}/contact`,
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(locale === 'ar' ? 320 : 390);
  });
}

for (const [
  locale,
  languageQuestion,
  expectedLanguage,
  followupQuestion,
  expectedSyllabus,
] of [
  [
    'en',
    'Is the child psychology diagnosis and intervention course taught in English?',
    'French and Arabic, not English',
    'What are its modules?',
    'Examples of published topics',
  ],
  [
    'fr',
    'La formation psychologie de l’enfant : diagnostic et intervention est-elle dispensée en anglais ?',
    'français et en arabe, pas en anglais',
    'Quels sont ses modules ?',
    'Exemples de thèmes publiés',
  ],
  [
    'ar',
    'هل يتم تدريس دورة علم نفس الطفل: التشخيص وبرامج التكفّل باللغة الإنجليزية؟',
    'بالفرنسية والعربية، وليس بالإنجليزية',
    'ما محاورها؟',
    'أمثلة على المحاور المنشورة',
  ],
] as const) {
  test(`assistant retains the named course for a safe syllabus follow-up (${locale})`, async ({
    page,
  }) => {
    const scenario = scenarios.find((item) => item.locale === locale)!;
    await page.setViewportSize({
      width: locale === 'ar' ? 320 : 390,
      height: 844,
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}`);
    const launcher = page.getByRole('button', { name: scenario.launcher });
    await expect(launcher).toBeEnabled({ timeout: 20_000 });
    await launcher.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: scenario.consent }).click();
    const input = dialog.getByRole('textbox');
    const courseHref = `/${locale}/programmes/child-psychology-diagnosis-intervention`;
    const send = async (question: string, skill: string, text: string) => {
      await input.fill(question);
      const responsePromise = page.waitForResponse(
        (response) =>
          response.url().endsWith('/api/assistant') &&
          response.request().method() === 'POST',
      );
      await input.press('Enter');
      const response = await responsePromise;
      expect(response.status()).toBe(200);
      expect(response.headers()['x-luminol-assistant-mode']).toBe('local');
      expect(response.headers()['x-luminol-assistant-skill']).toBe(skill);
      const answer = dialog.locator('[data-turn="assistant"]').last();
      await expect(answer).toContainText(text, { timeout: 20_000 });
      await expect(answer.locator(`a[href="${courseHref}"]`)).toBeVisible();
    };
    await send(languageQuestion, 'founder-teaching-language', expectedLanguage);
    await send(followupQuestion, 'syllabus-guide', expectedSyllabus);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(locale === 'ar' ? 320 : 390);
  });
}

test('assistant uses local mode by default and can withdraw external permission', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en');
  const launcher = page.getByRole('button', { name: 'Ask Luminol Assistant' });
  await page.evaluate(() =>
    sessionStorage.setItem('luminol-assistant-consent', '1'),
  );
  const choices: boolean[] = [];
  await page.route('**/api/assistant', async (route) => {
    choices.push(route.request().postDataJSON().allowExternalProvider);
    await route.fulfill({
      status: 200,
      contentType: 'text/plain',
      body: 'Synthetic answer',
      headers: { 'X-Luminol-Assistant-Mode': 'local' },
    });
  });
  await launcher.click();
  const dialog = page.getByRole('dialog');
  // A legacy generic acceptance cannot constitute external permission.
  await dialog.getByRole('button', { name: 'I understand — start' }).click();
  await dialog.getByRole('button', { name: 'Where is the academy?' }).click();
  await expect(dialog.getByText('Synthetic answer')).toBeVisible();
  expect(choices).toEqual([false]);

  await dialog.getByRole('button', { name: 'Privacy choices' }).click();
  await expect(dialog.getByText('Synthetic answer')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Allow external AI' }).click();
  await dialog.getByRole('button', { name: 'Where is the academy?' }).click();
  await expect(dialog.getByText('Synthetic answer')).toBeVisible();
  expect(choices).toEqual([false, true]);

  await dialog.getByRole('button', { name: 'Stop external AI' }).click();
  await expect(dialog.getByText('Synthetic answer')).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      sessionStorage.getItem('luminol-assistant-choice-v2'),
    ),
  ).toBeNull();
  await dialog.getByRole('button', { name: 'I understand — start' }).click();
  await dialog.getByRole('button', { name: 'Where is the academy?' }).click();
  await expect(dialog.getByText('Synthetic answer')).toBeVisible();
  expect(choices).toEqual([false, true, false]);
});
