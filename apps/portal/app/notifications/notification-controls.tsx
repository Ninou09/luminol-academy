'use client';

import {
  startTransition,
  useActionState,
  useOptimistic,
  useState,
} from 'react';
import type { getPortalCopy } from '../../lib/portal-localization';
import { setNotificationRead, updateMarketingPreference } from './actions';
import styles from './notification-controls.module.css';

type Copy = ReturnType<typeof getPortalCopy>['notifications'];

export function NotificationReadToggle({
  id,
  read,
  copy,
}: {
  id: string;
  read: boolean;
  copy: Copy;
}) {
  const [local, setLocal] = useState(() => ({
    server: { id, read },
    value: read,
  }));
  // Revalidation may carry a newer read state from another client. Local
  // acknowledgements must not continue to override that authoritative value.
  const serverChanged = local.server.id !== id || local.server.read !== read;
  const current = serverChanged ? { server: { id, read }, value: read } : local;
  if (serverChanged) setLocal(current);
  const [shownRead, setOptimisticRead] = useOptimistic(current.value);
  const [result, submit, pending] = useActionState<
    { failed: boolean; server: typeof current.server } | null,
    FormData
  >(async (_, data) => {
    const next = data.get('read') === 'true';
    setOptimisticRead(next);
    try {
      await setNotificationRead(data);
      setLocal((previous) =>
        previous.server === current.server
          ? { ...previous, value: next }
          : previous,
      );
      return { failed: false, server: current.server };
    } catch {
      return { failed: true, server: current.server };
    }
  }, null);

  return (
    <form action={submit} className={styles.readForm}>
      <input type="hidden" name="notificationId" value={id} />
      <input type="hidden" name="read" value={shownRead ? 'false' : 'true'} />
      <button
        className={styles.button}
        type="submit"
        disabled={pending}
        aria-busy={pending}
      >
        {shownRead ? copy.markUnread : copy.markRead}
      </button>
      {result?.failed && result.server === current.server && !pending && (
        <p className={styles.error} role="alert">
          {copy.saveError}
        </p>
      )}
    </form>
  );
}

export function MarketingPreferenceForm({
  enabled,
  timeZone,
  copy,
}: {
  enabled: boolean;
  timeZone: string;
  copy: Copy;
}) {
  type Preference = { enabled: boolean; timeZone: string };
  const same = (a: Preference, b: Preference) =>
    a.enabled === b.enabled && a.timeZone === b.timeZone;
  const [form, setForm] = useState(() => {
    const server = { enabled, timeZone };
    return { server, saved: server, draft: server };
  });
  const incoming = { enabled, timeZone };
  const serverChanged = !same(form.server, incoming);
  // A changed server snapshot supersedes a stale unsaved opt-in. Never submit
  // a discarded draft or restore it after a request from an older snapshot.
  const current = serverChanged
    ? { server: incoming, saved: incoming, draft: incoming }
    : form;
  if (serverChanged) setForm(current);
  const { saved, draft } = current;
  const [state, submit, pending] = useActionState<
    | { kind: 'idle' }
    | { kind: 'saved'; committed: Preference }
    | { kind: 'failed'; server: Preference },
    FormData
  >(
    async (_, data) => {
      try {
        await updateMarketingPreference(data);
        const committed = {
          enabled: data.get('enabled') === 'on',
          timeZone: String(data.get('timeZone') ?? ''),
        };
        setForm((previous) =>
          previous.server === current.server
            ? { ...previous, saved: committed, draft: committed }
            : previous,
        );
        return { kind: 'saved', committed };
      } catch {
        setForm((previous) =>
          previous.server === current.server
            ? { ...previous, draft: previous.saved }
            : previous,
        );
        return { kind: 'failed', server: current.server };
      }
    },
    { kind: 'idle' },
  );

  return (
    <form
      action={submit}
      className={styles.preferencesForm}
      onSubmit={(event) => {
        // Submit the controlled draft without React's automatic form reset.
        // On failure the action explicitly restores the last saved consent.
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => submit(data));
      }}
    >
      <label className={styles.consent}>
        <input
          type="checkbox"
          name="enabled"
          checked={draft.enabled}
          onChange={(event) => {
            const enabled = event.currentTarget.checked;
            setForm((previous) => ({
              ...previous,
              draft: { ...previous.draft, enabled },
            }));
          }}
          disabled={pending}
        />
        <span>{copy.marketing}</span>
      </label>
      <label className={styles.timeZone}>
        <span>{copy.timeZone}</span>
        <input
          name="timeZone"
          dir="ltr"
          value={draft.timeZone}
          onChange={(event) => {
            const timeZone = event.currentTarget.value;
            setForm((previous) => ({
              ...previous,
              draft: { ...previous.draft, timeZone },
            }));
          }}
          disabled={pending}
          required
        />
      </label>
      <button className={styles.button} type="submit" disabled={pending}>
        {copy.save}
      </button>
      <p className={styles.status} role="status">
        {pending
          ? copy.saving
          : state.kind === 'saved' &&
              same(state.committed, saved) &&
              draft === saved
            ? copy.saved
            : ''}
      </p>
      {state.kind === 'failed' &&
        state.server === current.server &&
        !pending && (
          <p className={styles.error} role="alert">
            {copy.saveError}
          </p>
        )}
    </form>
  );
}
