'use client';

import { localizeHref, type Locale } from '@luminol/localization';
import { useEffect, useId, useRef, useState } from 'react';
import {
  applyAssistantGuideAction,
  createAssistantGuide,
  getGuideCourse,
  guideComparisonHref,
  guideEnquiryHref,
  guideGoals,
  guideNavigation,
  guideNavigationHref,
  guideSeedFromSkill,
  type GuideGoal,
  type GuideNavigation,
  type GuideSeed,
} from '../lib/assistant-guide';
import {
  assistantGuideCopy,
  buildGuideDraft,
} from '../lib/assistant-guide-copy';
import { reviewedProgrammePath } from '../lib/reviewed-programme-outlines';
import { comparisonLimit } from '../lib/comparison-selection';
import styles from './assistant-guide.module.css';

export function AssistantGuideSkillTrigger({
  locale,
  mode,
  skill,
  pages,
  onOpen,
}: {
  locale: Locale;
  mode: unknown;
  skill: unknown;
  pages: unknown;
  onOpen: (origin: HTMLButtonElement, seed: GuideSeed) => void;
}) {
  const seed = guideSeedFromSkill(mode, skill, pages);
  if (!seed) return null;
  return (
    <button
      type="button"
      className={styles.trigger}
      data-assistant-guide-skill={seed.kind}
      onClick={(event) => onOpen(event.currentTarget, seed)}
    >
      {assistantGuideCopy[locale].outcomes[seed.kind]}
      <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
    </button>
  );
}

/** No fetch, provider call, mutation or persistent storage. Actions update
 * this local dialogue only; outbound navigation and clipboard are explicit.
 */
