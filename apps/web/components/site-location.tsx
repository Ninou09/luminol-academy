import {
  localizeHref,
  localizePathname,
  type Locale,
} from '@luminol/localization';
import Link from 'next/link';
import styles from './site-shell.module.css';

export type LocationCrumb = { label: string; href: string };
const labels = {
  en: {
    home: 'Home',
    location: 'Page location',
    schools: 'Our schools',
    psychology: 'Psychology',
    languages: 'Languages',
    training: 'Professional training',
    consultations: 'Consultations',
    programmes: 'Programmes',
    compare: 'Compare programmes',
    about: 'About Luminol',
    founder: 'Founder',
    approach: 'Our approach',
    journal: 'Journal',
    events: 'Events',
    library: 'Psychology library',
    visual: 'Visual resources',
    search: 'Search',
    contact: 'Contact',
    privacy: 'Privacy',
  },
  fr: {
    home: 'Accueil',
    location: 'Fil d’Ariane',
    schools: 'Nos écoles',
    psychology: 'Psychologie',
    languages: 'Langues',
    training: 'Formation professionnelle',
    consultations: 'Consultations',
    programmes: 'Programmes',
    compare: 'Comparer les programmes',
    about: 'À propos de Luminol',
    founder: 'Fondatrice',
    approach: 'Notre approche',
    journal: 'Journal',
    events: 'Rencontres',
    library: 'Bibliothèque psy',
    visual: 'Ressources visuelles',
    search: 'Recherche',
    contact: 'Contact',
    privacy: 'Confidentialité',
  },
  ar: {
    home: 'الرئيسية',
    location: 'مسار الصفحة',
    schools: 'مدارسنا',
    psychology: 'علم النفس',
    languages: 'اللغات',
    training: 'التكوين المهني',
    consultations: 'الاستشارات',
    programmes: 'البرامج',
    compare: 'مقارنة البرامج',
    about: 'عن لومينول',
    founder: 'المؤسسة',
    approach: 'نهجنا',
    journal: 'المجلة',
    events: 'الفعاليات',
    library: 'المكتبة النفسية',
    visual: 'الموارد البصرية',
    search: 'البحث',
    contact: 'اتصل بنا',
    privacy: 'الخصوصية',
  },
} as const;

export function SiteLocation({
  locale,
  detail,
  origin,
  indexable,
  pathname,
}: {
  locale: Locale;
  detail?: LocationCrumb[] | undefined;
  origin: string;
  indexable: boolean;
  pathname?: string | undefined;
}) {
  const path = detail?.at(-1)?.href ?? pathname ?? '/';
  const t = labels[locale];
  const item = (href: string, label: string): LocationCrumb => ({
    href,
    label,
  });
  const school = item('/schools', t.schools);
  const psychology = item('/schools/psychology', t.psychology);
  const about = item('/about', t.about);
  const programmes = item('/programmes', t.programmes);
  const library = item('/psy-library', t.library);
  const routes: Record<string, LocationCrumb[]> = {
    '/schools': [school],
    '/schools/psychology': [school, psychology],
    '/schools/languages': [school, item('/schools/languages', t.languages)],
    '/schools/training': [school, item('/schools/training', t.training)],
    '/consultations': [psychology, item('/consultations', t.consultations)],
    '/programmes': [programmes],
    '/programmes/compare': [programmes, item('/programmes/compare', t.compare)],
    '/about': [about],
    '/about/founder': [about, item('/about/founder', t.founder)],
    '/approach': [about, item('/approach', t.approach)],
    '/journal': [item('/journal', t.journal)],
    '/events': [item('/events', t.events)],
    '/psy-library': [library],
    '/psy-library/visual-resources': [
      library,
      item('/psy-library/visual-resources', t.visual),
    ],
    '/search': [item('/search', t.search)],
    '/contact': [item('/contact', t.contact)],
    '/privacy': [item('/privacy', t.privacy)],
  };
  const selected = detail ?? routes[path];
  if (!selected?.length) return null;
  const crumbs = [item('/', t.home), ...selected];
  // Render the same hierarchy for visitors and crawlers on the initial HTML.
  // Non-indexable utilities must not leak search parameters or private IDs.
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.label,
      item: new URL(localizePathname(locale, crumb.href), origin).href,
    })),
  };
  const showStructuredData =
    indexable && path !== '/search' && path !== '/programmes/compare';
  return (
    <div className={styles.locationBar} data-site-location="">
      {showStructuredData && (
        <script
          type="application/ld+json"
          data-breadcrumb-jsonld
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      )}
      <nav aria-label={t.location} className={styles.locationNav}>
        <ol>
          {crumbs.map((crumb, index) => (
            <li key={crumb.href}>
              {index > 0 && (
                <span className={styles.locationSeparator} aria-hidden="true">
                  {locale === 'ar' ? '‹' : '›'}
                </span>
              )}
              {index === crumbs.length - 1 ? (
                <span
                  className={styles.locationCurrent}
                  aria-current="page"
                  dir="auto"
                >
                  {crumb.label}
                </span>
              ) : (
                <Link href={localizeHref(locale, crumb.href)}>
                  {crumb.label}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
