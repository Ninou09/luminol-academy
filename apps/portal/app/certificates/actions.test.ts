import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  findFirst: vi.fn(),
  updateMany: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock('@luminol/auth', () => ({
  requireUser: mocks.requireUser,
  AuthorizationError: class AuthorizationError extends Error {},
}));
vi.mock('@luminol/database', () => ({
  db: {
    certificate: {
      findFirst: mocks.findFirst,
      updateMany: mocks.updateMany,
    },
  },
}));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));

import { setCertificateVisibility } from './actions';

function visibility(value: 'public' | 'private') {
  const data = new FormData();
  data.set('certificateId', 'certificate-fixture');
  data.set('visibility', value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireUser.mockResolvedValue({
    id: 'learner-fixture',
    firstName: 'Test',
    lastName: 'Learner',
  });
  mocks.findFirst.mockResolvedValue({
    id: 'certificate-fixture',
    status: 'ACTIVE',
    revokedAt: null,
  });
  mocks.updateMany.mockResolvedValue({ count: 1 });
});

describe('certificate visibility', () => {
  it('publishes only the authenticated learner’s active certificate', async () => {
    await setCertificateVisibility(visibility('public'));
    expect(mocks.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'certificate-fixture', userId: 'learner-fixture' },
      }),
    );
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'certificate-fixture',
        userId: 'learner-fixture',
        revokedAt: null,
        status: 'ACTIVE',
      },
      data: { publiclyVisible: true, recipientName: 'Test Learner' },
    });
  });
  it.each(['REVOKED', 'SUPERSEDED'])(
    'will not publish a %s certificate even if the revocation date is missing',
    async (status) => {
      mocks.findFirst.mockResolvedValue({
        id: 'certificate-fixture',
        status,
        revokedAt: null,
      });
      await expect(
        setCertificateVisibility(visibility('public')),
      ).rejects.toThrow();
      expect(mocks.updateMany).not.toHaveBeenCalled();
    },
  );
  it('fails closed if the certificate is revoked during publishing', async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      setCertificateVisibility(visibility('public')),
    ).rejects.toThrow();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
  it('cannot change a certificate belonging to another learner', async () => {
    mocks.findFirst.mockResolvedValue(null);
    await expect(
      setCertificateVisibility(visibility('private')),
    ).rejects.toThrow();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
});
