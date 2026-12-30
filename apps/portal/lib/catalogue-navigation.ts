import type { getStudentCatalogue } from './catalogue';

export const catalogueSections = [
  'overview',
  'psychology',
  'languages',
  'training',
  'events',
] as const;
export type CatalogueSection = (typeof catalogueSections)[number];
export type CatalogueSchool = Exclude<CatalogueSection, 'overview' | 'events'>;
type Programme = ReturnType<typeof getStudentCatalogue>['programmes'][number];

export function catalogueSection(value: unknown): CatalogueSection {
  return typeof value === 'string' &&
    catalogueSections.some((section) => section === value)
    ? (value as CatalogueSection)
    : 'overview';
}

const topics = {
  therapies: [
    'cbt-techniques-course',
    'eft-training-course',
    'schema-therapy-course',
    'acceptance-commitment-therapy-act',
  ],
  family: ['marriage-counseling-course', 'family-counselor-course'],
  children: [
    'learning-difficulties-course',
    'child-psychology-diagnosis-intervention',
    'effective-parenting-program',
    'learning-difficulties-parents-teachers',
  ],
  'self-regulation': ['self-hypnosis'],
} as const;
type Topic = keyof typeof topics | 'other';

export function groupPsychologyProgrammes(programmes: readonly Programme[]) {
  const groups = new Map<Topic, Programme[]>();
  for (const id of [
    ...(Object.keys(topics) as (keyof typeof topics)[]),
    'other',
  ] as const) {
    groups.set(id, []);
  }
  for (const programme of programmes) {
    if (programme.school !== 'psychology') continue;
    const topic =
      (Object.keys(topics) as (keyof typeof topics)[]).find((id) =>
        (topics[id] as readonly string[]).includes(programme.slug),
      ) ?? 'other';
    groups.get(topic)?.push(programme);
  }
  return [...groups]
    .map(([id, entries]) => ({ id, programmes: entries }))
    .filter((group) => group.programmes.length > 0);
}
