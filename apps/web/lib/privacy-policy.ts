import type { Locale } from '@luminol/localization';

export type PrivacySection = {
  id: string;
  title: string;
  body: readonly string[];
};

export type PrivacyCopy = {
  title: string;
  description: string;
  eyebrow: string;
  heroTitle: string;
  heroBody: string;
  updatedLabel: string;
  updated: string;
  contentsLabel: string;
  contactCta: string;
  linkLabel: string;
  sections: readonly PrivacySection[];
};

/**
 * Describes only what this website actually does: the enquiry form fields,
 * the language cookie, cookie-free analytics and the providers the code uses.
 * Luminol should have it reviewed before relying on it legally.
 */
export const privacyPolicy: Record<Locale, PrivacyCopy> = {
  en: {
    title: 'Privacy policy',
    description:
      'How Luminol Academy collects, uses and protects the personal data you share through this website.',
    eyebrow: 'Privacy policy',
    heroTitle: 'Your trust deserves clear answers.',
    heroBody:
      'This page explains which personal data Luminol Academy receives through this website, why, and the choices you have.',
    updatedLabel: 'Last updated',
    updated: '30 December 2026',
    contentsLabel: 'On this page',
    contactCta: 'Contact Luminol about your data',
    linkLabel: 'Privacy policy',
    sections: [
      {
        id: 'contact-point',
        title: 'Contact about your data',
        body: [
          'Luminol Academy can be contacted at Villa No. 2, Ezzayat Street, 09000 Blida, Algeria, or by email at luminolacademy09@gmail.com. This is the academy’s contact point for privacy requests.',
        ],
      },
      {
        id: 'data',
        title: 'What we collect',
        body: [
          'When you send an enquiry we receive the details you enter: your name, your preferred contact method, a phone number or email address, the area you are interested in and, if you choose to add them, your city, delivery and timing preferences and a message.',
          'We also record your consent, the relevant public page path, the language of the site and eligible campaign labels in the link you followed (for example utm_source). We never ask for medical, financial or identity documents through this form.',
        ],
      },
      {
        id: 'purpose',
        title: 'Why we use it',
        body: [
          'Your enquiry details are used to understand your request, guide you toward the right school or programme and follow up with you using the method you chose. An enquiry is not a booking, a commitment or a payment.',
          'The legal basis is your consent, given with the checkbox in the form. Your details are not sold and are not used for advertising.',
        ],
      },
      {
        id: 'sharing',
        title: 'Who processes it',
        body: [
          'Your enquiry is stored in Luminol’s database on secure hosting. Confirmation emails are sent through an email delivery provider, and the team may receive an internal notification of a new enquiry through a messaging service.',
          'Depending on the configured service, authorised providers may process information for the requested function. Workshop registrations use a separate Tally form, with its own privacy terms. The site also uses limited technical data, including pseudonymous request-limiting identifiers, to protect its services against abuse.',
          'OpenStreetMap supplies the map tiles. A typed starting point is sent to Photon to find the place. FOSSGIS receives the selected coordinates and the academy’s coordinates to calculate the driving route. If you choose “Use my location”, your browser asks permission first. Luminol does not store your starting point.',
        ],
      },
      {
        id: 'cookies',
        title: 'Cookies and analytics',
        body: [
          'The site uses one functional cookie to remember your language (Arabic, French or English). It does not use advertising or tracking cookies.',
          'Where optional Vercel Web Analytics is enabled, it starts only after you allow it in the privacy choices. You can withdraw permission in the cookie policy.',
        ],
      },
      {
        id: 'assistant',
        title: 'Luminol Assistant',
        body: [
          'The website assistant is an automated information helper. The local guide processes your message and recent exchanges without sending them to an external AI model. If the external AI option is made available and you separately choose it, the site may send a predefined general learning topic and the selected language to Anthropic. Your original messages, conversation history and academy records are not sent to that model. Changing your choice clears this chat but cannot undo an earlier provider request.',
          'The assistant offers academy information and general educational guidance. It is not a therapist or a crisis service. Please do not share personal email addresses or phone numbers, sensitive medical, financial or identity information, or credentials with it.',
          'Under the provider’s published standard commercial API terms, inputs and outputs are normally deleted within 30 days, subject to service, contractual, safety and legal exceptions. Clearing the local chat cannot erase messages already sent and the provider does not offer ad hoc deletion of a single API conversation.',
        ],
      },
      {
        id: 'newsletter',
        title: 'Newsletter',
        body: [
          'If you subscribe to the newsletter we keep your email address, language and consent, to send you news about sessions, programmes and the academy.',
          'The subscription confirmation includes a withdrawal link when email delivery is configured. You can also ask the team to remove you using the unsubscribe link in the footer.',
        ],
      },
      {
        id: 'retention',
        title: 'How long we keep it',
        body: [
          'Retention must be limited to what is needed to respond to the enquiry, follow up, and manage any resulting relationship or applicable legal obligation. You may ask the academy to review the need to retain particular data, including data held in related systems. There is no single storage period for every category of data.',
        ],
      },
      {
        id: 'rights',
        title: 'Your rights',
        body: [
          'Under Algerian Law No. 18-07 on personal data protection, as amended by Law No. 25-11 of 24 July 2025, you can request access, correction and, where legally permitted, erasure or blocking. You can withdraw consent and object to direct marketing. Required corrections are handled free of charge within the statutory ten-day period.',
          'To do so, write to luminolacademy09@gmail.com or use the contact form. The team will verify identity proportionately before responding. Please do not send identity or medical documents through a public form. You may lodge a complaint with Algeria’s National Authority for Personal Data Protection (ANPDP).',
        ],
      },
      {
        id: 'children',
        title: 'Children’s information',
        body: [
          'Under Article 8 of Algerian Law No. 18-07, processing a child’s personal data generally requires the legal representative’s consent or, where applicable, judicial authorisation. An adult should use their own contact details for an initial enquiry.',
        ],
      },
      {
        id: 'safety',
        title: 'Not an emergency service',
        body: [
          'The enquiry form is not emergency care. If there is an immediate risk of harm or an urgent psychiatric or medical situation, contact local emergency services or qualified medical care.',
        ],
      },
    ],
  },
  fr: {
    title: 'Politique de confidentialité',
    description:
      'Comment Luminol Academy collecte, utilise et protège les données personnelles transmises via ce site.',
    eyebrow: 'Politique de confidentialité',
    heroTitle: 'Votre confiance mérite des réponses claires.',
    heroBody:
      'Cette page explique quelles données personnelles Luminol Academy reçoit via ce site, pourquoi, et quels sont vos choix.',
    updatedLabel: 'Dernière mise à jour',
    updated: '30 décembre 2026',
    contentsLabel: 'Sur cette page',
    contactCta: 'Contacter Luminol au sujet de vos données',
    linkLabel: 'Politique de confidentialité',
    sections: [
      {
        id: 'contact-point',
        title: 'Contact au sujet de vos données',
        body: [
          'Vous pouvez contacter Luminol Academy à la Villa n° 2, rue Ezzayat, 09000 Blida, Algérie, ou à luminolacademy09@gmail.com. Il s’agit du point de contact de l’académie pour les demandes de confidentialité.',
        ],
      },
      {
        id: 'data',
        title: 'Ce que nous collectons',
        body: [
          'Lorsque vous envoyez une demande, nous recevons les informations saisies : votre nom, votre moyen de contact préféré, un numéro de téléphone ou une adresse e-mail, le domaine qui vous intéresse et, si vous les ajoutez, votre ville, vos préférences de format et de calendrier et un message.',
          'Nous enregistrons aussi votre consentement, le chemin de la page publique concernée, la langue du site et les libellés de campagne admissibles du lien suivi (par exemple utm_source). Nous ne demandons jamais de documents médicaux, financiers ou d’identité via ce formulaire.',
        ],
      },
      {
        id: 'purpose',
        title: 'Pourquoi nous les utilisons',
        body: [
          'Les données de votre demande servent à la comprendre, à vous orienter vers la bonne école ou le bon programme et à vous recontacter par le moyen choisi. Une demande de renseignements ne constitue ni une réservation, ni un engagement, ni un paiement.',
          'La base légale est votre consentement, donné par la case à cocher du formulaire. Vos données ne sont ni vendues ni utilisées à des fins publicitaires.',
        ],
      },
      {
        id: 'sharing',
        title: 'Qui les traite',
        body: [
          'Votre demande est conservée dans la base de données de Luminol sur un hébergement sécurisé. Les e-mails de confirmation passent par un prestataire d’envoi, et l’équipe peut recevoir une notification interne via un service de messagerie.',
          'Selon le service configuré, des prestataires autorisés peuvent traiter les informations nécessaires à la fonction demandée. Les inscriptions aux ateliers utilisent un formulaire Tally distinct, soumis à ses propres conditions. Le site utilise aussi des données techniques limitées, dont des identifiants pseudonymisés de limitation des requêtes, pour protéger ses services contre les abus.',
          'OpenStreetMap fournit les fonds de carte. Le point de départ saisi est transmis à Photon pour trouver le lieu. FOSSGIS reçoit les coordonnées choisies et celles de l’académie pour calculer le trajet en voiture. Si vous choisissez « Utiliser ma position », votre navigateur vous demande l’autorisation. Luminol ne conserve pas votre point de départ.',
        ],
      },
      {
        id: 'cookies',
        title: 'Cookies et mesure d’audience',
        body: [
          'Le site utilise un seul cookie fonctionnel pour mémoriser votre langue (arabe, français ou anglais). Il n’utilise aucun cookie publicitaire ou de suivi.',
          'Lorsque Vercel Web Analytics est activé, il démarre uniquement avec votre accord. Vous pouvez retirer cet accord dans la politique de cookies.',
        ],
      },
      {
        id: 'assistant',
        title: 'Assistant Luminol',
        body: [
          'L’assistant du site est une aide automatique à l’information. Le guide local traite votre message et les échanges récents sans les envoyer à un modèle externe. Si l’option IA externe est disponible et que vous la choisissez séparément, le site peut transmettre un sujet d’apprentissage général prédéfini et la langue choisie à Anthropic. Vos messages originaux, l’historique de la conversation et les dossiers de l’académie ne sont pas envoyés à ce modèle. Changer votre choix efface ce dialogue sans annuler une demande antérieure au fournisseur.',
          'L’assistant fournit des informations sur l’académie et une aide générale à l’apprentissage. Il n’est ni un thérapeute ni un service d’urgence. Ne lui communiquez pas vos coordonnées personnelles (e-mail, téléphone), d’informations médicales, financières ou d’identité sensibles, ni de mots de passe.',
          'Selon les conditions commerciales standard publiées par le fournisseur pour son API, les entrées et sorties sont normalement supprimées sous 30 jours, sous réserve d’exceptions liées au service, aux contrats, à la sécurité et à la loi. Effacer le dialogue local ne peut pas effacer les messages déjà transmis ; le fournisseur ne propose pas la suppression à la demande d’une conversation API individuelle.',
        ],
      },
      {
        id: 'newsletter',
        title: 'Newsletter',
        body: [
          'Si vous vous abonnez à la newsletter, nous conservons votre adresse e-mail, votre langue et votre consentement, pour vous envoyer des nouvelles sur les séances, les programmes et l’académie.',
          'La confirmation contient un lien de désinscription lorsque l’envoi d’e-mails est configuré. Le pied de page contient aussi un lien de désinscription.',
        ],
      },
      {
        id: 'retention',
        title: 'Durée de conservation',
        body: [
          'La conservation doit être limitée au temps nécessaire à la réponse, au suivi et à la gestion de la relation qui peut en découler ou d’une obligation légale applicable. Vous pouvez demander à l’académie d’examiner la nécessité de conserver certaines données, y compris dans les systèmes associés. Il n’existe pas une durée unique pour toutes les catégories de données.',
        ],
      },
      {
        id: 'rights',
        title: 'Vos droits',
        body: [
          'Conformément à la loi algérienne n° 18-07 relative à la protection des données à caractère personnel, modifiée par la loi n° 25-11 du 24 juillet 2025, vous pouvez demander l’accès, la rectification et, lorsque la loi le permet, l’effacement ou le verrouillage. Vous pouvez retirer votre consentement et vous opposer à la prospection. Les rectifications requises sont traitées gratuitement dans le délai légal de dix jours.',
          'Pour cela, écrivez à luminolacademy09@gmail.com ou utilisez le formulaire de contact. L’équipe vérifiera votre identité de façon proportionnée avant de répondre. N’envoyez pas de documents d’identité ou médicaux via un formulaire public. Vous pouvez déposer une réclamation auprès de l’Autorité nationale de protection des données à caractère personnel (ANPDP).',
        ],
      },
      {
        id: 'children',
        title: 'Données des enfants',
        body: [
          'L’article 8 de la loi algérienne n° 18-07 prévoit le consentement du représentant légal ou, le cas échéant, l’autorisation du juge compétent. L’adulte utilise ses propres coordonnées pour une première demande.',
        ],
      },
      {
        id: 'safety',
        title: 'Pas un service d’urgence',
        body: [
          'Le formulaire n’est pas un service d’urgence. En cas de risque immédiat ou de situation psychiatrique ou médicale urgente, contactez les services d’urgence locaux ou un professionnel de santé qualifié.',
        ],
      },
    ],
  },
  ar: {
    title: 'سياسة الخصوصية',
    description:
      'كيف تجمع أكاديمية لومينول البيانات الشخصية التي تشاركها عبر هذا الموقع وتستخدمها وتحميها.',
    eyebrow: 'سياسة الخصوصية',
    heroTitle: 'ثقتك تستحق إجابات واضحة.',
    heroBody:
      'توضّح هذه الصفحة البيانات الشخصية التي تتلقاها أكاديمية لومينول عبر هذا الموقع، وسبب ذلك، والخيارات المتاحة لك.',
    updatedLabel: 'آخر تحديث',
    updated: '30 ديسمبر 2026',
    contentsLabel: 'في هذه الصفحة',
    contactCta: 'تواصل مع لومينول بشأن بياناتك',
    linkLabel: 'سياسة الخصوصية',
    sections: [
      {
        id: 'contact-point',
        title: 'التواصل بشأن معطياتك',
        body: [
          'يمكن التواصل مع أكاديمية لومينول في شارع الزيات، فيلا رقم 2، البليدة 09000، الجزائر، أو عبر البريد الإلكتروني luminolacademy09@gmail.com. هذه جهة الاتصال بالأكاديمية للطلبات المتعلقة بالخصوصية.',
        ],
      },
      {
        id: 'data',
        title: 'ما الذي نجمعه',
        body: [
          'عند إرسال طلب نتلقى البيانات التي تُدخلها: اسمك، ووسيلة التواصل المفضلة، ورقم الهاتف أو البريد الإلكتروني، والمجال الذي يهمك، وإن أردت إضافتها: مدينتك وتفضيلات الصيغة والتوقيت ورسالة.',
          'كما نسجّل موافقتك، ومسار الصفحة العامة ذات الصلة، ولغة الموقع، ووسوم الحملة المقبولة في الرابط الذي اتبعته (مثل utm_source). ولا نطلب أبدًا وثائق طبية أو مالية أو تعريفية عبر هذه الاستمارة.',
        ],
      },
      {
        id: 'purpose',
        title: 'لماذا نستخدمها',
        body: [
          'تُستخدم بيانات طلبك لفهمه وتوجيهك نحو المدرسة أو البرنامج المناسب والتواصل معك بالوسيلة التي اخترتها. لا يشكّل طلب الاستعلام حجزًا أو التزامًا أو دفعًا.',
          'الأساس القانوني هو موافقتك المعطاة عبر خانة الاختيار في الاستمارة. لا تُباع بياناتك ولا تُستخدم لأغراض إعلانية.',
        ],
      },
      {
        id: 'sharing',
        title: 'من يعالجها',
        body: [
          'يُحفظ طلبك في قاعدة بيانات لومينول على استضافة آمنة. تُرسل رسائل التأكيد عبر مزوّد لإرسال البريد الإلكتروني، وقد يتلقى الفريق إشعارًا داخليًا بطلب جديد عبر خدمة مراسلة.',
          'بحسب الخدمة المهيأة، قد يعالج مزودون معتمدون المعلومات اللازمة للوظيفة المطلوبة. يتم التسجيل في الورشات عبر استمارة Tally منفصلة تخضع لشروط الخصوصية الخاصة بها. يستخدم الموقع أيضًا معطيات تقنية محدودة، منها معرفات مستعارة لتقييد عدد الطلبات، لحماية خدماته من إساءة الاستخدام.',
          'توفّر OpenStreetMap بيانات عرض الخريطة. يُرسل مكان الانطلاق المكتوب إلى Photon للبحث عنه. تتلقى FOSSGIS إحداثيات الانطلاق والأكاديمية لحساب المسار بالسيارة. عند اختيار «استخدم موقعي»، يطلب المتصفح إذنك أولًا. لا تحتفظ لومينول بنقطة الانطلاق.',
        ],
      },
      {
        id: 'cookies',
        title: 'ملفات تعريف الارتباط والإحصاءات',
        body: [
          'يستخدم الموقع ملف تعريف ارتباط وظيفيًا واحدًا لتذكّر لغتك (العربية أو الفرنسية أو الإنجليزية)، ولا يستخدم ملفات إعلانية أو تتبعية.',
          'عند تفعيل خدمة إحصاءات Vercel، لا تبدأ إلا بعد موافقتك. يمكنك سحب موافقتك في سياسة ملفات تعريف الارتباط.',
        ],
      },
      {
        id: 'assistant',
        title: 'مساعد لومينول',
        body: [
          'مساعد الموقع أداة آلية للمعلومات. يعالج الدليل المحلي رسالتك والمحادثات الأخيرة دون إرسالها إلى نموذج ذكاء اصطناعي خارجي. إذا كان خيار الذكاء الاصطناعي الخارجي متاحًا واخترته بشكل منفصل، فقد يرسل الموقع موضوعًا تعليميًا عامًا محددًا مسبقًا واللغة المختارة إلى Anthropic. لا تُرسل رسائلك الأصلية أو سجل المحادثة أو سجلات الأكاديمية إلى هذا النموذج. يؤدي تغيير الاختيار إلى مسح هذه المحادثة دون إلغاء طلب سابق أُرسل إلى المزود.',
          'يقدّم المساعد معلومات عن الأكاديمية وإرشادات تعليمية عامة. المساعد ليس معالجًا ولا خدمة طوارئ، يُرجى عدم مشاركة بريدك الإلكتروني أو رقم هاتفك الشخصي أو معلومات طبية أو مالية أو تعريفية حساسة أو كلمات المرور معه.',
          'وفق الشروط التجارية القياسية المنشورة لمزوّد واجهة برمجة التطبيقات، تُحذف المدخلات والمخرجات عادة خلال 30 يومًا، مع استثناءات تتعلق بالخدمة والعقود والسلامة والقانون. مسح المحادثة المحلية لا يمحو الرسائل المرسلة سابقًا، ولا يوفّر المزوّد حذف محادثة منفردة عبر الواجهة عند الطلب.',
        ],
      },
      {
        id: 'newsletter',
        title: 'النشرة البريدية',
        body: [
          'إذا اشتركت في النشرة البريدية نحتفظ ببريدك الإلكتروني ولغة الموقع الرئيسي مع موافقتك، لنرسل إليك أخبار اللقاءات والبرامج والأكاديمية.',
          'يتضمن تأكيد الاشتراك رابطًا للإلغاء عند تفعيل إرسال البريد الإلكتروني. يمكنك أيضًا استخدام رابط إلغاء الاشتراك في تذييل الموقع.',
        ],
      },
      {
        id: 'retention',
        title: 'مدة الاحتفاظ',
        body: [
          'يجب أن تقتصر مدة الاحتفاظ على ما يلزم للرد والمتابعة وإدارة العلاقة التي قد تنشأ أو الوفاء بالتزام قانوني مطبق. يمكن طلب مراجعة ضرورة الاحتفاظ بمعطيات محددة، بما في ذلك المعطيات الموجودة في الأنظمة المرتبطة. لا توجد مدة واحدة لجميع فئات المعطيات.',
        ],
      },
      {
        id: 'rights',
        title: 'حقوقك',
        body: [
          'وفقًا للقانون الجزائري رقم 18-07 المتعلق بحماية المعطيات ذات الطابع الشخصي، المعدل بالقانون رقم 25-11 المؤرخ في 24 يوليو 2025، يحق لكم طلب الولوج إلى معطياتكم وتصحيحها، وعند توفر الشروط القانونية محوها أو قفلها. ويمكن سحب الموافقة والاعتراض على التسويق المباشر. تتم التصحيحات اللازمة دون مقابل خلال الأجل القانوني البالغ عشرة أيام.',
          'لذلك راسلنا على luminolacademy09@gmail.com أو استخدم استمارة التواصل. يتحقق الفريق من الهوية بطريقة متناسبة قبل الرد. يُرجى عدم إرسال وثائق الهوية أو الملفات الطبية عبر استمارة عامة. ويمكن تقديم شكوى إلى السلطة الوطنية لحماية المعطيات ذات الطابع الشخصي.',
        ],
      },
      {
        id: 'children',
        title: 'بيانات الأطفال',
        body: [
          'وفقًا للمادة 8 من القانون الجزائري رقم 18-07، تتطلب معالجة بيانات الطفل موافقة ممثله القانوني أو إذن القاضي المختص عند الاقتضاء. استخدم بيانات اتصال البالغ عند إرسال الطلب الأول.',
        ],
      },
      {
        id: 'safety',
        title: 'ليست خدمة طوارئ',
        body: [
          'استمارة الطلب ليست خدمة طوارئ. إذا كان هناك خطر مباشر أو حالة نفسية أو طبية عاجلة، فاتصل بخدمات الطوارئ المحلية أو بجهة طبية مؤهلة.',
        ],
      },
    ],
  },
};
