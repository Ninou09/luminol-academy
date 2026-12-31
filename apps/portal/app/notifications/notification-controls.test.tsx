// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPortalCopy } from '../../lib/portal-localization';
import {
  MarketingPreferenceForm,
  NotificationReadToggle,
} from './notification-controls';

const actions = vi.hoisted(() => ({
  setNotificationRead: vi.fn(),
  updateMarketingPreference: vi.fn(),
}));
vi.mock('./actions', () => actions);

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  vi.resetAllMocks();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});

describe('notification preference feedback', () => {
  it.each(['en', 'fr', 'ar'] as const)(
    'keeps the saved consent visible after failure and retry (%s)',
    async (locale) => {
      const copy = getPortalCopy(locale).notifications;
      actions.updateMarketingPreference
        .mockRejectedValueOnce(Error('synthetic failure'))
        .mockResolvedValue(undefined);
      await act(() =>
        root.render(
          <MarketingPreferenceForm
            enabled={false}
            timeZone="Africa/Algiers"
            copy={copy}
          />,
        ),
      );
      const checkbox = container.querySelector<HTMLInputElement>(
        'input[name=enabled]',
      )!;
      const submit = container.querySelector('button')!;
      await act(() => checkbox.click());
      expect(checkbox.checked).toBe(true);
      await act(async () => submit.click());
      expect(container.querySelector('[role=alert]')?.textContent).toBe(
        copy.saveError,
      );
      expect(checkbox.checked).toBe(false);
      expect(submit.disabled).toBe(false);

      await act(() => checkbox.click());
      await act(async () => submit.click());
      expect(
        actions.updateMarketingPreference.mock.calls.at(-1)?.[0].get('enabled'),
      ).toBe('on');
      expect(container.querySelector('[role=status]')?.textContent).toBe(
        copy.saved,
      );
      expect(container.querySelector('[role=alert]')).toBeNull();
      expect(checkbox.checked).toBe(true);

      await act(() => checkbox.click());
      await act(async () => submit.click());
      expect(
        actions.updateMarketingPreference.mock.calls.at(-1)?.[0].get('enabled'),
      ).toBeNull();
      expect(checkbox.checked).toBe(false);
      expect(container.querySelector('[role=status]')?.textContent).toBe(
        copy.saved,
      );
      expect(actions.updateMarketingPreference).toHaveBeenCalledTimes(3);
    },
  );

  it.each(['en', 'fr', 'ar'] as const)(
    'rolls back a failed read toggle and permits a retry (%s)',
    async (locale) => {
      const copy = getPortalCopy(locale).notifications;
      actions.setNotificationRead
        .mockRejectedValueOnce(Error('synthetic failure'))
        .mockResolvedValue(undefined);
      await act(() =>
        root.render(
          <NotificationReadToggle
            id="synthetic-note"
            read={false}
            copy={copy}
          />,
        ),
      );
      const submit = container.querySelector('button')!;
      await act(async () => submit.click());
      expect(submit.textContent).toBe(copy.markRead);
      expect(container.querySelector('[role=alert]')?.textContent).toBe(
        copy.saveError,
      );
      await act(async () => submit.click());
      expect(submit.textContent).toBe(copy.markUnread);
      expect(container.querySelector('[role=alert]')).toBeNull();
      await act(async () => submit.click());
      expect(submit.textContent).toBe(copy.markRead);
      expect(
        actions.setNotificationRead.mock.calls.map(([data]) => [
          data.get('notificationId'),
          data.get('read'),
        ]),
      ).toEqual([
        ['synthetic-note', 'true'],
        ['synthetic-note', 'true'],
        ['synthetic-note', 'false'],
      ]);
    },
  );

  it.each(['en', 'fr', 'ar'] as const)(
    'uses newer server notification state after a locally saved change (%s)',
    async (locale) => {
      const copy = getPortalCopy(locale).notifications;
      actions.setNotificationRead.mockResolvedValue(undefined);
      const renderRead = async (read: boolean) => {
        await act(() =>
          root.render(
            <NotificationReadToggle
              id="synthetic-note"
              read={read}
              copy={copy}
            />,
          ),
        );
      };
      await renderRead(false);
      await act(async () => container.querySelector('button')!.click());
      expect(container.querySelector('button')?.textContent).toBe(
        copy.markUnread,
      );
      await renderRead(true); // acknowledgement from server
      await renderRead(false); // later changed by another client
      expect(container.querySelector('button')?.textContent).toBe(
        copy.markRead,
      );
      expect(
        container.querySelector<HTMLInputElement>('input[name=read]')?.value,
      ).toBe('true');
      expect(actions.setNotificationRead).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['en', 'fr', 'ar'] as const)(
    'honors newer saved marketing preferences without submitting a stale draft (%s)',
    async (locale) => {
      const copy = getPortalCopy(locale).notifications;
      actions.updateMarketingPreference.mockResolvedValue(undefined);
      const renderPreference = async (enabled: boolean, timeZone: string) => {
        await act(() =>
          root.render(
            <MarketingPreferenceForm
              enabled={enabled}
              timeZone={timeZone}
              copy={copy}
            />,
          ),
        );
      };
      const checkbox = () =>
        container.querySelector<HTMLInputElement>('input[name=enabled]')!;
      const zone = () =>
        container.querySelector<HTMLInputElement>('input[name=timeZone]')!;
      await renderPreference(false, 'Africa/Algiers');
      await act(() => checkbox().click());
      await act(async () => container.querySelector('button')!.click());
      expect(checkbox().checked).toBe(true);
      await renderPreference(true, 'Africa/Algiers');
      await renderPreference(false, 'Europe/Paris');
      expect(checkbox().checked).toBe(false);
      expect(zone().value).toBe('Europe/Paris');
      // A user started an unsaved opt-in, then a different server preference arrived.
      await act(() => checkbox().click());
      expect(checkbox().checked).toBe(true);
      await renderPreference(false, 'UTC');
      expect(checkbox().checked).toBe(false);
      expect(zone().value).toBe('UTC');
      expect(actions.updateMarketingPreference).toHaveBeenCalledTimes(1);
    },
  );

  it('does not let a late read acknowledgement override a newer server snapshot', async () => {
    const copy = getPortalCopy('en').notifications;
    let complete!: () => void;
    actions.setNotificationRead.mockReturnValue(
      new Promise<void>((resolve) => {
        complete = resolve;
      }),
    );
    const renderRead = async (read: boolean) => {
      await act(() =>
        root.render(
          <NotificationReadToggle
            id="synthetic-note"
            read={read}
            copy={copy}
          />,
        ),
      );
    };
    await renderRead(false);
    await act(async () => {
      container.querySelector('button')!.click();
    });
    expect(container.querySelector('button')?.disabled).toBe(true);
    await renderRead(true);
    await renderRead(false);
    await act(async () => complete());
    expect(container.querySelector('button')?.textContent).toBe(copy.markRead);
    expect(container.querySelector('button')?.disabled).toBe(false);
    expect(actions.setNotificationRead).toHaveBeenCalledTimes(1);
  });

  it('does not let a late consent acknowledgement restore an outdated opt-in', async () => {
    const copy = getPortalCopy('en').notifications;
    let complete!: () => void;
    actions.updateMarketingPreference.mockReturnValue(
      new Promise<void>((resolve) => {
        complete = resolve;
      }),
    );
    const renderPreference = async (enabled: boolean, timeZone: string) => {
      await act(() =>
        root.render(
          <MarketingPreferenceForm
            enabled={enabled}
            timeZone={timeZone}
            copy={copy}
          />,
        ),
      );
    };
    const checkbox = () =>
      container.querySelector<HTMLInputElement>('input[name=enabled]')!;
    await renderPreference(false, 'Africa/Algiers');
    await act(() => checkbox().click());
    await act(async () => {
      container.querySelector('button')!.click();
    });
    expect(checkbox().disabled).toBe(true);
    await renderPreference(false, 'UTC');
    await act(async () => complete());
    expect(checkbox().checked).toBe(false);
    expect(checkbox().disabled).toBe(false);
    expect(
      container.querySelector<HTMLInputElement>('input[name=timeZone]')?.value,
    ).toBe('UTC');
    expect(container.querySelector('[role=status]')?.textContent).not.toBe(
      copy.saved,
    );
    expect(actions.updateMarketingPreference).toHaveBeenCalledTimes(1);
  });
});
