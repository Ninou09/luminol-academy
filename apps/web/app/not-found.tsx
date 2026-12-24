import { localizeHref, type Locale } from '@luminol/localization';
import Link from 'next/link';

import { getRequestLocale } from '../lib/request-locale';
import styles from './not-found.module.css';
import shellStyles from '../components/site-shell.module.css';

const NOT_FOUND_COPY = {
  en: {
    title: 'Page not found',
    body: 'The page you’re looking for may have moved or is no longer available. Let’s help you find your way.',
    home: 'Return home',
    programmes: 'Explore programmes',
    search: 'Search the academy',
    skip: 'Skip to main content',
  },
  fr: {
    title: 'Page introuvable',
    body: 'La page que vous recherchez a peut-être été déplacée ou n’est plus disponible. Nous vous aidons à retrouver votre chemin.',
    home: 'Retour à l’accueil',
    programmes: 'Voir les programmes',
    search: 'Rechercher sur le site',
    skip: 'Aller au contenu principal',
  },
  ar: {
    title: 'الصفحة غير موجودة',
    body: 'قد تكون الصفحة التي تبحث عنها قد نُقلت أو لم تعد متاحة. يسعدنا مساعدتك في الوصول إلى ما تبحث عنه.',
    home: 'العودة إلى الرئيسية',
    programmes: 'استكشف البرامج',
    search: 'ابحث في الأكاديمية',
    skip: 'انتقل إلى المحتوى الرئيسي',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export default async function NotFound() {
  const locale = await getRequestLocale();
  const copy = NOT_FOUND_COPY[locale];

  return (
    <>
      <a className={shellStyles.skipLink} href="#main-content">
        {copy.skip}
      </a>
      <main
        id="main-content"
        tabIndex={-1}
        className={styles.page}
        data-not-found
      >
        <section className={styles.content} aria-labelledby="not-found-title">
          <Link className={styles.brand} href={localizeHref(locale, '/')}>
            <bdi dir="ltr">Luminol Academy</bdi>
          </Link>
          <div className={styles.numberSeal} aria-hidden="true">
            <span className={styles.sealCrown} />
            <span className={styles.code} dir="ltr">
              404
            </span>
            <span className={styles.sealBase} />
          </div>
          <div className={styles.rule} aria-hidden="true">
            <span />
          </div>
          <h1 id="not-found-title">{copy.title}</h1>
          <p className={styles.body}>{copy.body}</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href={localizeHref(locale, '/')}>
              {copy.home}
              <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span>
            </Link>
            <Link
              className={styles.secondary}
              href={localizeHref(locale, '/search')}
            >
              {copy.search}
            </Link>
          </div>
          <Link
            className={styles.textLink}
            href={localizeHref(locale, '/programmes')}
          >
            {copy.programmes}
          </Link>
        </section>
      </main>
    </>
  );
}
