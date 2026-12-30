import { createHash } from 'node:crypto';
import type { Locale } from '@luminol/localization';
import { z } from 'zod';
import { catalogueSnapshot } from './catalogue';

export const studentEnquiryInput = z.strictObject({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(96),
  consent: z.literal(true),
  operationId: z.uuidv4(),
});
export type StudentEnquiryInput = z.infer<typeof studentEnquiryInput>;
export type StudentEnquiryProfile = { id: string; name: string; email: string };
const school = {
  psychology: 'PSYCHOLOGY',
  languages: 'LANGUAGES',
  training: 'TRAINING',
} as const;

export function getStudentEnquiryProgramme(slug: string, locale: Locale) {
  const match = catalogueSnapshot.programmes.find(
    (p) => p.slug === slug && p.sourceKind === 'published-outline',
  );
  return match
    ? {
        slug: match.slug,
        title: match.title[locale],
        school: school[match.school],
      }
    : null;
}

export const consultationRequestSlug = 'psychology-consultation';

const consultationTitle = {
  en: 'Psychology consultation',
  fr: 'Consultation psychologique',
  ar: 'استشارة نفسية',
} satisfies Record<Locale, string>;

export function getStudentRequestSubject(slug: string, locale: Locale) {
  if (slug === consultationRequestSlug)
    return {
      slug,
      title: consultationTitle[locale],
      school: 'PSYCHOLOGY' as const,
      consultation: true as const,
    };
  const programme = getStudentEnquiryProgramme(slug, locale);
  return programme ? { ...programme, consultation: false as const } : null;
}

export function buildStudentEnquiry(
  input: StudentEnquiryInput,
  profile: StudentEnquiryProfile,
  locale: Locale,
) {
  const programme = getStudentRequestSubject(input.slug, locale);
  const name = z.string().trim().min(2).max(100).safeParse(profile.name);
  const email = z.email().max(254).safeParse(profile.email);
  if (!programme || !name.success || !email.success || !profile.id) return null;
  return {
    name: name.data,
    email: email.data,
    preferredContact: 'EMAIL' as const,
    school: programme.school,
    programmeSlug: programme.consultation ? null : programme.slug,
    programmeTitleSnapshot: programme.consultation ? null : programme.title,
    consent: true,
    message: '',
    source: 'website',
    locale,
    landingPath: programme.consultation ? '/support' : '/catalogue',
  };
}

export function studentEnquiryId(userId: string, input: StudentEnquiryInput) {
  return (
    'portal-' +
    createHash('sha256')
      .update(
        JSON.stringify([
          'student-enquiry:v1',
          userId,
          input.slug,
          input.operationId,
        ]),
      )
      .digest('hex')
  );
}
export function studentEnquiriesWhere(userId: string) {
  return {
    studentRequest: { is: { userId, user: { deletedAt: null } } },
    consent: true,
    status: { not: 'SPAM' as const },
  };
}

/** Keep an already validated request identity across a retry, but never treat it as proof of saving. */
export function studentEnquiryRetryQuery(
  input: StudentEnquiryInput,
  result: string,
) {
  const query = new URLSearchParams({ result });
  if (result !== 'saved') {
    query.set('programme', input.slug);
    query.set('operation', input.operationId);
  }
  return query.toString();
}

export function studentEnquiryOperation(value: unknown) {
  const parsed = z.uuidv4().safeParse(value);
  return parsed.success ? parsed.data : null;
}
