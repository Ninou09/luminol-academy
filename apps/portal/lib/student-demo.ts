import type { Locale } from '@luminol/localization';
import type { LearnerDashboard } from './dashboard';
import type { LearnerSessionScheduleItem } from './learner-session-schedule';

/** A visual review route, never an identity, entitlement, or authentication mode. */
export function isStudentDemoEnabled(env = process.env) {
  return (
    env.VERCEL_ENV === 'preview' ||
    (!env.VERCEL_ENV && env.NODE_ENV === 'development')
  );
}

export const studentDemoPath = '/student-demo';

export const studentDemoCopy = {
  en: {
    demo: 'Student portal · design preview',
    title: 'Welcome, demo student.',
    notice:
      'All examples below are fictional. No account, payment, lesson access or appointment is created here.',
    sample: 'Sample course',
    pending: 'Awaiting enrolment confirmation',
    active: 'Active enrolment',
    course: 'Acceptance and Commitment Therapy',
    nextCourse: 'Cognitive Behavioural Therapy',
    session: 'Learning workshop',
    cohort: 'Sample cohort',
    profile: 'Example learner profile',
    projects: 'Projects',
    projectsText:
      'Assignments and submitted work appear when the course provides them.',
    view: 'Preview student dashboard',
    points: 'Luminol Points',
    pointsText:
      'Illustrative balance only. Rewards and redemption rules will be configured by the academy before launch.',
    finances: 'Payments & invoices',
    financeText:
      'Confirmed payments and invoices will be shown here. No payment is requested in this preview.',
    consultations: 'Consultations',
    consultationText:
      'Your confirmed appointments and their status will be displayed here.',
    notifications: 'Notifications',
    notificationText:
      'Course updates and appointment reminders will appear here.',
    contact: 'Support',
    contactText:
      'Students will be able to contact the academy about enrolment or learning access.',
    progress: 'Learning progress',
    calendar: 'Upcoming session',
    programmes: 'My programmes',
    explore: 'Explore programmes',
    noMeeting:
      'The Zoom link appears here only when the academy has scheduled it and your access is confirmed.',
    example: 'Sample data',
    locked: 'Materials locked until enrolment is confirmed',
    signIn: 'Return to sign in',
  },
  fr: {
    demo: 'Espace étudiant · aperçu du design',
    title: 'Bienvenue, étudiant de démonstration.',
    notice:
      'Toutes les données ci-dessous sont fictives. Aucun compte, paiement, accès aux cours ou rendez-vous n’est créé ici.',
    sample: 'Exemple de formation',
    pending: 'Inscription en attente de confirmation',
    active: 'Inscription active',
    course: 'Thérapie d’acceptation et d’engagement',
    nextCourse: 'Thérapie cognitivo-comportementale',
    session: 'Atelier de formation',
    cohort: 'Groupe de démonstration',
    profile: 'Exemple de profil apprenant',
    projects: 'Projets',
    projectsText: 'Les travaux sont affichés lorsqu’une formation en propose.',
    view: 'Aperçu de l’espace étudiant',
    points: 'Points Luminol',
    pointsText:
      'Solde fictif. Les règles de fidélité et d’utilisation seront définies par l’académie avant le lancement.',
    finances: 'Paiements et factures',
    financeText:
      'Les paiements confirmés et factures seront affichés ici. Aucun paiement n’est demandé dans cet aperçu.',
    consultations: 'Consultations',
    consultationText:
      'Vos rendez-vous confirmés et leur état seront affichés ici.',
    notifications: 'Notifications',
    notificationText:
      'Les actualités de formation et rappels de rendez-vous apparaîtront ici.',
    contact: 'Assistance',
    contactText:
      'Les étudiants pourront contacter l’académie au sujet de leur inscription ou de leur accès.',
    progress: 'Progression',
    calendar: 'Prochaine séance',
    programmes: 'Mes formations',
    explore: 'Explorer les programmes',
    noMeeting:
      'Le lien Zoom apparaît ici uniquement lorsque l’académie l’a programmé et que votre accès est confirmé.',
    example: 'Données fictives',
    locked: 'Ressources verrouillées jusqu’à confirmation de l’inscription',
    signIn: 'Retour à la connexion',
  },
  ar: {
    demo: 'فضاء الطالب · معاينة التصميم',
    title: 'مرحبًا بك في المعاينة التجريبية.',
    notice:
      'جميع البيانات التالية افتراضية. لا يتم إنشاء حساب أو دفع أو وصول إلى الدروس أو موعد هنا.',
    sample: 'مثال على برنامج',
    pending: 'التسجيل في انتظار التأكيد',
    active: 'تسجيل نشط',
    course: 'العلاج بالقبول والالتزام',
    nextCourse: 'العلاج المعرفي السلوكي',
    session: 'ورشة تكوينية',
    cohort: 'مجموعة تجريبية',
    profile: 'مثال لملف الطالب',
    projects: 'المشاريع',
    projectsText: 'تظهر واجباتك عند توفرها في البرنامج.',
    view: 'معاينة لوحة الطالب',
    points: 'نقاط لومينول',
    pointsText:
      'رصيد افتراضي فقط. ستحدد الأكاديمية قواعد المكافآت والاستبدال قبل الإطلاق.',
    finances: 'المدفوعات والفواتير',
    financeText:
      'ستظهر هنا المدفوعات المؤكدة والفواتير. لا يُطلب أي دفع في هذه المعاينة.',
    consultations: 'الاستشارات',
    consultationText: 'ستظهر هنا مواعيدك المؤكدة وحالتها.',
    notifications: 'الإشعارات',
    notificationText: 'ستظهر هنا مستجدات التكوين وتذكيرات المواعيد.',
    contact: 'الدعم',
    contactText:
      'يمكن للطلاب التواصل مع الأكاديمية بشأن التسجيل أو الوصول إلى التكوين.',
    progress: 'التقدّم التعليمي',
    calendar: 'الحصة القادمة',
    programmes: 'برامجي',
    explore: 'استكشاف البرامج',
    noMeeting:
      'يظهر رابط زوم هنا فقط عندما تحدد الأكاديمية موعد الحصة وتؤكد وصولك.',
    example: 'بيانات افتراضية',
    locked: 'المواد مغلقة حتى تأكيد التسجيل',
    signIn: 'العودة إلى تسجيل الدخول',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export function getStudentDemoData(
  locale: Locale,
  now: Date,
): {
  dashboard: LearnerDashboard;
  nextSession: LearnerSessionScheduleItem;
} {
  const text = studentDemoCopy[locale];
  const enrolledAt = new Date(now.getTime() - 7 * 86400000);
  const startsAt = new Date(now.getTime() + 2 * 86400000);
  return {
    dashboard: {
      courses: [
        {
          id: 'demo-1',
          enrollmentId: 'demo-1',
          slug: 'demo-1',
          title: text.course,
          status: 'ACTIVE',
          progress: 40,
          completedLessons: 4,
          totalLessons: 10,
          enrolledAt,
          lastActivityAt: now,
          expiresAt: null,
          coursePublished: true,
        },
        {
          id: 'demo-2',
          enrollmentId: 'demo-2',
          slug: 'demo-2',
          title: text.nextCourse,
          status: 'PENDING',
          progress: 0,
          completedLessons: 0,
          totalLessons: 8,
          enrolledAt,
          lastActivityAt: null,
          expiresAt: null,
          coursePublished: true,
        },
      ],
      certificates: [],
      summary: {
        activeCourses: 1,
        completedCourses: 0,
        validCertificates: 0,
        averageProgress: 20,
      },
    },
    nextSession: {
      id: 'demo-session',
      title: text.session,
      status: 'SCHEDULED',
      startsAt,
      endsAt: new Date(startsAt.getTime() + 3600000),
      timeZone: 'Africa/Algiers',
      cohort: { id: 'demo-cohort', name: text.cohort },
      course: { id: 'demo-1', title: text.course },
      attendanceStatus: null,
      attendanceRecordedAt: null,
    },
  };
}
