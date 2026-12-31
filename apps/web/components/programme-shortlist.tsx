'use client';

import type { Locale } from '@luminol/localization';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import {
  comparisonHref,
  comparisonLimit,
  shortlistCopy,
} from '../lib/comparison-selection';
import styles from './programme-shortlist.module.css';

const storageKey = 'luminol-programme-shortlist';
const eventName = 'luminol:programme-shortlist';
const serverSnapshot = () => '[]';
const subscribeReady = () => () => {};
let memorySelection: string | null = null;

function snapshot() {
  try {
    return memorySelection ?? window.localStorage.getItem(storageKey) ?? '[]';
  } catch {
    return memorySelection ?? '[]';
  }
}
function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) {
      memorySelection = null;
      listener();
    }
  };
  window.addEventListener(eventName, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(eventName, listener);
    window.removeEventListener('storage', onStorage);
  };
}
function read(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return [
      ...new Set(
        value.filter(
          (slug): slug is string =>
            typeof slug === 'string' &&
            slug.length <= 96 &&
            /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug),
        ),
      ),
    ].slice(0, comparisonLimit);
  } catch {
    return [];
  }
}
function save(slugs: string[]) {
  const value = JSON.stringify(slugs);
  try {
    window.localStorage.setItem(storageKey, value);
    memorySelection = null;
  } catch {
    memorySelection = value;
  }
  window.dispatchEvent(new Event(eventName));
}

export function ShortlistButton({
  slug,
  title,
  locale,
}: {
  slug: string;
  title: string;
  locale: Locale;
}) {
  const slugs = read(useSyncExternalStore(subscribe, snapshot, serverSnapshot));
  // Local selection cannot be read or changed until hydration. Do not present
  // an enabled button that would silently lose the visitor's first tap.
  const ready = useSyncExternalStore(
    subscribeReady,
    () => true,
    () => false,
  );
  const [limit, setLimit] = useState(false);
  const text = shortlistCopy[locale];
  const selected = slugs.includes(slug);
  return (
    <div className={styles.toggle}>
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`${text.add} · ${title}`}
        disabled={!ready}
        aria-busy={!ready || undefined}
        onClick={() => {
          const current = read(snapshot());
          if (current.includes(slug)) {
            save(current.filter((item) => item !== slug));
          } else if (current.length < comparisonLimit) {
            save([...current, slug]);
          } else {
            setLimit(true);
            return;
          }
          setLimit(false);
        }}
      >
        <span aria-hidden="true">{selected ? '✓' : '+'}</span>
        {selected ? text.selected : text.add}
      </button>
      {selected && <a href="#programme-shortlist">{text.jump}</a>}
      {limit && slugs.length === comparisonLimit && (
        <p role="status">{text.limit}</p>
      )}
    </div>
  );
}

export function ShortlistTray({
  entries,
  locale,
}: {
  entries: readonly { slug: string; title: string }[];
  locale: Locale;
}) {
  const slugs = read(useSyncExternalStore(subscribe, snapshot, serverSnapshot));
  if (slugs.length === 0) return null;
  const entriesBySlug = new Map(
    entries.map(({ slug, title }) => [slug, title]),
  );
  const available = slugs.flatMap((slug) => {
    const title = entriesBySlug.get(slug);
    return title ? [{ slug, title }] : [];
  });
  const text = shortlistCopy[locale];
  const staleCount = slugs.length - available.length;
  return (
    <section
      id="programme-shortlist"
      className={styles.tray}
      aria-label={text.title}
      data-programme-shortlist
    >
      <h2>{text.title}</h2>
      <ul>
        {available.map(({ slug, title }) => (
          <li key={slug}>
            <bdi>{title}</bdi>
            <button
              type="button"
              aria-label={`${text.remove} · ${title}`}
              onClick={() =>
                save(read(snapshot()).filter((item) => item !== slug))
              }
            >
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ))}
      </ul>
      {staleCount > 0 && <p role="status">{text.unavailable}</p>}
      <div className={styles.actions}>
        {available.length > 0 && (
          <Link
            href={comparisonHref(
              locale,
              available.map(({ slug }) => slug),
            )}
            prefetch={false}
          >
            {text.compare}{' '}
            <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
          </Link>
        )}
        {staleCount > 0 && (
          <button
            type="button"
            onClick={() => save(available.map(({ slug }) => slug))}
          >
            {text.removeUnavailable}
          </button>
        )}
        <button type="button" onClick={() => save([])}>
          {text.clear}
        </button>
      </div>
    </section>
  );
}
