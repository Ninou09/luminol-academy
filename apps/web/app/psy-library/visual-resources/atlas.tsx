'use client';

import {
  localizeHref,
  LOCALE_DEFINITIONS,
  SUPPORTED_LOCALES,
  type Locale,
} from '@luminol/localization';
import Image from 'next/image';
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
import { HistoryPreference } from '../../../components/reading-history';
import { ResourceDocument } from './resource-document';
import styles from './atlas.module.css';

// All current resources have an approved cover; unknown future IDs retain the generated layout.
const photographicCovers = new Set([
  'c01',
  'c02',
  'c03',
  'c04',
  'm01',
  'm02',
  'm03',
  'm04',
  'm05',
  'm06',
  'm07',
  'm08',
  'm09',
  'm10',
  'm11',
  'm12',
  'm13',
  'm14',
  'm15',
  'm16',
  'm17',
  'm18',
  'm19',
  'm20',
  'm21',
  'm22',
  'w01',
  'w02',
  'w03',
  'w04',
]);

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
  links,
}: {
  locale: Locale;
  resources: VisualResource[];
  links: {
    id: string;
    title: string;
    description: string;
    href: string;
    label: string;
  }[];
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

  const dialog = useRef<HTMLDialogElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const openedFromCatalogue = useRef(false);
  const [query, setQuery] = useState('');
  const [format, setFormat] = useState('');
  const [topic, setTopic] = useState('');
  const [onlyFavourites, showFavourites] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [manualLink, setManualLink] = useState('');
  const more = {
    en: 'Explore this topic',
    fr: 'Pour aller plus loin',
    ar: 'تعمّق في هذا الموضوع',
  }[locale];
  const manual = {
    en: 'Select and copy this link',
    fr: 'Sélectionnez et copiez ce lien',
    ar: 'حدّد الرابط وانسخه',
  }[locale];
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
      further: [
        'breathing-through-anxiety',
        'cbt-techniques-course',
        'psychology',
      ],
      en: 'Thoughts and anxiety',
      fr: 'Pensées et anxiété',
      ar: 'الأفكار والقلق',
    },
    {
      ids: ['m02', 'w02'],
      further: ['act-therapy-techniques-course', 'psychology'],
      en: 'Values in action',
      fr: 'Les valeurs en pratique',
      ar: 'القيم في الممارسة',
    },
    {
      ids: ['m14', 'm20', 'c02', 'w04'],
      further: [
        'small-rituals-with-teenagers',
        'family-counselor-course',
        'psychology',
      ],
      en: 'Family conversations',
      fr: 'Dialogue en famille',
      ar: 'الحوار الأسري',
    },
    {
      ids: ['m19', 'w03'],
      further: ['a-gentler-evening-for-better-sleep', 'psychology'],
      en: 'Sleep diary',
      fr: 'Journal du sommeil',
      ar: 'يوميات النوم',
    },
    {
      ids: ['m17', 'm16', 'c03'],
      further: ['training', 'psychology'],
      en: 'Stress at work',
      fr: 'Stress au travail',
      ar: 'ضغط العمل',
    },
    {
      ids: ['m09', 'm06', 'c04'],
      further: ['learning-difficulties-course', 'languages'],
      en: 'Learning habits',
      fr: 'Habitudes d’apprentissage',
      ar: 'عادات التعلّم',
    },
  ];
  const path = trails.find((trail) => id && trail.ids.includes(id));
  const nextRelated = path?.ids.find((key) => key !== id);
  const relatedVisual = resources.find((r) => r.id === nextRelated) ?? related;
  const further = (path?.further ?? ['psychology']).flatMap((key) =>
    links.filter((link) => link.id === key),
  );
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
    setManualLink('');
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
    setFeedback('');
    setManualLink('');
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

  function saveFavourites(next: Set<string>) {
    const value = JSON.stringify([...next]);
    try {
      if (next.size === 0) localStorage.removeItem(favouriteKey);
      else localStorage.setItem(favouriteKey, value);
      sessionFavourites = undefined;
    } catch {
      sessionFavourites = value;
    }
    window.dispatchEvent(new Event(favouriteEvent));
  }

  function toggleFavourite(id: string) {
    const next = parseFavourites(getFavourites());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    saveFavourites(next);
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
        <div className={styles.controls} role="search" aria-label={copy.title}>
          <label>
            {copy.search}
            <input
              type="search"
              dir="auto"
              maxLength={140}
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
            <span aria-hidden="true">{onlyFavourites ? '♥' : '♡'}</span>{' '}
            {copy.favourites}{' '}
            <b aria-hidden="true">
              {' '}
              ·{' '}
              {number.format(
                resources.filter((r) => favourites.has(r.id)).length,
              )}
            </b>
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
        <details
          className={styles.trails}
          open={!query && !format && !topic && !onlyFavourites}
        >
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
            {trails.map((t, i) => (
              <a
                key={t.en}
                href={resourceHref(locale, t.ids[0]!) + '&trail=' + t.ids[0]}
                onClick={(event) => {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  event.preventDefault();
                  open(t.ids[0]!, true, t.ids[0]);
                }}
              >
                <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <strong>{t[locale]}</strong>
                <small>
                  {number.format(t.ids.length)} ·{' '}
                  {[
                    ...new Set(
                      resources
                        .filter((item) => t.ids.includes(item.id))
                        .map((item) => copy[item.format]),
                    ),
                  ].join(' · ')}
                </small>
              </a>
            ))}
          </div>
        </details>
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
              data-resource-format={resource.format}
              aria-labelledby={`atlas-card-${resource.id}`}
            >
              <div
                className={styles.illustration}
                aria-hidden="true"
                data-format={resource.format}
                data-photographic-cover={
                  photographicCovers.has(resource.id) || undefined
                }
              >
                <span className={styles.coverBrand}>Luminol Academy</span>
                <bdi className={styles.cardEdition} dir="ltr">
                  {resource.id.toUpperCase()}
                </bdi>
                {photographicCovers.has(resource.id) ? (
                  <Image
                    src={`/images/psy-library/covers/${resource.id}.webp`}
                    data-photo-presentation=""
                    alt=""
                    fill
                    sizes="(max-width: 42rem) 95vw, (max-width: 68rem) 45vw, 30vw"
                    className={styles.photographicCover}
                  />
                ) : 'nodes' in resource ? (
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
                      : resource.kind === 'tracker'
                        ? copy.trackerColumns.slice(0, 3)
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
                      {favourites.has(resource.id) ? '♥' : '♡'}
                    </span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        <div className={styles.favouritePreference}>
          <p>{copy.favouritesStorage}</p>
          <button
            type="button"
            disabled={favourites.size === 0}
            onClick={() => saveFavourites(new Set())}
          >
            {copy.clearFavourites}
          </button>
        </div>
        <HistoryPreference locale={locale} />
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
          if (
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.target instanceof HTMLInputElement
          )
            return;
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
                    href={
                      resourceHref(target, current.id) +
                      (active ? '&trail=' + active.ids[0] : '')
                    }
                    hrefLang={target}
                    lang={target}
                    onClick={(event) => {
                      // History changes the URL before React may render the
                      // new resource. Resolve the actual current reading
                      // position for immediate language switches.
                      const location = new URL(window.location.href);
                      const selected = location.searchParams.get('resource');
                      if (
                        !selected ||
                        !resources.some((r) => r.id === selected)
                      )
                        return;
                      const trail = trails.find(
                        (item) =>
                          item.ids[0] === location.searchParams.get('trail') &&
                          item.ids.includes(selected),
                      );
                      event.currentTarget.href =
                        resourceHref(target, selected) +
                        (trail ? '&trail=' + trail.ids[0] : '');
                    }}
                    aria-label={LOCALE_DEFINITIONS[target].nativeLabel}
                    aria-current={target === locale ? 'page' : undefined}
                  >
                    {LOCALE_DEFINITIONS[target].nativeLabel}
                  </a>
                ))}
              </nav>
              <button
                type="button"
                onClick={async () => {
                  const url = new URL(
                    resourceHref(locale, current.id),
                    window.location.origin,
                  ).href;
                  try {
                    await navigator.clipboard.writeText(url);
                    setManualLink('');
                    setFeedback(copy.copied);
                  } catch {
                    setFeedback(manual);
                    setManualLink(url);
                  }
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
              {manualLink && (
                <input
                  className={styles.manualLink}
                  readOnly
                  aria-label={manual}
                  value={manualLink}
                  dir="ltr"
                  onFocus={(e) => e.currentTarget.select()}
                />
              )}
            </div>
            <div
              className={styles.readerScroll}
              ref={scrollArea}
              data-lenis-prevent
            >
              <ResourceDocument
                resource={current}
                locale={locale}
                actions={
                  <div className={styles.paperActions}>
                    {active && (
                      <strong className={styles.trailName}>
                        {active[locale]} · {number.format(index + 1)} /{' '}
                        {number.format(sequence.length)}
                      </strong>
                    )}
                    <button
                      type="button"
                      className={styles.bookmark}
                      aria-pressed={favourites.has(current.id)}
                      aria-label={copy.favourite}
                      onClick={() => toggleFavourite(current.id)}
                    >
                      <span aria-hidden="true">
                        {favourites.has(current.id) ? '♥' : '♡'}
                      </span>{' '}
                      {copy.favourite}
                    </button>
                  </div>
                }
              >
                <div className={styles.resourceLinks}>
                  <strong>{more}</strong>
                  {relatedVisual && (
                    <button
                      type="button"
                      onClick={() => open(relatedVisual.id)}
                    >
                      <small>{copy[relatedVisual.format]}</small>
                      <b>{relatedVisual.title}</b>
                      <span>{relatedVisual.subtitle}</span>
                    </button>
                  )}
                  {further.map((link) => (
                    <a href={link.href} key={link.href}>
                      <small>{link.label}</small>
                      <b>{link.title}</b>
                      <span>{link.description}</span>
                    </a>
                  ))}
                </div>
                <HistoryPreference
                  locale={locale}
                  current={'r:' + current.id}
                />
              </ResourceDocument>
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
                <span className="sr-only">{current.title}</span>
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
      {current && <ResourceDocument resource={current} locale={locale} print />}
    </>
  );
}