export function AssistantGuide({
  locale,
  seed,
  onClose,
}: {
  locale: Locale;
  seed?: GuideSeed | undefined;
  onClose: () => void;
}) {
  const text = assistantGuideCopy[locale];
  const [state, setState] = useState(() => createAssistantGuide(seed));
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>(
    'idle',
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const draftInput = useRef<HTMLTextAreaElement>(null);
  const headingId = useId();
  const languageId = useId();
  const formatId = useId();

  // A discrete, user-triggered step transition is easier to follow when
  // keyboard focus moves to its heading, rather than a removed button.
  useEffect(() => {
    heading.current?.focus();
  }, [state.screen]);

  function dispatch(action: unknown) {
    setCopyStatus('idle');
    setState((current) => applyAssistantGuideAction(current, action));
  }

  const compareHref = guideComparisonHref(state, locale);
  const draft = buildGuideDraft(state, locale);
  const contactHref = guideEnquiryHref(state.target, locale);
  const course =
    state.target?.kind === 'course'
      ? getGuideCourse(state.target.slug)
      : undefined;
  const title =
    state.screen === 'goals'
      ? text.goalsTitle
      : state.screen === 'courses'
        ? text.coursesTitle
        : text.enquiryTitle;

  async function copyDraft() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft);
      setCopyStatus('copied');
    } catch {
      draftInput.current?.focus();
      draftInput.current?.select();
      setCopyStatus('error');
    }
  }

  return (
    <section
      className={styles.guide}
      aria-labelledby={headingId}
      aria-live="off"
      data-assistant-guide={state.screen}
    >
      <div className={styles.guideTop}>
        <small>{text.progress}</small>
        <button type="button" onClick={onClose} className={styles.smallButton}>
          {text.close}
        </button>
      </div>
      <h2 id={headingId} ref={heading} tabIndex={-1}>
        {title}
      </h2>
      {state.screen === 'goals' ? (
        <>
          <p>{text.goalsIntro}</p>
          <div className={styles.choices}>
            {(Object.keys(guideGoals) as GuideGoal[]).map((goal) => (
              <button
                type="button"
                key={goal}
                className={styles.action}
                onClick={() => dispatch({ type: 'choose-goal', goal })}
              >
                {text.goals[goal]}
              </button>
            ))}
            <button
              type="button"
              className={styles.action}
              onClick={() =>
                dispatch({ type: 'prepare', target: { kind: 'consultation' } })
              }
            >
              {text.consultation}
            </button>
            <button
              type="button"
              className={styles.action}
              onClick={() =>
                dispatch({ type: 'prepare', target: { kind: 'general' } })
              }
            >
              {text.general}
            </button>
          </div>
          <details className={styles.navigation}>
            <summary>{text.otherDirections}</summary>
            <div className={styles.choices}>
              {(Object.keys(guideNavigation) as GuideNavigation[]).map(
                (destination) => {
                  const href = guideNavigationHref(destination, locale);
                  return href ? (
                    <a className={styles.action} href={href} key={destination}>
                      {text.navigation[destination]}
                    </a>
                  ) : null;
                },
              )}
            </div>
          </details>
        </>
      ) : null}
      {state.screen === 'courses' ? (
        <>
          <p>{text.coursesIntro}</p>
          <div className={styles.cards}>
            {state.candidates.map((slug) => {
              const entry = getGuideCourse(slug);
              if (!entry) return null;
              const selected = state.shortlisted.includes(slug);
              const label = entry.title[locale];
              return (
                <article
                  className={styles.card}
                  key={slug}
                  data-guide-course={slug}
                >
                  <h3 dir="auto">{label}</h3>
                  <p>{entry.summary[locale]}</p>
                  <div className={styles.cardActions}>
                    <a
                      className={styles.action}
                      href={localizeHref(locale, reviewedProgrammePath(slug))}
                    >
                      {text.outline}
                    </a>
                    <button
                      type="button"
                      className={styles.action}
                      aria-label={`${selected ? text.remove : text.add}: ${label}`}
                      aria-pressed={selected}
                      disabled={
                        !selected && state.shortlisted.length >= comparisonLimit
                      }
                      onClick={() => dispatch({ type: 'toggle-course', slug })}
                    >
                      {selected ? `${text.selected} ✓` : text.add}
                    </button>
                    <button
                      type="button"
                      className={styles.action}
                      aria-label={`${text.prepare}: ${label}`}
                      onClick={() =>
                        dispatch({
                          type: 'prepare',
                          target: { kind: 'course', slug },
                        })
                      }
                    >
                      {text.prepare}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : null}
      {state.screen !== 'enquiry' && state.shortlisted.length ? (
        <div className={styles.shortlist}>
          <div className={styles.shortlistTitle}>
            <strong>{text.shortlist}</strong>
            <span role="status">
              {state.shortlisted.length}/{comparisonLimit}
            </span>
          </div>
          <ul>
            {state.shortlisted.map((slug) => {
              const entry = getGuideCourse(slug);
              if (!entry) return null;
              const label = entry.title[locale];
              return (
                <li key={slug}>
                  <span dir="auto">{label}</span>
                  <button
                    className={styles.remove}
                    type="button"
                    aria-label={`${text.remove} ${label} (${text.shortlist})`}
                    onClick={() => dispatch({ type: 'remove-course', slug })}
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p>{text.limit}</p>
          {compareHref ? (
            <a href={compareHref} className={styles.primary} data-guide-compare>
              {text.compare}
            </a>
          ) : null}
        </div>
      ) : null}
      {state.screen === 'enquiry' && draft && contactHref ? (
        <div className={styles.enquiry}>
          <p>{text.enquiryIntro}</p>
          {course ? <h3 dir="auto">{course.title[locale]}</h3> : null}
          <label htmlFor={languageId}>{text.languageLabel}</label>
          <select
            id={languageId}
            value={state.language}
            onChange={(event) =>
              dispatch({ type: 'language', value: event.target.value })
            }
          >
            {Object.entries(text.languages).map(([value, name]) => (
              <option value={value} key={value}>
                {name}
              </option>
            ))}
          </select>
          {course?.instructorHref === '/about/founder' &&
          state.language === 'en' ? (
            <p className={styles.notice} role="status">
              {text.founderLanguage}
            </p>
          ) : null}
          <label htmlFor={formatId}>{text.formatLabel}</label>
          <select
            id={formatId}
            value={state.format}
            onChange={(event) =>
              dispatch({ type: 'format', value: event.target.value })
            }
          >
            {Object.entries(text.formats).map(([value, name]) => (
              <option value={value} key={value}>
                {name}
              </option>
            ))}
          </select>
          <textarea
            ref={draftInput}
            readOnly
            aria-label={text.draftLabel}
            rows={5}
            dir="auto"
            value={draft}
          />
          <button
            type="button"
            className={styles.action}
            onClick={() => void copyDraft()}
          >
            {text.copy}
          </button>
          {copyStatus === 'copied' || copyStatus === 'error' ? (
            <p role="status">
              {copyStatus === 'copied' ? text.copied : text.copyError}
            </p>
          ) : null}
          <a href={contactHref} className={styles.primary} data-guide-enquiry>
            {text.contact}
          </a>
        </div>
      ) : null}
      <div className={styles.guideFooter}>
        {state.screen !== 'goals' ? (
          <button
            type="button"
            onClick={() => dispatch({ type: 'back' })}
            className={styles.smallButton}
          >
            {text.back}
          </button>
        ) : null}
        {state.screen !== 'goals' || state.shortlisted.length ? (
          <button
            type="button"
            onClick={() => dispatch({ type: 'reset' })}
            className={styles.smallButton}
          >
            {text.reset}
          </button>
        ) : null}
      </div>
    </section>
  );
}
