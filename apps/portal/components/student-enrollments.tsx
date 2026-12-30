import {
  formatLocalizedNumber,
  localizeHref,
  type Locale,
} from '@luminol/localization';
import Link from 'next/link';
import type { LearnerCourse } from '../lib/dashboard';
import { groupStudentEnrollments } from '../lib/student-enrollment-view';
import styles from './student-enrollments.module.css';

const copy = {
  en: {
    title: 'My courses',
    intro: 'Your enrolments and study progress, in one place.',
    active: 'Studying now',
    pending: 'Awaiting confirmation',
    completed: 'Completed',
    unavailable: 'Access unavailable',
    cancelled: 'Enrolment cancelled',
    activeBody: 'Open your lessons and materials.',
    pendingBody:
      'The academy must confirm your enrolment before lessons become available.',
    completedBody:
      'Review your completed programmes while access remains available.',
    unavailableBody: 'Contact the academy to check your access.',
    open: 'Open course',
    review: 'Review course',
    help: 'Get help',
    explore: 'Explore programmes',
    empty: 'You haven’t enrolled in a course yet.',
    emptyBody:
      'Choose a programme from the catalogue and ask the academy about enrolment.',
    progress: 'Study progress',
    lessons: 'lessons completed',
    preparing: 'Lessons not published yet',
    account: 'Dashboard',
    certificates: 'My certificates',
    requests: 'My requests',
  },
  fr: {
    title: 'Mes cours',
    intro: 'Vos inscriptions et votre progression au même endroit.',
    active: 'Cours en cours',
    pending: 'En attente de confirmation',
    completed: 'Terminés',
    unavailable: 'Accès indisponible',
    cancelled: 'Inscription annulée',
    activeBody: 'Ouvrez vos leçons et supports.',
    pendingBody:
      'L’académie doit confirmer votre inscription avant que les leçons soient accessibles.',
    completedBody:
      'Consultez vos formations terminées tant que l’accès est disponible.',
    unavailableBody: 'Contactez l’académie pour vérifier votre accès.',
    open: 'Ouvrir le cours',
    review: 'Revoir le cours',
    help: 'Obtenir de l’aide',
    explore: 'Explorer les programmes',
    empty: 'Vous n’êtes pas encore inscrit à un cours.',
    emptyBody:
      'Choisissez un programme dans le catalogue et renseignez-vous auprès de l’académie sur l’inscription.',
    progress: 'Progression',
    lessons: 'leçons terminées',
    preparing: 'Leçons pas encore publiées',
    account: 'Tableau de bord',
    certificates: 'Mes certificats',
    requests: 'Mes demandes',
  },
  ar: {
    title: 'دوراتي',
    intro: 'تسجيلاتك وتقدّمك الدراسي في مكان واحد.',
    active: 'قيد الدراسة',
    pending: 'بانتظار التأكيد',
    completed: 'مكتملة',
    unavailable: 'الوصول غير متاح',
    cancelled: 'تم إلغاء التسجيل',
    activeBody: 'افتح دروسك والمواد التعليمية.',
    pendingBody: 'يتعين على الأكاديمية تأكيد تسجيلك قبل إتاحة الدروس.',
    completedBody: 'راجع برامجك المكتملة ما دام الوصول متاحًا.',
    unavailableBody: 'تواصل مع الأكاديمية للتحقق من إمكانية الوصول.',
    open: 'فتح الدورة',
    review: 'مراجعة الدورة',
    help: 'طلب المساعدة',
    explore: 'استكشف البرامج',
    empty: 'لم تسجّل في أي دورة بعد.',
    emptyBody: 'اختر برنامجًا من الدليل واستفسر من الأكاديمية عن التسجيل.',
    progress: 'التقدّم الدراسي',
    lessons: 'دروس مكتملة',
    preparing: 'لم تُنشر الدروس بعد',
    account: 'لوحة الطالب',
    certificates: 'شهاداتي',
    requests: 'طلباتي',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export function StudentEnrollments({
  locale,
  courses,
  now,
  requestsEnabled = false,
}: {
  locale: Locale;
  courses: readonly LearnerCourse[];
  now: Date;
  requestsEnabled?: boolean;
}) {
  const t = copy[locale];
  const groups = groupStudentEnrollments(courses, now);
  const number = (value: number) => formatLocalizedNumber(value, locale);
  return (
    <section className={styles.shell} aria-labelledby="student-courses-heading">
      <Link href={localizeHref(locale, '/')} className="back-link">
        {t.account}
      </Link>
      <header className={styles.heading}>
        <div>
          <p className="eyebrow">Luminol Academy</p>
          <h1 id="student-courses-heading">{t.title}</h1>
          <p>{t.intro}</p>
        </div>
        <Link
          className={styles.primary}
          href={localizeHref(locale, '/catalogue')}
        >
          {t.explore}
        </Link>
      </header>
      {groups.length === 0 ? (
        <div className={styles.empty}>
          <span aria-hidden="true">✦</span>
          <h2>{t.empty}</h2>
          <p>{t.emptyBody}</p>
          <Link
            className={styles.primary}
            href={localizeHref(locale, '/catalogue')}
          >
            {t.explore}
          </Link>
        </div>
      ) : (
        groups.map((group) => (
          <section
            key={group.id}
            className={styles.group}
            data-status={group.id}
            aria-labelledby={'course-group-' + group.id}
          >
            <div className={styles.groupHeader}>
              <h2 id={'course-group-' + group.id}>
                {t[group.id]} <small>{number(group.courses.length)}</small>
              </h2>
              <p>
                {
                  t[
                    (group.id + 'Body') as
                      | 'activeBody'
                      | 'pendingBody'
                      | 'completedBody'
                      | 'unavailableBody'
                  ]
                }
              </p>
            </div>
            <div className={styles.grid}>
              {group.courses.map((course) => (
                <article key={course.enrollmentId} className={styles.card}>
                  <h3 dir="auto">{course.title}</h3>
                  {course.status === 'CANCELLED' && <p>{t.cancelled}</p>}
                  {group.id === 'active' || group.id === 'completed' ? (
                    <>
                      {course.totalLessons > 0 ? (
                        <div className={styles.progress}>
                          <span>
                            {number(course.completedLessons)} /{' '}
                            {number(course.totalLessons)} {t.lessons}
                          </span>
                          <strong>{number(course.progress)}%</strong>
                          <progress
                            value={course.progress}
                            max={100}
                            aria-label={t.progress}
                          />
                        </div>
                      ) : (
                        <p>{t.preparing}</p>
                      )}
                      <Link
                        className={styles.primary}
                        href={localizeHref(
                          locale,
                          '/courses/' + encodeURIComponent(course.slug),
                        )}
                      >
                        {group.id === 'active' ? t.open : t.review}
                      </Link>
                    </>
                  ) : (
                    <Link
                      className={styles.secondary}
                      href={localizeHref(locale, '/support')}
                    >
                      {t.help}
                    </Link>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))
      )}
      {requestsEnabled ? (
        <Link
          className={styles.secondary}
          href={localizeHref(locale, '/requests')}
        >
          {t.requests}
        </Link>
      ) : null}
      <Link
        className={styles.secondary}
        href={localizeHref(locale, '/#certificates-title')}
      >
        {t.certificates}
      </Link>
    </section>
  );
}
