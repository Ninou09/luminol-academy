import type { Locale } from '@luminol/localization';

export const legalDocuments = ['terms', 'refunds', 'cookies'] as const;
type Document = (typeof legalDocuments)[number];
type LegalCopy = {
  documents: Record<Document, { title: string; paragraphs: string[] }>;
  dataRequest: string;
  deletionSubject: string;
  unsubscribe: string;
  unsubscribeSubject: string;
};

export const publicLegal: Record<Locale, LegalCopy> = {
  en: {
    documents: {
      terms: {
        title: 'Terms of service',
        paragraphs: [
          'Requests sent through this site are enquiries only, without commitment or payment. Before any commitment, the academy provides availability, format, eligibility, the applicable total price including mandatory charges, and cancellation or refund terms; you may accept or decline.',
          'A parent or legal guardian should submit enquiries for children. Use the adult’s contact details and leave out the child’s full name, date of birth and medical records in the public form.',
          'Public psychology resources are educational. They do not provide diagnosis, treatment or emergency care. Certificates, where offered, are described in the programme details.',
        ],
      },
      refunds: {
        title: 'Bookings, cancellations and refunds',
        paragraphs: [
          'Before making a payment, ask for written confirmation of the service, the total price, and the cancellation, rescheduling and refund terms for that booking.',
          'To request a cancellation or refund, contact the academy using the details below and include your booking reference if you have one. The team will review the written booking conditions and any applicable consumer rights. Please leave out bank details from your first message.',
        ],
      },
      cookies: {
        title: 'Cookie policy',
        paragraphs: [
          'The language cookie lets the website remember your selected language. Display settings, favourites and your analytics choice can be saved on this browser.',
          'Where optional Vercel Web Analytics is enabled, it starts only after you allow it. You can change your choice below at any time. The sign-in service is separate and uses session storage and cookies to operate the account.',
          'Some services, such as a workshop registration or a messaging link, open an external site. That service manages its own cookies and choices.',
        ],
      },
    },
    dataRequest: 'Request access, correction or deletion',
    deletionSubject: 'Personal data request — Luminol Academy',
    unsubscribe: 'Unsubscribe by email',
    unsubscribeSubject: 'Unsubscribe from the Luminol newsletter',
  },
  fr: {
    documents: {
      terms: {
        title: 'Conditions d’utilisation',
        paragraphs: [
          'Les demandes envoyées sur ce site sont des demandes de renseignements, sans engagement ni paiement. Avant tout engagement, l’académie communique la disponibilité, les modalités, les conditions d’admission, le tarif total applicable, frais obligatoires compris, ainsi que les conditions d’annulation ou de remboursement ; vous restez libre d’accepter ou de refuser.',
          'Pour un enfant, le parent ou représentant légal doit adresser la demande. Utilisez les coordonnées de l’adulte et omettez le nom complet, la date de naissance et le dossier médical de l’enfant dans le formulaire public.',
          'Les ressources de psychologie ont un but pédagogique. Elles ne constituent ni un diagnostic, ni un traitement, ni un service d’urgence. Les certificats éventuels sont décrits dans les fiches des formations.',
        ],
      },
      refunds: {
        title: 'Réservations, annulations et remboursements',
        paragraphs: [
          'Avant de payer, demandez une confirmation écrite de la prestation, du prix total et des conditions applicables pour annuler, reporter ou obtenir un remboursement.',
          'Pour demander une annulation ou un remboursement, contactez l’académie en indiquant votre référence si vous en avez une. L’équipe examinera les conditions écrites et vos éventuels droits de consommateur. Évitez les coordonnées bancaires dans votre premier message.',
        ],
      },
      cookies: {
        title: 'Politique de cookies',
        paragraphs: [
          'Un cookie permet de mémoriser votre langue. Les réglages d’affichage, les favoris et votre choix relatif aux statistiques peuvent être enregistrés dans ce navigateur.',
          'Lorsque Vercel Web Analytics est activé, il démarre uniquement avec votre accord. Vous pouvez modifier votre choix ci-dessous. Le service de connexion utilise ses propres cookies et données de session pour le compte.',
          'Certains liens, tels que les inscriptions aux ateliers ou la messagerie, ouvrent un site externe qui gère ses propres cookies.',
        ],
      },
    },
    dataRequest: 'Demander l’accès, la rectification ou la suppression',
    deletionSubject:
      'Demande relative aux données personnelles — Luminol Academy',
    unsubscribe: 'Se désinscrire par e-mail',
    unsubscribeSubject: 'Désinscription des actualités de Luminol',
  },
  ar: {
    documents: {
      terms: {
        title: 'شروط الاستخدام',
        paragraphs: [
          'الطلبات المرسلة عبر هذا الموقع هي طلبات استعلام فقط، دون التزام أو دفع. قبل أي التزام، تُبلّغ الأكاديمية المعني بالتوفر والصيغة وشروط القبول والسعر الإجمالي المطبق، بما فيه الرسوم الإلزامية، وشروط الإلغاء أو الاسترداد، وله حرية القبول أو الرفض.',
          'يتولى الوالد أو الولي القانوني إرسال الطلب الخاص بالطفل. استخدم بيانات اتصال البالغ ولا تذكر اسم الطفل الكامل أو تاريخ ميلاده أو ملفه الطبي في النموذج العام.',
          'موارد علم النفس تعليمية ولا تقدم تشخيصًا أو علاجًا أو خدمة طوارئ. يُوضّح نوع الشهادة في تفاصيل البرنامج عند توفرها.',
        ],
      },
      refunds: {
        title: 'الحجز والإلغاء والاسترداد',
        paragraphs: [
          'قبل الدفع، اطلب تأكيدًا مكتوبًا للخدمة والسعر الإجمالي وشروط الإلغاء والتأجيل والاسترداد الخاصة بالحجز.',
          'لطلب الإلغاء أو الاسترداد، تواصل مع الأكاديمية واذكر مرجع الحجز إن وُجد. يراجع الفريق الشروط المكتوبة وحقوق المستهلك المطبقة. لا ترسل بيانات بنكية في أول رسالة.',
        ],
      },
      cookies: {
        title: 'سياسة ملفات تعريف الارتباط',
        paragraphs: [
          'يحتفظ ملف تعريف الارتباط باللغة المختارة. يمكن حفظ إعدادات العرض والمفضلة وخيار الإحصاءات في هذا المتصفح.',
          'عند تفعيل خدمة إحصاءات Vercel الاختيارية، تبدأ بعد موافقتك فقط. يمكنك تغيير اختيارك أدناه. تستخدم خدمة تسجيل الدخول ملفات وبيانات جلسة خاصة بها لتشغيل الحساب.',
          'تفتح بعض الروابط، مثل التسجيل في ورشة أو المراسلة، موقعًا خارجيًا يدير ملفاته وخياراته.',
        ],
      },
    },
    dataRequest: 'طلب الوصول إلى البيانات أو تصحيحها أو حذفها',
    deletionSubject: 'طلب بخصوص البيانات الشخصية — أكاديمية لومينول',
    unsubscribe: 'إلغاء الاشتراك عبر البريد الإلكتروني',
    unsubscribeSubject: 'إلغاء الاشتراك في أخبار لومينول',
  },
};

export function dataMailto(email: string, subject: string) {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}
