import type { Locale } from '@luminol/localization';
import { normaliseQuestion } from './assistant-text';
import {
  matchingReviewedProgrammes,
  isPublishedSyllabusQuestion,
  isPublishedPlanningQuestion,
  resolveAssistantSkill,
} from './assistant-skills';

import {
  officialAddress,
  officialContacts,
  openingHours,
} from './contact-channels';
import { clinicalPathways } from './psychology-library';
import { reviewedProgrammePath } from './reviewed-programme-outlines';
import { getUpcomingEvents } from './events';
import {
  founderCopy,
  founderPath,
  founderTeachingLanguageCopy,
} from './founder';
import { getUpcomingWorkshops } from './workshop-plan';
import {
  isProgrammeWaitlist,
  localizeProgrammePublicCopy,
} from './programme-presentation';
import type { PublicCmsProgramme } from './sanity';

/**
 * Built-in answers for the public assistant, drawn only from facts published
 * on the website. Used when no AI provider is configured, or when it fails,
 * so the assistant still helps instead of repeating an error message.
 */

type Intent =
  | 'schools'
  | 'greeting'
  | 'hours'
  | 'address'
  | 'contact'
  | 'social'
  | 'psychology'
  | 'fees'
  | 'courses'
  | 'consultations'
  | 'languages'
  | 'training'
  | 'register'
  | 'online'
  | 'certificate'
  | 'events'
  | 'founder'
  | 'thanks';

export { normaliseQuestion } from './assistant-text';

/**
 * Small, reviewed non-clinical educational glossary. These are general
 * learning concepts, not academy claims. Foundations: Dunlosky et al. (2013),
 * https://doi.org/10.1177/1529100612453266 (distributed practice and testing);
 * Karpicke & Roediger (2008), https://doi.org/10.1126/science.1152408
 * (retrieval practice); Facione (1990), Delphi report on critical thinking.
 */
const learningConcepts = [
  {
    aliases: [
      'spaced repetition',
      'distributed practice',
      'spacing effect',
      'répétition espacée',
      'révision espacée',
      'pratique distribuée',
      'التكرار المتباعد',
      'المراجعة المتباعدة',
      'التعلم الموزع',
    ],
    explanation: {
      en: 'General learning guidance: spaced repetition means reviewing material in sessions separated by time instead of cramming everything into one session. For example, recall a new word today, tomorrow and several days later. Review difficult items sooner and easier ones less often.',
      fr: 'Aide générale à l’apprentissage : la répétition espacée consiste à répartir les révisions dans le temps plutôt que de tout réviser en une seule fois. Par exemple, retrouvez un mot nouveau aujourd’hui, demain puis quelques jours plus tard. Révisez les éléments difficiles plus tôt et les plus faciles moins souvent.',
      ar: 'إرشاد تعليمي عام: التكرار المتباعد هو توزيع المراجعة على جلسات يفصل بينها وقت بدلًا من مراجعة كل شيء دفعة واحدة. مثلًا، استرجع كلمة جديدة اليوم وغدًا ثم بعد بضعة أيام. راجع العناصر الصعبة في وقت أقرب والعناصر السهلة على فترات أطول.',
    },
  },
  {
    aliases: [
      'active recall',
      'retrieval practice',
      'practice testing',
      'rappel actif',
      'récupération active',
      'pratique de récupération',
      'الاسترجاع النشط',
      'الاستدعاء النشط',
      'التذكر النشط',
    ],
    explanation: {
      en: 'General learning guidance: active recall means trying to retrieve information from memory before looking at your notes. Turn a heading into a question, answer it without notes, then check and correct your answer. Repeat later to practise retrieving the idea.',
      fr: 'Aide générale à l’apprentissage : le rappel actif consiste à retrouver une information de mémoire avant de consulter ses notes. Transformez un titre en question, répondez sans vos notes, puis vérifiez et corrigez votre réponse. Répétez l’exercice plus tard.',
      ar: 'إرشاد تعليمي عام: الاسترجاع النشط يعني محاولة استحضار المعلومات من الذاكرة قبل النظر إلى الملاحظات. حوّل عنوانًا إلى سؤال، وأجب عنه دون ملاحظات، ثم تحقّق من الإجابة وصحّحها. كرّر التمرين لاحقًا.',
    },
  },
  {
    aliases: [
      'critical thinking',
      'pensée critique',
      'esprit critique',
      'التفكير النقدي',
      'التفكير الناقد',
    ],
    explanation: {
      en: 'General learning guidance: critical thinking means examining a claim before accepting it. Ask what evidence supports it, whether the source is reliable, what alternative explanations exist and whether the conclusion follows. For example, compare two news reports with their original data before forming an opinion.',
      fr: 'Aide générale à l’apprentissage : l’esprit critique consiste à examiner une affirmation avant de l’accepter. Demandez quelles preuves la soutiennent, si la source est fiable, quelles autres explications sont possibles et si la conclusion est justifiée. Par exemple, comparez deux articles avec leurs données d’origine avant de vous faire une opinion.',
      ar: 'إرشاد تعليمي عام: التفكير النقدي يعني فحص الادعاء قبل قبوله. اسأل عن الأدلة المؤيدة له وموثوقية المصدر والتفسيرات البديلة، وهل تتبع النتيجة من الأدلة. مثلًا، قارن تقريرين إخباريين ببياناتهما الأصلية قبل أن تكوّن رأيك.',
    },
  },
] as const satisfies readonly {
  aliases: readonly string[];
  explanation: Record<Locale, string>;
}[];

