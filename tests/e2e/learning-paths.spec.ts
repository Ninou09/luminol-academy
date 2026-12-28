import { expect, test } from '@playwright/test';

const atlas = '/psy-library/visual-resources';

test('a keyboard visitor can revise the school guide and open the preferred language', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/schools');
  await page.locator('html[data-motion-ready]').waitFor({ state: 'attached' });
  const school = page.locator(
    'article[aria-labelledby="schools-card-psychology"]',
  );
  await school.locator('summary').press('Enter');
  await expect(school.locator('details')).toHaveAttribute('open', '');
  const quiz = page.locator('#school-quiz');
  const panel = quiz.locator('div[role=group][tabindex="-1"]');
  for (const [index, name] of [
    'Psychology',
    'Request a consultation',
    'Online',
    'Français',
  ].entries()) {
    const choice = quiz.getByRole('button', { name, exact: true });
    await expect(choice).toBeVisible();
    await choice.press('Enter');
    // The guide intentionally moves keyboard focus to the new step. Wait for
    // that transition before focusing the next choice.
    await expect(panel).toBeFocused();
    if (index < 3) {
      await expect(quiz.locator('legend')).toContainText(
        `Question ${index + 2}/4`,
      );
    }
  }
  await expect(
    quiz.getByRole('link', { name: 'Request a consultation' }),
  ).toHaveAttribute('href', '/fr/consultations#consultation-enquiry');
  await quiz.getByRole('button', { name: 'Back' }).click();
  await quiz.getByRole('button', { name: 'العربية' }).click();
  await quiz.getByRole('link', { name: 'Request a consultation' }).click();
  await expect(page.locator('#consultation-enquiry')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('guided reading retains its sequence, history is opt-in and independent of bookmarks', async ({
  page,
}) => {
  await page.goto('/en' + atlas);
  await page.locator('html[data-motion-ready]').waitFor({ state: 'attached' });
  await page.getByRole('button', { name: /Sleep diary/ }).click();
  const reader = page.getByRole('dialog');
  await expect(reader).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem('luminol-reading-v1')),
  ).toBeNull();
  await reader.getByRole('checkbox').check();
  await reader.getByRole('button', { name: 'Favourite', exact: true }).click();
  await reader.getByRole('button', { name: 'Next' }).click();
  await expect(page).toHaveURL(/resource=w03&trail=m19/);
  await expect(reader.locator('[data-resource-paper=w03]')).toBeVisible();
  const french = reader.getByRole('link', { name: 'Français' });
  // Simulate the previous resource's href surviving until React commits.
  // The actual current reading position must win over that stale render.
  await french.evaluate((link) =>
    link.setAttribute(
      'href',
      '/fr/psy-library/visual-resources?resource=m19&trail=m19',
    ),
  );
  await french.click();
  await expect(page).toHaveURL(
    /fr\/psy-library\/visual-resources\?resource=w03&trail=m19/,
  );
  await expect(reader.locator('[data-resource-paper]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-recent] a')).toHaveCount(2);
  await page.goto('/ar/psy-library');
  await expect(page.locator('[data-recent] a').first()).toHaveAttribute(
    'href',
    '/ar' + atlas + '?resource=w03',
  );
  await page.locator('[data-recent] button').click();
  await expect(page.locator('[data-recent]')).toHaveCount(0);
  await page.goto('/en' + atlas);
  await expect(page.locator('[data-resource-card=m19] button')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('unavailable storage leaves the reader usable and favourites in memory', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('unavailable');
      },
    }),
  );
  await page.goto('/en' + atlas);
  await expect(page.locator('[data-reading-preference]')).toContainText(
    'unavailable',
  );
  await page.locator('[data-resource-card=m01] button').click();
  await page.locator('[data-resource-card=m01] a').click();
  await expect(
    page
      .getByRole('dialog')
      .getByRole('button', { name: 'Favourite', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-recent]')).toHaveCount(0);
});

test('comparison can narrow to different fields and remove a single entry', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(
    '/en/programmes/compare?programme=schema-therapy-course&programme=cbt-techniques-course',
  );
  const main = page.getByRole('main');
  await main.getByRole('checkbox', { name: 'Show differences only' }).check();
  await expect(
    main.locator('dl div:not([data-difference])').first(),
  ).toBeHidden();
  await expect(main.locator('dl [data-difference]').first()).toBeVisible();
  await main.getByRole('link', { name: /Schema therapy.*Remove/i }).click();
  await expect(main.locator('[data-comparison-programme]')).toHaveCount(1);
  await expect(main.locator('[data-comparison-programme]')).toHaveAttribute(
    'data-comparison-programme',
    'cbt-techniques-course',
  );
});

test('copying a resource without clipboard permissions exposes a selectable canonical URL', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined }),
  );
  await page.goto('/en/psy-library/visual-resources?resource=m19&trail=m19');
  const reader = page.getByRole('dialog');
  await reader.getByRole('button', { name: 'Copy link' }).click();
  const fallback = reader.getByRole('textbox', {
    name: 'Select and copy this link',
  });
  await expect(fallback).toHaveValue(
    /\/en\/psy-library\/visual-resources\?resource=m19$/,
  );
  await fallback.focus();
  await page.keyboard.press('ArrowRight');
  await expect(reader.locator('[data-resource-paper=m19]')).toBeVisible();
});
