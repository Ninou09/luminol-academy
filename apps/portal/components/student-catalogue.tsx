import {
  formatLocalizedNumber,
  localizeHref,
  type Locale,
} from '@luminol/localization';
import Link from 'next/link';
import {
  getStudentCatalogue,
  hasCatalogueCourseAccess,
} from '../lib/catalogue';
import {
  catalogueSections,
  groupPsychologyProgrammes,
  type CatalogueSection,
  type CatalogueSchool,
} from '../lib/catalogue-navigation';
import { getWebsiteHref } from '../lib/website-url';
import styles from './student-catalogue.module.css';

const copy = {
  en: {
    title: 'Explore programmes',
    overview: 'Explore',
    events: 'Events & workshops',
    intro: 'Choose a school to find the right programme for you.',
    openSchool: 'Explore this school',
    openEvents: 'Explore events',
    free: 'Free event',
    paid: 'Paid programme',
    enquire: 'Fees on enquiry',
    confirmed: 'Access confirmed',
    locked: 'Enrolment required',
    request: 'View programme',
    enquiry: 'Request information',
    open: 'Open my course',
    view: 'Learn more',
    modules: 'What you will study',
    pending: 'Ask the academy for the detailed syllabus.',
    pathways: 'Learning pathways',
    pathwaysHelp:
      'Explore these areas and contact the academy for available courses.',
    programmeCount: 'Published programmes',
    eventCount: 'Event listings',
    pathCount: 'Learning pathways',
    eventHelp:
      'Past and published event listings. Ask the academy about future dates and availability.',
    datePending: 'Date to be confirmed',
    noEvents: 'No events in this category.',
    therapies: 'Therapy methods',
    family: 'Couples & family',
    children: 'Children, learning & parenting',
    'self-regulation': 'Self-regulation',
    other: 'Other programmes',
    back: 'Dashboard',
    school: 'School overview',
  },
  fr: {
    title: 'Explorer les programmes',
    overview: 'Explorer',
    events: 'Événements et ateliers',
    intro: 'Choisissez une école pour trouver votre prochaine formation.',
    openSchool: 'Explorer cette école',
    openEvents: 'Explorer les événements',
    free: 'Événement gratuit',
    paid: 'Formation payante',
    enquire: 'Tarifs sur demande',
    confirmed: 'Accès confirmé',
    locked: 'Inscription requise',
    request: 'Voir le programme',
    enquiry: 'Demander des informations',
    open: 'Ouvrir mon cours',
    view: 'En savoir plus',
    modules: 'Ce que vous étudierez',
    pending: 'Demandez le programme détaillé à l’académie.',
    pathways: 'Parcours de formation',
    pathwaysHelp:
      'Découvrez ces domaines et contactez l’académie pour les cours disponibles.',
    programmeCount: 'Formations publiées',
    eventCount: 'Événements répertoriés',
    pathCount: 'Parcours de formation',
    eventHelp:
      'Événements passés et publiés. Contactez l’académie pour connaître les prochaines dates et disponibilités.',
    datePending: 'Date à confirmer',
    noEvents: 'Aucun événement dans cette catégorie.',
    therapies: 'Méthodes thérapeutiques',
    family: 'Couple et famille',
    children: 'Enfants, apprentissage et parentalité',
    'self-regulation': 'Autorégulation',
    other: 'Autres formations',
    back: 'Tableau de bord',
    school: 'Présentation de l’école',
  },
  ar: {
    title: 'استكشف البرامج',
    overview: 'استكشف',
    events: 'الفعاليات والورشات',
    intro: 'اختر المدرسة للعثور على البرنامج المناسب لك.',
    openSchool: 'استكشف هذه المدرسة',
    openEvents: 'استكشف الفعاليات',
    free: 'فعالية مجانية',
    paid: 'برنامج مدفوع',
    enquire: 'الرسوم عند الاستفسار',
    confirmed: 'وصول مؤكد',
    locked: 'يتطلب التسجيل',
    request: 'عرض البرنامج',
    enquiry: 'طلب معلومات',
    open: 'فتح دورتي',
    view: 'المزيد من المعلومات',
    modules: 'ما ستدرسه',
    pending: 'اطلب البرنامج التفصيلي من الأكاديمية.',
    pathways: 'مسارات التكوين',
    pathwaysHelp:
      'استكشف هذه المجالات وتواصل مع الأكاديمية لمعرفة الدورات المتاحة.',
    programmeCount: 'البرامج المنشورة',
    eventCount: 'الفعاليات المدرجة',
    pathCount: 'مسارات التكوين',
    eventHelp:
      'الفعاليات السابقة والمنشورة. اسأل الأكاديمية عن المواعيد القادمة والتوفر.',
    datePending: 'الموعد قيد التأكيد',
    noEvents: 'لا توجد فعاليات في هذه الفئة.',
    therapies: 'الأساليب العلاجية',
    family: 'الأزواج والأسرة',
    children: 'الأطفال والتعلّم والوالدية',
    'self-regulation': 'التنظيم الذاتي',
    other: 'برامج أخرى',
    back: 'لوحة الطالب',
    school: 'نبذة عن المدرسة',
  },
} as const satisfies Record<Locale, Record<string, string>>;

