'use client';
import {
  localizeHref,
  LOCALE_DEFINITIONS,
  SUPPORTED_LOCALES,
  type Locale,
} from '@luminol/localization';
import { useRef, useState } from 'react';
import { buildSchoolContactHref } from '../lib/programme-contact';
import {
  schoolQuiz,
  suggestedCourses,
  type SchoolSummary,
} from '../lib/school-quiz';
import styles from './school-quiz.module.css';

export function SchoolQuiz({
  locale,
  schools,
}: {
  locale: Locale;
  schools: SchoolSummary[];
}) {
  const copy = schoolQuiz[locale];
  const [answers, setAnswers] = useState<string[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const [subject, goal] = answers;
  const school = schools.find((item) => item.slug === subject);
  const psychology = subject === 'psychology';
  const steps: {
    prompt: string;
    choices: readonly (readonly [string, string])[];
  }[] = [
    {
      prompt: copy.questions[0],
      choices: schools.map((s) => [s.slug, s.name] as const),
    },
    {
      prompt: copy.questions[1],
      choices: [
        ['study', copy.study],
        psychology ? ['consult', copy.consult] : ['ask', copy.ask],
        ['read', copy.read],
      ],
    },
    ...(!goal || goal === 'study'
      ? [
          {
            prompt: copy.questions[2],
            choices: [
              ['ONLINE', copy.online],
              ['IN_PERSON', copy.inPerson],
              ['either', copy.either],
            ] as const,
          },
        ]
      : []),
    {
      prompt: copy.questions[3],
      choices: SUPPORTED_LOCALES.map(
        (lang) => [lang, LOCALE_DEFINITIONS[lang].nativeLabel] as const,
      ),
    },
  ];
  const step = steps[answers.length];
  const target =
    SUPPORTED_LOCALES.find((lang) => lang === answers.at(-1)) ?? locale;
  const schoolPath = '/schools/' + subject;
  const teamHref = buildSchoolContactHref(target, school?.slug);
  const courses =
    school && goal === 'study'
      ? suggestedCourses(school, answers[2] ?? 'either')
      : [];
  const openSchool = {
    href: localizeHref(target, schoolPath),
    title: copy.openSchool,
  };
  const askTeam = { href: teamHref, title: copy.talk };
  // Put the visitor's chosen next step first, including in the keyboard order.
  const primary =
    goal === 'ask'
      ? { href: teamHref, title: copy.ask }
      : goal === 'consult'
        ? {
            href: localizeHref(target, '/consultations#consultation-enquiry'),
            title: copy.consult,
          }
        : goal === 'read'
          ? {
              href: localizeHref(
                target,
                psychology
                  ? '/psy-library/visual-resources'
                  : schoolPath + '#school-journey-title',
              ),
              title: psychology ? copy.library : copy.resources,
            }
          : courses.length
            ? openSchool
            : askTeam;
  const secondary = primary.href === openSchool.href ? askTeam : openSchool;
  function move(next: string[]) {
    setAnswers(next);
    requestAnimationFrame(() => panel.current?.focus());
  }
  return (
    <div
      className={styles.quiz}
      data-school={subject}
      ref={panel}
      tabIndex={-1}
      aria-labelledby="path-question"
      role="group"
    >
      <div className={styles.progress} aria-hidden="true">
        {steps.map(({ prompt }, i) => (
          <span key={prompt} data-active={i <= answers.length || undefined} />
        ))}
      </div>
      {step ? (
        <fieldset key={answers.length} className={styles.panel}>
          <legend id="path-question">
            <span className={styles.count}>
              {copy.progress} {answers.length + 1}
              {goal ? `/${steps.length}` : ''}
            </span>
            {step.prompt}
          </legend>
          <div className={styles.options}>
            {step.choices.map(([value, label]) => (
              <button
                type="button"
                className={styles.option}
                key={value}
                onClick={() => move([...answers, value])}
              >
                <bdi>{label}</bdi>
                <b aria-hidden="true">→</b>
              </button>
            ))}
          </div>
        </fieldset>
      ) : school ? (
        <div className={styles.result}>
          <p className={styles.resultEyebrow}>{copy.resultEyebrow}</p>
          <h3 id="path-question">{school.name}</h3>
          <p className={styles.selection}>
            {steps
              .slice(1)
              .map(
                ({ choices }, i) =>
                  choices.find(([id]) => id === answers[i + 1])?.[1],
              )
              .join(' · ')}
          </p>
          <p className={styles.promise}>{school.promise}</p>
          {goal === 'study' && !courses.length ? <p>{copy.none}</p> : null}
          {courses.map(({ path, title }) => (
            <a
              className={styles.suggestion}
              key={path}
              href={localizeHref(target, path)}
              hrefLang={target}
            >
              {title}{' '}
              <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
            </a>
          ))}
          <p className={styles.note}>{copy.note}</p>
          <div className={styles.actions}>
            <a className={styles.primary} href={primary.href} hrefLang={target}>
              {primary.title}
            </a>
            <a href={secondary.href} hrefLang={target}>
              {secondary.title}
            </a>
          </div>
        </div>
      ) : null}
      <div className={styles.navigation}>
        {answers.length > 0 && (
          <button
            type="button"
            className={styles.back}
            onClick={() => move(answers.slice(0, -1))}
          >
            {copy.back}
          </button>
        )}
        {!step && (
          <button
            type="button"
            className={styles.back}
            onClick={() => move([])}
          >
            {copy.restart}
          </button>
        )}
      </div>
    </div>
  );
}
