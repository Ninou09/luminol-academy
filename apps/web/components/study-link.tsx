import { localizeHref, type Locale } from '@luminol/localization';
import Link from 'next/link';

export function StudyLink({
  locale,
  language = false,
}: {
  locale: Locale;
  language?: boolean;
}) {
  const title = language
    ? {
        en: 'Ask about the next language group',
        fr: 'Se renseigner sur le prochain groupe de langues',
        ar: 'استفسر عن المجموعة اللغوية المقبلة',
      }
    : {
        en: 'Which school fits your goals? Take the four-question quiz',
        fr: 'Quelle école choisir ? Répondez à quatre questions',
        ar: 'أي مدرسة تناسب أهدافك؟ أجب عن أربعة أسئلة',
      };
  return (
    <p className="study-path">
      <Link
        href={localizeHref(
          locale,
          language
            ? '/contact?school=languages#contact-form'
            : '/schools#school-quiz',
        )}
      >
        {title[locale]} <span aria-hidden="true">↗</span>
      </Link>
    </p>
  );
}
