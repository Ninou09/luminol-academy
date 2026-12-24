import { localizeHref, type Locale } from '@luminol/localization';
import Link from 'next/link';
import { buildSchoolContactHref } from '../lib/programme-contact';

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
        en: 'Which school fits your goals? Try the school guide',
        fr: 'Quelle école choisir ? Suivez le guide',
        ar: 'أي مدرسة تناسب أهدافك؟ جرّب دليل اختيار المدرسة',
      };
  return (
    <p className="study-path">
      <Link
        href={
          language
            ? buildSchoolContactHref(locale, 'languages')
            : localizeHref(locale, '/schools#school-quiz')
        }
      >
        {title[locale]} <span aria-hidden="true">↗</span>
      </Link>
    </p>
  );
}
