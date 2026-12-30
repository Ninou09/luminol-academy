import type { Locale } from '@luminol/localization';
import type { LearnerCourse } from './dashboard';
import { isLearnerEnrollmentAccessible } from './learner-enrollment-access';

export function courseAccessOnDashboard(course: LearnerCourse, now: Date) {
  return isLearnerEnrollmentAccessible(course, now);
}

export function selectNextCourse(courses: readonly LearnerCourse[], now: Date) {
  return (
    [...courses]
      .filter(
        (course) =>
          course.status === 'ACTIVE' && courseAccessOnDashboard(course, now),
      )
      .sort(
        (a, b) =>
          (b.lastActivityAt?.getTime() ?? b.enrolledAt.getTime()) -
          (a.lastActivityAt?.getTime() ?? a.enrolledAt.getTime()),
      )[0] ?? null
  );
}

export const dashboardOverviewCopy = {
  en: {
    workspace: 'Your learning space',
    coursesSummary:
      'View your enrolments, lesson progress and completed courses.',
    awaiting: 'Your enrolment is awaiting confirmation',
    awaitingBody:
      'The academy will confirm your place before lessons become available.',
    myCourses: 'My courses',
    reviewAccess: 'Check your course access',
    reviewAccessBody:
      'An existing enrolment is unavailable. Open your courses to check the status or contact the academy.',
    completedNext: 'Review your completed programmes',
    completedNextBody:
      'Your completed programmes remain listed in My courses. Available materials are shown there.',
    next: 'Next step',
    resume: 'Continue learning',
    ready: 'Find your next programme',
    readyBody:
      'Explore the academy’s programmes and request information. Your course materials become available after enrolment is confirmed.',
    schedule: 'Calendar',
    noSession: 'No upcoming lesson is scheduled yet.',
    upcoming: 'Next scheduled session',
    catalogue: 'Explore programmes',
    learning: 'My progress',
    finance: 'Payments & invoices',
    consultation: 'Request a consultation',
    contact: 'Contact the academy',
    notifications: 'Notifications',
    account: 'Profile & preferences',
    accessExpired:
      'Your course access has expired. Contact the academy to check your options.',
    accessUnavailable:
      'This programme is not currently available. Contact the academy for details.',
    noActiveProgress: 'No active programme yet',
    support: 'Your academy, close at hand',
  },
  fr: {
    workspace: 'Votre espace de formation',
    coursesSummary:
      'Consultez vos inscriptions, votre progression et vos cours terminés.',
    awaiting: 'Votre inscription est en attente de confirmation',
    awaitingBody: 'L’académie confirmera votre place avant l’accès aux leçons.',
    myCourses: 'Mes cours',
    reviewAccess: 'Vérifiez votre accès aux cours',
    reviewAccessBody:
      'Une inscription existante est indisponible. Consultez vos cours ou contactez l’académie.',
    completedNext: 'Retrouvez vos formations terminées',
    completedNextBody:
      'Vos formations terminées restent dans Mes cours. Les ressources encore accessibles y sont indiquées.',
    next: 'Prochaine étape',
    resume: 'Continuer ma formation',
    ready: 'Trouvez votre prochaine formation',
    readyBody:
      'Explorez les programmes et demandez des informations. Vos ressources deviennent accessibles après confirmation de votre inscription.',
    schedule: 'Calendrier',
    noSession: 'Aucune séance à venir n’est encore prévue.',
    upcoming: 'Prochaine séance',
    catalogue: 'Explorer les programmes',
    learning: 'Ma progression',
    finance: 'Paiements et factures',
    consultation: 'Demander une consultation',
    contact: 'Contacter l’académie',
    notifications: 'Notifications',
    account: 'Profil et préférences',
    accessExpired:
      'Votre accès à la formation a expiré. Contactez l’académie pour connaître vos options.',
    accessUnavailable:
      'Ce programme n’est pas actuellement disponible. Contactez l’académie pour en savoir plus.',
    noActiveProgress: 'Aucune formation active',
    support: 'Votre académie à portée de main',
  },
  ar: {
    workspace: 'مساحتك التعليمية',
    coursesSummary: 'اطلع على تسجيلاتك وتقدّمك ودوراتك المكتملة.',
    awaiting: 'تسجيلك بانتظار التأكيد',
    awaitingBody: 'ستؤكد الأكاديمية تسجيلك قبل إتاحة الدروس.',
    myCourses: 'دوراتي',
    reviewAccess: 'تحقّق من الوصول إلى دوراتك',
    reviewAccessBody:
      'إحدى تسجيلاتك غير متاحة. راجع حالة دوراتك أو تواصل مع الأكاديمية.',
    completedNext: 'راجع برامجك المكتملة',
    completedNextBody:
      'تبقى برامجك المكتملة ضمن دوراتي، حيث تظهر الموارد التي لا يزال الوصول إليها متاحًا.',
    next: 'خطوتك التالية',
    resume: 'تابع التعلّم',
    ready: 'اكتشف برنامجك القادم',
    readyBody:
      'تصفّح برامج الأكاديمية واطلب المعلومات. تتوفر موارد التكوين بعد تأكيد تسجيلك.',
    schedule: 'التقويم',
    noSession: 'لا توجد حصة قادمة مجدولة حالياً.',
    upcoming: 'الحصة القادمة',
    catalogue: 'استكشف البرامج',
    learning: 'تقدّمي',
    finance: 'المدفوعات والفواتير',
    consultation: 'اطلب استشارة',
    contact: 'تواصل مع الأكاديمية',
    notifications: 'الإشعارات',
    account: 'الملف والتفضيلات',
    accessExpired:
      'انتهت صلاحية وصولك إلى التكوين. تواصل مع الأكاديمية لمعرفة الخيارات.',
    accessUnavailable:
      'هذا البرنامج غير متاح حالياً. تواصل مع الأكاديمية لمزيد من المعلومات.',
    noActiveProgress: 'لا يوجد برنامج نشط بعد',
    support: 'أكاديميتك بالقرب منك',
  },
} as const satisfies Record<Locale, Record<string, string>>;
