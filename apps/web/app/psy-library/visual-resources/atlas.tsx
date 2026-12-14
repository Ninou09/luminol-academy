'use client';

import {
  localizeHref,
  LOCALE_DEFINITIONS,
  SUPPORTED_LOCALES,
  type Locale,
} from '@luminol/localization';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { z } from 'zod';

import {
  visualResourcesCopy,
  visualResourcesPath,
} from '../../../lib/visual-resources/copy';
import type { VisualResource } from '../../../lib/visual-resources/data';
import {
  foldSearch,
  resourceSearchScore,
} from '../../../lib/visual-resources/search';
import { discoverCopy } from '../../../lib/discover-copy';
import { ResourceFigure } from './resource-figure';
import styles from './atlas.module.css';

const favouriteKey = 'luminol-psy-favs';
const favouriteEvent = 'luminol:psy-favourites';
const favouriteSchema = z.array(z.string());
let sessionFavourites: string | undefined;

function getFavourites() {
  try {
    return sessionFavourites ?? localStorage.getItem(favouriteKey) ?? '[]';
  } catch {
    return sessionFavourites ?? '[]';
  }
}

function subscribeToFavourites(update: () => void) {
  window.addEventListener(favouriteEvent, update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener(favouriteEvent, update);
    window.removeEventListener('storage', update);
  };
}

function parseFavourites(value: string) {
  try {
    return new Set(favouriteSchema.parse(JSON.parse(value)));
  } catch {
    return new Set<string>();
  }
}

function resourceHref(locale: Locale, id: string) {
  return `${localizeHref(locale, visualResourcesPath)}?resource=${id}`;
}

