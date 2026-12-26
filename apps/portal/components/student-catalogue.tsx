import { localizeHref, type Locale } from '@luminol/localization';
import Link from 'next/link';
import {
  getStudentCatalogue,
  hasCatalogueCourseAccess,
  type CataloguePricing,
} from '../lib/catalogue';
import { getWebsiteHref } from '../lib/website-url';
import styles from './student-catalogue.module.css';

const copy = {
  en: {
    title: 'Programme catalogue',
    all: 'All',
    filter: 'Filter by type',
    request: 'Details & enrolment',
    intro:
      'Explore the academy’s published learning programmes, events and school pathways. Public outlines are informational; lessons and materials require confirmed course access.',
    free: 'Free event',
    paid: 'Paid programme',
    enquire: 'Fees on enquiry',
    confirmed: 'Access confirmed',
    locked: 'Enrolment required',
    demo: 'Demonstration only · no private course links',
    demoConfirmed: 'Example confirmed enrolment',
    open: 'Open my course',
    view: 'Public details',
    modules: 'Published study topics',
    pending: 'Detailed syllabus to be confirmed by the academy.',
    programmes: 'Programmes',
    events: 'Recorded public event listings',
    eventsHelp:
      'Includes past event listings. A free event does not grant recording or lesson access; contact the academy for availability.',
    schools: 'School pathways',
    schoolHelp:
      'These are public areas of study, not individual confirmed courses.',
    back: 'Back to dashboard',
    datePending: 'Date to be confirmed',
    noEvents: 'No published event listings in this category.',
    noProgrammes: 'No published programmes in this category.',
  },
  fr: {
    title: 'Catalogue des formations',
    all: 'Toutes',
    filter: 'Filtrer par type',
    request: 'Détails et inscription',
    intro:
      'Découvrez les formations, événements et parcours publiés par l’académie. Les programmes publics sont informatifs ; les cours et supports exigent un accès confirmé.',
    free: 'Événement gratuit',
    paid: 'Formation payante',
    enquire: 'Tarifs sur demande',
    confirmed: 'Accès confirmé',
    locked: 'Inscription requise',
    demo: 'Démonstration uniquement · aucun lien vers un cours privé',
    demoConfirmed: 'Exemple d’inscription confirmée',
    open: 'Ouvrir mon cours',
    view: 'Détails publics',
    modules: 'Thèmes d’étude publiés',
    pending: 'Programme détaillé à confirmer par l’académie.',
    programmes: 'Formations',
    events: 'Événements publics répertoriés',
    eventsHelp:
      'Comprend des événements passés. La gratuité d’un événement ne donne pas accès aux enregistrements ni aux cours ; demandez à l’académie.',
    schools: 'Parcours des écoles',
    schoolHelp:
      'Il s’agit de domaines d’étude publics, pas de cours individuels confirmés.',
    back: 'Retour au tableau de bord',
    datePending: 'Date à confirmer',
    noEvents: 'Aucun événement publié dans cette catégorie.',
    noProgrammes: 'Aucune formation publiée dans cette catégorie.',
  },
  ar: {
    title: 'دليل البرامج',
    all: 'الكل',
    filter: 'تصفية حسب النوع',
    request: 'التفاصيل والتسجيل',
    intro:
      'استكشف البرامج والفعاليات والمسارات الدراسية المنشورة. المحاور العامة للتعريف فقط، ويتطلب الوصول إلى الدروس والمواد تسجيلًا مؤكدًا.',
    free: 'فعالية مجانية',
    paid: 'برنامج مدفوع',
    enquire: 'الرسوم عند الاستفسار',
    confirmed: 'وصول مؤكد',
    locked: 'يتطلب التسجيل',
    demo: 'عرض تجريبي فقط · لا توجد روابط لدروس خاصة',
    demoConfirmed: 'مثال على تسجيل مؤكد',
    open: 'فتح دورتي',
    view: 'التفاصيل العامة',
    modules: 'محاور الدراسة المنشورة',
    pending: 'المحاور التفصيلية قيد التأكيد من الأكاديمية.',
    programmes: 'البرامج',
    events: 'الفعاليات العامة المدرجة',
    eventsHelp:
      'تتضمن الفعاليات السابقة. مجانية الفعالية لا تمنح الوصول إلى التسجيلات أو الدروس؛ اسأل الأكاديمية عن التوفر.',
    schools: 'المسارات الدراسية',
    schoolHelp: 'هذه مجالات دراسية عامة وليست دورات فردية مؤكدة.',
    back: 'العودة إلى لوحة الطالب',
    datePending: 'الموعد قيد التأكيد',
    noEvents: 'لا توجد فعاليات منشورة في هذه الفئة.',
    noProgrammes: 'لا توجد برامج منشورة في هذه الفئة.',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export function StudentCatalogue({
  locale,
  accessibleCourseSlugs = [],
  demo = false,
}: {
  locale: Locale;
  accessibleCourseSlugs?: readonly string[];
  demo?: boolean;
}) {
  const text = copy[locale];
  const data = getStudentCatalogue(locale);
  const categories: readonly CataloguePricing[] = ['free', 'paid', 'enquire'];
  return (
    <section
      className={styles.catalogue}
      aria-labelledby="student-catalogue-title"
    >
      {!demo && (
        <Link className="back-link" href={localizeHref(locale, '/')}>
          {text.back}
        </Link>
      )}
      <header className={styles.heading}>
        <p className="eyebrow">Luminol Academy</p>
        {demo ? (
          <h2 id="student-catalogue-title">{text.title}</h2>
        ) : (
          <h1 id="student-catalogue-title">{text.title}</h1>
        )}
        <p>{text.intro}</p>
        {demo && <p className={styles.demo}>{text.demo}</p>}
      </header>
      <nav className={styles.quickLinks} aria-label={text.title}>
        <a href="#catalogue-programmes">{text.programmes}</a>
        <a href="#catalogue-events">{text.events}</a>
        <a href="#catalogue-schools">{text.schools}</a>
      </nav>
      <section aria-labelledby="catalogue-programmes">
        <h2 id="catalogue-programmes">{text.programmes}</h2>
        {categories
          .filter((category) =>
            data.programmes.some((p) => p.pricing === category),
          )
          .map((category) => (
            <section
              key={category}
              className={styles.group}
              aria-label={text[category]}
            >
              <h3>{text[category]}</h3>
              <div className={styles.grid}>
                {data.programmes
                  .filter((p) => p.pricing === category)
                  .map((p) => {
                    const canOpen = hasCatalogueCourseAccess(
                      p.slug,
                      accessibleCourseSlugs,
                      demo,
                    );
                    const demoConfirmed =
                      demo && accessibleCourseSlugs.includes(p.slug);
                    return (
                      <article
                        className={styles.card}
                        key={p.slug}
                        data-catalogue-programme={p.slug}
                      >
                        <div className={styles.meta}>
                          <span>{data.schools[p.school].name}</span>
                          <span>
                            {canOpen
                              ? text.confirmed
                              : demoConfirmed
                                ? text.demoConfirmed
                                : text.locked}
                          </span>
                        </div>
                        <h4>{p.title}</h4>
                        <p>{p.summary}</p>
                        <details>
                          <summary>{text.modules}</summary>
                          {p.modules.length ? (
                            <ul>
                              {p.modules.map((topic, index) => (
                                <li key={index}>{topic}</li>
                              ))}
                            </ul>
                          ) : (
                            <p>{text.pending}</p>
                          )}
                        </details>
                        <div className={styles.actions}>
                          {canOpen ? (
                            <Link
                              className={styles.primary}
                              href={localizeHref(locale, `/courses/${p.slug}`)}
                            >
                              {text.open}
                            </Link>
                          ) : null}
                          <a
                            href={getWebsiteHref(
                              locale,
                              `/programmes/${p.slug}`,
                            )}
                          >
                            {canOpen ? text.view : text.request}
                          </a>
                        </div>
                      </article>
                    );
                  })}
                {!data.programmes.some((p) => p.pricing === category) && (
                  <p>{text.noProgrammes}</p>
                )}
              </div>
            </section>
          ))}
      </section>
      <section className={styles.group} aria-labelledby="catalogue-events">
        <h2 id="catalogue-events">{text.events}</h2>
        <p>{text.eventsHelp}</p>
        {categories.slice(0, 2).map((category) => (
          <section className={styles.group} key={category}>
            <h3>{text[category]}</h3>
            <div className={styles.grid}>
              {data.events
                .filter((e) => e.pricing === category)
                .map((e) => (
                  <article key={e.id} className={styles.card}>
                    <p className="eyebrow">
                      {e.date ? (
                        <time dateTime={e.date}>{e.date}</time>
                      ) : (
                        text.datePending
                      )}
                    </p>
                    <h4>{e.title}</h4>
                    <p>{e.audience}</p>
                    <a href={getWebsiteHref(locale, e.href)}>{text.view}</a>
                  </article>
                ))}
              {!data.events.some((e) => e.pricing === category) && (
                <p>{text.noEvents}</p>
              )}
            </div>
          </section>
        ))}
      </section>
      <section className={styles.group} aria-labelledby="catalogue-schools">
        <h2 id="catalogue-schools">{text.schools}</h2>
        <p>{text.schoolHelp}</p>
        <div className={styles.grid}>
          {Object.entries(data.schools).map(([school, info]) => (
            <article key={school} className={styles.card}>
              <h3>{info.name}</h3>
              <p>{info.introduction}</p>
              {info.programs.map((p) => (
                <details key={p.title}>
                  <summary>{p.title}</summary>
                  <p>{p.description}</p>
                </details>
              ))}
              <a href={getWebsiteHref(locale, `/schools/${school}`)}>
                {text.view}
              </a>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