const marks = {
  psychology:
    'M12 5a4 4 0 0 0-7 3 4 4 0 0 0-1 7 4 4 0 0 0 8 3m0-13a4 4 0 0 1 7 3 4 4 0 0 1 1 7 4 4 0 0 1-8 3V5m-5 5 5 2m5-2-5 2',
  languages: 'M3 4h13v10H8l-5 4zm9 13h4l5 4V8h-3M6 8h7M6 11h4',
  training: 'M12 3 2 8l10 5 10-5-10-5zm-6 7v7l6 4 6-4v-7m4-2v8',
  events: 'M4 5h16v16H4zm4-3v6m8-6v6M4 10h16m-11 5h6',
} as const;
type Data = ReturnType<typeof getStudentCatalogue>;
type Text = (typeof copy)[Locale];
const schoolIds: readonly CatalogueSchool[] = [
  'psychology',
  'languages',
  'training',
];
const sectionHref = (locale: Locale, section: CatalogueSection) =>
  localizeHref(
    locale,
    section === 'overview' ? '/catalogue' : '/catalogue?section=' + section,
  );

function SectionMark({ section }: { section: keyof typeof marks }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={marks[section]} />
    </svg>
  );
}

function ProgrammeCard({
  programme: p,
  locale,
  text,
  accessibleCourseSlugs,
  requestEnabled,
}: {
  programme: Data['programmes'][number];
  locale: Locale;
  text: Text;
  accessibleCourseSlugs: readonly string[];
  requestEnabled: boolean;
}) {
  const canOpen = hasCatalogueCourseAccess(p.slug, accessibleCourseSlugs);
  return (
    <article
      className={styles.card}
      data-catalogue-programme={p.slug}
      data-school={p.school}
    >
      <div className={styles.meta}>
        <span>{text[p.pricing]}</span>
        <span>{canOpen ? text.confirmed : text.locked}</span>
      </div>
      <h3>{p.title}</h3>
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
        {!canOpen && requestEnabled && p.sourceKind === 'published-outline' ? (
          <Link
            className={styles.primary}
            href={localizeHref(locale, '/requests?programme=' + p.slug)}
          >
            {text.enquiry}
          </Link>
        ) : null}
        {canOpen ? (
          <Link
            className={styles.primary}
            href={localizeHref(locale, '/courses/' + p.slug)}
          >
            {text.open}
          </Link>
        ) : null}
        <a
          className={
            canOpen || (requestEnabled && p.sourceKind === 'published-outline')
              ? undefined
              : styles.primary
          }
          href={getWebsiteHref(locale, '/programmes/' + p.slug)}
        >
          {canOpen ? text.view : text.request}
        </a>
      </div>
    </article>
  );
}

function Events({
  data,
  locale,
  text,
}: {
  data: Data;
  locale: Locale;
  text: Text;
}) {
  return (
    <section aria-labelledby="event-heading">
      <h2 id="event-heading">{text.events}</h2>
      <p>{text.eventHelp}</p>
      {(['free', 'paid'] as const).map((pricing) => (
        <section
          className={styles.group}
          key={pricing}
          aria-label={text[pricing]}
        >
          <h3>{text[pricing]}</h3>
          <div className={styles.grid}>
            {data.events
              .filter((e) => e.pricing === pricing)
              .map((e) => (
                <article
                  key={e.id}
                  className={styles.card}
                  data-school="events"
                >
                  <p className="eyebrow">
                    {e.date ? (
                      <time dateTime={e.date}>{e.date}</time>
                    ) : (
                      text.datePending
                    )}
                  </p>
                  <h4>{e.title}</h4>
                  <p>{e.audience}</p>
                  <a
                    className={styles.primary}
                    href={getWebsiteHref(locale, e.href)}
                  >
                    {text.view}
                  </a>
                </article>
              ))}
            {!data.events.some((e) => e.pricing === pricing) && (
              <p>{text.noEvents}</p>
            )}
          </div>
        </section>
      ))}
    </section>
  );
}

