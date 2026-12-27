import { z } from 'zod';

import { getSanityConfig, SANITY_PUBLIC_CONTENT_TAG } from './sanity';

const SANITY_API_VERSION = '2024-01-01';
const programmeLanguageSchema = z.enum(['ar', 'fr', 'en']);
const schoolSlugSchema = z.enum(['psychology', 'languages', 'training']);
const fractionSchema = z.number().finite().min(0).max(1);

const localizedProgrammeCopySchema = z.object({
  title: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(20).max(320),
  bodyText: z.string().trim().max(20_000).optional(),
  outcomes: z.array(z.string().trim().min(1).max(500)).max(12).optional(),
  audience: z.array(z.string().trim().min(1).max(500)).max(12).optional(),
});

const localizedProgrammeCopiesSchema = z
  .object({
    fr: localizedProgrammeCopySchema.nullish(),
    en: localizedProgrammeCopySchema.nullish(),
  })
  .nullish();

const programmeImageSchema = z.object({
  url: z
    .string()
    .trim()
    .url()
    .refine((value) => {
      try {
        const url = new URL(value);
        return url.protocol === 'https:' && url.hostname === 'cdn.sanity.io';
      } catch {
        return false;
      }
    }, 'Programme images must use Sanity CDN.'),
  alt: z.string().trim().min(3).max(180),
  crop: z
    .object({
      top: fractionSchema,
      bottom: fractionSchema,
      left: fractionSchema,
      right: fractionSchema,
    })
    .nullish(),
  hotspot: z
    .object({
      x: fractionSchema,
      y: fractionSchema,
      width: z.number().finite().nonnegative().max(1),
      height: z.number().finite().nonnegative().max(1),
    })
    .nullish(),
  dimensions: z.object({
    width: z.number().int().positive().max(100_000),
    height: z.number().int().positive().max(100_000),
  }),
});

const guide = z
  .object({
    instructor: z.string().trim().max(180).nullish(),
    requirements: z.string().trim().max(600).nullish(),
    exercise: z.string().trim().max(600).nullish(),
  })
  .nullish()
  .catch(null);
const publicProgrammeDetailSchema = z.object({
  courseGuide: z
    .object({ ar: guide, fr: guide, en: guide })
    .nullish()
    .catch(null),
  _id: z.string().min(1),
  title: z.string().trim().min(1).max(120),
  summary: z.string().trim().min(1).max(320),
  localizedCopy: localizedProgrammeCopiesSchema,
  slug: z.object({ current: z.string().trim().min(1).max(96) }),
  school: schoolSlugSchema,
  languages: z.array(programmeLanguageSchema).max(3).default([]),
  delivery: z.string().trim().max(80).nullish(),
  durationHours: z.number().positive().max(10000).nullish(),
  confirmedStartDate: z.iso.date().nullish().catch(null),
  featured: z.boolean().default(false),
  image: programmeImageSchema.nullish(),
  bodyText: z.string().trim().max(20_000).default(''),
  outcomes: z.array(z.string().trim().min(1).max(500)).max(12).default([]),
  audience: z.array(z.string().trim().min(1).max(500)).max(12).default([]),
});

export type PublicProgrammeDetail = z.infer<typeof publicProgrammeDetailSchema>;

const safeSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizePublicProgrammeSlug(slug: string): string | null {
  const normalizedSlug = slug.trim().toLowerCase();
  return normalizedSlug.length > 0 &&
    normalizedSlug.length <= 96 &&
    safeSlugPattern.test(normalizedSlug)
    ? normalizedSlug
    : null;
}

export function isPublicProgrammeSlug(slug: string): boolean {
  return normalizePublicProgrammeSlug(slug) !== null;
}

export async function getPublicProgrammeBySlug(
  slug: string,
  verifySubmission = false,
  throwOnUnavailable = false,
): Promise<PublicProgrammeDetail | null> {
  const normalizedSlug = normalizePublicProgrammeSlug(slug);
  if (!normalizedSlug) return null;

  const config = getSanityConfig();
  if (!config) {
    if (verifySubmission) throw new Error('CMS unavailable');
    return null;
  }

  const query = `*[
    _type == "programme" &&
    active == true &&
    (!defined(publicUntil) || dateTime(publicUntil) > dateTime(now())) &&
    !(_id in path("drafts.**")) &&
    slug.current == $slug
  ][0] {
    _id,
    title,
    summary,
    courseGuide { ar { instructor, requirements, exercise }, fr { instructor, requirements, exercise }, en { instructor, requirements, exercise } },
    "localizedCopy": {
      "fr": select(defined(localizedCopy.fr.title) && defined(localizedCopy.fr.summary) => {
        "title": localizedCopy.fr.title,
        "summary": localizedCopy.fr.summary,
        "bodyText": coalesce(pt::text(localizedCopy.fr.body), ""),
        "outcomes": coalesce(localizedCopy.fr.outcomes, []),
        "audience": coalesce(localizedCopy.fr.audience, [])
      }, null),
      "en": select(defined(localizedCopy.en.title) && defined(localizedCopy.en.summary) => {
        "title": localizedCopy.en.title,
        "summary": localizedCopy.en.summary,
        "bodyText": coalesce(pt::text(localizedCopy.en.body), ""),
        "outcomes": coalesce(localizedCopy.en.outcomes, []),
        "audience": coalesce(localizedCopy.en.audience, [])
      }, null)
    },
    slug,
    school,
    "languages": coalesce(languages, []),
    delivery,
    durationHours,
    confirmedStartDate,
    "featured": coalesce(featured, false),
    "bodyText": coalesce(pt::text(body), ""),
    "outcomes": coalesce(outcomes, []),
    "audience": coalesce(audience, []),
    "image": select(
      defined(image.asset) &&
      coalesce(image.publicationApproved, false) == true => {
        "url": image.asset->url,
        "alt": image.alt,
        "crop": image.crop,
        "hotspot": image.hotspot,
        "dimensions": image.asset->metadata.dimensions
      },
      null
    )
  }`;

  const endpoint = new URL(
    `https://${config.projectId}.api.sanity.io/v${SANITY_API_VERSION}/data/query/${config.dataset}`,
  );
  endpoint.searchParams.set('query', query);
  endpoint.searchParams.set('$slug', JSON.stringify(normalizedSlug));

  try {
    const response = await fetch(
      endpoint,
      verifySubmission
        ? { cache: 'no-store' }
        : { next: { revalidate: 300, tags: [SANITY_PUBLIC_CONTENT_TAG] } },
    );
    if (!response.ok) throw new Error('CMS unavailable');

    const payload: unknown = await response.json();
    const envelope = z.object({ result: z.unknown() }).safeParse(payload);
    if (!envelope.success) throw new Error('Invalid CMS response');
    if (envelope.data.result === null) return null;

    const programme = publicProgrammeDetailSchema.safeParse(
      envelope.data.result,
    );
    if (!programme.success || programme.data.slug.current !== normalizedSlug)
      throw new Error('Invalid programme');
    return programme.data;
  } catch (error) {
    if (verifySubmission || throwOnUnavailable) throw error;
    return null;
  }
}
