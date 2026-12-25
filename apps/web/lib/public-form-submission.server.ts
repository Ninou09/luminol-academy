import { createHmac } from 'node:crypto';
import {
  db,
  type Prisma,
  storeCrmQueuedEnquiry,
  crmIntakeConfig,
} from '@luminol/database';
import { z } from 'zod';

const operationKey = z.uuidv4();

export function readSubmissionId(
  request: Request,
  form: 'enquiry' | 'newsletter',
  validatedPayload: object,
): { id?: string; invalid?: true } {
  const header = request.headers.get('idempotency-key');
  if (header === null) return {};

  const key = operationKey.safeParse(header);
  if (!key.success) return { invalid: true };

  // Scope the unpredictable client key to this form and validated draft so
  // a changed draft cannot receive the earlier draft's confirmation.
  const hash = createHmac('sha256', key.data.toLowerCase())
    .update(JSON.stringify(['luminol:public-form:v1', form, validatedPayload]))
    .digest('hex');
  return { id: `c${hash.slice(0, 24)}` };
}

export async function savedPublicSubmission(id: string) {
  return Boolean(
    await db.enquiry.findUnique({ where: { id }, select: { id: true } }),
  );
}

// The existing newsletter is independent. Waitlist and ordinary intake can be
// accepted at different rollout milestones without diverting an unready queue.
export function shouldCapturePublicEnquiry(source: string | null | undefined) {
  const config = crmIntakeConfig();
  return (
    config.enabled &&
    process.env.LUMINOL_CRM_WORKER_VERIFIED === '1' &&
    (source === 'website-waitlist'
      ? config.waitlistVerified
      : source !== 'newsletter' &&
        process.env.LUMINOL_CRM_GENERAL_ENQUIRIES_VERIFIED === '1')
  );
}

export async function storePublicSubmission(
  id: string | undefined,
  data: Prisma.EnquiryCreateManyInput,
  options: { waitlistRole?: 'PSYCHOLOGIST' | 'PRACTITIONER' | undefined } = {},
): Promise<{ id: string; created: boolean }> {
  if (shouldCapturePublicEnquiry(data.source))
    return storeCrmQueuedEnquiry(
      db,
      id,
      data,
      options.waitlistRole ? { waitlistRole: options.waitlistRole } : {},
    );
  if (!id) {
    const saved = await db.enquiry.create({ data });
    return { id: saved.id, created: true };
  }

  // The existing unique primary key serializes competing requests without a
  // read-before-write dependency or an extra table retaining contact data.
  const { count } = await db.enquiry.createMany({
    data: { ...data, id },
    skipDuplicates: true,
  });
  return { id, created: count === 1 };
}