export function StudentCatalogue({
  locale,
  section = 'overview',
  accessibleCourseSlugs = [],
  requestEnabled = false,
}: {
  locale: Locale;
  section?: CatalogueSection;
  accessibleCourseSlugs?: readonly string[];
  requestEnabled?: boolean;
}) {
  const text = copy[locale];
  const data = getStudentCatalogue(locale);
  const number = (value: number) => formatLocalizedNumber(value, locale);
  const label = (id: CatalogueSection) =>
    id === 'overview' || id === 'events' ? text[id] : data.schools[id].name;
  const school =
    section !== 'overview' && section !== 'events'
      ? data.schools[section]
      : null;
  const groups =
    section === 'psychology' ? groupPsychologyProgrammes(data.programmes) : [];
  return (
    <section
      className={styles.catalogue}
      aria-labelledby="student-catalogue-title"
    >
      <Link className="back-link" href={localizeHref(locale, '/')}>
        {text.back}
      </Link>
      <header className={styles.heading}>
        <p className="eyebrow">Luminol Academy</p>
        <h1 id="student-catalogue-title">{text.title}</h1>
        <p>{text.intro}</p>
      </header>
      <nav className={styles.quickLinks} aria-label={text.title}>
        {catalogueSections.map((id) => (
          <Link
            key={id}
            href={sectionHref(locale, id)}
            aria-current={section === id ? 'page' : undefined}
          >
            {label(id)}
          </Link>
        ))}
      </nav>
      {section === 'overview' ? (
        <div className={styles.schoolGrid}>
          {schoolIds.map((id) => {
            const info = data.schools[id];
            const count = data.programmes.filter((p) => p.school === id).length;
            return (
              <Link
                key={id}
                className={styles.schoolTile}
                data-school={id}
                href={sectionHref(locale, id)}
              >
                <span className={styles.schoolMark}>
                  <SectionMark section={id} />
                </span>
                <h2>{info.name}</h2>
                <p>{info.introduction}</p>
                <div className={styles.tileFoot}>
                  <span>
                    {number(count || info.programs.length)}{' '}
                    {count ? text.programmeCount : text.pathCount}
                  </span>
                  <strong>
                    {text.openSchool} <span aria-hidden="true">↗</span>
                  </strong>
                </div>
              </Link>
            );
          })}
          <Link
            className={styles.schoolTile}
            data-school="events"
            href={sectionHref(locale, 'events')}
          >
            <span className={styles.schoolMark}>
              <SectionMark section="events" />
            </span>
            <h2>{text.events}</h2>
            <p>{text.eventHelp}</p>
            <div className={styles.tileFoot}>
              <span>
                {number(data.events.length)} {text.eventCount}
              </span>
              <strong>
                {text.openEvents} <span aria-hidden="true">↗</span>
              </strong>
            </div>
          </Link>
        </div>
      ) : section === 'events' ? (
        <Events data={data} locale={locale} text={text} />
      ) : school ? (
        <section>
          <div className={styles.schoolHeading} data-school={section}>
            <span className={styles.schoolMark}>
              <SectionMark section={section} />
            </span>
            <div>
              <h2>{school.name}</h2>
              <p>{school.introduction}</p>
            </div>
          </div>
          {section === 'psychology' ? (
            groups.map((group) => (
              <section
                key={group.id}
                className={styles.group}
                aria-label={text[group.id]}
              >
                <h2 className={styles.topicHeading}>{text[group.id]}</h2>
                <div className={styles.grid}>
                  {group.programmes.map((p) => (
                    <ProgrammeCard
                      key={p.slug}
                      programme={p}
                      locale={locale}
                      text={text}
                      accessibleCourseSlugs={accessibleCourseSlugs}
                      requestEnabled={requestEnabled}
                    />
                  ))}
                </div>
              </section>
            ))
          ) : data.programmes.some((p) => p.school === section) ? (
            <div className={styles.grid}>
              {data.programmes
                .filter((p) => p.school === section)
                .map((p) => (
                  <ProgrammeCard
                    key={p.slug}
                    programme={p}
                    locale={locale}
                    text={text}
                    accessibleCourseSlugs={accessibleCourseSlugs}
                    requestEnabled={requestEnabled}
                  />
                ))}
            </div>
          ) : null}
          <section className={styles.pathways}>
            <h2>{text.pathways}</h2>
            <p>{text.pathwaysHelp}</p>
            <div className={styles.grid}>
              {school.programs.map((p) => (
                <article
                  key={p.title}
                  className={styles.card}
                  data-school={section}
                >
                  <h3>{p.title}</h3>
                  <p>{p.description}</p>
                </article>
              ))}
            </div>
            <a
              className={styles.primary}
              href={getWebsiteHref(locale, '/schools/' + section)}
            >
              {text.school}
            </a>
          </section>
        </section>
      ) : null}
    </section>
  );
}
