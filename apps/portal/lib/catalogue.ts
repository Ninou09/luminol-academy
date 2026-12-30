import type { Locale } from '@luminol/localization';
import { z } from 'zod';
import data from './catalogue-data.json';

const localized = <T extends z.ZodType>(value: T) =>
  z.object({ en: value, fr: value, ar: value });
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const school = z.enum(['psychology', 'languages', 'training']);
const pricing = z.enum(['free', 'paid', 'enquire']);
const schoolDescription = z.object({
  name: z.string().min(1),
  introduction: z.string().min(1),
  programs: z.array(
    z.object({ title: z.string().min(1), description: z.string().min(1) }),
  ),
});
const snapshotSchema = z
  .object({
    programmes: z.array(
      z.object({
        slug,
        school,
        sourceKind: z.enum(['published-outline', 'academy-event']),
        title: localized(z.string().min(1)),
        summary: localized(z.string().min(1)),
        modules: localized(z.array(z.string().min(1))),
        audience: localized(z.array(z.string().min(1))),
        pricing,
      }),
    ),
    events: z.array(
      z.object({
        id: slug,
        date: z.iso.date().nullable(),
        kind: z.enum(['awareness', 'professional', 'programme']),
        title: localized(z.string().min(1)),
        audience: localized(z.string().min(1)),
        pricing: z.enum(['free', 'paid']),
        href: z.string().regex(/^\/(?:events|workshops\/[a-z0-9-]+)$/),
      }),
    ),
    schools: localized(
      z.object({
        psychology: schoolDescription,
        languages: schoolDescription,
        training: schoolDescription,
      }),
    ),
  })
  .superRefine((value, ctx) => {
    const slugs = [
      ...value.programmes.map((item) => item.slug),
      ...value.events.map((item) => item.id),
    ];
    if (new Set(slugs).size !== slugs.length)
      ctx.addIssue({ code: 'custom', message: 'Duplicate catalogue entry' });
  });
export const catalogueSnapshot = snapshotSchema.parse(data);
export type CataloguePricing = z.infer<typeof pricing>;

/** Slugs must be exact; never infer identity from display titles or aliases. */
export function hasCatalogueCourseAccess(
  slug: string,
  accessibleCourseSlugs: readonly string[],
) {
  return accessibleCourseSlugs.includes(slug);
}
export function getStudentCatalogue(locale: Locale) {
  return {
    programmes: catalogueSnapshot.programmes.map((p) => ({
      slug: p.slug,
      school: p.school,
      sourceKind: p.sourceKind,
      title: p.title[locale],
      summary: p.summary[locale],
      modules: p.modules[locale],
      audience: p.audience[locale],
      pricing: p.pricing,
    })),
    events: catalogueSnapshot.events.map((e) => ({
      id: e.id,
      date: e.date,
      title: e.title[locale],
      audience: e.audience[locale],
      pricing: e.pricing,
      href: e.href,
    })),
    schools: catalogueSnapshot.schools[locale],
  };
}
