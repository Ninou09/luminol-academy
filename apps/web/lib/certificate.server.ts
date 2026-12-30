import 'server-only';
import { db } from '@luminol/database';
import { z } from 'zod';
import { consumePublicRateLimit } from './public-rate-limit.server';
import { trustedClientAddress } from './public-request.server';

const verificationIdSchema = z
  .string()
  .min(20)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/);

export async function getPublicCertificate(input: unknown) {
  const parsedVerificationId = verificationIdSchema.safeParse(input);
  if (!parsedVerificationId.success) return null;

  return db.certificate.findFirst({
    where: {
      verificationId: parsedVerificationId.data,
      publiclyVisible: true,
    },
    select: {
      verificationId: true,
      serialNumber: true,
      recipientNameSnapshot: true,
      recipientName: true,
      courseTitleSnapshot: true,
      issuerNameSnapshot: true,
      issuedAt: true,
      revokedAt: true,
      status: true,
    },
  });
}

// Charge every lookup (including an unknown ID) to the same trusted peer
// bucket. Random IDs must not create fresh rate-limit buckets.
export async function enforceCertificateVerificationLimit(
  requestHeaders: Headers,
) {
  const result = await consumePublicRateLimit(
    'certificate',
    trustedClientAddress({ headers: requestHeaders }),
    null,
  );
  if (result !== null) throw new Error('Verification unavailable');

  // Retain opportunistic cleanup of expired shared buckets; cleanup failure
  // must not suppress a verified, already rate-limited response.
  if (process.env.NODE_ENV === 'production' && Math.random() < 0.01) {
    await db.rateLimitBucket
      .deleteMany({
        where: { windowEnd: { lt: new Date(Date.now() - 24 * 60 * 60_000) } },
      })
      .catch(() => undefined);
  }
}
