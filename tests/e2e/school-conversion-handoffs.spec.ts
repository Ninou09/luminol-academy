import { expect, test } from '@playwright/test';

const schools = ['psychology', 'languages', 'training'] as const;

test.use({ viewport: { width: 320, height: 812 }, reducedMotion: 'reduce' });

for (const locale of ['ar', 'en', 'fr'] as const) {
  test(`${locale}: each school's closing link opens its editable, preselected enquiry`, async ({
    page,
  }) => {
    for (const school of schools) {
      await page.goto(`/${locale}/schools/${school}`);
      const link = page.locator(
        'section[aria-labelledby="school-cta-title"] a',
      );
      const href = `/${locale}/contact?school=${school}#contact-form`;
      await expect(link).toHaveAttribute('href', href);
      await link.click();
      await expect(page).toHaveURL(href);
      const select = page.locator('#contact-form select[name=school]');
      await expect(select).toHaveValue(school.toUpperCase());
      await expect(select).toBeEnabled();
      await expect(page.locator('#contact-form')).toBeInViewport();
      await expect(page.locator('html')).toHaveAttribute(
        'dir',
        locale === 'ar' ? 'rtl' : 'ltr',
      );
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(1);
    }
  });
}

for (const journey of [
  {
    locale: 'en',
    school: 'Languages',
    slug: 'languages',
    ask: 'Ask about enrolment',
    language: 'العربية',
    target: 'ar',
  },
  {
    locale: 'fr',
    school: 'Formation professionnelle',
    slug: 'training',
    ask: 'Me renseigner sur les inscriptions',
    language: 'English',
    target: 'en',
  },
  {
    locale: 'ar',
    school: 'اللغات',
    slug: 'languages',
    ask: 'الاستفسار عن التسجيل',
    language: 'Français',
    target: 'fr',
  },
] as const) {
  test(`${journey.locale}: the guide puts the requested enrolment action first, in the chosen language`, async ({
    page,
  }) => {
    await page.goto(`/${journey.locale}/schools#school-quiz`);
    const quiz = page.locator('#school-quiz');
    for (const name of [journey.school, journey.ask, journey.language]) {
      await quiz.getByRole('button', { name, exact: true }).press('Enter');
    }
    const action = quiz.getByRole('link').first();
    await expect(action).toHaveAccessibleName(journey.ask);
    await expect(action).toHaveAttribute('hreflang', journey.target);
    await action.press('Enter');
    await expect(page).toHaveURL(
      `/${journey.target}/contact?school=${journey.slug}#contact-form`,
    );
    await expect(page.locator('#contact-form [name=school]')).toHaveValue(
      journey.slug.toUpperCase(),
    );
  });
}

test('an unavailable catalogue gives a direct, school-aware recovery path', async ({
  page,
}) => {
  await page.goto(
    '/ar/programmes?school=training&q=no-matching-catalogue-entry',
  );
  const state = page.getByRole('main').getByRole('status');
  await expect(state).toBeVisible();
  const link = state.getByRole('link', { name: /اسأل لومينول/ });
  await expect(link).toHaveAttribute(
    'href',
    '/ar/contact?school=training#contact-form',
  );
  await link.click();
  await expect(page.locator('#contact-form [name=school]')).toHaveValue(
    'TRAINING',
  );
});
