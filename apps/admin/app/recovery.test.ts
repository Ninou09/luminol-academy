import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ErrorPage from './error';
import NotFoundPage from './not-found';

const testLocale = vi.hoisted(() => ({ value: 'en' }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/' + testLocale.value + '/enquiries',
}));
vi.mock('../lib/request-locale', () => ({
  getAdminRequestLocale: async () => testLocale.value,
}));

describe('staff recovery surfaces', () => {
  it.each([
    ['en', 'This page could not load', 'Page not found'],
    ['fr', 'Impossible de charger cette page', 'Page introuvable'],
    ['ar', 'تعذّر تحميل هذه الصفحة', 'الصفحة غير موجودة'],
  ])(
    'provides safe localized recovery in %s',
    async (locale, title, notFound) => {
      testLocale.value = locale;
      const failure = renderToStaticMarkup(
        createElement(ErrorPage, { retry: () => {} }),
      );
      const missing = renderToStaticMarkup(await NotFoundPage());
      expect(failure).toContain(title);
      expect(failure).toContain('type="button"');
      expect(failure).toContain('role="alert"');
      expect(missing).toContain(notFound);
      expect(missing).not.toContain('type="button"');
      for (const html of [failure, missing]) {
        expect(html).toContain('href="/' + locale + '"');
        expect(html).toContain('<main');
        expect(html).not.toMatch(/stack trace|database_url|https?:\/\//i);
      }
    },
  );
});
