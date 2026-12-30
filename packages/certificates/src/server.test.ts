import { beforeEach, describe, expect, it, vi } from 'vitest';
const tx = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  certificate: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  certificateRevocation: { create: vi.fn() },
  certificateAuditEvent: { create: vi.fn(), createMany: vi.fn() },
}));
vi.mock('server-only', () => ({}));
vi.mock('@luminol/database', () => ({
  db: { $transaction: (fn: (value: typeof tx) => unknown) => fn(tx) },
  Prisma: { JsonNull: null },
}));
import {
  issueCertificate,
  replaceCertificate,
  revokeCertificate,
} from './server';
const fixture = {
  id: 'fixture',
  status: 'ACTIVE',
  revokedAt: null,
  issuedAt: new Date('2026-01-01'),
  userId: 'learner',
  courseId: 'course',
  publiclyVisible: false,
  recipientName: 'Test Learner',
  recipientNameSnapshot: 'Test Learner',
  courseTitleSnapshot: 'Course',
  issuerNameSnapshot: 'Academy',
  snapshot: null,
  replacementFor: null,
};
const replaceInput = {
  certificateId: 'fixture',
  requestId: 'synthetic-fixture',
  reason: 'correction',
};
const revokeInput = { certificateId: 'fixture', reasonCode: 'issued_in_error' };
beforeEach(() => {
  vi.resetAllMocks();
  tx.certificate.findUnique.mockResolvedValue(fixture);
  tx.certificate.create.mockResolvedValue({ id: 'successor' });
  tx.certificate.update.mockResolvedValue({ id: 'fixture', status: 'REVOKED' });
});
describe('certificate lifecycle', () => {
  it('locks the completion before looking for an existing issuance', async () => {
    await expect(
      issueCertificate('actor', { completionId: 'completion' }),
    ).resolves.toEqual(fixture);
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.certificate.findUnique.mock.invocationCallOrder[0]!,
    );
    expect(tx.certificate.findUnique).toHaveBeenCalledWith({
      where: { completionId: 'completion' },
    });
    expect(tx.certificate.create).not.toHaveBeenCalled();
  });
  it('returns the forward replacement without further writes on replay', async () => {
    tx.certificate.findUnique.mockResolvedValue({
      ...fixture,
      status: 'SUPERSEDED',
      revokedAt: new Date(),
      replacementFor: { id: 'next' },
    });
    await expect(replaceCertificate('actor', replaceInput)).resolves.toEqual({
      id: 'next',
    });
    expect(tx.certificate.findUnique).toHaveBeenCalledWith({
      where: { id: 'fixture' },
      include: { replacementFor: true },
    });
    expect(tx.certificate.create).not.toHaveBeenCalled();
    expect(tx.certificateAuditEvent.createMany).not.toHaveBeenCalled();
  });
  it('can replace an active successor instead of returning the predecessor', async () => {
    tx.certificate.findUnique.mockResolvedValue({
      ...fixture,
      replacement: { id: 'previous' },
    });
    await expect(replaceCertificate('actor', replaceInput)).resolves.toEqual({
      id: 'successor',
    });
    expect(tx.certificate.create).toHaveBeenCalledTimes(1);
    expect(tx.certificateAuditEvent.createMany).toHaveBeenCalledTimes(1);
  });
  it.each(['replace', 'revoke'])(
    'rejects inconsistent active already-revoked row on %s',
    async (action) => {
      tx.certificate.findUnique.mockResolvedValue({
        ...fixture,
        revokedAt: new Date(),
      });
      const result =
        action === 'replace'
          ? replaceCertificate('actor', replaceInput)
          : revokeCertificate('actor', revokeInput);
      await expect(result).rejects.toThrow();
      expect(tx.certificate.create).not.toHaveBeenCalled();
      expect(tx.certificate.update).not.toHaveBeenCalled();
    },
  );
  it.each(['REVOKED', 'SUPERSEDED'])(
    'does not re-revoke a %s row',
    async (status) => {
      tx.certificate.findUnique.mockResolvedValue({
        ...fixture,
        status,
        revokedAt: new Date(),
      });
      await expect(
        revokeCertificate('actor', revokeInput),
      ).resolves.toMatchObject({ status });
      expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
      expect(tx.certificate.update).not.toHaveBeenCalled();
      expect(tx.certificateRevocation.create).not.toHaveBeenCalled();
      expect(tx.certificateAuditEvent.create).not.toHaveBeenCalled();
    },
  );
  it('takes the row lock before issuing exactly one fresh revocation', async () => {
    await revokeCertificate('actor', revokeInput);
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.certificate.findUnique.mock.invocationCallOrder[0]!,
    );
    expect(tx.certificate.update).toHaveBeenCalledTimes(1);
    expect(tx.certificateRevocation.create).toHaveBeenCalledTimes(1);
    expect(tx.certificateAuditEvent.create).toHaveBeenCalledTimes(1);
  });
});
