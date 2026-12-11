'use client';

import { useRef } from 'react';

export function useSubmissionRetry() {
  const attempt = useRef<{ body: string; key: string } | null>(null);

  return {
    keyFor(body: string) {
      if (attempt.current?.body === body) return attempt.current.key;
      const key = globalThis.crypto?.randomUUID?.();
      attempt.current = key ? { body, key } : null;
      return key;
    },
    complete() {
      attempt.current = null;
    },
  };
}
