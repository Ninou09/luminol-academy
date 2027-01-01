import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const auth = vi.fn();
  const getUser = vi.fn();
  const findUnique = vi.fn();
  const createMany = vi.fn();
  const findUniqueOrThrow = vi.fn();
  const captureRegistration = vi.fn();
  const registrationEnabled = vi.fn();
  const registrationLookup = vi.fn();
  const upsertRole = vi.fn();
  const upsertUserRole = vi.fn();
  const tx = {
    user: { createMany, findUniqueOrThrow },
    role: { upsert: upsertRole },
    userRole: { upsert: upsertUserRole },
  };
  return {
    auth,
    getUser,
    findUnique,
    createMany,
    findUniqueOrThrow,
    captureRegistration,
    registrationEnabled,
    registrationLookup,
    upsertRole,
    upsertUserRole,
    transaction: vi.fn((task: (arg: typeof tx) => unknown) => task(tx)),
  };
});
vi.mock('@clerk/nextjs/server', () => ({
  auth: mocks.auth,
  clerkClient: async () => ({ users: { getUser: mocks.getUser } }),
}));
vi.mock('@luminol/database', () => ({
  db: {
    user: { findUnique: mocks.findUnique },
    portalRegistrationOutbox: { findUnique: mocks.registrationLookup },
    $transaction: mocks.transaction,
  },
  captureVerifiedPortalRegistration: mocks.captureRegistration,
  portalRegistrationCaptureEnabled: mocks.registrationEnabled,
  portalRegistrationEventId: (id: string) => 'website:registration:' + id,
}));
import {
  captureAuthenticatedLearnerRegistration,
  provisionAuthenticatedLearner,
} from './index';