function findLearningConcepts(text: string) {
  return learningConcepts.filter(({ aliases }) =>
    aliases.some((alias) =>
      ` ${text} `.includes(` ${normaliseQuestion(alias)} `),
    ),
  );
}

/**
 * Conservative distinction for deterministic fallback and navigation only.
 * Claude receives the visitor's original question and handles ambiguous or
 * mixed intent itself. A bare school/language/psychology word is not enough
 * to infer that a general learning question asks about the academy.
 */
export function isGeneralAcademicQuestion(question: string): boolean {
  const text = normaliseQuestion(question);
  const academyAnchor =
    /\b(luminol|academy|academie|your|vos?|votre|our|notre|blida|kheddaoui|fettouma|register|enrol|enroll|inscri\w*|founder|fondatrice|opening hours|horaires|address|adresse|fees|tarifs)\b|لومينول|الاكاديميه|عندكم|لديكم|مدرستكم|دوراتكم|التسجيل|كيف احجز|البليده|خداوي|فطومه|المؤسسه|اوقات العمل|ساعات العمل|عنوانكم|عنوان الاكاديميه|طرق التواصل|رقم الهاتف/u;
  if (
    academyAnchor.test(text) ||
    /\b(our facebook|our instagram|official (instagram|facebook)|social media links|social profiles|instagram de luminol|facebook de luminol|vos reseaux sociaux)\b|حساباتكم|صفحتكم|حسابكم/u.test(
      text,
    ) ||
    /\b(?:courses?|programmes?|programs?|formations?|cours) (?:are )?(?:available|offered|disponibles?)\b|\b(?:prices?|tarifs?|fees) (?:for|des|de)|(?:what are the prices|quels sont les tarifs)\b|مواعيد الدورات|اسعار الدورات|البرامج المتاحه/u.test(
      text,
    )
  ) {
    return false;
  }
  const concepts = findLearningConcepts(text);
  if (
    concepts.some(({ aliases }) =>
      aliases.some((alias) => normaliseQuestion(alias) === text),
    ) ||
    (concepts.length > 0 &&
      /\b(how (can i|to|do i) (use|practice)|definition|meaning of|comment (utiliser|pratiquer)|definition)\b|كيف (استخدم|اطبق|امارس)|تعريف/u.test(
        text,
      ))
  ) {
    return true;
  }
  return /\b(what (is|are|does)|who (is|founded)|when was .* founded|how (does|do (i|we|you) (learn|study|remember|write|solve)|to (learn|study|remember|write|solve))|why (is|does|do)|explain|define|compare|difference between|give (an|me an) example|example of|solve|calculate|memorize|memorise|revision technique|study skills|study methods|effective study|study more effectively|qu est ce|c est quoi|explique\w*|defini\w*|comment (apprendre|etudier|memoriser|resoudre|rediger|reviser)|difference entre|qui est|calcule\w*|technique de revision)\b|ما (هو|هي|معني|الفرق|سبب)|ماذا يعني|اشرح|عرف|احسب|حل معادله|كيف (اتعلم|ادرس|احفظ|اذاكر|احل|اكتب)|من هو|من هي|بغيت نتعلم/u.test(
    text,
  );
}

const generalUnavailable: Record<Locale, string> = {
  en: 'General learning guidance: the AI learning service is currently unavailable, so I cannot reliably answer this question in detail. Try again later. I can still answer questions using the academy’s published information.',
  fr: 'Aide générale à l’apprentissage : le service IA est momentanément indisponible ; je ne peux donc pas répondre précisément à cette question. Réessayez plus tard. Je peux toujours répondre à partir des informations publiées par l’académie.',
  ar: 'إرشاد تعليمي عام: خدمة الذكاء الاصطناعي التعليمية غير متاحة حاليًا، لذلك لا أستطيع الإجابة بدقة عن هذا السؤال. حاول لاحقًا. لا يزال بإمكاني الإجابة عن أسئلة الأكاديمية من معلوماتها المنشورة.',
};

function generalOfflineAnswer(question: string, locale: Locale): string {
  const text = normaliseQuestion(question);
  const concepts = findLearningConcepts(text);
  if (concepts.length)
    return concepts.map(({ explanation }) => explanation[locale]).join('\n\n');
  if (
    /\b(study|memorize|memorise|memoriser|etudier|reviser|revision|revision technique)\b|ادرس|احفظ|اذاكر/u.test(
      text,
    ) &&
    /\b(how|effective|effectively|method|technique|tips|comment)\b|كيف|طريقه|نصائح/u.test(
      text,
    )
  ) {
    return {
      en: 'General learning guidance: choose one topic, close your notes and recall the main ideas from memory. Check your answers, correct mistakes, then revisit the topic tomorrow and again a few days later. Try one practice question or explain the idea in your own words.',
      fr: 'Aide générale à l’apprentissage : choisissez un sujet, fermez vos notes et retrouvez les idées principales de mémoire. Vérifiez vos réponses, corrigez les erreurs, puis révisez le sujet demain et quelques jours plus tard. Essayez un exercice ou expliquez l’idée avec vos propres mots.',
      ar: 'إرشاد تعليمي عام: اختر موضوعًا، ثم أغلق ملاحظاتك واسترجع الأفكار الأساسية من الذاكرة. تحقّق من إجاباتك وصحّح الأخطاء، ثم راجع الموضوع غدًا وبعد بضعة أيام. جرّب تمرينًا أو اشرح الفكرة بكلماتك.',
    }[locale];
  }
  return generalUnavailable[locale];
}

