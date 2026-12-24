'use client';

import { localizeHref, type Locale } from '@luminol/localization';

import { useState } from 'react';

import { BrainVisual } from './brain-visual';
import styles from './mind-section.module.css';

const copy = {
  en: {
    eyebrow: 'Inside the mind',
    title: 'Every thought is a connection.',
    body: 'Psychology studies how thoughts, feelings and actions shape one another.',
    library: 'Explore psychology resources',
    labels: ['Thoughts', 'Feelings', 'Actions'],
    notes: [
      'The way we interpret a situation can influence what we feel and do next.',
      'Emotions can draw our attention to what matters to us in the moment.',
      'A new response can change how a familiar situation unfolds.',
    ],
  },
  fr: {
    eyebrow: 'Au cœur de l’esprit',
    title: 'Chaque pensée est une connexion.',
    body: 'La psychologie étudie la façon dont les pensées, les émotions et les actions s’influencent.',
    library: 'Consulter la bibliothèque de psychologie',
    labels: ['Pensées', 'Émotions', 'Actions'],
    notes: [
      'Notre interprétation d’une situation peut influencer nos émotions et nos actes.',
      'Les émotions peuvent attirer notre attention sur ce qui compte à un moment donné.',
      'Une nouvelle façon de réagir peut modifier le déroulement d’une situation familière.',
    ],
  },
  ar: {
    eyebrow: 'داخل العقل',
    title: 'كل فكرة هي اتصال.',
    body: 'يدرس علم النفس كيف تؤثر الأفكار والمشاعر والأفعال في بعضها البعض.',
    library: 'تصفّح مكتبة علم النفس',
    labels: ['الأفكار', 'المشاعر', 'الأفعال'],
    notes: [
      'قد تؤثر طريقة تفسيرنا للموقف في ما نشعر به وما نفعله بعد ذلك.',
      'قد تلفت مشاعرنا انتباهنا إلى ما يهمّنا في تلك اللحظة.',
      'قد تغيّر استجابة جديدة الطريقة التي يتطوّر بها موقف مألوف.',
    ],
  },
} as const satisfies Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    body: string;
    library: string;
    labels: readonly string[];
    notes: readonly string[];
  }
>;

export function MindSection({ locale }: { locale: Locale }) {
  const text = copy[locale];
  const [selection, select] = useState(0);

  return (
    <section className={styles.mind} aria-labelledby="mind-title">
      <div className={styles.stage}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>{text.eyebrow}</p>
          <h2
            id="mind-title"
            className={styles.title}
            data-editorial-heading="section"
            data-no-split
          >
            {text.title}
          </h2>
          <p className={styles.body}>{text.body}</p>
        </div>
        <BrainVisual
          className={styles.visual ?? ''}
          sizes="(max-width: 760px) 90vw, 45vw"
          selection={selection}
        >
          <svg
            className={styles.treeFrame}
            viewBox="0 0 400 400"
            aria-hidden="true"
            data-tree-frame=""
          >
            <circle className={styles.frameOuter} cx="200" cy="200" r="185" />
            <circle className={styles.frameInner} cx="200" cy="200" r="169" />
            <g className={styles.frameOrbit}>
              {[0, 60, 120, 180, 240, 300].map((angle) => (
                <g key={angle} transform={`rotate(${angle} 200 200)`}>
                  <path d="M200 7l4 9-4 9-4-9Z" />
                  <circle cx="200" cy="31" r="1.7" />
                </g>
              ))}
            </g>
            <g className={styles.frameArc}>
              <path d="M31 200a169 169 0 0 1 169-169M369 200a169 169 0 0 1-169 169" />
            </g>
          </svg>
          {text.labels.map((label, i) => (
            <button
              type="button"
              className={styles.node}
              key={label}
              aria-pressed={i === selection}
              aria-controls={'knowledge-' + i}
              onClick={() => {
                const target = document.getElementById('knowledge-' + i);
                if (target instanceof HTMLDetailsElement) target.open = true;
                select(i);
              }}
            >
              {label}
            </button>
          ))}
        </BrainVisual>
        <div className={styles.controls}>
          <div className={styles.insights}>
            {text.labels.map((label, index) => (
              <details
                key={label}
                id={'knowledge-' + index}
                name="mind-connections"
                open={index === 0}
                onToggle={(event) => {
                  if (event.currentTarget.open) select(index);
                }}
              >
                <summary>{label}</summary>
                <p>
                  {text.notes[index]}
                  <br />
                  <a
                    className={styles.branchLink}
                    href={localizeHref(
                      locale,
                      [
                        '/psy-library/visual-resources',
                        '/journal/breathing-through-anxiety',
                        '/journal/a-gentler-evening-for-better-sleep',
                      ][index]!,
                    )}
                  >
                    {
                      {
                        en: [
                          'Explore visual maps',
                          'Try a breathing exercise',
                          'Explore an evening routine',
                        ],
                        fr: [
                          'Voir les cartes visuelles',
                          'Essayer un exercice respiratoire',
                          'Découvrir un rituel du soir',
                        ],
                        ar: [
                          'استكشف الخرائط البصرية',
                          'جرّب تمرين التنفس',
                          'اكتشف روتين المساء',
                        ],
                      }[locale][index]
                    }{' '}
                    ↗
                  </a>
                </p>
              </details>
            ))}
          </div>
          <a
            className={styles.libraryLink}
            href={localizeHref(locale, '/psy-library')}
          >
            {text.library}
            <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
