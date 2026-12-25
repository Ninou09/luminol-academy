import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const auth = vi.fn();
  const getUser = vi.fn();
  const findUnique = vi.fn();
  const createMany = vi.fn();
  const findUniqueOrThrow = vi.fn();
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
    $transaction: mocks.transaction,
  },
}));
import { provisionAuthenticatedLearner } from './index';

const user = {
  id: 'local-student',
  clerkId: 'clerk-current',
  deletedAt: null,
  roles: [],
};
const identity = {
  id: 'clerk-current',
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
});
describe('first learner visit', () => {
  it('creates only a student from verified provider details', async () => {
    mocks.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(user);
    await expect(provisionAuthenticatedLearner()).resolves.toEqual(user);
    expect(mocks.createMany).toHaveBeenCalledWith({
      data: {
        clerkId: 'clerk-current',
        email: 'learner@example.test',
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
