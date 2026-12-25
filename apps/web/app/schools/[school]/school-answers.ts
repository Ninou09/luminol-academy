import { localizeHref, type Locale } from '@luminol/localization';

import { buildSchoolContactHref } from '../../../lib/programme-contact';
import type { SchoolSlug } from '../../../lib/schools';

type AnswerDestination = 'catalogue' | 'contact' | 'consultations' | 'library';

type SchoolAnswer = {
  question: string;
  answer: string;
  action: string;
  destination: AnswerDestination;
};

type SchoolAnswersCopy = {
  title: string;
  items: readonly SchoolAnswer[];
};

/**
 * School-specific guidance based on the published school descriptions,
 * consultation pathways, psychology library and contact enquiry flow.
 * Availability is confirmed by the team; no live inventory is inferred here.
 */
export const schoolAnswers: Record<
  SchoolSlug,
  Record<Locale, SchoolAnswersCopy>
> = {
  psychology: {
    en: {
      title: 'Psychology: questions and answers',
      items: [
        {
          question:
            'Does Luminol Academy offer psychology consultations in Blida and online?',
          answer:
            'Yes. Individual, couples and family consultations are available in Blida or online. The team discusses your request and confirms an appointment after agreeing on a time with you.',
          action: 'Explore consultation options',
          destination: 'consultations',
        },
        {
          question:
            'Should I request a consultation or choose a psychology course?',
          answer:
            'A consultation is the route for an individual request for support. Psychology courses and workshops are educational, so start with the published programmes if your goal is to learn about psychology. Educational programmes do not replace medical or psychiatric care.',
          action: 'Browse psychology courses',
          destination: 'catalogue',
        },
        {
          question: 'Can I explore psychology topics before choosing a course?',
          answer:
            'Yes. The Luminol Psychology Library brings together readings, visual tools and teaching topics on clinical approaches, learning and parenting.',
          action: 'Read the Psychology Library',
          destination: 'library',
        },
      ],
    },
    fr: {
      title: 'Psychologie : questions et réponses',
      items: [
        {
          question:
            'Luminol Academy propose-t-elle des consultations psychologiques à Blida et à distance ?',
          answer:
            'Oui. Des consultations individuelles, de couple et familiales sont proposées à Blida ou à distance. L’équipe échange avec vous sur votre demande et confirme le rendez-vous après accord sur le créneau.',
          action: 'Découvrir les consultations',
          destination: 'consultations',
        },
        {
          question:
            'Dois-je demander une consultation ou choisir une formation en psychologie ?',
          answer:
            'Une consultation est la démarche adaptée à une demande personnelle d’accompagnement. Les formations et ateliers de psychologie sont à visée éducative : consultez les programmes publiés si votre objectif est d’apprendre. Ils ne remplacent pas les soins médicaux ou psychiatriques.',
          action: 'Voir les formations en psychologie',
          destination: 'catalogue',
        },
        {
          question:
            'Puis-je découvrir des sujets de psychologie avant de choisir une formation ?',
          answer:
            'Oui. La bibliothèque de psychologie de Luminol réunit des lectures, des outils visuels et des thèmes de formation autour des approches cliniques, de l’apprentissage et de la parentalité.',
          action: 'Consulter la bibliothèque de psychologie',
          destination: 'library',
        },
      ],
    },
    ar: {
      title: 'علم النفس: أسئلة وأجوبة',
      items: [
        {
          question:
            'هل تقدم أكاديمية لومينول استشارات نفسية في البليدة وعن بُعد؟',
          answer:
            'نعم، تتوفر الاستشارات الفردية والزوجية والأسرية في البليدة أو عن بُعد. يتواصل معك الفريق لمناقشة طلبك، ويؤكد الموعد بعد الاتفاق معك على التوقيت.',
          action: 'تعرّف على خيارات الاستشارة',
          destination: 'consultations',
        },
        {
          question: 'هل أطلب استشارة نفسية أم أختار دورة في علم النفس؟',
          answer:
            'الاستشارة هي المسار المناسب لطلب دعم شخصي. أما دورات علم النفس وورشاته فهي تعليمية؛ فإذا كان هدفك هو التعلّم، فابدأ بتصفّح البرامج المنشورة. ولا تعوّض البرامج التعليمية الرعاية الطبية أو رعاية الطب النفسي.',
          action: 'تصفّح دورات علم النفس',
          destination: 'catalogue',
        },
        {
          question: 'هل يمكنني الاطلاع على موضوعات علم النفس قبل اختيار دورة؟',
          answer:
            'نعم، تجمع المكتبة النفسية للومينول قراءات وأدوات بصرية وموضوعات تكوينية حول المقاربات السريرية والتعلّم والتنشئة الأسرية.',
          action: 'تصفّح المكتبة النفسية',
          destination: 'library',
        },
      ],
    },
  },
  languages: {
    en: {
      title: 'Languages: questions and answers',
      items: [
        {
          question:
            'Can I learn English or French in Blida or online with Luminol Academy?',
          answer:
            'Luminol Languages offers English and French learning pathways. Level and speaking programmes offer in-person learning in Blida or online. Confirm the format for your chosen programme with the team.',
          action: 'Explore language courses',
          destination: 'catalogue',
        },
        {
          question:
            'What is the difference between level programmes and speaking programmes?',
          answer:
            'Level programmes follow a structured path from beginner to advanced. Speaking programmes focus on guided conversation for everyday, academic and professional situations.',
          action: 'Compare published language programmes',
          destination: 'catalogue',
        },
        {
          question: 'How do I find the right level and next group?',
          answer:
            'Share your current language ability and learning goal with Luminol. The team confirms the appropriate level, schedule and language options during enrolment.',
          action: 'Ask about the next language group',
          destination: 'contact',
        },
      ],
    },
    fr: {
      title: 'Langues : questions et réponses',
      items: [
        {
          question:
            'Puis-je apprendre l’anglais ou le français à Blida ou en ligne avec Luminol Academy ?',
          answer:
            'Luminol Langues propose des parcours d’anglais et de français. Les programmes par niveaux et d’expression orale se déroulent en présentiel à Blida ou en ligne. Confirmez le format du programme choisi auprès de l’équipe.',
          action: 'Découvrir les cours de langues',
          destination: 'catalogue',
        },
        {
          question:
            'Quelle est la différence entre les programmes par niveaux et d’expression orale ?',
          answer:
            'Les programmes par niveaux suivent une progression structurée, du débutant au niveau avancé. Les programmes d’expression orale privilégient la conversation guidée dans les situations quotidiennes, universitaires et professionnelles.',
          action: 'Comparer les programmes de langues publiés',
          destination: 'catalogue',
        },
        {
          question: 'Comment trouver le bon niveau et le prochain groupe ?',
          answer:
            'Indiquez à Luminol votre niveau actuel et votre objectif d’apprentissage. L’équipe confirme le niveau adapté, les horaires et les options linguistiques lors de l’inscription.',
          action: 'Se renseigner sur le prochain groupe de langues',
          destination: 'contact',
        },
      ],
    },
    ar: {
      title: 'اللغات: أسئلة وأجوبة',
      items: [
        {
          question:
            'هل يمكنني تعلّم الإنجليزية أو الفرنسية في البليدة أو عن بُعد مع أكاديمية لومينول؟',
          answer:
            'تقدّم لومينول للغات مسارات لتعلّم الإنجليزية والفرنسية. ويمكن متابعة برامج المستويات والمحادثة حضوريًا في البليدة أو عن بُعد. تأكد من صيغة البرنامج الذي اخترته مع الفريق.',
          action: 'استكشف دورات اللغات',
          destination: 'catalogue',
        },
        {
          question: 'ما الفرق بين برامج المستويات وبرامج المحادثة؟',
          answer:
            'تتبع برامج المستويات مسارًا منظّمًا من المستوى المبتدئ إلى المتقدّم. وتركّز برامج المحادثة على الحوار الموجّه في مواقف الحياة اليومية والدراسة والعمل.',
          action: 'قارن برامج اللغات المنشورة',
          destination: 'catalogue',
        },
        {
          question: 'كيف أعرف المستوى المناسب لي وموعد المجموعة المقبلة؟',
          answer:
            'أخبر فريق لومينول بمستواك الحالي وهدفك من التعلّم. يتم تأكيد المستوى المناسب والجدول والخيارات اللغوية أثناء التسجيل.',
          action: 'استفسر عن مجموعة اللغات المقبلة',
          destination: 'contact',
        },
      ],
    },
  },
  training: {
    en: {
      title: 'Professional training: questions and answers',
      items: [
        {
          question:
            'Can Luminol Academy arrange professional training for a team?',
          answer:
            'Yes. Corporate workshops can be adapted to a team’s needs, audience, format and business objectives after a focused needs conversation.',
          action: 'Enquire about a team workshop',
          destination: 'contact',
        },
        {
          question: 'Which professional training pathway fits my goal?',
          answer:
            'Choose leadership for people management and decision-making; professional communication for presentations, collaboration and feedback; or productivity and digital skills for practical work systems and modern capabilities.',
          action: 'Browse professional training courses',
          destination: 'catalogue',
        },
        {
          question:
            'What should I tell Luminol when asking about professional training?',
          answer:
            'Share the skill you want to develop or the workplace outcome you want to support. For a team, also describe who will attend and any format needs. This helps the team guide you to a relevant training pathway.',
          action: 'Discuss your training needs',
          destination: 'contact',
        },
      ],
    },
    fr: {
      title: 'Formation professionnelle : questions et réponses',
      items: [
        {
          question:
            'Luminol Academy peut-elle organiser une formation professionnelle pour une équipe ?',
          answer:
            'Oui. Les ateliers en entreprise peuvent être adaptés aux besoins de l’équipe, au public, au format et aux objectifs professionnels, après un échange ciblé sur les besoins.',
          action: 'Se renseigner sur un atelier en équipe',
          destination: 'contact',
        },
        {
          question:
            'Quel parcours de formation professionnelle correspond à mon objectif ?',
          answer:
            'Choisissez le leadership pour l’encadrement et la prise de décision, la communication professionnelle pour les présentations, la collaboration et le retour d’information, ou la productivité et les compétences numériques pour développer des méthodes de travail pratiques et des compétences modernes.',
          action: 'Voir les formations professionnelles',
          destination: 'catalogue',
        },
        {
          question:
            'Que dois-je préciser dans une demande de formation professionnelle ?',
          answer:
            'Indiquez la compétence à développer ou le résultat professionnel recherché. Pour une équipe, précisez également qui participera et vos besoins concernant le format. L’équipe pourra ainsi vous orienter vers un parcours adapté.',
          action: 'Échanger sur vos besoins en formation',
          destination: 'contact',
        },
      ],
    },
    ar: {
      title: 'التكوين المهني: أسئلة وأجوبة',
      items: [
        {
          question: 'هل يمكن لأكاديمية لومينول تنظيم تكوين مهني لفريق عمل؟',
          answer:
            'نعم، يمكن تكييف ورشات المؤسسات وفق احتياجات الفريق والفئة المستهدفة والصيغة والأهداف المهنية، بعد مناقشة الاحتياجات معكم.',
          action: 'استفسر عن ورشة لفريق العمل',
          destination: 'contact',
        },
        {
          question: 'أي مسار في التكوين المهني يناسب هدفي؟',
          answer:
            'اختر القيادة لتطوير مهارات إدارة الأفراد واتخاذ القرار، أو التواصل المهني لتطوير العروض والتعاون وتقديم الملاحظات، أو الإنتاجية والمهارات الرقمية لتطوير أساليب العمل العملية والمهارات الحديثة.',
          action: 'تصفّح دورات التكوين المهني',
          destination: 'catalogue',
        },
        {
          question: 'ما المعلومات التي أذكرها عند طلب تكوين مهني؟',
          answer:
            'اذكر المهارة التي ترغب في تطويرها أو النتيجة المهنية التي تسعى إليها. وإذا كان الطلب يخص فريقًا، فوضّح الفئة المشاركة واحتياجاتكم بشأن صيغة التكوين. يساعد ذلك الفريق على توجيهكم إلى المسار المناسب.',
          action: 'ناقش احتياجاتك في التكوين',
          destination: 'contact',
        },
      ],
    },
  },
};

export function schoolAnswerHref(
  locale: Locale,
  school: SchoolSlug,
  destination: AnswerDestination,
) {
  switch (destination) {
    case 'catalogue':
      return localizeHref(locale, `/programmes?school=${school}`);
    case 'contact':
      return buildSchoolContactHref(locale, school);
    case 'consultations':
      return localizeHref(locale, '/consultations');
    case 'library':
      return localizeHref(locale, '/psy-library');
  }
}
