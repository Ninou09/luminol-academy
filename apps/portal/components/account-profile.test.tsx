// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { AccountMenu } from './account-profile';
const mock = vi.hoisted(() => ({ signOut: vi.fn() }));
vi.mock('@clerk/nextjs', () => ({
  useUser: () => ({
    user: { id: 'fixture', firstName: 'Synthetic', hasImage: false },
  }),
  useClerk: () => ({ signOut: mock.signOut }),
  useReverification: vi.fn(),
}));
vi.mock('next/link', () => ({
  default: ({ children, ...props }: React.ComponentProps<'a'>) => (
    <a {...props}>{children}</a>
  ),
}));
vi.mock('@luminol/localization', () => ({
  localizeHref: (locale: string, path: string) => `/${locale}${path}`,
}));
let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});
describe('profile link accessible name', () => {
  it.each(['en', 'fr', 'ar'] as const)(
    'includes visible initials (%s)',
    async (locale) => {
      await act(() => root.render(<AccountMenu locale={locale} />));
      const link = container.querySelector('a')!;
      expect(link.getAttribute('aria-label')).toContain(link.textContent!);
    },
  );
});

describe('profile sign-out feedback', () => {
  it.each([
    ['en', 'Sign-out could not be confirmed'],
    ['fr', 'La déconnexion n’a pas pu être confirmée'],
    ['ar', 'تعذّر تأكيد تسجيل الخروج'],
  ] as const)(
    'reports failure and clears it on a successful retry (%s)',
    async (locale, message) => {
      mock.signOut
        .mockRejectedValueOnce(Error('fixture failure'))
        .mockResolvedValueOnce(undefined);
      await act(() => root.render(<AccountMenu locale={locale} />));
      const button = container.querySelector('button')!;
      expect(container.querySelector('[role=alert]')).toBeNull();
      await act(async () => button.click());
      expect(container.querySelector('[role=alert]')?.textContent).toContain(
        message,
      );
      expect(button.disabled).toBe(false);
      await act(async () => button.click());
      expect(container.querySelector('[role=alert]')).toBeNull();
      expect(mock.signOut).toHaveBeenLastCalledWith({
        redirectUrl: `/${locale}/sign-in`,
      });
    },
  );
});
