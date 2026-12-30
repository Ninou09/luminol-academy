import { describe, expect, it } from 'vitest';

import { getProfessionalSubmissionCopy } from './professional-submission-localization';

const locales = ['en', 'fr', 'ar'] as const;
const statuses = [
  'DRAFT',
  'SUBMITTED',
  'IN_REVIEW',
  'REVISION_REQUIRED',
  'APPROVED',
  'REJECTED',
] as const;

describe('professional submission localization', () => {
  it.each(locales)('has complete learner copy for %s', (locale) => {
    const copy = getProfessionalSubmissionCopy(locale);

    expect(copy.nav.trim()).not.toBe('');
    expect(copy.title.trim()).not.toBe('');
    expect(copy.privacyBody.trim()).not.toBe('');
    expect(copy.submit.trim()).not.toBe('');
    expect(copy.artifactHint).not.toContain('http://');
    expect(copy.resubmit.trim()).not.toBe('');

    for (const status of statuses) {
      expect(copy.statuses[status].trim()).not.toBe('');
    }
  });

  it('localizes lifecycle labels', () => {
    const arabic = getProfessionalSubmissionCopy('ar');
    const french = getProfessionalSubmissionCopy('fr');

    expect(arabic.statuses.REVISION_REQUIRED).not.toBe('REVISION_REQUIRED');
    expect(french.statuses.IN_REVIEW).not.toBe('IN_REVIEW');
  });
});
