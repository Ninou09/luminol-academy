import { describe, expect, it } from 'vitest';
import {
  buildStudentEnquiry,
  studentEnquiryId,
  studentEnquiriesWhere,
  studentEnquiryInput,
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
  it('does not link requests by email or expose another account', () => {
    expect(studentEnquiriesWhere(profile.id)).toEqual({
      studentRequest: { is: { userId: profile.id } },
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