export function Atlas({
  locale,
  resources,
}: {
  locale: Locale;
  resources: VisualResource[];
}) {
  const copy = visualResourcesCopy[locale];
  const search = useSearchParams();
  const id = search.get('resource');
  const current = resources.find((resource) => resource.id === id);
  const related =
    current &&
    resources.find(
      (item) => item.topicId === current.topicId && item.id !== current.id,
    );
  const relatedCopy = discoverCopy[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const openedFromCatalogue = useRef(false);
  const [query, setQuery] = useState('');
  const [format, setFormat] = useState('');
  const [topic, setTopic] = useState('');
  const [onlyFavourites, showFavourites] = useState(false);
  const [feedback, setFeedback] = useState('');
  const saved = useSyncExternalStore(
    subscribeToFavourites,
    getFavourites,
    () => '[]',
  );
  const favourites = parseFavourites(saved);
  const number = new Intl.NumberFormat(locale);
  const fold = foldSearch(query);
  const topics = Array.from(
    new Map(
      resources.map((resource) => [resource.topicId, resource.topic]),
    ).entries(),
  ).sort((a, b) => a[1].localeCompare(b[1], locale));
  const results = resources
    .filter(
      (resource) =>
        (!format || resource.format === format) &&
        (!topic || topic === resource.topicId) &&
        (!onlyFavourites || favourites.has(resource.id)),
    )
    .map((resource) => ({
      resource,
      score: resourceSearchScore(resource.searchText, resource.title, fold),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  const filteredIndex = results.findIndex(({ resource }) => resource.id === id);
  const trails = [
    {
      ids: ['m01', 'm03', 'c01', 'w01'],
      en: 'Thoughts and anxiety',
      fr: 'Pensées et anxiété',
      ar: 'الأفكار والقلق',
    },
    {
      ids: ['m02', 'w02'],
      en: 'Values in action',
      fr: 'Les valeurs en pratique',
      ar: 'القيم في الممارسة',
    },
    {
      ids: ['m14', 'm20', 'c02', 'w04'],
      en: 'Family conversations',
      fr: 'Dialogue en famille',
      ar: 'الحوار الأسري',
    },
    {
      ids: ['m19', 'w03'],
      en: 'Sleep diary',
      fr: 'Journal du sommeil',
      ar: 'يوميات النوم',
    },
  ];
  const active = trails.find(
    (t) => t.ids[0] === search.get('trail') && id && t.ids.includes(id),
  );
  const sequence = active
    ? active.ids.flatMap((key) => resources.filter((r) => r.id === key))
    : filteredIndex < 0
      ? resources
      : results.map(({ resource }) => resource);
  const index = sequence.findIndex((item) => item.id === id);
  useEffect(() => {
    const reader = dialog.current;
    if (!reader) return;
    if (current) {
      if (!reader.open) {
        reader.showModal();
        reader.querySelector<HTMLElement>('#atlas-reader-title')?.focus();
      }
      scrollArea.current?.scrollTo(0, 0);
    } else if (reader.open) {
      reader.close();
    }
  }, [current]);

  function open(id: string, push = false, trail?: string) {
    setFeedback('');
    if (push) openedFromCatalogue.current = true;
    const url = new URL(window.location.href);
    url.searchParams.set('resource', id);
    if (trail) url.searchParams.set('trail', trail);
    else if (push || !active?.ids.includes(id))
      url.searchParams.delete('trail');
    if (push) window.history.pushState(null, '', url);
    else window.history.replaceState(null, '', url);
  }

  function close() {
    if (openedFromCatalogue.current) {
      openedFromCatalogue.current = false;
      window.history.back();
    } else {
      const url = new URL(window.location.href);
      url.searchParams.delete('resource');
      url.searchParams.delete('trail');
      window.history.replaceState(null, '', url);
    }
  }

  function goTo(delta: number) {
    const resource = sequence[index + delta];
    if (resource) open(resource.id);
  }

  function toggleFavourite(id: string) {
    if (favourites.has(id)) favourites.delete(id);
    else favourites.add(id);
    const value = JSON.stringify([...favourites]);
    try {
      localStorage.setItem(favouriteKey, value);
      sessionFavourites = undefined;
    } catch {
      sessionFavourites = value;
    }
    window.dispatchEvent(new Event(favouriteEvent));
  }

  function reset() {
    setQuery('');
    setFormat('');
    setTopic('');
    showFavourites(false);
  }

  return (
    <>
      <div className={styles.catalogue}>
        <details className="atlas-trails">
          <summary>
            {
              {
                en: 'Guided reading paths',
                fr: 'Parcours de lecture',
                ar: 'مسارات القراءة',
              }[locale]
            }
          </summary>
          <div>
            {trails.map((t) => (
              <button
                type="button"
                key={t.en}
                onClick={() => open(t.ids[0]!, true, t.ids[0])}
              >
                {t[locale]} · {number.format(t.ids.length)}
              </button>
            ))}
          </div>
        </details>
        <div className={styles.controls}>
          <label>
            {copy.search}
            <input
              type="search"
              value={query}
              placeholder={copy.placeholder}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label>
            {copy.type}
            <select
              value={format}
              onChange={(event) => setFormat(event.target.value)}
            >
              <option value="">{copy.all}</option>
              {(['map', 'comparison', 'worksheet'] as const).map((value) => (
                <option key={value} value={value}>
                  {copy[value]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={styles.toggle}
            aria-pressed={onlyFavourites}
            onClick={() => showFavourites(!onlyFavourites)}
          >
            <span aria-hidden="true">{onlyFavourites ? '★' : '☆'}</span>{' '}
            {copy.favourites}
          </button>
          <details className={styles.topics}>
            <summary>
              {copy.topics}
              {topic
                ? ` · ${topics.find(([value]) => value === topic)?.[1]}`
                : ''}
            </summary>
            <label>
              {copy.topic}
              <select
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
              >
                <option value="">{copy.allTopics}</option>
                {topics.map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </details>
        </div>
        <div className={styles.results}>
          <p role="status">
            {copy.results} · {number.format(results.length)} /{' '}
            {number.format(resources.length)}
          </p>
          <button type="button" onClick={reset}>
            {copy.reset}
          </button>
        </div>
        {results.length === 0 && <p className={styles.empty}>{copy.empty}</p>}
        <div className={styles.grid}>
          {results.map(({ resource }) => (
            <article
              key={resource.id}
              className={styles.card}
              data-resource-card={resource.id}
              aria-labelledby={`atlas-card-${resource.id}`}
            >
              <div
                className={styles.illustration}
                aria-hidden="true"
                data-format={resource.format}
              >
                {'nodes' in resource ? (
                  <div className={styles.miniMap}>
                    <span>{resource.center}</span>
                    {resource.nodes.slice(0, 4).map(({ label }) => (
                      <i key={label}>{label}</i>
                    ))}
                  </div>
                ) : (
                  <div className={styles.miniSheet}>
                    {('headers' in resource
                      ? resource.headers
                      : resource.fields.slice(0, 2)
                    ).map((label) => (
                      <span key={label}>{label}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className={styles.cardBody}>
                <p className={styles.meta}>
                  <strong>{copy[resource.format]}</strong>{' '}
                  <span>{resource.topic}</span>
                </p>
                <h2 id={`atlas-card-${resource.id}`}>{resource.title}</h2>
                <p>{resource.subtitle}</p>
                <div className={styles.cardActions}>
                  <a
                    href={resourceHref(locale, resource.id)}
                    data-editorial-primary
                    className={styles.open}
                    onClick={(event) => {
                      if (
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      )
                        return;
                      event.preventDefault();
                      open(resource.id, true);
                    }}
                    aria-label={`${copy.open} · ${resource.title}`}
                  >
                    {copy.open}{' '}
                    <span aria-hidden="true">
                      {locale === 'ar' ? '←' : '→'}
                    </span>
                  </a>
                  <button
                    type="button"
                    className={styles.star}
                    aria-pressed={favourites.has(resource.id)}
                    aria-label={`${copy.favourite} · ${resource.title}`}
                    onClick={() => toggleFavourite(resource.id)}
                  >
                    <span aria-hidden="true">
                      {favourites.has(resource.id) ? '★' : '☆'}
                    </span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className={styles.notice}>{copy.notice}</p>
      </div>
      <dialog
        ref={dialog}
        className={styles.reader}
        aria-labelledby={current ? 'atlas-reader-title' : undefined}
        data-atlas-reader
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            goTo(
              event.key === (locale === 'ar' ? 'ArrowLeft' : 'ArrowRight')
                ? 1
                : -1,
            );
          }
        }}
      >
        {current && (
          <>
            <div className={styles.readerBar}>
              <nav aria-label={copy.language} className={styles.languages}>
                {SUPPORTED_LOCALES.map((target) => (
                  <a
                    key={target}
                    href={resourceHref(target, current.id)}
                    hrefLang={target}
                    lang={target}
                    aria-label={LOCALE_DEFINITIONS[target].nativeLabel}
                    aria-current={target === locale ? 'page' : undefined}
                  >
                    {target.toUpperCase()}
                  </a>
                ))}
              </nav>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(
                      new URL(
                        resourceHref(locale, current.id),
                        window.location.origin,
                      ).href,
                    )
                    .then(() => setFeedback(copy.copied))
                    .catch(() => undefined);
                }}
              >
                {copy.copy}
              </button>
              <button type="button" onClick={() => window.print()}>
                {copy.print}
              </button>
              <button type="button" onClick={close}>
                {copy.close} <span aria-hidden="true">×</span>
              </button>
              <span className={styles.feedback} role="status">
                {feedback}
              </span>
            </div>
            <div className={styles.readerScroll} ref={scrollArea}>
              <article
                className={styles.paper}
                data-resource-paper={current.id}
              >
                <p className={styles.paperMeta}>
                  Luminol Academy · {copy[current.format]} · {current.topic}
                </p>
                <h2 id="atlas-reader-title" tabIndex={-1}>
                  {current.title}
                </h2>
                <p className={styles.paperIntro}>{current.subtitle}</p>
                <ResourceFigure resource={current} locale={locale} />
                {'example' in current && (
                  <p className={styles.example}>
                    <strong>{copy.example}</strong>
                    {current.example}
                  </p>
                )}
                {'takeaway' in current && (
                  <p className={styles.example}>
                    <strong>{copy.takeaway}</strong>
                    {current.takeaway}
                  </p>
                )}
                <p className={styles.paperNotice}>
                  {copy.review} · {copy.notice}
                </p>
                <div className={styles.resourceLinks}>
                  {related && (
                    <button type="button" onClick={() => open(related.id)}>
                      {relatedCopy.next} · {related.title}
                    </button>
                  )}
                  <a href={localizeHref(locale, '/schools/psychology')}>
                    {relatedCopy.courses}
                  </a>
                </div>
              </article>
            </div>
            <div className={styles.readerNav}>
              <button
                type="button"
                disabled={index === 0}
                onClick={() => goTo(-1)}
              >
                {locale === 'ar' ? '→' : '←'} {copy.previous}
              </button>
              <p role="status">
                {number.format(index + 1)} / {number.format(sequence.length)}
              </p>
              <button
                type="button"
                disabled={index === sequence.length - 1}
                onClick={() => goTo(1)}
              >
                {copy.next} {locale === 'ar' ? '←' : '→'}
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
