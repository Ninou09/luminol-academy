import { localizeHref, type Locale } from '@luminol/localization';
import { z } from 'zod';
import { comparisonHref, comparisonLimit } from './comparison-selection';
import { buildProgrammeContactHref } from './programme-contact';
import {
  reviewedProgrammeOutlines,
  reviewedProgrammePath,
  shortTermProgramme,
  type ReviewedProgrammeOutline,
} from './reviewed-programme-outlines';

/** Local, reviewed educational choices only. Never infer a visitor's health,
 * eligibility, price, cohort availability or language from conversation text.
 */
const entries = new Map<string, ReviewedProgrammeOutline>(
  [...reviewedProgrammeOutlines, shortTermProgramme].map((entry) => [
    reviewedProgrammePath(entry.slug).slice('/programmes/'.length),
    entry,
  ]),
);
function isGuideCourse(slug: string): boolean {
  return entries.has(slug);
}
const courseSchema = z.string().max(96).refine(isGuideCourse);
const goalSchema = z.enum([
  'clinical-methods',
  'child-learning',
  'family',
  'parenting',
  'other-training',
]);
export type GuideGoal = z.infer<typeof goalSchema>;

export const guideGoals: Readonly<Record<GuideGoal, readonly string[]>> = {
  'clinical-methods': [
    'cbt-techniques-course',
    'acceptance-commitment-therapy-act',
    'eft-training-course',
    'schema-therapy-course',
  ],
  'child-learning': [
    'child-psychology-diagnosis-intervention',
    'learning-difficulties-course',
  ],
  family: ['marriage-counseling-course', 'family-counselor-course'],
  parenting: [
    'effective-parenting-program',
    'learning-difficulties-parents-teachers',
  ],
  'other-training': ['short-term-therapies', 'self-hypnosis'],
};

const navigationSchema = z.enum([
  'languages',
  'professional',
  'resources',
  'events',
]);
export type GuideNavigation = z.infer<typeof navigationSchema>;
export const guideNavigation: Readonly<Record<GuideNavigation, string>> = {
  languages: '/schools/languages',
  professional: '/schools/training',
  resources: '/psy-library/visual-resources',
  events: '/events',
};

export function guideNavigationHref(
  destination: unknown,
  locale: Locale,
): string | null {
  const parsed = navigationSchema.safeParse(destination);
  return parsed.success
    ? localizeHref(locale, guideNavigation[parsed.data])
    : null;
}

export function getGuideCourse(
  slug: string,
): ReviewedProgrammeOutline | undefined {
  return entries.get(slug);
}

const languageSchema = z.enum(['unspecified', 'ar', 'fr', 'en']);
const formatSchema = z.enum(['unspecified', 'onsite', 'online']);
export type GuideLanguage = z.infer<typeof languageSchema>;
export type GuideFormat = z.infer<typeof formatSchema>;
const targetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('course'), slug: courseSchema }).strict(),
  z.object({ kind: z.literal('consultation') }).strict(),
  z.object({ kind: z.literal('general') }).strict(),
]);
export type GuideTarget = z.infer<typeof targetSchema>;

const seedSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('compare'),
      slugs: z.array(courseSchema).length(2),
    })
    .strict(),
  z
    .object({
      kind: z.literal('orientation'),
      slugs: z.array(courseSchema).min(1).max(3),
    })
    .strict(),
  z
    .object({ kind: z.literal('course'), slugs: z.tuple([courseSchema]) })
    .strict(),
]);
export type GuideSeed = z.infer<typeof seedSchema>;

/** Only verified local skill metadata can suggest a guide action. Provider
 * replies, free text, arbitrary paths and malformed response headers cannot.
 */
export function guideSeedFromSkill(
  mode: unknown,
  skill: unknown,
  pages: unknown,
): GuideSeed | null {
  if (
    mode !== 'local' ||
    !['compare-programmes', 'course-orientation', 'syllabus-guide'].includes(
      typeof skill === 'string' ? skill : '',
    )
  )
    return null;
  const parsed = z.array(z.string().max(128)).min(1).max(3).safeParse(pages);
  if (!parsed.success) return null;
  const slugs = parsed.data.map((path) =>
    path.startsWith('/programmes/') ? path.slice('/programmes/'.length) : '',
  );
  if (new Set(slugs).size !== slugs.length || !slugs.every(isGuideCourse))
    return null;
  if (skill === 'compare-programmes' && slugs.length === 2)
    return { kind: 'compare', slugs };
  if (skill === 'syllabus-guide' && slugs.length === 1)
    return { kind: 'course', slugs: [slugs[0]!] };
  if (skill === 'course-orientation') return { kind: 'orientation', slugs };
  return null;
}

export type AssistantGuideState = {
  screen: 'goals' | 'courses' | 'enquiry';
  goal: GuideGoal | null;
  candidates: readonly string[];
  shortlisted: readonly string[];
  target: GuideTarget | null;
  language: GuideLanguage;
  format: GuideFormat;
};

