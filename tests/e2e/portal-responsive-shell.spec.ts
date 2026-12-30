import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Exercise the actual portal stylesheet with synthetic navigation labels only.
// This does not authenticate or contact the student database.
const css = [
  'packages/config/tailwind/tokens.css',
  'apps/portal/app/globals.css',
  'apps/portal/app/portal-localization.css',
  'apps/portal/app/portal-theme.css',
]
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n')
  .replace('@theme {', ':root {')
  .replace(/^@(?:import|source).*;\s*$/gm, '');
const labels = {
  en: [
    'Overview',
    'My courses',
    'Explore programmes',
    'My requests',
    'Calendar & sessions',
    'Payments & invoices',
    'My profile',
    'Help & appointments',
  ],
  fr: [
    'Vue d’ensemble',
    'Mes cours',
    'Explorer les programmes',
    'Mes demandes',
    'Calendrier et séances',
    'Paiements et factures',
    'Mon profil',
    'Aide et rendez-vous',
  ],
  ar: [
    'نظرة عامة',
    'دوراتي',
    'استكشاف البرامج',
    'طلباتي',
    'التقويم والحصص',
    'المدفوعات والفواتير',
    'ملفي الشخصي',
    'المساعدة والمواعيد',
  ],
} as const;

for (const locale of ['en', 'fr', 'ar'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    test(`student navigation remains visible at narrow widths (${locale}, ${theme})`, async ({
      page,
    }) => {
      await page.setContent(
        `<html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}" data-portal-theme="${theme}"><head><style>${css}</style></head><body><main><header class="portal-header"><a class="brand-link" href="#home">Luminol Academy</a><div class="portal-account"><nav class="portal-locale-switcher"><a href="#en">EN</a><a href="#fr">FR</a><a href="#ar">AR</a></nav><a class="student-points-badge" href="#points">0</a><button class="portal-theme-icon">☀</button><div class="account-menu"><a href="#profile">S</a><button class="account-logout">↪</button></div></div></header><aside class="student-sidebar"><nav class="student-sidebar-links">${labels[locale].map((label, index) => `<a href="#item-${index}" ${index === 0 ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg><span>${label}</span></a>`).join('')}</nav></aside><div class="dashboard-shell"><h1>Student</h1></div></main></body></html>`,
      );
      for (const width of [320, 375, 460, 620, 760, 768, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        const navigation = page.locator('.student-sidebar-links');
        await expect(navigation.getByRole('link')).toHaveCount(8);
        const dimensions = await page.evaluate(() => ({
          document: document.documentElement.scrollWidth,
          viewport: window.innerWidth,
          nav: document.querySelector('.student-sidebar-links')!.scrollWidth,
          navClient: document.querySelector('.student-sidebar-links')!
            .clientWidth,
        }));
        expect(
          dimensions.document,
          `${locale} ${theme} ${width}px document`,
        ).toBeLessThanOrEqual(dimensions.viewport + 1);
        expect(
          dimensions.nav,
          `${locale} ${theme} ${width}px navigation`,
        ).toBeLessThanOrEqual(dimensions.navClient + 1);
        for (const link of await navigation.getByRole('link').all()) {
          const box = await link.boundingBox();
          expect(box?.height).toBeGreaterThanOrEqual(width <= 760 ? 44 : 41);
          expect(box?.x).toBeGreaterThanOrEqual(0);
          expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
            width + 1,
          );
        }
        const language = page.locator('.portal-locale-switcher a').first();
        await language.focus();
        await expect(language).toBeFocused();
        await expect(language).toHaveCSS('outline-style', 'solid');
        await expect(language).toHaveCSS('outline-width', '2px');
        await navigation.getByRole('link').last().focus();
        await expect(navigation.getByRole('link').last()).toBeFocused();
        await expect(navigation.getByRole('link').last()).toHaveCSS(
          'outline-style',
          'solid',
        );
      }
    });
  }
}

const signOutErrors = {
  en: 'Sign-out could not be confirmed. Retry before leaving a shared device.',
  fr: 'La déconnexion n’a pas pu être confirmée. Réessayez avant de quitter un appareil partagé.',
  ar: 'تعذّر تأكيد تسجيل الخروج. حاول مجددًا قبل مغادرة الجهاز المشترك.',
} as const;

for (const locale of ['en', 'fr', 'ar'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    test(`sign-out retry and error remain visible at narrow widths (${locale}, ${theme})`, async ({
      page,
    }) => {
      await page.setContent(
        `<html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}" data-portal-theme="${theme}"><head><style>${css}</style></head><body><main><header class="portal-header"><a class="brand-link" href="#home">Luminol Academy</a><div class="portal-account"><nav class="portal-locale-switcher"><a href="#en">EN</a><a href="#fr">FR</a><a href="#ar">AR</a></nav><a class="student-points-badge" href="#points"><span>Unavailable</span></a><button class="portal-theme-icon">☀</button><div class="account-menu"><a href="#profile">S</a><button type="button" class="account-logout" aria-label="Sign out">↪</button></div></div></header><aside class="student-sidebar"><nav class="student-sidebar-links"><a href="#home">${labels[locale][0]}</a></nav></aside><div class="dashboard-shell"><h1>Student</h1></div></main></body></html>`,
      );
      await page.evaluate((message) => {
        const menu = document.querySelector('.account-menu')!;
        menu.querySelector('.account-logout')!.addEventListener('click', () => {
          const existing = menu.querySelector('[role=alert]');
          if (existing) {
            existing.remove();
            return;
          }
          const alert = document.createElement('p');
          alert.className = 'account-message';
          alert.setAttribute('role', 'alert');
          alert.dataset.error = 'true';
          alert.textContent = message;
          menu.append(alert);
        });
      }, signOutErrors[locale]);
      const retry = page.getByRole('button', { name: 'Sign out' });
      const alert = page.getByRole('alert');
      for (const width of [320, 390, 620, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await retry.click();
        await expect(alert).toHaveText(signOutErrors[locale]);
        const dimensions = await page.evaluate(() => {
          const root = document.documentElement;
          const bounds = (selector: string) => {
            const rect = document
              .querySelector(selector)!
              .getBoundingClientRect();
            return { left: rect.left, right: rect.right };
          };
          return {
            viewport: root.clientWidth,
            document: root.scrollWidth,
            retry: bounds('.account-logout'),
            alert: bounds('.account-menu [role=alert]'),
          };
        });
        expect(
          dimensions.document,
          `${locale} ${theme} ${width}px error`,
        ).toBeLessThanOrEqual(dimensions.viewport + 1);
        for (const rect of [dimensions.retry, dimensions.alert]) {
          expect(rect.left).toBeGreaterThanOrEqual(-1);
          expect(rect.right).toBeLessThanOrEqual(dimensions.viewport + 1);
        }
        await retry.focus();
        await expect(retry).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(alert).toHaveCount(0);
      }
    });
  }
}

for (const theme of ['light', 'dark'] as const) {
  test(`calendar and profile control text meets AA contrast (${theme})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.setContent(
      `<html lang="en" data-portal-theme="${theme}"><head><title>Fixture</title><style>${css}</style></head><body><main><h1>Student</h1><section class="month-calendar"><div class="month-calendar-grid"><span class="month-weekday">Mon</span><button class="month-other" aria-label="Previous month, 31" aria-pressed="false"><span>31</span></button><button aria-pressed="true"><span>1</span></button></div><div class="month-calendar-footer"><small>Algeria time</small></div><div class="month-selected"><p>No sessions on this date.</p></div></section><section class="account-card"><button class="account-primary-action">Save changes</button></section></main></body></html>`,
    );
    const result = await new AxeBuilder({ page })
      .withRules(['color-contrast'])
      .analyze();
    expect(
      result.violations.map((v) => v.nodes.map((n) => n.failureSummary)),
    ).toEqual([]);
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`course count has readable contrast (${theme})`, async ({ page }) => {
    const enrollmentCss = readFileSync(
      'apps/portal/components/student-enrollments.module.css',
      'utf8',
    );
    await page.setContent(
      `<html lang="en" data-portal-theme="${theme}"><head><style>${css}\n${enrollmentCss}</style></head><body><main><h1>Student</h1><div class="groupHeader" style="background:var(--color-brand-canvas)"><h2>Studying now <small>1</small></h2></div></main></body></html>`,
    );
    const contrast = await page
      .locator('.groupHeader small')
      .evaluate((count) => {
        const foreground = getComputedStyle(count).color;
        const background = getComputedStyle(
          count.closest('.groupHeader')!,
        ).backgroundColor;
        const luminance = (rgb: string) => {
          const channels = rgb
            .match(/\d+(?:\.\d+)?/g)!
            .slice(0, 3)
            .map((value) => {
              const channel = Number(value) / 255;
              return channel <= 0.04045
                ? channel / 12.92
                : ((channel + 0.055) / 1.055) ** 2.4;
            });
          return (
            channels[0]! * 0.2126 +
            channels[1]! * 0.7152 +
            channels[2]! * 0.0722
          );
        };
        const a = luminance(foreground);
        const b = luminance(background);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });
}
