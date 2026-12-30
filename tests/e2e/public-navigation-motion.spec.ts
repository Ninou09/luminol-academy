import { expect, test } from '@playwright/test';

type MotionWindow = Window & {
  __luminolLenis?: { isStopped: boolean };
};

test('a calendar attachment does not stop scrolling on the events page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en/events');
  await expect
    .poll(() =>
      page.evaluate(() => (window as MotionWindow).__luminolLenis?.isStopped),
    )
    .toBe(false);

  // The actual public events calendar URL is an attachment, not a document
  // navigation. Use a synthetic event to exercise the browser behavior
  // independent of the current event schedule.
  await page.route(
    '**/api/events/calendar-regression/calendar?lang=en',
    (route) =>
      route.fulfill({
        contentType: 'text/calendar; charset=utf-8',
        headers: { 'Content-Disposition': 'attachment; filename="test.ics"' },
        body: 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n',
      }),
  );
  await page.evaluate(() => {
    const link = document.createElement('a');
    link.href = '/api/events/calendar-regression/calendar?lang=en';
    link.textContent = 'Synthetic calendar download';
    link.style.cssText =
      'position:fixed;top:50%;left:50%;z-index:2147483647;background:white;color:black';
    document.body.append(link);
  });

  const downloaded = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Synthetic calendar download' }).click();
  expect((await downloaded).suggestedFilename()).toBe('test.ics');
  await expect(page).toHaveURL(/\/en\/events$/);
  await expect
    .poll(() =>
      page.evaluate(() => (window as MotionWindow).__luminolLenis?.isStopped),
    )
    .toBe(false);
});

test('same-page navigation does not animate in reduced-motion mode', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/about');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');

  const behaviors = await page.evaluate(() => {
    const called: (ScrollBehavior | undefined)[] = [];
    const original = window.scrollTo;
    window.scrollTo = new Proxy(original, {
      apply(target, thisArg, args) {
        if (typeof args[0] === 'object') called.push(args[0].behavior);
        return Reflect.apply(target, thisArg, args);
      },
    });

    // A native link activation exercises the global capture handler before
    // the framework handles (or prevents) the actual link navigation.
    const link = document.createElement('a');
    link.href = location.href;
    link.addEventListener('click', (event) => event.preventDefault());
    document.body.append(link);
    try {
      link.click();
      return called;
    } finally {
      link.remove();
      window.scrollTo = original;
    }
  });
  expect(behaviors).toContain('instant');
  expect(behaviors).not.toContain('smooth');
});