/** Keywords per intent in English, French, Arabic and Algerian Darja. */
const keywords: Record<Intent, readonly string[]> = {
  schools: ['school', 'ecole', 'مدرسه', 'مدارس'],
  social: [
    'instagram',
    'facebook',
    'social media',
    'social network',
    'reseaux sociaux',
    'reseau social',
    'انستغرام',
    'انستقرام',
    'فيسبوك',
    'مواقع التواصل',
    'شبكات التواصل',
  ],
  psychology: [
    'psychology school',
    'school of psychology',
    'ecole de psychologie',
    'مدرسه علم النفس',
    'علم النفس',
    'psychology course',
    'psychology training',
    'formation en psychologie',
    'دوره في علم النفس',
  ],
  greeting: [
    'hello',
    '=hi',
    'bonjour',
    'salut',
    'salam',
    'السلام',
    'سلام',
    'مرحبا',
    'اهلا',
    'saha',
    'صباح',
  ],
  hours: [
    'hour',
    'open',
    'opening',
    'time',
    'when',
    'heure',
    'horaire',
    'ouvert',
    'ferme',
    'quand',
    'ساعات',
    'اوقات',
    'الدوام',
    'دوام',
    'تفتحون',
    'تفتحو',
    'مفتوحين',
    'ساعه',
    'وقت',
    'مفتوح',
    'متي',
    'وقتاش',
    'waqtach',
    'wa9tach',
    'تفتحو',
    'تغلقو',
    'الجمعه',
    'friday',
    'vendredi',
  ],
  address: [
    'address',
    'where',
    'location',
    'map',
    'directions',
    'blida',
    'adresse',
    'ou se trouve',
    'situe',
    'itineraire',
    'trouver',
    'عنوان',
    'العنوان',
    '=اين',
    // Match the Darja question word, never the end of تكوين (training).
    '=وين',
    '=وينكم',
    '=فين',
    '=فينكم',
    'خريطه',
    'موقع',
    'البليده',
    'win',
    'fin rakom',
  ],
  contact: [
    'contact',
    'phone',
    'call',
    'whatsapp',
    'email',
    'number',
    'telephone',
    'appeler',
    'numero',
    'joindre',
    'mail',
    'تواصل',
    'هاتف',
    'رقم',
    'واتساب',
    'اتصل',
    'نعيط',
    'بريد',
    'ايميل',
  ],
  fees: [
    'price',
    'cost',
    'fee',
    'how much',
    'pay',
    'prix',
    'tarif',
    'cout',
    'combien',
    'payer',
    'سعر',
    'اسعار',
    'ثمن',
    'تكلفه',
    'كم',
    'شحال',
    'chhal',
    'ch7al',
    'سومه',
    'الدفع',
    'mjani',
    'gratuit',
    'free',
    'مجاني',
  ],
  courses: [
    'course',
    'program',
    'training course',
    'formation',
    'cours',
    'dawra',
    'دوره',
    'دورات',
    'برنامج',
    'برامج',
    'تكوين',
    'cbt',
    'eft',
    '=act',
    'schema',
    'تعلم',
    'ساعه تكوين',
    'hours long',
    'duree',
    'combien d heures',
    'مده',
    'تدوم',
    'يدوم',
    'how long',
    'duration',
    'combien de temps',
  ],
  consultations: [
    'consult',
    'therapy',
    'therapist',
    'psycholog',
    'session',
    'appointment',
    'rendez',
    'seance',
    'استشاره',
    'استشارات',
    'جلسه',
    'موعد',
    'نفساني',
    'نفسي',
    'اخصائي',
    'علاج',
    'couple',
    'زوجي',
    'famille',
    'family',
    'اسري',
    'فردي',
    'individ',
  ],
  languages: [
    'language',
    'english',
    'french',
    'langue',
    'anglais',
    'francais',
    'لغات',
    'لغه',
    'انجليزي',
    'انجليزيه',
    'فرنسي',
    'فرنسيه',
    'speaking',
    'conversation',
    'محادثه',
    'niveau',
    'level',
    'مستوي',
  ],
  training: [
    'professional',
    'leadership',
    'career',
    'manager',
    'team',
    'entreprise',
    'professionnel',
    'carriere',
    'مهني',
    'التطوير المهني',
    'قياده',
    'مؤسسات',
    'شركات',
  ],
  register: [
    'register',
    'enrol',
    'enroll',
    'sign up',
    'join',
    '=book',
    'reserve',
    'inscri',
    'reserver',
    'sinscrire',
    'تسجيل',
    'سجل',
    'التسجيل',
    'نسجل',
    'حجز',
    'احجز',
    'نحجز',
    'ندخل',
  ],
  online: [
    'online',
    'zoom',
    'remote',
    'distance',
    'en ligne',
    'a distance',
    'presentiel',
    'in person',
    'عن بعد',
    'اونلاين',
    'اون لاين',
    'حضوري',
    'زوم',
  ],
  certificate: [
    'certificate',
    'certif',
    'diploma',
    'diplome',
    'attestation',
    'شهاده',
    'شهادات',
    'ديبلوم',
    'دبلوم',
  ],
  events: [
    'event',
    'workshop',
    'webinar',
    'evenement',
    'atelier',
    'rencontre',
    'فعاليه',
    'فعاليات',
    'ورشه',
    'ورشات',
    'لقاء',
    'لقاءات',
    'محاضره',
    'ندوه',
  ],
  founder: [
    'founder',
    'founded',
    'founding',
    'established',
    'who is',
    'kheddaoui',
    'fettouma',
    'fondatrice',
    'fonde',
    'fondation',
    'qui est',
    'experience',
    'المؤسسه',
    'اسست',
    'تاسست',
    'تاسيس',
    'خداوي',
    'فطومه',
    'خبره',
    'من هي',
  ],
  thanks: ['thank', 'merci', 'شكرا', 'يعطيك', 'saha', 'بارك'],
};

