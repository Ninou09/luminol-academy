import type { Locale } from '@luminol/localization';

/**
 * Optional direct channels, switched on from the hosting environment:
 * NEXT_PUBLIC_WHATSAPP_NUMBER (international digits, e.g. 213XXXXXXXXX) and
 * NEXT_PUBLIC_BOOKING_URL (an https scheduling link such as Cal.com).
 * The official numbers below are used when these are not set.
 */
/** Official Luminol contact details, confirmed by the academy. */
export const officialContacts = {
  /** WhatsApp Business account: every WhatsApp button opens this number. */
  whatsapp: '+213553140293',
  whatsappDisplay: '+213 553 14 02 93',
  /** Second WhatsApp line, still answered by the team. */
  whatsappSecond: '+213556914517',
  whatsappSecondDisplay: '+213 556 91 45 17',
  phone: '+213777077197',
  phoneDisplay: '+213 777 07 71 97',
  email: 'luminolacademy09@gmail.com',
} as const;

/** Luminol Academy, Villa No. 2, Ezzayat Street, Blida (from Google Maps). */
export const officialAddress = {
  latitude: 36.487462285152,
  longitude: 2.8340435028076,
  street: {
    en: 'Villa No. 2, Ezzayat Street',
    fr: 'Villa n° 2, rue Ezzayat',
    ar: 'شارع الزيات، فيلا رقم 2',
  },
  city: { en: '09000 Blida', fr: '09000 Blida', ar: 'البليدة 09000' },
  country: { en: 'Algeria', fr: 'Algérie', ar: 'الجزائر' },
  schemaStreet: 'شارع الزيات، فيلا رقم 2',
  directionsHref:
    'https://www.google.com/maps/dir/?api=1&destination=36.487462285152%2C2.8340435028076',
  mapHref:
    'https://www.google.com/maps/search/?api=1&query=36.487462285152%2C2.8340435028076',
} as const satisfies {
  latitude: number;
  longitude: number;
  street: Record<Locale, string>;
  city: Record<Locale, string>;
  country: Record<Locale, string>;
  schemaStreet: string;
  directionsHref: string;
  mapHref: string;
};

export const addressCopy: Record<
  Locale,
  {
    title: string;
    directions: string;
    open: string;
    visit: string;
    map: {
      mapTitle: string;
      originLabel: string;
      originPlaceholder: string;
      showRoute: string;
      useLocation: string;
      locating: string;
      routing: string;
      driving: string;
      noRoute: string;
      noOrigin: string;
      unavailable: string;
      chooseOrigin: string;
      mapUnavailable: string;
      locationUnavailable: string;
    };
  }
> = {
  en: {
    title: 'Visit the academy',
    directions: 'Get directions',
    open: 'Open in Google Maps',
    visit: 'Address',
    map: {
      mapTitle: 'Interactive map of Luminol Academy in Blida',
      originLabel: 'Plan your route',
      originPlaceholder: 'e.g. Algiers, Boufarik',
      showRoute: 'Show route',
      routing: 'Calculating your route…',
      driving: 'By car',
      noRoute: 'No driving route was found. Try a nearby street.',
      noOrigin: 'No match in Algeria. Try adding your city.',
      unavailable: 'The route service could not respond. Try again shortly.',
      chooseOrigin: 'Choose your starting point',
      mapUnavailable: 'The map could not load.',
      useLocation: 'Use my location',
      locating: 'Finding your location…',
      locationUnavailable:
        'Your location is not available. Type a starting point instead.',
    },
  },
  fr: {
    title: 'Venir à l’académie',
    directions: 'Itinéraire',
    open: 'Ouvrir dans Google Maps',
    visit: 'Adresse',
    map: {
      mapTitle: 'Carte interactive de Luminol Academy à Blida',
      originLabel: 'Préparer votre trajet',
      originPlaceholder: 'Ex. Alger, Boufarik',
      showRoute: 'Tracer le trajet',
      routing: 'Calcul de l’itinéraire…',
      driving: 'En voiture',
      noRoute: 'Aucun trajet en voiture trouvé. Essayez une rue proche.',
      noOrigin: 'Aucun résultat en Algérie. Ajoutez le nom de votre ville.',
      unavailable:
        'Le service d’itinéraire est indisponible. Réessayez dans un instant.',
      chooseOrigin: 'Choisissez votre point de départ',
      mapUnavailable: 'La carte n’a pas pu se charger.',
      useLocation: 'Utiliser ma position',
      locating: 'Recherche de votre position…',
      locationUnavailable:
        'Votre position n’est pas disponible. Saisissez un point de départ.',
    },
  },
  ar: {
    title: 'زر الأكاديمية',
    directions: 'احصل على الاتجاهات',
    open: 'افتح في خرائط Google',
    visit: 'العنوان',
    map: {
      mapTitle: 'خريطة تفاعلية لأكاديمية لومينول في البليدة',
      originLabel: 'خطّط لطريقك',
      originPlaceholder: 'مثل الجزائر أو بوفاريك',
      showRoute: 'اعرض المسار',
      routing: 'جارٍ حساب المسار…',
      driving: 'بالسيارة',
      noRoute: 'لم نجد مسارًا بالسيارة. جرّب شارعًا قريبًا.',
      noOrigin: 'لا توجد نتيجة في الجزائر. جرّب إضافة اسم المدينة.',
      unavailable: 'تعذّر الوصول إلى خدمة المسارات. حاول مرة أخرى بعد قليل.',
      chooseOrigin: 'اختر نقطة الانطلاق',
      mapUnavailable: 'تعذّر تحميل الخريطة.',
      useLocation: 'استخدم موقعي',
      locating: 'جارٍ تحديد موقعك…',
      locationUnavailable: 'تعذّر تحديد موقعك. اكتب نقطة انطلاق بدلًا من ذلك.',
    },
  },
};

