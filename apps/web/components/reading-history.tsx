'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { localizeHref, type Locale } from '@luminol/localization';
import { z } from 'zod';
import styles from './reading-history.module.css';

const key = 'luminol-reading-v1';
const change = 'luminol:reading';
const ids = z.array(z.string().regex(/^[rop]:[a-z0-9-]{1,140}$/)).max(5);
const labels = {
  en: [
    'Continue exploring',
    'Remember public programmes and resources in this browser',
    'Clear history',
    'Browser storage is unavailable.',
    'Programme',
    'Visual resource',
    'Course outline',
  ],
  fr: [
    'Reprendre votre exploration',
    'Mémoriser les programmes et ressources publics dans ce navigateur',
    'Effacer l’historique',
    'Le stockage du navigateur est indisponible.',
    'Programme',
    'Ressource visuelle',
    'Présentation du cours',
  ],
  ar: [
    'تابع الاستكشاف',
    'تذكّر البرامج والموارد العامة في هذا المتصفح',
    'مسح السجل',
    'التخزين في المتصفح غير متاح.',
    'برنامج',
    'مورد بصري',
    'محاور الدورة',
  ],
} as const;
let blocked = false;
function snapshot() {
  try {
    return blocked ? 'blocked' : localStorage.getItem(key);
  } catch {
    return 'blocked';
  }
}
function read(raw: string | null) {
  if (!raw || raw === 'blocked') return [];
  try {
    return ids.parse(JSON.parse(raw));
  } catch {
    return [];
  }
}
function save(items: string[] | null) {
  try {
    if (items === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(ids.parse(items)));
  } catch {
    blocked = true;
  }
  window.dispatchEvent(new Event(change));
}
function subscribe(update: () => void) {
  window.addEventListener(change, update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener(change, update);
    window.removeEventListener('storage', update);
  };
}

// Only explicit opt-in creates the key. Never persist URLs, titles, searches
// or visitor input. Only IDs from the public catalogue are resolved as links.
function remember(id: string) {
  const raw = snapshot();
  if (raw === null || raw === 'blocked') return;
  const prev = read(raw);
  if (prev[0] !== id)
    save([id, ...prev.filter((item) => item !== id)].slice(0, 5));
}

export function HistoryPreference({
  locale,
  current,
}: {
  locale: Locale;
  current?: string | undefined;
}) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const enabled = raw !== null && raw !== 'blocked';
  useEffect(() => {
    if (enabled && current) remember(current);
  }, [current, enabled]);
  const text = labels[locale];
  return (
    <div className={styles.setting} data-reading-preference>
      {raw === 'blocked' ? (
        <span role="status">{text[3]}</span>
      ) : (
        <label>
          <input
            type="checkbox"
            checked={enabled}
            onChange={() => save(enabled ? null : [])}
          />
          {text[1]}
        </label>
      )}
      {enabled && read(raw).length > 0 && (
        <button type="button" onClick={() => save([])}>
          {text[2]}
        </button>
      )}
    </div>
  );
}

type Entry = { id: string; title: string; path: string };
export function ReadingHistory({
  locale,
  entries,
}: {
  locale: Locale;
  entries: Entry[];
}) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const enabled = raw !== null && raw !== 'blocked';
  const saved = read(raw);
  const recent = saved.flatMap((id) =>
    entries.filter((item) => item.id === id),
  );
  const text = labels[locale];
  useEffect(() => {
    if (!enabled) return;
    const outlines = entries.filter((item) => item.id.startsWith('o:'));
    function followHash() {
      const match = outlines.find(
        (item) =>
          location.hash === '#topic-' + item.id.slice(2) &&
          location.pathname.endsWith('/psy-library'),
      );
      if (match) remember(match.id);
    }
    function followOutline(e: MouseEvent) {
      const link = e.target instanceof Element ? e.target.closest('a') : null;
      if (!link || link.origin !== 'https://luminolacademy.nl') return;
      const match = outlines.find(
        (item) => link.pathname === '/' + item.id.slice(2),
      );
      if (match) remember(match.id);
    }
    followHash();
    document.addEventListener('click', followOutline, true);
    window.addEventListener('hashchange', followHash);
    return () => {
      document.removeEventListener('click', followOutline, true);
      window.removeEventListener('hashchange', followHash);
    };
  }, [entries, enabled]);
  if (!recent.length) return null;
  return (
    <section
      className={styles.recent}
      aria-labelledby="recent-title"
      data-recent
    >
      <div>
        <h2 id="recent-title">{text[0]}</h2>
        <button type="button" onClick={() => save([])}>
          {text[2]}
        </button>
      </div>
      <ul>
        {recent.map((item) => (
          <li key={item.id}>
            <a href={localizeHref(locale, item.path)}>
              <small>
                {item.id.startsWith('r:')
                  ? text[5]
                  : item.id.startsWith('o:')
                    ? text[6]
                    : text[4]}
              </small>
              <bdi>{item.title}</bdi>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
