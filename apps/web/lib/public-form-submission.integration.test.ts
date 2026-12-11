import { randomUUID } from 'node:crypto';
import { db } from '@luminol/database';
import { expect, test } from 'vitest';
import {
  readSubmissionId,
  savedPublicSubmission,
  storePublicSubmission,
} from './public-form-submission.server';

const form = {
  name: 'Retry fixture',
  email: 'retry@example.test',
  message: '',
  consent: true,
  school: 'GENERAL',
} as const;

test('binds retries to one validated draft and form', () => {
  const request = new Request('https://academy.example', {
    headers: { 'Idempotency-Key': randomUUID() },
  });
  const current = readSubmissionId(request, 'enquiry', form);
  expect(current.id).toMatch(/^c[0-9a-f]{24}$/);
  expect(readSubmissionId(request, 'enquiry', form)).toEqual(current);
  expect(readSubmissionId(request, 'newsletter', form)).not.toEqual(current);
  expect(
    readSubmissionId(request, 'enquiry', {
      ...form,
      email: 'new@example.test',
    }),
  ).not.toEqual(current);
});

test.skipIf(!process.env.TEST_DATABASE_URL)(
  'stores only one enquiry when identical operations arrive concurrently',
  async () => {
    const request = new Request('https://academy.example', {
      headers: { 'Idempotency-Key': randomUUID() },
    });
    const { id } = readSubmissionId(request, 'enquiry', form);
    if (!id) throw new Error('Expected an idempotency identifier');
    try {
      const results = await Promise.all(
        Array.from({ length: 8 }, () => storePublicSubmission(id, form)),
      );
      expect(results.filter((result) => result.created)).toEqual([
        { id, created: true },
      ]);
      await expect(savedPublicSubmission(id)).resolves.toBe(true);
    } finally {
      await db.enquiry.deleteMany({ where: { id } });
      await db.$disconnect();
    }
  },
);
