import { getLocaleDirection, type Locale } from '@luminol/localization';

import type { SchoolSlug } from '../../../lib/schools';
import { schoolAnswerHref, schoolAnswers } from './school-answers';
import styles from './school-answer-section.module.css';

const decisionCopy = {
  en: {
    eyebrow: 'Before you choose',
    intro: 'Explore the next step that fits your goals.',
  },
  fr: {
    eyebrow: 'Avant de choisir',
    intro: 'Découvrez la prochaine étape adaptée à vos objectifs.',
  },
  ar: {
    eyebrow: 'قبل أن تختار',
    intro: 'تعرّف على الخطوة التالية التي تناسب أهدافك.',
  },
} as const;

export function SchoolAnswerSection({
  locale,
  school,
}: {
  locale: Locale;
  school: SchoolSlug;
}) {
  const copy = schoolAnswers[school][locale];
  const decision = decisionCopy[locale];

  return (
    <section
      id="school-answers"
      aria-labelledby="school-answers-title"
      className={styles.section}
      lang={locale}
      dir={getLocaleDirection(locale)}
    >
      <div className={styles.heading}>
        <span className={styles.eyebrow}>{decision.eyebrow}</span>
        <h2 id="school-answers-title">{copy.title}</h2>
        <p>{decision.intro}</p>
        <span className={styles.ornament} aria-hidden="true">
          <i />
        </span>
      </div>
      <div className={styles.answers}>
        {copy.items.map((item, index) => (
          <details
            className={styles.answer}
            key={item.question}
            open={index === 0}
          >
            <summary>
              <h3>
                <span className={styles.number} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{item.question}</span>
                <span className={styles.toggle} aria-hidden="true" />
              </h3>
            </summary>
            <div className={styles.body}>
              <p>{item.answer}</p>
              <a href={schoolAnswerHref(locale, school, item.destination)}>
                {item.action}
                <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
              </a>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
