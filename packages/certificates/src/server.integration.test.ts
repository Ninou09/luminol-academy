import { afterAll, describe, expect, it } from 'vitest';
import { db } from '@luminol/database';
import {
  issueCertificate,
  replaceCertificate,
  revokeCertificate,
  verifyPublicCertificate,
} from './server';

// Only the explicitly configured, isolated CI PostgreSQL database.
const local = (() => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL) return false;
  try {
    return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
  } catch {
    return false;
  }
})();
const suite = local ? describe : describe.skip;
const suffix = `certificate-fixture-${process.pid}-${Date.now()}`;
const ownerId = `owner-${suffix}`;
const a = `learner-a-${suffix}`;
const b = `learner-b-${suffix}`;
const courseId = `course-${suffix}`;
const complete = `complete-${suffix}`;
const pending = `pending-${suffix}`;
const certificateScope = { userId: { in: [a, b] }, courseId };

suite('certificate lifecycle on isolated PostgreSQL', () => {
  afterAll(async () => {
    await db.$transaction(async (tx) => {
      await tx.certificateAuditEvent.deleteMany({
        where: { certificate: certificateScope },
      });
      await tx.certificateRevocation.deleteMany({
        where: { certificate: certificateScope },
      });
      await tx.certificate.updateMany({
        where: certificateScope,
        data: { replacedById: null },
      });
      await tx.certificate.deleteMany({ where: certificateScope });
      await tx.enrollment.deleteMany({
        where: { id: { in: [complete, pending] } },
      });
      await tx.course.deleteMany({ where: { id: courseId } });
      await tx.user.deleteMany({ where: { id: { in: [ownerId, a, b] } } });
    });
  });

  it('issues once concurrently only for a completed learner, replaces and revokes safely', async () => {
    await db.user.createMany({
      data: [ownerId, a, b].map((id) => ({
        id,
        clerkId: id,
        email: `${id}@example.test`,
        firstName: 'Synthetic',
        lastName: id === a ? 'Alpha' : 'Beta',
      })),
    });
    await db.course.create({
      data: {
        id: courseId,
        sanityId: courseId,
        slug: courseId,
        title: 'Synthetic certificate fixture',
        published: true,
      },
    });
    const completedAt = new Date('2026-12-01T10:00:00Z');
    await db.enrollment.createMany({
      data: [
        { id: complete, userId: a, courseId, status: 'COMPLETED', completedAt },
        { id: pending, userId: b, courseId, status: 'PENDING' },
      ],
    });
    await expect(
      issueCertificate(ownerId, { completionId: pending }),
    ).rejects.toThrow('Verified completion is required');
    const [first, second] = await Promise.all([
      issueCertificate(ownerId, { completionId: complete }),
      issueCertificate(ownerId, { completionId: complete }),
    ]);
    expect(first.id).toBe(second.id);
    expect(first.userId).toBe(a);
    expect(await db.certificate.count({ where: certificateScope })).toBe(1);
    expect(
      await db.certificateAuditEvent.count({
        where: { certificateId: first.id, action: 'ISSUED' },
      }),
    ).toBe(1);
    await expect(
      verifyPublicCertificate(first.verificationId),
    ).resolves.toBeNull();
    const input = {
      certificateId: first.id,
      requestId: 'synthetic-replacement',
      reason: 'Synthetic correction',
    };
    const successor = await replaceCertificate(ownerId, input);
    expect((await replaceCertificate(ownerId, input)).id).toBe(successor.id);
    expect(successor.userId).toBe(a);
    expect(await db.certificate.count({ where: certificateScope })).toBe(2);
    expect(
      await db.certificate.findUniqueOrThrow({ where: { id: first.id } }),
    ).toMatchObject({
      status: 'SUPERSEDED',
      replacedById: successor.id,
      publiclyVisible: false,
    });
    const revokeInput = {
      certificateId: successor.id,
      reasonCode: 'issued_in_error',
    };
    const revoked = await Promise.all([
      revokeCertificate(ownerId, revokeInput),
      revokeCertificate(ownerId, revokeInput),
    ]);
    expect(revoked.map(({ status }) => status)).toEqual(['REVOKED', 'REVOKED']);
    expect(
      await db.certificateRevocation.count({
        where: { certificateId: successor.id },
      }),
    ).toBe(1);
    expect(
      await db.certificateAuditEvent.count({
        where: { certificateId: successor.id, action: 'REVOKED' },
      }),
    ).toBe(1);
    expect(await db.certificate.count({ where: { userId: b, courseId } })).toBe(
      0,
    );
    await expect(
      verifyPublicCertificate(successor.verificationId),
    ).resolves.toBeNull();
  }, 30000);
});
