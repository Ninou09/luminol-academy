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
  const [savedRead, setSavedRead] = useState<boolean | null>(null);
  const [shownRead, setOptimisticRead] = useOptimistic(savedRead ?? read);
  const [failed, submit, pending] = useActionState(
    async (_: boolean, data: FormData) => {
      const next = data.get('read') === 'true';
      setOptimisticRead(next);
      try {
        await setNotificationRead(data);
        setSavedRead(next);
        return false;
      } catch {
        return true;
      }
    },
    false,
  );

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
      {failed && !pending && (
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
  const [saved, setSaved] = useState({ enabled, timeZone });
  const [draft, setDraft] = useState(saved);
  const [state, submit, pending] = useActionState<
    'idle' | 'saved' | 'failed',
    FormData
  >(async (_, data) => {
    try {
      await updateMarketingPreference(data);
      const committed = {
        enabled: data.get('enabled') === 'on',
        timeZone: String(data.get('timeZone') ?? ''),
      };
      setSaved(committed);
      setDraft(committed);
      return 'saved';
    } catch {
      setDraft(saved);
      return 'failed';
    }
  }, 'idle');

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
          onChange={(event) =>
            setDraft({ ...draft, enabled: event.target.checked })
          }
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
          onChange={(event) =>
            setDraft({ ...draft, timeZone: event.target.value })
          }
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
          : state === 'saved' && draft === saved
            ? copy.saved
            : ''}
      </p>
      {state === 'failed' && !pending && (
        <p className={styles.error} role="alert">
          {copy.saveError}
        </p>
      )}
    </form>
  );
}