export function getWhatsAppHref(message?: string): string | null {
  const digits = (
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || officialContacts.whatsapp
  ).replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${text}`;
}

export function getBookingHref(): string | null {
  const raw = process.env.NEXT_PUBLIC_BOOKING_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export const channelCopy: Record<
  Locale,
  {
    write: string;
    book: string;
    whatsapp: string;
    whatsappAria: string;
    whatsappMessage: string;
  }
> = {
  en: {
    write: 'Write to us',
    book: 'Book a time',
    whatsapp: 'WhatsApp',
    whatsappAria: 'Message Luminol on WhatsApp',
    whatsappMessage: 'Hello Luminol, I would like some information.',
  },
  fr: {
    write: 'Nous écrire',
    book: 'Réserver un créneau',
    whatsapp: 'WhatsApp',
    whatsappAria: 'Écrire à Luminol sur WhatsApp',
    whatsappMessage: 'Bonjour Luminol, je souhaite avoir des informations.',
  },
  ar: {
    write: 'اكتب إلينا',
    book: 'احجز موعدًا',
    whatsapp: 'واتساب',
    whatsappAria: 'راسل لومينول عبر واتساب',
    whatsappMessage: 'مرحبًا لومينول، أود الحصول على بعض المعلومات.',
  },
};

/** Official Luminol social profiles. */
export const socialLinks = [
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/luminol_academy_psy/',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    href: 'https://www.facebook.com/luminol.academy',
  },
] as const;

/** Opening hours from the academy CRM: 08:00–17:00 every day except Friday. */
export const openingHours = {
  schema: 'Sa,Su,Mo,Tu,We,Th 08:00-17:00',
  label: {
    en: 'Saturday – Thursday · 8:00 – 17:00',
    fr: 'Du samedi au jeudi · 8 h – 17 h',
    ar: 'من السبت إلى الخميس · 8:00 – 17:00',
  },
  title: {
    en: 'Opening hours',
    fr: 'Horaires',
    ar: 'أوقات العمل',
  },
  note: {
    en: 'Closed on Friday · Algeria time (GMT+1).',
    fr: 'Fermé le vendredi · heure d’Algérie (GMT+1).',
    ar: 'مغلق يوم الجمعة · بتوقيت الجزائر (GMT+1).',
  },
} as const satisfies {
  schema: string;
  label: Record<Locale, string>;
  title: Record<Locale, string>;
  note: Record<Locale, string>;
};

export const followCopy: Record<Locale, string> = {
  en: 'Follow Luminol',
  fr: 'Suivre Luminol',
  ar: 'تابع لومينول',
};

export const contactLabels: Record<
  Locale,
  {
    title: string;
    call: string;
    callHint: string;
    whatsapp: string;
    whatsappHint: string;
    whatsappSecondHint: string;
    email: string;
    emailHint: string;
  }
> = {
  en: {
    title: 'Talk to the team directly',
    call: 'Call reception',
    callHint: 'Phone',
    whatsapp: 'Message on WhatsApp',
    whatsappHint: 'WhatsApp Business',
    whatsappSecondHint: 'WhatsApp · second line',
    email: 'Write an email',
    emailHint: 'Email',
  },
  fr: {
    title: 'Parler directement à l’équipe',
    call: 'Appeler l’accueil',
    callHint: 'Téléphone',
    whatsapp: 'Écrire sur WhatsApp',
    whatsappHint: 'WhatsApp Business',
    whatsappSecondHint: 'WhatsApp · deuxième ligne',
    email: 'Envoyer un e-mail',
    emailHint: 'E-mail',
  },
  ar: {
    title: 'تحدّث مع الفريق مباشرة',
    call: 'اتصل بالاستقبال',
    callHint: 'الهاتف',
    whatsapp: 'راسلنا عبر واتساب',
    whatsappHint: 'واتساب للأعمال',
    whatsappSecondHint: 'واتساب · الخط الثاني',
    email: 'أرسل بريدًا إلكترونيًا',
    emailHint: 'البريد الإلكتروني',
  },
};
