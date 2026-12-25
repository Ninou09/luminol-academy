import type { Locale } from '@luminol/localization';

export type EnquiryQualificationCopy = {
  optionalDetails: string;
  optionalDetailsHint: string;
  city: string;
  preferredContact: string;
  chooseContact: string;
  contactEmail: string;
  contactPhone: string;
  contactWhatsapp: string;
  phoneHint: string;
  deliveryPreference: string;
  chooseDelivery: string;
  inPerson: string;
  online: string;
  flexible: string;
  notSure: string;
  timingPreference: string;
  chooseTiming: string;
  soon: string;
  withinMonth: string;
  later: string;
};

const COPY: Record<Locale, EnquiryQualificationCopy> = {
  en: {
    optionalDetails: 'Add details (optional)',
    optionalDetailsHint:
      'You can discuss these with the team later. Please do not include medical records or sensitive personal details.',
    city: 'City / area',
    preferredContact: 'Preferred contact',
    chooseContact: 'Choose a contact method',
    contactEmail: 'Email',
    contactPhone: 'Phone',
    contactWhatsapp: 'WhatsApp',
    phoneHint:
      'Enter a phone number with 6–15 digits. Include the country code for WhatsApp when possible.',
    deliveryPreference: 'Preferred format',
    chooseDelivery: 'Choose a format',
    inPerson: 'In person',
    online: 'Online',
    flexible: 'Either / flexible',
    notSure: 'Not sure yet',
    timingPreference: 'Preferred timing',
    chooseTiming: 'Choose timing',
    soon: 'As soon as practical',
    withinMonth: 'Within a month',
    later: 'Later',
  },
  fr: {
    optionalDetails: 'Ajouter des précisions (facultatif)',
    optionalDetailsHint:
      'Vous pourrez en discuter avec l’équipe plus tard. Ne joignez pas de dossier médical ni de détails personnels sensibles.',
    city: 'Ville / région',
    preferredContact: 'Moyen de contact préféré',
    chooseContact: 'Choisissez un moyen de contact',
    contactEmail: 'E-mail',
    contactPhone: 'Téléphone',
    contactWhatsapp: 'WhatsApp',
    phoneHint:
      'Saisissez un numéro de téléphone de 6 à 15 chiffres. Indiquez si possible l’indicatif du pays pour WhatsApp.',
    deliveryPreference: 'Format préféré',
    chooseDelivery: 'Choisissez un format',
    inPerson: 'En présentiel',
    online: 'En ligne',
    flexible: 'Les deux / flexible',
    notSure: 'Pas encore sûr',
    timingPreference: 'Délai souhaité',
    chooseTiming: 'Choisissez un délai',
    soon: 'Dès que possible',
    withinMonth: 'Dans le mois',
    later: 'Plus tard',
  },
  ar: {
    optionalDetails: 'أضف تفاصيل (اختياري)',
    optionalDetailsHint:
      'يمكنك مناقشة هذه التفاصيل مع الفريق لاحقًا. يرجى عدم إدراج تقارير طبية أو معلومات شخصية حساسة.',
    city: 'المدينة / المنطقة',
    preferredContact: 'وسيلة التواصل المفضلة',
    chooseContact: 'اختر وسيلة التواصل',
    contactEmail: 'البريد الإلكتروني',
    contactPhone: 'الهاتف',
    contactWhatsapp: 'واتساب',
    phoneHint:
      'أدخل رقم هاتف من ٦ إلى ١٥ رقمًا، ويُفضّل تضمين رمز البلد عند اختيار واتساب.',
    deliveryPreference: 'طريقة الحضور المفضلة',
    chooseDelivery: 'اختر طريقة الحضور',
    inPerson: 'حضوري',
    online: 'عن بُعد',
    flexible: 'كلاهما / مرن',
    notSure: 'لست متأكدًا بعد',
    timingPreference: 'التوقيت المفضل',
    chooseTiming: 'اختر التوقيت',
    soon: 'في أقرب وقت مناسب',
    withinMonth: 'خلال شهر',
    later: 'لاحقًا',
  },
};

export function getEnquiryQualificationCopy(
  locale: Locale,
): EnquiryQualificationCopy {
  return COPY[locale];
}
