'use client';

import { localizeHref, type Locale } from '@luminol/localization';
import { useState } from 'react';
import { discoverCopy } from '../../lib/discover-copy';
import {
  foldSearch,
  resourceSearchScore,
} from '../../lib/visual-resources/search';
import styles from './search.module.css';

type Entry = { title: string; href: string; group: string; text: string };

export function SearchField({
  locale,
  query,
  entries,
}: {
  locale: Locale;
  query: string;
  entries: Entry[];
}) {
  const copy = discoverCopy[locale];
  const [label, tip] = (
    {
      en: [
        'Suggestions',
        'Use the arrow keys to select, Enter to open or search, Escape to close.',
      ],
      fr: [
        'Suggestions',
        'Utilisez les flèches pour sélectionner, Entrée pour ouvrir ou rechercher, Échap pour fermer.',
      ],
      ar: [
        'اقتراحات',
        'استخدم الأسهم للاختيار، ومفتاح الإدخال للفتح أو البحث، ومفتاح الهروب للإغلاق.',
      ],
    } as const
  )[locale];
  const [value, setValue] = useState(query);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const term = foldSearch(value);
  const show = open && term.length > 0;
  // Only localized titles and summaries cross the client boundary. Full search
  // retains the atlas's multilingual index and the longer programme outlines.
  const matches = term
    ? entries
        .map((entry) => ({
          entry,
          score:
            (foldSearch(entry.title).startsWith(term) ? 20 : 0) +
            resourceSearchScore(entry.text, entry.title, term),
        }))
        .filter((hit) => hit.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map((hit) => hit.entry)
    : [];
  function reset(expanded: boolean) {
    setOpen(expanded);
    setActive(-1);
  }
  return (
    <form
      className={styles.form}
      role="search"
      autoComplete="off"
      action={localizeHref(locale, '/search')}
      onSubmit={() => reset(false)}
    >
      <label htmlFor="academy-query">{copy.query}</label>
      <span id="search-tip" className="sr-only">
        {tip}
      </span>
      <div className={styles.field}>
        <input
          id="academy-query"
          role="combobox"
          aria-controls="academy-suggestions"
          aria-expanded={show && matches.length > 0}
          aria-autocomplete="list"
          aria-describedby="search-tip"
          aria-activedescendant={
            matches[active] ? 'suggestion-' + active : undefined
          }
          type="search"
          dir="auto"
          name="q"
          value={value}
          minLength={2}
          maxLength={100}
          required
          onFocus={() => reset(true)}
          onBlur={() => reset(false)}
          onChange={(event) => {
            setValue(event.target.value);
            reset(true);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' && show) {
              event.preventDefault();
              reset(false);
            } else if (event.key === 'Enter' && show && matches[active]) {
              event.preventDefault();
              window.location.assign(matches[active].href);
            } else if (
              (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
              matches.length > 0
            ) {
              event.preventDefault();
              setOpen(true);
              const last = matches.length - 1;
              const next =
                event.key === 'ArrowDown'
                  ? active >= last
                    ? 0
                    : active + 1
                  : active <= 0
                    ? last
                    : active - 1;
              setActive(next);
              requestAnimationFrame(() =>
                document
                  .getElementById('suggestion-' + next)
                  ?.scrollIntoView({ block: 'nearest' }),
              );
            }
          }}
        />
        <button data-editorial-primary type="submit">
          {copy.submit}
        </button>
      </div>
      <div
        role="status"
        className={show && !matches.length ? styles.empty : 'sr-only'}
      >
        {show
          ? matches.length
            ? label + ' · ' + matches.length
            : copy.empty
          : ''}
      </div>
      <ul
        data-no-split
        data-lenis-prevent
        id="academy-suggestions"
        role="listbox"
        aria-label={label}
        hidden={!show || !matches.length}
        className={styles.options}
      >
        {matches.map(({ title, group, href }, i) => (
          <li
            key={href}
            role="option"
            aria-selected={i === active}
            id={'suggestion-' + i}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => window.location.assign(href)}
          >
            <span>{title}</span>
            <small>{group}</small>
          </li>
        ))}
      </ul>
    </form>
  );
}
