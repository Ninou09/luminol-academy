'use client';

import { useFormStatus } from 'react-dom';
import styles from './lesson-completion-button.module.css';

export function LessonCompletionButton({
  label,
  pendingLabel,
  className,
}: {
  label: string;
  pendingLabel: string;
  className?: string | undefined;
}) {
  const { pending } = useFormStatus();

  return (
    <>
      <button
        type="submit"
        className={[styles.button, className].filter(Boolean).join(' ')}
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? pendingLabel : label}
      </button>
      <span className={styles.status} role="status" aria-atomic="true">
        {pending ? pendingLabel : ''}
      </span>
    </>
  );
}
