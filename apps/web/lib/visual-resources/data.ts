import type { Locale } from '@luminol/localization';

import arabic from './ar.json';
import english from './en.json';
import french from './fr.json';
import { foldSearch } from './search';

type Fields = {
  title: string;
  subtitle: string;
};

type Content =
  | (Fields & {
      center: string;
      nodes: { label: string; detail: string }[];
      example: string;
    })
  | (Fields & { headers: string[]; rows: string[][]; takeaway: string })
  | (Fields & { fields: string[] });

const formats = {
  خريطة: 'map',
  مقارنة: 'comparison',
  'ورقة عمل': 'worksheet',
} as const;

const topics = {
  'فهم الحالة': ['Formulation', 'Comprendre la situation'],
  'المقاربات العلاجية': ['Therapeutic approaches', 'Approches thérapeutiques'],
  القلق: ['Anxiety', 'Anxiété'],
  'نوبات الهلع': ['Panic attacks', 'Attaques de panique'],
  الاكتئاب: ['Depression', 'Dépression'],
  'تقدير الذات': ['Self-esteem', 'Estime de soi'],
  التعلق: ['Attachment', 'Attachement'],
  'الحدود النفسية': ['Personal boundaries', 'Limites personnelles'],
  التسويف: ['Procrastination', 'Procrastination'],
  'تنظيم المشاعر': ['Emotion regulation', 'Régulation des émotions'],
  العلاقات: ['Relationships', 'Relations'],
  'الأنماط السلوكية': ['Behaviour patterns', 'Schémas comportementaux'],
  'الحزن والفقد': ['Grief and loss', 'Deuil et perte'],
  الأسرة: ['Family', 'Famille'],
  'العلاقة الزوجية': ['Couple relationships', 'Relations de couple'],
  'الاحتراق النفسي': ['Occupational burnout', 'Épuisement professionnel'],
  'ضغط العمل': ['Work stress', 'Stress au travail'],
  'الصدمات النفسية': ['Psychological trauma', 'Traumatismes psychologiques'],
  النوم: ['Sleep', 'Sommeil'],
  التواصل: ['Communication', 'Communication'],
  الغضب: ['Anger', 'Colère'],
  'الخوف الاجتماعي': ['Social anxiety', 'Anxiété sociale'],
  'تمييز المفاهيم': ['Understanding concepts', 'Distinguer les concepts'],
  'المتابعة الذاتية': ['Self-monitoring', 'Auto-observation'],
} as const;

const translations: Record<'en' | 'fr', Record<string, Content>> = {
  en: english,
  fr: french,
};

export type VisualResource = Content & {
  id: string;
  format: (typeof formats)[keyof typeof formats];
  kind?: string;
  topicId: string;
  topic: string;
  searchText: string;
};

export function getVisualResources(locale: Locale): VisualResource[] {
  return arabic.map((resource) => {
    const { id, type, category, kind } = resource;
    const topic = topics[category as keyof typeof topics];
    const localizedTopic =
      locale === 'ar' ? category : topic[locale === 'en' ? 0 : 1];
    const contents: Content =
      locale === 'ar' ? resource : translations[locale][id]!;
    return {
      ...contents,
      id,
      format: formats[type as keyof typeof formats],
      ...(kind ? { kind } : {}),
      topicId: category,
      topic: localizedTopic,
      searchText: foldSearch(
        [
          resource,
          english[id as keyof typeof english],
          french[id as keyof typeof french],
          ...topic,
        ]
          .map((item) => JSON.stringify(item))
          .join(' '),
      ),
    };
  });
}
