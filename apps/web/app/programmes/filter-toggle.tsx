'use client';
import { useSyncExternalStore, useState } from 'react';
const subscribe = () => () => {};
export function FilterToggle({
  label,
  count,
}: {
  label: string;
  count: number;
}) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [expanded, setExpanded] = useState(false);
  return ready ? (
    <button
      type="button"
      data-filter-toggle=""
      aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}
    >
      {label} ({count}) {expanded ? '−' : '+'}
    </button>
  ) : null;
}
