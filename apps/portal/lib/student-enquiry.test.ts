import { describe, expect, it } from 'vitest';
import { buildCrmIntakePayload } from '@luminol/database';

import {
  buildStudentEnquiry,
  studentEnquiryId,
  studentEnquiryRetryQuery,
  studentEnquiryOperation,
  studentEnquiriesWhere,
  studentEnquiryInput,
  getStudentRequestSubject,
  getStudentEnquiryProgramme,
  consultationRequestSlug,
} from './student-enquiry';

const profile = {
  id: 'student-a',
  name: 'Student A',
  email: 'student@example.test',
};
const input = {
  slug: 'cbt-techniques-course',
  consent: true as const,
  operationId: '87cb08d3-f809-4d47-b511-0ce570d749ae',
};
describe('portal programme enquiry', () => {
  it('uses only the authenticated identity, known programme and consent', () => {
    const parsed = studentEnquiryInput.parse(input);
    const data = buildStudentEnquiry(parsed, profile, 'fr');
    expect(data).toMatchObject({
      name: profile.name,
      email: profile.email,
      preferredContact: 'EMAIL',
      school: 'PSYCHOLOGY',
      programmeSlug: input.slug,
      consent: true as const,
      message: '',
      source: 'website',
      locale: 'fr',
    });
    expect(data?.programmeTitleSnapshot).toBeTruthy();
  });
  it('rejects unknown programmes, unconsented requests and the specialist waitlist', () => {
    expect(
      studentEnquiryInput.safeParse({ ...input, consent: false }).success,
    ).toBe(false);
    expect(
      studentEnquiryInput.safeParse({ ...input, requesterUserId: 'student-b' })
        .success,
    ).toBe(false);
    expect(
      buildStudentEnquiry({ ...input, slug: 'fake' }, profile, 'en'),
    ).toBeNull();
    expect(
      buildStudentEnquiry(
        { ...input, slug: 'short-term-therapies' },
        profile,
        'en',
      ),
    ).toBeNull();
  });
  it('accepts a consultation without a programme or personal health details', () => {
    const consultation = { ...input, slug: consultationRequestSlug };
    for (const locale of ['en', 'fr', 'ar'] as const) {
      expect(
        getStudentRequestSubject(consultationRequestSlug, locale)?.title,
      ).toBeTruthy();
      expect(
        getStudentEnquiryProgramme(consultationRequestSlug, locale),
      ).toBeNull();
      const data = buildStudentEnquiry(consultation, profile, locale);
      expect(data).toMatchObject({
        school: 'PSYCHOLOGY',
        programmeSlug: null,
        programmeTitleSnapshot: null,
        preferredContact: 'EMAIL',
        consent: true,
        message: '',
        landingPath: '/support',
      });
      expect(
        data &&
          buildCrmIntakePayload({
            ...data,
            id: studentEnquiryId(profile.id, consultation),
            createdAt: new Date('2026-12-27T00:00:00Z'),
          }),
      ).toMatchObject({
        service_type: 'Psychology consultation',
        contract_version: 2,
        consent_scope: 'ENQUIRY_REPLY_ONLY',
        course_interest: '',
      });
    }
    expect(
      studentEnquiryInput.safeParse({
        ...consultation,
        healthDetails: 'private',
      }).success,
    ).toBe(false);
    expect(studentEnquiryId(profile.id, consultation)).not.toBe(
      studentEnquiryId(profile.id, input),
    );
  });
  it('does not link requests by email or expose another account', () => {
    expect(studentEnquiriesWhere(profile.id)).toEqual({
      studentRequest: { is: { userId: profile.id, user: { deletedAt: null } } },
      consent: true as const,
      status: { not: 'SPAM' },
    });
    expect(studentEnquiryId(profile.id, input)).toBe(
      studentEnquiryId(profile.id, input),
    );
    expect(studentEnquiryId('student-b', input)).not.toBe(
      studentEnquiryId(profile.id, input),
    );
    expect(
      studentEnquiryId(profile.id, {
        ...input,
        slug: 'family-counselor-course',
      }),
    ).not.toBe(studentEnquiryId(profile.id, input));
  });
});

it('retains the exact programme and idempotency key on retry, not on success', () => {
  for (const result of ['profile', 'limit', 'unavailable']) {
    const query = new URLSearchParams(studentEnquiryRetryQuery(input, result));
    expect(query.get('programme')).toBe(input.slug);
    expect(studentEnquiryOperation(query.get('operation'))).toBe(
      input.operationId,
    );
    expect(query.get('result')).toBe(result);
  }
  const saved = new URLSearchParams(studentEnquiryRetryQuery(input, 'saved'));
  expect(saved.has('programme')).toBe(false);
  expect(saved.has('operation')).toBe(false);
  expect(studentEnquiryOperation(['invalid'])).toBeNull();
  expect(studentEnquiryOperation('malformed')).toBeNull();
});

it('matches the isolated cross-repository CRM contract fixture', () => {
  const data = buildStudentEnquiry(input, profile, 'fr');
  expect(data).not.toBeNull();
  const payload = buildCrmIntakePayload({
    ...data!,
    id: studentEnquiryId(profile.id, input),
    createdAt: new Date('2026-12-27T00:00:00Z'),
  });
  expect(payload).toEqual({
    contract_version: 2,
    external_id:
      'website:enquiry:portal-043ebd2686f85ad49d18aa96e1697573be4cd0d4ed0b8780a095dd00524456f0',
    name: profile.name,
    email: profile.email,
    phone: '',
    language: 'Français',
    consent: true,
    consent_scope: 'ENQUIRY_REPLY_ONLY',
    preferred_contact: 'EMAIL',
    service_type: 'Psychology course',
    course_interest: 'Techniques de thérapie cognitivo-comportementale',
    source: 'website',
    campaign: '',
    submitted_at: '2026-12-27T00:00:00.000Z',
    programme_slug: input.slug,
  });
});