/**
 * Latin keywords match at the start of a word ("consult" finds
 * "consultation" but "act" does not match inside "contact"). Short Arabic
 * keywords must be whole words; longer ones may carry prefixes such as "ال".
 */
function matches(text: string, keyword: string): boolean {
  // A leading "=" marks a keyword that must be a whole word.
  if (keyword.startsWith('=')) {
    return text.includes(` ${normaliseQuestion(keyword.slice(1))} `);
  }
  const word = normaliseQuestion(keyword);
  if (!word) return false;
  if (/[a-z0-9]/.test(word)) return text.includes(` ${word}`);
  if (word.length <= 2) return text.includes(` ${word} `);
  return text.includes(word);
}

function detectIntents(question: string): Intent[] {
  const text = ` ${normaliseQuestion(question)} `;
  const scores = (Object.keys(keywords) as Intent[])
    .map((intent) => ({
      intent,
      score: keywords[intent].filter((word) => matches(text, word)).length,
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
  return scores.map((entry) => entry.intent);
}

const whatsapp = officialContacts.whatsappDisplay;
const reception = officialContacts.phoneDisplay;

function upcomingEvents(locale: Locale): string[] {
  const nextWorkshop = getUpcomingWorkshops()[0];
  const scheduled = getUpcomingEvents()
    .slice(0, 2)
    .map((event) => {
      const when =
        event.date ??
        {
          en: 'date to be announced',
          fr: 'date à venir',
          ar: 'التاريخ سيُعلن',
        }[locale];
      return `${event.title[locale]} (${when})`;
    });
  if (nextWorkshop) {
    const proposed = { en: 'proposed', fr: 'prévisionnel', ar: 'مقترحة' }[
      locale
    ];
    scheduled.push(
      `${nextWorkshop.title[locale]} (${nextWorkshop.date}, ${proposed})`,
    );
  }
  return scheduled;
}

// Only route explicit course/enrolment questions, not general explanations
// of therapies or personal health questions.
function matchingReviewedProgramme(question: string) {
  const matches = matchingReviewedProgrammes(question);
  return matches.length === 1 ? matches[0] : null;
}

/** A narrow, owner-confirmed FAQ skill. A request to explain the founder's
 * biography in English is not a question about her teaching language. */
export function founderTeachingLanguageAnswer(
  question: string,
  locale: Locale,
): string | null {
  const text = normaliseQuestion(question);
  const language =
    /\b(languages?|langues?|english|anglais|french|francais|arabic|arabe)\b|اللغات|لغه|لغات|الانجليزيه|بالانجليزيه|الفرنسيه|بالفرنسيه|العربيه|بالعربيه/u.test(
      text,
    );
  const teachingVerb =
    /\b(teach\w*|taught|enseign\w*|dispens\w*|interven\w*)\b|تدريس|تدرس|يدرس|تدرسين|تعليم/u.test(
      text,
    );
  const instruction =
    teachingVerb ||
    /\b(courses?|classes|training|formation\w*|cours)\b|تكوين|دوره|دورات|برنامج/u.test(
      text,
    );
  // “Explain/list the courses in English” specifies an answer language,
  // unless the visitor explicitly asks which languages are used to teach.
  const presentationRequest =
    /^(?:please )?(?:list|explain|describe|summari[sz]e|tell me about|show|present|presente|explique|decris|liste|resume)\b|^(?:اشرح|اذكر|اعرض|لخص|صف)(?:\s|$)/u.test(
      text,
    );
  const languageQuestion =
    /\b(?:which|what) languages?\b|\bquelles? langues?\b|ما هي لغات|ما لغه|باي لغه|اي لغه/u.test(
      text,
    );
  if (presentationRequest && !teachingVerb && !languageQuestion) return null;
  const founder =
    /\b(founder|fondatrice|kheddaoui|fettouma|fatima|fatma)\b|خداوي|فطومه|فاطمه|المؤسسه/u.test(
      text,
    );
  const reviewed = matchingReviewedProgramme(question);
  if (
    !language ||
    !instruction ||
    (!founder && reviewed?.instructorHref !== founderPath)
  )
    return null;
  const copy = founderTeachingLanguageCopy[locale];
  return `${copy.answer} ${copy.cohort}`;
}

function catalogueAnswer(
  locale: Locale,
  programmes: readonly PublicCmsProgramme[] | null,
) {
  const examples = clinicalPathways
    .slice(0, 3)
    .map((item) => item.title[locale])
    .join(' · ');
  const titles = programmes
    ?.slice(0, 5)
    .map((programme) => {
      const waitlist = isProgrammeWaitlist(programme.slug.current)
        ? {
            en: ' (waitlist)',
            fr: ' (liste d’attente)',
            ar: ' (قائمة الانتظار)',
          }[locale]
        : '';
      return localizeProgrammePublicCopy(locale, programme).title + waitlist;
    })
    .join('; ');
  return {
    en: titles
      ? `Published programmes: ${titles}. Open Programmes for details and the enquiry link.`
      : `The catalogue includes detailed course outlines such as ${examples}. See Programmes for current listings. Please check dates and places with the team.`,
    fr: titles
      ? `Formations publiées : ${titles}. La page Programmes donne les détails et permet de se renseigner.`
      : `Le catalogue comprend des programmes détaillés, dont ${examples}. Consultez le catalogue et vérifiez les dates et les places avec l’équipe.`,
    ar: titles
      ? `البرامج المنشورة: ${titles}. اطّلع على صفحة البرامج للتفاصيل والاستفسار.`
      : `يتضمن دليل البرامج محاور دورات مفصلة، منها ${examples}. اطّلع على دليل البرامج وتأكد من المواعيد والمقاعد مع الفريق.`,
  }[locale];
}

const answers: Record<Intent, Record<Locale, () => string>> = {
  schools: {
    en: () =>
      'Explore Psychology, Languages and Professional Training. The school guide can help you choose where to begin.',
    fr: () =>
      'Découvrez la psychologie, les langues et la formation professionnelle. Le guide des écoles vous aide à choisir une première étape.',
    ar: () =>
      'اكتشف علم النفس واللغات والتكوين المهني. يساعدك دليل المدارس على اختيار نقطة البداية.',
  },
  greeting: {
    en: () =>
      'Hello and welcome to Luminol Academy. I can help with our schools, courses, consultations, opening hours, address and how to register. What would you like to know?',
    fr: () =>
      'Bonjour et bienvenue à Luminol Academy. Je peux vous renseigner sur nos écoles, formations, consultations, horaires, adresse et inscriptions. Que souhaitez-vous savoir ?',
    ar: () =>
      'أهلًا بك في أكاديمية لومينول. يمكنني مساعدتك في المدارس والدورات والاستشارات وأوقات العمل والعنوان وطريقة التسجيل. ماذا تودّ أن تعرف؟',
  },
  hours: {
    en: () =>
      `The academy is open ${openingHours.label.en}. We are closed on Friday. You can send a request through the website at any time.`,
    fr: () =>
      `L’académie est ouverte ${openingHours.label.fr}. Nous sommes fermés le vendredi. Vous pouvez envoyer une demande sur le site à tout moment.`,
    ar: () =>
      `الأكاديمية مفتوحة ${openingHours.label.ar}، والجمعة يوم عطلة. يمكنك إرسال طلبك عبر الموقع في أي وقت.`,
  },
  address: {
    en: () =>
      `Luminol Academy is at ${officialAddress.street.en}, ${officialAddress.city.en}, ${officialAddress.country.en}. The Contact page has a live map where you can plan your route.`,
    fr: () =>
      `Luminol Academy se trouve ${officialAddress.street.fr}, ${officialAddress.city.fr}, ${officialAddress.country.fr}. La page Contact propose une carte interactive pour préparer votre trajet.`,
    ar: () =>
      `تقع أكاديمية لومينول في ${officialAddress.street.ar}، ${officialAddress.city.ar}، ${officialAddress.country.ar}. في صفحة التواصل خريطة تفاعلية تساعدك على تخطيط طريقك.`,
  },
  contact: {
    en: () =>
      `You can reach us on WhatsApp ${whatsapp}, by phone at reception ${reception}, or by email at ${officialContacts.email}.`,
    fr: () =>
      `Vous pouvez nous joindre sur WhatsApp ${whatsapp}, à l’accueil au ${reception}, ou par e-mail à ${officialContacts.email}.`,
    ar: () =>
      `يمكنك التواصل معنا عبر واتساب ${whatsapp}، أو الاتصال بالاستقبال على ${reception}، أو مراسلتنا على ${officialContacts.email}.`,
  },
  social: {
    en: () =>
      'You can find Luminol Academy’s official Instagram and Facebook profiles on the Contact page. Open the links there for academy news, events and updates.',
    fr: () =>
      'Retrouvez les profils officiels Instagram et Facebook de Luminol Academy sur la page Contact. Ces liens vous permettent de suivre les actualités et les événements de l’académie.',
    ar: () =>
      'تجد حسابي أكاديمية لومينول الرسميين على إنستغرام وفيسبوك في صفحة التواصل. افتح الروابط هناك لمتابعة أخبار الأكاديمية وفعالياتها.',
  },
  psychology: {
    en: () =>
      'The School of Psychology offers educational courses, workshops and pathways for consultations and family guidance. Choose Programmes for learning or Consultations if you want to contact the team about an individual request. Educational courses do not replace medical care.',
    fr: () =>
      'L’École de psychologie propose des formations, des ateliers ainsi que des parcours de consultation et d’accompagnement familial. Consultez les formations pour apprendre ou la page Consultations pour une demande individuelle. Les formations ne remplacent pas les soins médicaux.',
    ar: () =>
      'تقدّم مدرسة علم النفس دورات تعليمية وورشات ومسارات للاستشارة والإرشاد الأسري. اختر البرامج للتعلّم أو صفحة الاستشارات للتواصل مع الفريق بخصوص طلب فردي. لا تعوّض الدورات التعليمية الرعاية الطبية.',
  },
  fees: {
    en: () =>
      `I don’t have a confirmed fee for your request. Message us on WhatsApp ${whatsapp} or call ${reception} for every detail, with no commitment.`,
    fr: () =>
      `Je n’ai pas de tarif confirmé pour votre demande. Écrivez-nous sur WhatsApp ${whatsapp} ou appelez le ${reception} pour tous les détails, sans engagement.`,
    ar: () =>
      `لا تتوفر لديّ رسوم مؤكدة لهذا الطلب. راسلنا عبر واتساب ${whatsapp} أو اتصل على ${reception} لمعرفة كل التفاصيل دون أي التزام.`,
  },
  courses: {
    en: () => catalogueAnswer('en', null),
    fr: () => catalogueAnswer('fr', null),
    ar: () => catalogueAnswer('ar', null),
  },
  consultations: {
    en: () =>
      'Individual, couples and family consultations are offered in Blida and online. Open the Consultations page and send a request. The team confirms the specialist, price, format and time before an appointment is booked.',
    fr: () =>
      'Des consultations individuelles, de couple et familiales sont proposées à Blida ou à distance. Envoyez une demande sur la page Consultations. L’équipe confirme le spécialiste, le tarif, la modalité et l’horaire avant toute réservation.',
    ar: () =>
      'تتوفر استشارات فردية وزوجية وأسرية في البليدة وعن بُعد. أرسل طلبًا من صفحة الاستشارات. يتواصل معك الفريق لتأكيد المختص والسعر وطريقة اللقاء والموعد قبل إجراء أي حجز.',
  },
  languages: {
    en: () =>
      'Our School of Languages offers English and French, with level programmes from beginner to advanced and a speaking programme. Classes are in person in Blida or online, with availability confirmed by the team.',
    fr: () =>
      'Notre École des langues propose l’anglais et le français, avec des programmes par niveaux du débutant à l’avancé et un programme d’expression orale. En présentiel à Blida ou en ligne. L’équipe confirme les disponibilités.',
    ar: () =>
      'تقدّم مدرسة اللغات الإنجليزية والفرنسية، ببرامج مستويات من المبتدئ إلى المتقدّم وبرنامج للمحادثة، حضوريًا في البليدة أو عن بُعد، ويؤكد الفريق التوافر.',
  },
  training: {
    en: () =>
      'Our School of Professional Development covers leadership, professional communication and productivity and digital skills, for individuals, teams and organisations. Ask us on WhatsApp for current groups.',
    fr: () =>
      'Notre École du développement professionnel couvre le leadership, la communication professionnelle, la productivité et les compétences numériques, pour les personnes, les équipes et les organisations. Demandez-nous les groupes en cours sur WhatsApp.',
    ar: () =>
      'تغطي مدرسة التطوير المهني القيادة والتواصل المهني والإنتاجية والمهارات الرقمية، للأفراد والفرق والمؤسسات. اسألنا عبر واتساب عن المجموعات الحالية.',
  },
  register: {
    en: () =>
      `To register, send a request from the website (Contact or Consultations page), or message us on WhatsApp ${whatsapp}. The team contacts you to confirm the details and your place.`,
    fr: () =>
      `Pour vous inscrire, envoyez une demande depuis le site (page Contact ou Consultations), ou écrivez-nous sur WhatsApp ${whatsapp}. L’équipe vous recontacte pour confirmer les détails et votre place.`,
    ar: () =>
      `للتسجيل، أرسل طلبًا من الموقع (صفحة التواصل أو الاستشارات) أو راسلنا عبر واتساب ${whatsapp}، ويتواصل معك الفريق لتأكيد التفاصيل ومكانك.`,
  },
  online: {
    en: () =>
      'Yes. Online consultations are available. For courses, select the online format in the catalogue and confirm dates with the team.',
    fr: () =>
      'Oui. Les consultations sont proposées en ligne. Pour les formations, choisissez le format en ligne dans le catalogue et confirmez les dates avec l’équipe.',
    ar: () =>
      'نعم، تتوفر استشارات عن بُعد. اختر صيغة التكوين عن بُعد في دليل البرامج وتأكد من المواعيد مع الفريق.',
  },
  certificate: {
    en: () =>
      'Every course ends with a certificate of attendance issued by Luminol Academy. It does not confer academic accreditation or a licence to practise.',
    fr: () =>
      'Chaque formation se termine par une attestation de participation délivrée par Luminol Academy. Elle ne confère ni accréditation académique ni autorisation d’exercer.',
    ar: () =>
      'تنتهي كل دورة بشهادة حضور تصدرها أكاديمية لومينول، وهي لا تمنح اعتمادًا أكاديميًا ولا ترخيصًا بالممارسة.',
  },
  events: {
    en: () => {
      const list = upcomingEvents('en');
      return list.length
        ? `Coming up: ${list.join('; ')}. See Resources → Events for details and the archive of past sessions.`
        : 'There is no announced event right now. See Resources → Events for past sessions, or follow us on Instagram and Facebook.';
    },
    fr: () => {
      const list = upcomingEvents('fr');
      return list.length
        ? `À venir : ${list.join(' ; ')}. Voir Ressources → Rencontres pour les détails et l’archive.`
        : 'Aucune rencontre annoncée pour le moment. Voir Ressources → Rencontres pour l’archive, ou suivez-nous sur Instagram et Facebook.';
    },
    ar: () => {
      const list = upcomingEvents('ar');
      return list.length
        ? `القادم: ${list.join('، ')}. اطّلع على «موارد ← اللقاءات والفعاليات» للتفاصيل والأرشيف.`
        : 'لا توجد فعالية معلنة حاليًا. اطّلع على أرشيف اللقاءات في «موارد»، أو تابعنا على إنستغرام وفيسبوك.';
    },
  },
  founder: {
    en: () => founderCopy.en.intro,
    fr: () => founderCopy.fr.intro,
    ar: () => founderCopy.ar.intro,
  },
  thanks: {
    en: () => 'You are welcome. If you need anything else, I am here.',
    fr: () => 'Avec plaisir. Si vous avez une autre question, je suis là.',
    ar: () => 'على الرحب والسعة. إن احتجت أي شيء آخر فأنا هنا.',
  },
};

const fallback: Record<Locale, string> = {
  en: `I couldn’t verify that from the academy’s published information. I can answer questions about our schools, psychology courses, consultations, fees, opening hours, address, events and how to register. For anything else, the team will gladly help on WhatsApp ${whatsapp} or at reception ${reception}.`,
  fr: `Je n’ai pas trouvé cette information sur le site. Je peux répondre sur nos écoles, formations en psychologie, consultations, tarifs, horaires, adresse, rencontres et inscriptions. Pour toute autre question, l’équipe vous répond sur WhatsApp ${whatsapp} ou à l’accueil au ${reception}.`,
  ar: `لم أجد هذه المعلومة في الموقع. يمكنني الإجابة عن المدارس ودورات علم النفس والاستشارات والأسعار وأوقات العمل والعنوان والفعاليات وطريقة التسجيل. ولأي سؤال آخر يسعد الفريق بمساعدتك عبر واتساب ${whatsapp} أو الاستقبال ${reception}.`,
};

function questionTopics(question: string): Intent[] {
  const text = normaliseQuestion(question);
  // A question about establishing the academy asks for the founding year,
  // not its daily opening hours. Use the same founder copy as the public page.
  if (
    /\b(founded|founding|established|fonde\w*|fondation)\b|اسست|تاسست|تاسيس/u.test(
      text,
    ) ||
    /\bwhen did (the )?(academy|luminol) open\b|\bquand (l academie|luminol) a (ouvert|ete fonde\w*)\b|متي (افتتحت|تاسست)/u.test(
      text,
    )
  ) {
    return ['founder'];
  }
  const topics = detectIntents(question);
  // School and course queries must not be interpreted as a personal consultation.
  const explicitlyRequestsConsultation =
    /\b(appointments?|book|consultations?|rendez vous|seances?)\b|استشاره|موعد|جلسه/u.test(
      text,
    );
  const psychologyLearning =
    topics.includes('psychology') && !explicitlyRequestsConsultation;
  if (topics.includes('social') && !topics.includes('fees')) {
    return [
      'social',
      ...topics.filter(
        (intent) =>
          intent !== 'social' && intent !== 'greeting' && intent !== 'thanks',
      ),
    ];
  }
  return topics.filter(
    (intent, index, all) =>
      // A greeting or thanks only stands alone when nothing else was asked.
      !((intent === 'greeting' || intent === 'thanks') && all.length > 1) &&
      !(intent === 'consultations' && psychologyLearning) &&
      !(intent === 'schools' && all.includes('psychology')) &&
      !(
        intent === 'psychology' &&
        all.includes('consultations') &&
        explicitlyRequestsConsultation
      ) &&
      !(
        intent === 'register' &&
        all.includes('consultations') &&
        !psychologyLearning
      ) &&
      !(intent === 'courses' && all.includes('online')) &&
      all.indexOf(intent) === index,
  );
}

const pages: Record<Intent, string> = {
  schools: '/schools',
  greeting: '/schools',
  hours: '/contact',
  address: '/contact',
  contact: '/contact',
  social: '/contact',
  psychology: '/schools/psychology',
  fees: '/contact',
  courses: '/programmes',
  consultations: '/consultations',
  languages: '/schools/languages',
  training: '/schools/training',
  register: '/contact',
  online: '/programmes',
  certificate: '/programmes',
  events: '/events',
  founder: '/about/founder',
  thanks: '/contact',
};

export function assistantPages(question: string) {
  if (medicalBoundary(question, 'en')) return ['/consultations'];
  if (founderTeachingLanguageAnswer(question, 'en')) {
    const programme = matchingReviewedProgramme(question);
    return programme
      ? [reviewedProgrammePath(programme.slug), founderPath]
      : [founderPath];
  }
  const skill = resolveAssistantSkill(question, 'en');
  if (skill) return skill.pages;
  if (isGeneralAcademicQuestion(question)) return [];
  const specific = matchingReviewedProgramme(question);
  const topics = questionTopics(question).slice(0, 2);
  const paths = topics.map((key) => pages[key]);
  if (specific) paths.unshift(reviewedProgrammePath(specific.slug));
  if (topics.includes('psychology')) paths.push('/programmes');
  if (topics.includes('courses')) paths.push('/psy-library');
  if (topics.includes('online')) paths.push('/consultations');
  return paths.length ? [...new Set(paths)].slice(0, 3) : ['/contact'];
}

/** A course title can itself contain a clinical word. Permit only the complete,
 * unambiguous teaching-language question with a reviewed founder-led title,
 * never a mixed question or general diagnosis request. */
function isNamedCourseTeachingLanguageQuestion(question: string): boolean {
  const entry = matchingReviewedProgramme(question);
  if (!entry || entry.instructorHref !== founderPath) return false;
  if (!founderTeachingLanguageAnswer(question, 'en')) return false;
  const text = normaliseQuestion(question);
  const titles = [
    ...Object.values(entry.title),
    // Alternate wording of this published course's name, not a medical query.
    ...(entry.slug === 'child-psychology-diagnosis-intervention'
      ? [
          'child psychology diagnosis and intervention',
          'psychologie de l’enfant diagnostic et intervention',
        ]
      : []),
  ];
  return titles.some((title) => {
    const token = ` ${normaliseQuestion(title)} `;
    if (!` ${text} `.includes(token)) return false;
    const template = ` ${text} `.replace(token, ' course_title ').trim();
    return (
      /^is (?:the )?(?:course_title course|course course_title) (?:taught|offered|delivered|available) in (?:english|french|arabic)$/u.test(
        template,
      ) ||
      /^(?:what|which) languages? (?:is|are) (?:the )?(?:course_title course|course course_title) taught in$/u.test(
        template,
      ) ||
      /^(?:la formation|le cours) course_title est (?:elle|il) (?:dispensee?|enseignee?|proposee?|disponible) en (?:anglais|francais|arabe)$/u.test(
        template,
      ) ||
      /^dans quelle langue (?:est dispensee|est enseignee) (?:la formation|le cours) course_title$/u.test(
        template,
      ) ||
      /^هل (?:يتم تدريس|تدرس|يدرس) (?:دوره|برنامج|تكوين) course_title (?:باللغه ال|بال)(?:انجليزيه|فرنسيه|عربيه)$/u.test(
        template,
      )
    );
  });
}

export function medicalBoundary(question: string, locale: Locale) {
  const text = normaliseQuestion(question);
  if (
    isPublishedSyllabusQuestion(question) ||
    isPublishedPlanningQuestion(question) ||
    isNamedCourseTeachingLanguageQuestion(question)
  )
    return null;
  if (
    !/diagnos|prescri|medication|dosage|what (treatment|medicine)|should i take|my symptoms|do i have (depression|anxiety|adhd|autism)|i (have|feel|am) (depressed|anxious|depression|anxiety)|mes symptomes|je suis (depressif|depressive|anxieux|anxieuse)|j ai (une depression|de l anxiete)|medicament|quel traitement|ordonnance|تشخيصي|شخصني|شخص حالتي|ما علاج|وصفه طبيه|دواء|جرعه|اعراضي|اعاني من (الاكتئاب|القلق)|اشعر بال(اكتئاب|قلق)/u.test(
      text,
    )
  )
    return null;
  return {
    en: 'I can help with educational and academy information. I can’t assess symptoms, diagnose or recommend treatment. Please consult a qualified health professional and keep personal medical details out of this chat.',
    fr: 'Je peux vous renseigner sur l’académie et les sujets éducatifs. Je ne peux pas évaluer des symptômes, poser un diagnostic ni proposer de traitement. Consultez un professionnel de santé qualifié et ne partagez pas de données médicales ici.',
    ar: 'دوري تقديم معلومات تعليمية وعن الأكاديمية. لا أستطيع تقييم الأعراض أو التشخيص أو اقتراح علاج. يُرجى مراجعة مختص صحي مؤهل وعدم مشاركة تفاصيل طبية شخصية هنا.',
  }[locale];
}

/** Answers a visitor question from site facts; combines up to two topics. */
export function answerFromSite(
  question: string,
  locale: Locale,
  programmes: readonly PublicCmsProgramme[] | null = null,
): string {
  const boundary = medicalBoundary(question, locale);
  if (boundary) return boundary;
  const teachingLanguage = founderTeachingLanguageAnswer(question, locale);
  if (teachingLanguage) return teachingLanguage;
  const skill = resolveAssistantSkill(question, locale);
  if (skill) return skill.text;
  if (isGeneralAcademicQuestion(question))
    return generalOfflineAnswer(question, locale);
  const specific = matchingReviewedProgramme(question);
  if (specific) {
    const title = specific.title[locale];
    return {
      en: `${title}: ${specific.summary.en} Read the programme details on our website and ask the academy to confirm current availability, dates and fees.`,
      fr: `${title} : ${specific.summary.fr} Consultez les détails du programme et demandez à l’académie de confirmer les disponibilités, les dates et les tarifs.`,
      ar: `${title}: ${specific.summary.ar} اطّلع على تفاصيل البرنامج واطلب من الأكاديمية تأكيد توفره والمواعيد والرسوم.`,
    }[locale];
  }
  const intents = questionTopics(question);
  if (intents.length === 0) return fallback[locale];
  return intents
    .slice(0, 2)
    .map((intent) =>
      intent === 'courses'
        ? catalogueAnswer(locale, programmes)
        : answers[intent][locale](),
    )
    .join('\n\n');
}
