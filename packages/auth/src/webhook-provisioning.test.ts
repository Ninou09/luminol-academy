import { randomBytes } from 'node:crypto';
import { Webhook } from 'svix';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const createMany = vi.fn();
  const updateMany = vi.fn();
  const findUnique = vi.fn();
  const findUniqueOrThrow = vi.fn();
  const roleUpsert = vi.fn();
  const userRoleUpsert = vi.fn();
  const deleteUpsert = vi.fn();
  const tx = {
    user: { createMany, updateMany, findUnique, findUniqueOrThrow },
    role: { upsert: roleUpsert },
    userRole: { upsert: userRoleUpsert },
  };
  return {
    createMany,
    updateMany,
    findUnique,
    findUniqueOrThrow,
    roleUpsert,
    userRoleUpsert,
    deleteUpsert,
    transaction: vi.fn((task: (value: typeof tx) => unknown) => task(tx)),
  };
});
vi.mock('server-only', () => ({}));
vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn(),
  clerkClient: vi.fn(),
}));
vi.mock('@luminol/database', () => ({
  db: { user: { upsert: mocks.deleteUpsert }, $transaction: mocks.transaction },
  captureVerifiedPortalRegistration: vi.fn(),
  portalRegistrationCaptureEnabled: vi.fn(),
  portalRegistrationEventId: vi.fn(),
}));
import { synchronizeClerkUser, verifyClerkWebhook } from './index';

function signed(
  type: 'user.created' | 'user.updated',
  status?: string,
  primary = 'primary',
  updatedAt: number | null = 1_798_329_600_000,
) {
  // Ephemeral local signature only: no real Clerk key, network or identity.
  const secret = `whsec_${randomBytes(32).toString('base64')}`;
  const timestamp = new Date();
  const id = 'msg_synthetic_webhook';
  const payload = JSON.stringify({
    type,
    data: {
      id: 'user_synthetic',
      first_name: 'Synthetic',
      last_name: null,
      email_addresses: [
        {
          id: 'primary',
          email_address: 'synthetic@example.test',
          ...(status === undefined ? {} : { verification: { status } }),
        },
        {
          id: 'secondary',
          email_address: 'secondary@example.test',
          verification: { status: 'verified' },
        },
      ],
      primary_email_address_id: primary,
      ...(updatedAt === null ? {} : { updated_at: updatedAt }),
    },
  });
  return verifyClerkWebhook(
    payload,
    {
      id,
      timestamp: String(Math.floor(timestamp.getTime() / 1000)),
      signature: new Webhook(secret).sign(id, timestamp, payload),
    },
    secret,
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.createMany.mockResolvedValue({ count: 1 });
  mocks.updateMany.mockResolvedValue({ count: 1 });
  mocks.findUnique.mockReset().mockResolvedValue(null);
  mocks.findUniqueOrThrow.mockResolvedValue({ id: 'local-synthetic' });
  mocks.roleUpsert.mockResolvedValue({ id: 'student-role' });
});

describe('verified provider identity is required for webhook provisioning', () => {
  it.each(['unverified', 'expired', undefined])(
    'ignores a nonverified primary address (%s) even when a secondary address is verified',
    async (status) => {
      await synchronizeClerkUser(signed('user.created', status));
      expect(mocks.transaction).not.toHaveBeenCalled();
      expect(mocks.userRoleUpsert).not.toHaveBeenCalled();
    },
  );
  it('ignores an incomplete primary address instead of repeatedly failing the webhook', async () => {
    await expect(
      synchronizeClerkUser(signed('user.updated', 'verified', 'missing')),
    ).resolves.toBeUndefined();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
  it.each(['user.created', 'user.updated'] as const)(
    'creates a student only for a newly inserted verified subject (%s)',
    async (type) => {
      await synchronizeClerkUser(signed(type, 'verified'));
      expect(mocks.createMany).toHaveBeenCalledWith({
        data: expect.objectContaining({
          clerkId: 'user_synthetic',
          email: 'synthetic@example.test',
        }),
        skipDuplicates: true,
      });
      expect(mocks.userRoleUpsert).toHaveBeenCalledWith({
        where: {
          userId_roleId: { userId: 'local-synthetic', roleId: 'student-role' },
        },
        create: { userId: 'local-synthetic', roleId: 'student-role' },
        update: {},
      });
    },
  );
  it('never adds a default student role when a verified creation event is repeated for an existing subject', async () => {
    mocks.createMany.mockResolvedValue({ count: 0 });
    await synchronizeClerkUser(signed('user.created', 'verified'));
    expect(mocks.updateMany).toHaveBeenCalledTimes(1);
    expect(mocks.roleUpsert).not.toHaveBeenCalled();
    expect(mocks.userRoleUpsert).not.toHaveBeenCalled();
  });
  it('ignores a verified but unversioned snapshot rather than overwriting a profile', async () => {
    await synchronizeClerkUser(
      signed('user.updated', 'verified', 'primary', null),
    );
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
  it('does not overwrite a newer or equally fresh stored provider snapshot', async () => {
    const incoming = 1_798_329_600_000;
    mocks.createMany.mockResolvedValue({ count: 0 });
    mocks.updateMany.mockResolvedValue({ count: 0 });
    mocks.findUnique
      .mockResolvedValueOnce({
        deletedAt: null,
        clerkProfileUpdatedAt: new Date(incoming + 1),
      })
      .mockResolvedValueOnce({
        deletedAt: null,
        clerkProfileUpdatedAt: new Date(incoming),
      });
    await expect(
      synchronizeClerkUser(
        signed('user.updated', 'verified', 'primary', incoming),
      ),
    ).resolves.toBeUndefined();
    await expect(
      synchronizeClerkUser(
        signed('user.updated', 'verified', 'primary', incoming),
      ),
    ).resolves.toBeUndefined();
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: {
        clerkId: 'user_synthetic',
        deletedAt: null,
        OR: [
          { clerkProfileUpdatedAt: null },
          { clerkProfileUpdatedAt: { lt: new Date(incoming) } },
        ],
      },
      data: expect.objectContaining({
        clerkProfileUpdatedAt: new Date(incoming),
      }),
    });
    expect(mocks.userRoleUpsert).not.toHaveBeenCalled();
  });
  it('does not resurrect a deleted subject or attach an email collision', async () => {
    mocks.createMany.mockResolvedValue({ count: 0 });
    mocks.updateMany.mockResolvedValue({ count: 0 });
    mocks.findUnique
      .mockResolvedValueOnce({ deletedAt: new Date() })
      .mockResolvedValueOnce(null);
    await expect(
      synchronizeClerkUser(signed('user.updated', 'verified')),
    ).resolves.toBeUndefined();
    await expect(
      synchronizeClerkUser(signed('user.created', 'verified')),
    ).rejects.toThrow('could not be synchronized');
    expect(mocks.userRoleUpsert).not.toHaveBeenCalled();
  });
});
