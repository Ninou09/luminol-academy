import { getLocaleDirection, type Locale } from '@luminol/localization';

import type { SchoolSlug } from '../../../lib/schools';
import { schoolAnswerHref, schoolAnswers } from './school-answers';
import styles from './school-answer-section.module.css';

export function SchoolAnswerSection({
  locale,
  school,
}: {
  locale: Locale;
  school: SchoolSlug;
}) {
  const copy = schoolAnswers[school][locale];

  return (
    <section
      id="school-answers"
      aria-labelledby="school-answers-title"
      className={styles.section}
      lang={locale}
      dir={getLocaleDirection(locale)}
    >
      <h2 id="school-answers-title">{copy.title}</h2>
      <div className={styles.answers}>
        {copy.items.map((item) => (
          <div className={styles.answer} key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
            <a href={schoolAnswerHref(locale, school, item.destination)}>
              {item.action}
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
