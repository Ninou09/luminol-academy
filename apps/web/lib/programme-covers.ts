import { academyArchive } from './academy-archive';
import { reviewedPhotos } from './reviewed-photos';
import type { PeoplePhoto } from './people-photos';

const cover = (
  slug: string,
  en: string,
  fr: string,
  ar: string,
): PeoplePhoto => ({
  src: `/media/programmes/${slug}.webp`,
  width: 1200,
  height: 900,
  alt: { en, fr, ar },
});

const programmeCovers = new Map([
  [
    'acceptance-commitment-therapy-act',
    cover(
      'acceptance-commitment-therapy-act',
      'Adult learners arrange coloured cards with a facilitator',
      'Des adultes disposent des cartes colorées avec une formatrice',
      'متدربون بالغون يرتبون بطاقات ملونة مع مدرّبة',
    ),
  ],
  [
    'cbt-techniques-course',
    cover(
      'cbt-techniques-course',
      'Two learners review a worksheet',
      'Deux participants examinent une fiche d’exercice',
      'متدربان يراجعان ورقة تدريب',
    ),
  ],
  [
    'eft-training-course',
    cover(
      'eft-training-course',
      'A facilitator gestures while a group listens',
      'Une formatrice fait un geste devant un groupe à l’écoute',
      'مدرّبة تشرح بإشارة اليد ويصغي إليها المتدربون',
    ),
  ],
  [
    'marriage-counseling-course',
    cover(
      'marriage-counseling-course',
      'Three adults talk in a seated role-play',
      'Trois adultes échangent lors d’une mise en situation',
      'ثلاثة بالغين يتحاورون في تمرين محاكاة',
    ),
  ],
  [
    'family-counselor-course',
    cover(
      'family-counselor-course',
      'A group makes a relationship map with wooden pieces',
      'Un groupe réalise une carte de relations avec des pièces en bois',
      'مجموعة ترسم خريطة علاقات باستخدام قطع خشبية',
    ),
  ],
  [
    'schema-therapy-course',
    cover(
      'schema-therapy-course',
      'A facilitator points to cards on a board',
      'Une formatrice montre des cartes affichées sur un tableau',
      'مدرّبة تشير إلى بطاقات على لوحة',
    ),
  ],
  [
    'learning-difficulties-course',
    cover(
      'learning-difficulties-course',
      'Two educators review papers beside number tiles',
      'Deux éducatrices examinent des feuilles à côté de jetons chiffrés',
      'مربّيتان تراجعان أوراقًا بجانب قطع مرقّمة',
    ),
  ],
  [
    'child-psychology-diagnosis-intervention',
    cover(
      'child-psychology-diagnosis-intervention',
      'Two adults prepare a demonstration with wooden figures',
      'Deux adultes préparent une démonstration avec des figurines en bois',
      'شخصان بالغان يحضّران تمرينًا بمجسّمات خشبية',
    ),
  ],
  [
    'effective-parenting-program',
    cover(
      'effective-parenting-program',
      'Adults plan a routine using illustrated cards',
      'Des adultes préparent une routine avec des cartes illustrées',
      'بالغون يخططون لروتين باستخدام بطاقات مصوّرة',
    ),
  ],
  [
    'learning-difficulties-parents-teachers',
    cover(
      'learning-difficulties-parents-teachers',
      'Two adults compare illustrated learning materials',
      'Deux adultes comparent des supports pédagogiques illustrés',
      'شخصان بالغان يقارنان وسائل تعليمية مصوّرة',
    ),
  ],
  [
    'self-hypnosis',
    cover(
      'self-hypnosis',
      'A group listens to a trainer at a classroom table',
      'Un groupe écoute un formateur autour d’une table de cours',
      'مجموعة تصغي لمدرّب حول طاولة في قاعة الدرس',
    ),
  ],
  [
    'short-term-therapies',
    cover(
      'short-term-therapies',
      'A supervision group discusses cards on a table',
      'Un groupe de supervision échange autour de cartes sur une table',
      'مجموعة إشراف تتناقش حول بطاقات على الطاولة',
    ),
  ],
]);

export function getProgrammeCover(slug: string) {
  const updated: Record<string, PeoplePhoto> = {
    'self-hypnosis': reviewedPhotos.hypnosis,
    'cbt-techniques-course': reviewedPhotos.cbt,
    'eft-training-course': reviewedPhotos.eft,
    'marriage-counseling-course': reviewedPhotos['couples-course'],
    'family-counselor-course': reviewedPhotos['family-course'],
    'schema-therapy-course': reviewedPhotos.schema,
    'child-psychology-diagnosis-intervention': reviewedPhotos.child,
    'effective-parenting-program': reviewedPhotos.parenting,
    'short-term-therapies': reviewedPhotos['short-therapy'],
  };
  if (updated[slug]) return updated[slug];
  if (slug === 'learning-difficulties-course') return academyArchive.shapes;
  if (slug === 'learning-difficulties-parents-teachers')
    return academyArchive.patterns;
  return programmeCovers.get(slug);
}

export const programmeCoverCredit = {
  source: 'luminol-programme-covers',
  license: 'Luminol Academy supplied photography (AI-assisted)',
} as const;
