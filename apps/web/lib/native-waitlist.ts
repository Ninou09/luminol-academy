import { luminolEvents } from './events';

// A single published public training, distinct from CMS programmes.
export const nativeWaitlistSlug = 'short-term-therapies';
const event = luminolEvents.find(({ id }) => id === nativeWaitlistSlug)!;
export const nativeWaitlist = {
  slug: nativeWaitlistSlug,
  title: event.title,
  school: 'TRAINING',
} as const;

export const waitlistCopy = {
  en: {
    title: 'Join the short-term therapies waitlist',
    intro:
      'Register your interest in the next group. The academy will contact you to agree the date and participation format. There is no payment or confirmed place at this stage.',
    form: 'Your waitlist request',
    action: 'Join the waitlist',
    success:
      'Your interest has been recorded. This is not a reservation or payment.',
    phoneHint:
      'Use an Algerian mobile number (05, 06, 07) or an international number with country code, e.g. +213.',
    role: 'Professional role',
    choose: 'Choose your role',
    psychologist: 'Psychologist',
    practitioner: 'Psychology practitioner',
    format: 'Preferred participation',
    note: 'Preferred days / questions (optional)',
    unavailable:
      'The form is temporarily unavailable. Please contact the academy.',
    external: 'Open the existing interest form',
    demo: 'Preview only · this form does not send requests',
  },
  fr: {
    title: 'Rejoindre la liste d’attente des thérapies brèves',
    intro:
      'Signalez votre intérêt pour le prochain groupe. L’académie vous contacte pour convenir de la date et des modalités. Aucun paiement ni place confirmée à ce stade.',
    form: 'Votre demande de liste d’attente',
    action: 'Rejoindre la liste d’attente',
    success:
      'Votre intérêt a été enregistré. Il ne s’agit ni d’une réservation ni d’un paiement.',
    phoneHint:
      'Saisissez un mobile algérien (05, 06, 07) ou un numéro international avec indicatif, par ex. +213.',
    role: 'Statut professionnel',
    choose: 'Choisissez votre statut',
    psychologist: 'Psychologue',
    practitioner: 'Praticien en psychologie',
    format: 'Modalité souhaitée',
    note: 'Jours souhaités / questions (facultatif)',
    unavailable:
      'Le formulaire est temporairement indisponible. Veuillez contacter l’académie.',
    external: 'Ouvrir le formulaire d’intérêt existant',
    demo: 'Aperçu uniquement · ce formulaire n’envoie aucune demande',
  },
  ar: {
    title: 'الانضمام إلى قائمة انتظار تكوين العلاجات قصيرة المدى',
    intro:
      'سجّل اهتمامك بالفوج القادم. تتواصل معك الأكاديمية للاتفاق على الموعد وطريقة المشاركة. لا يُطلب أي دفع ولا يُؤكَّد أي مقعد في هذه المرحلة.',
    form: 'طلب الانضمام إلى قائمة الانتظار',
    action: 'انضم إلى قائمة الانتظار',
    success: 'تم تسجيل اهتمامك. لا يعني ذلك حجز المقعد أو الدفع.',
    phoneHint:
      'أدخل رقم هاتف محمول جزائري (05 أو 06 أو 07) أو رقمًا دوليًا مع رمز البلد، مثل +213.',
    role: 'الصفة المهنية',
    choose: 'اختر صفتك المهنية',
    psychologist: 'أخصائي/ة نفسي/ة',
    practitioner: 'ممارس/ة في مجال علم النفس',
    format: 'طريقة المشاركة المفضلة',
    note: 'الأيام المناسبة / أسئلة (اختياري)',
    unavailable: 'النموذج غير متاح مؤقتًا. تواصل مع الأكاديمية.',
    external: 'افتح نموذج الاهتمام الحالي',
    demo: 'معاينة فقط · لا يرسل هذا النموذج أي طلب',
  },
} as const;