export function createAssistantGuide(seed?: unknown): AssistantGuideState {
  const initial: AssistantGuideState = {
    screen: 'goals',
    goal: null,
    candidates: [],
    shortlisted: [],
    target: null,
    language: 'unspecified',
    format: 'unspecified',
  };
  const parsed = seedSchema.safeParse(seed);
  if (
    !parsed.success ||
    new Set(parsed.data.slugs).size !== parsed.data.slugs.length
  )
    return initial;
  const { kind, slugs } = parsed.data;
  if (kind === 'course')
    return {
      ...initial,
      screen: 'enquiry',
      candidates: slugs,
      target: { kind: 'course', slug: slugs[0] },
    };
  return {
    ...initial,
    screen: 'courses',
    candidates: slugs,
    shortlisted: kind === 'compare' ? slugs : [],
  };
}

/** A small, declarative dialogue-state contract. Actions can only change
 * ephemeral browser state. Unknown actions and extra fields fail closed.
 */
const guideActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('choose-goal'), goal: goalSchema }).strict(),
  z.object({ type: z.literal('toggle-course'), slug: courseSchema }).strict(),
  z.object({ type: z.literal('remove-course'), slug: courseSchema }).strict(),
  z.object({ type: z.literal('prepare'), target: targetSchema }).strict(),
  z.object({ type: z.literal('language'), value: languageSchema }).strict(),
  z.object({ type: z.literal('format'), value: formatSchema }).strict(),
  z.object({ type: z.literal('back') }).strict(),
  z.object({ type: z.literal('reset') }).strict(),
]);
export type GuideAction = z.infer<typeof guideActionSchema>;

export function applyAssistantGuideAction(
  state: AssistantGuideState,
  input: unknown,
): AssistantGuideState {
  const parsed = guideActionSchema.safeParse(input);
  if (!parsed.success) return state;
  const action = parsed.data;
  switch (action.type) {
    case 'choose-goal':
      if (state.screen !== 'goals') return state;
      return {
        ...state,
        screen: 'courses',
        goal: action.goal,
        candidates: guideGoals[action.goal],
      };
    case 'toggle-course': {
      if (state.screen !== 'courses' || !state.candidates.includes(action.slug))
        return state;
      const selected = state.shortlisted.includes(action.slug);
      if (!selected && state.shortlisted.length >= comparisonLimit)
        return state;
      return {
        ...state,
        shortlisted: selected
          ? state.shortlisted.filter((slug) => slug !== action.slug)
          : [...state.shortlisted, action.slug],
      };
    }
    case 'remove-course':
      return state.screen !== 'enquiry' &&
        state.shortlisted.includes(action.slug)
        ? {
            ...state,
            shortlisted: state.shortlisted.filter(
              (slug) => slug !== action.slug,
            ),
          }
        : state;
    case 'prepare':
      if (state.screen === 'enquiry') return state;
      if (
        action.target.kind === 'course' &&
        (state.screen !== 'courses' ||
          !state.candidates.includes(action.target.slug))
      )
        return state;
      return {
        ...state,
        screen: 'enquiry',
        target: action.target,
        language: 'unspecified',
        format: 'unspecified',
      };
    case 'language':
      return state.screen === 'enquiry'
        ? { ...state, language: action.value }
        : state;
    case 'format':
      return state.screen === 'enquiry'
        ? { ...state, format: action.value }
        : state;
    case 'back':
      return state.screen === 'enquiry'
        ? {
            ...state,
            screen: state.candidates.length ? 'courses' : 'goals',
            target: null,
            language: 'unspecified',
            format: 'unspecified',
          }
        : state.screen === 'courses'
          ? { ...state, screen: 'goals', goal: null, candidates: [] }
          : state;
    case 'reset':
      return createAssistantGuide();
  }
}

/** Navigation destinations are generated, never supplied by a model/visitor. */
export function guideComparisonHref(
  state: AssistantGuideState,
  locale: Locale,
): string | null {
  const selected = z
    .array(courseSchema)
    .min(2)
    .max(comparisonLimit)
    .safeParse(state.shortlisted);
  if (!selected.success || new Set(selected.data).size !== selected.data.length)
    return null;
  return comparisonHref(locale, selected.data);
}

export function guideEnquiryHref(
  target: unknown,
  locale: Locale,
): string | null {
  const parsed = targetSchema.safeParse(target);
  if (!parsed.success) return null;
  const value = parsed.data;
  if (value.kind === 'course')
    return `${buildProgrammeContactHref(locale, value.slug)}#contact-form`;
  return localizeHref(
    locale,
    value.kind === 'consultation'
      ? '/consultations#consultation-enquiry'
      : '/contact#contact-form',
  );
}