const user = {
  id: 'local-student',
  clerkId: 'clerk-current',
  deletedAt: null,
  roles: [],
};
const identity = {
  id: 'clerk-current',
  createdAt: 1_798_329_600_000,
  updatedAt: 1_798_329_600_001,
  primaryEmailAddressId: 'email-1',
  emailAddresses: [
    {
      id: 'email-1',
      emailAddress: 'learner@example.test',
      verification: { status: 'verified' },
    },
  ],
  firstName: 'Demo',
  lastName: null,
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ userId: 'clerk-current' });
  mocks.getUser.mockResolvedValue(identity);
  mocks.findUnique.mockReset().mockResolvedValue(null);
  mocks.createMany.mockResolvedValue({ count: 1 });
  mocks.findUniqueOrThrow.mockResolvedValue(user);
  mocks.upsertRole.mockResolvedValue({ id: 'student-role' });
  mocks.registrationEnabled.mockReturnValue(false);
  mocks.captureRegistration.mockResolvedValue(true);
  mocks.registrationLookup.mockResolvedValue(null);
});
describe('first learner visit', () => {
  it('creates only a student from verified provider details', async () => {
    mocks.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(user);
    await expect(provisionAuthenticatedLearner()).resolves.toEqual(user);
    expect(mocks.createMany).toHaveBeenCalledWith({
      data: {
        clerkId: 'clerk-current',
        email: 'learner@example.test',
        clerkProfileUpdatedAt: new Date(identity.updatedAt),
        firstName: 'Demo',
        lastName: null,
      },
      skipDuplicates: true,
    });
    expect(mocks.upsertRole).toHaveBeenCalledWith({
      where: { key: 'student' },
      create: { key: 'student', name: 'Student' },
      update: {},
    });
    expect(mocks.upsertUserRole).toHaveBeenCalledWith({
      where: {
        userId_roleId: { userId: 'local-student', roleId: 'student-role' },
      },
      create: { userId: 'local-student', roleId: 'student-role' },
      update: {},
    });
  });
  it('rejects unauthenticated and unverified people', async () => {
    mocks.auth.mockResolvedValueOnce({ userId: null });
    await expect(provisionAuthenticatedLearner()).rejects.toThrow(
      'Authentication required',
    );
    mocks.getUser.mockResolvedValueOnce({
      ...identity,
      emailAddresses: [
        {
          ...identity.emailAddresses[0],
          verification: { status: 'unverified' },
        },
      ],
    });
    await expect(provisionAuthenticatedLearner()).rejects.toThrow(
      'not synchronized',
    );
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
  it('cannot attach an existing user by email or resurrect a deleted account', async () => {
    mocks.createMany.mockResolvedValueOnce({ count: 0 });
    await expect(provisionAuthenticatedLearner()).rejects.toThrow(
      'not synchronized',
    );
    expect(mocks.upsertRole).not.toHaveBeenCalled();
    mocks.findUnique.mockResolvedValueOnce({
      id: 'deleted',
      deletedAt: new Date(),
    });
    await expect(provisionAuthenticatedLearner()).rejects.toThrow(
      'not authorized',
    );
    expect(mocks.getUser).toHaveBeenCalledTimes(1);
  });
  it('preserves existing users without adding privileges', async () => {
    mocks.findUnique.mockResolvedValueOnce(user).mockResolvedValueOnce(user);
    await expect(provisionAuthenticatedLearner()).resolves.toEqual(user);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

describe('verified portal registration event', () => {
  const student = {
    ...user,
    id: 'c' + 'a'.repeat(24),
    roles: [{ role: { key: 'student' } }],
  };

  it('does not access identity provider or outbox when rollout gate is closed', async () => {
    await expect(captureAuthenticatedLearnerRegistration()).resolves.toBe(
      false,
    );
    expect(mocks.auth).not.toHaveBeenCalled();
    expect(mocks.registrationLookup).not.toHaveBeenCalled();
  });

  it('checks authenticated local student and current provider verified primary email before capture', async () => {
    mocks.registrationEnabled.mockReturnValue(true);
    mocks.findUnique.mockResolvedValue(student);
    await expect(captureAuthenticatedLearnerRegistration()).resolves.toBe(true);
    expect(mocks.getUser).toHaveBeenCalledWith(student.clerkId);
    expect(mocks.captureRegistration).toHaveBeenCalledWith(
      expect.any(Object),
      student.id,
      student.clerkId,
      identity.createdAt,
    );
    expect(mocks.registrationLookup).toHaveBeenCalledWith({
      where: { id: 'website:registration:' + student.id },
      select: { id: true },
    });
  });

  it('skips repeated visits and accounts with any non-student role', async () => {
    mocks.registrationEnabled.mockReturnValue(true);
    mocks.findUnique.mockResolvedValueOnce(student);
    mocks.registrationLookup.mockResolvedValueOnce({ id: 'existing' });
    await expect(captureAuthenticatedLearnerRegistration()).resolves.toBe(
      false,
    );
    mocks.findUnique.mockResolvedValueOnce({
      ...student,
      roles: [...student.roles, { role: { key: 'staff' } }],
    });
    await expect(captureAuthenticatedLearnerRegistration()).resolves.toBe(
      false,
    );
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(mocks.captureRegistration).not.toHaveBeenCalled();
  });

  it('does not capture unverified or inconsistent provider identity', async () => {
    mocks.registrationEnabled.mockReturnValue(true);
    mocks.findUnique.mockResolvedValue(student);
    mocks.getUser.mockResolvedValueOnce({ ...identity, id: 'different' });
    await expect(captureAuthenticatedLearnerRegistration()).resolves.toBe(
      false,
    );
    mocks.getUser.mockResolvedValueOnce({
      ...identity,
      emailAddresses: [
        {
          ...identity.emailAddresses[0],
          verification: { status: 'unverified' },
        },
      ],
    });
    await expect(captureAuthenticatedLearnerRegistration()).resolves.toBe(
      false,
    );
    expect(mocks.captureRegistration).not.toHaveBeenCalled();
  });

  it('commits verified new student role and capture together through fallback provisioning', async () => {
    mocks.registrationEnabled.mockReturnValue(true);
    mocks.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(student);
    mocks.findUniqueOrThrow.mockResolvedValue(student);
    await expect(provisionAuthenticatedLearner()).resolves.toEqual(student);
    expect(mocks.captureRegistration).toHaveBeenCalledWith(
      expect.objectContaining({ user: expect.any(Object) }),
      student.id,
      student.clerkId,
      identity.createdAt,
    );
    expect(
      mocks.captureRegistration.mock.invocationCallOrder[0],
    ).toBeGreaterThan(mocks.upsertUserRole.mock.invocationCallOrder[0]!);
    expect(mocks.transaction).toHaveBeenCalledOnce();
  });
});
