import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const requirePermission = vi.fn();
  const learner = vi.fn();
  const course = vi.fn();
  const enrollment = vi.fn();
  const create = vi.fn();
  const updateMany = vi.fn();
  const event = vi.fn();
  const tx = {
    user: { findFirst: learner },
    course: { findFirst: course },
    enrollment: { findUnique: enrollment, create, updateMany },
    enrollmentStatusEvent: { create: event },
  };
  return {
    requirePermission,
    learner,
    course,
    enrollment,
    create,
    updateMany,
    event,
    transaction: vi.fn((task: (arg: typeof tx) => unknown) => task(tx)),
  };
});

vi.mock('@luminol/auth', () => ({
  requirePermission: mocks.requirePermission,
}));
vi.mock('@luminol/database', () => ({
  db: { $transaction: mocks.transaction },
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { createEnrollment, transitionEnrollmentStatus } from './actions';

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const newEnrollment = { userId: 'learner-1', courseId: 'course-1' };
const pendingEnrollment = {
  id: 'existing',
  status: 'PENDING',
  startedAt: null,
};
const activation = { enrollmentId: 'existing', toStatus: 'ACTIVE' };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requirePermission.mockResolvedValue({ id: 'administrator-1' });
  mocks.learner.mockResolvedValue({ id: 'learner-1' });
  mocks.course.mockResolvedValue({ id: 'course-1' });
  mocks.enrollment.mockResolvedValue(null);
  mocks.create.mockResolvedValue({ id: 'new-id' });
  mocks.updateMany.mockResolvedValue({ count: 1 });
});

describe('compatibility staff enrollment confirmation', () => {
  it('creates a PENDING record by default without granting paid material', async () => {
    await createEnrollment(form(newEnrollment));
    expect(mocks.requirePermission).toHaveBeenCalledWith('academy:manage');
    expect(mocks.create).toHaveBeenCalledWith({
      data: { ...newEnrollment, status: 'PENDING' },
      select: { id: true },
    });
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.event).toHaveBeenCalledExactlyOnceWith({
      data: {
        enrollmentId: 'new-id',
        actorUserId: 'administrator-1',
        fromStatus: null,
        toStatus: 'PENDING',
      },
    });
  });

  it('allows explicit staff confirmation at creation and records both lifecycle events', async () => {
    await createEnrollment(
      form({ ...newEnrollment, accessConfirmation: 'confirmed' }),
    );
    expect(mocks.create).toHaveBeenCalledWith({
      data: { ...newEnrollment, status: 'PENDING' },
      select: { id: true },
    });
    expect(mocks.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 'new-id', status: 'PENDING' }),
        data: expect.objectContaining({ status: 'ACTIVE' }),
      }),
    );
    expect(mocks.event).toHaveBeenNthCalledWith(1, {
      data: {
        enrollmentId: 'new-id',
        actorUserId: 'administrator-1',
        fromStatus: null,
        toStatus: 'PENDING',
      },
    });
    expect(mocks.event).toHaveBeenNthCalledWith(2, {
      data: {
        enrollmentId: 'new-id',
        actorUserId: 'administrator-1',
        fromStatus: 'PENDING',
        toStatus: 'ACTIVE',
      },
    });
  });

  it('lets staff confirm an existing PENDING learner-course record without duplicating enrollment', async () => {
    mocks.enrollment.mockResolvedValue(pendingEnrollment);
    await createEnrollment(
      form({ ...newEnrollment, accessConfirmation: 'confirmed' }),
    );
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 'existing', status: 'PENDING' }),
      }),
    );
    expect(mocks.event).toHaveBeenCalledExactlyOnceWith({
      data: {
        enrollmentId: 'existing',
        actorUserId: 'administrator-1',
        fromStatus: 'PENDING',
        toStatus: 'ACTIVE',
      },
    });
  });

  it('rejects duplicate existing enrollment when it has not been explicitly confirmed', async () => {
    mocks.enrollment.mockResolvedValue(pendingEnrollment);
    await expect(createEnrollment(form(newEnrollment))).rejects.toThrow();
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it.each(['ACTIVE', 'COMPLETED', 'CANCELLED'] as const)(
    'does not alter an existing %s record through the create form',
    async (status) => {
      mocks.enrollment.mockResolvedValue({ ...pendingEnrollment, status });
      await expect(
        createEnrollment(
          form({ ...newEnrollment, accessConfirmation: 'confirmed' }),
        ),
      ).rejects.toThrow();
      expect(mocks.create).not.toHaveBeenCalled();
      expect(mocks.updateMany).not.toHaveBeenCalled();
      expect(mocks.event).not.toHaveBeenCalled();
    },
  );

  it('requires explicit staff confirmation before a PENDING→ACTIVE transition', async () => {
    mocks.enrollment.mockResolvedValue(pendingEnrollment);
    await expect(transitionEnrollmentStatus(form(activation))).rejects.toThrow(
      'Confirm payment or approved access',
    );
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.event).not.toHaveBeenCalled();
  });

  it('rechecks the current learner, published course, expiry and status atomically before activation', async () => {
    mocks.enrollment.mockResolvedValue(pendingEnrollment);
    await transitionEnrollmentStatus(
      form({ ...activation, accessConfirmation: 'confirmed' }),
    );
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'existing',
        status: 'PENDING',
        user: { deletedAt: null },
        course: { published: true },
        OR: [{ expiresAt: null }, { expiresAt: { gt: expect.any(Date) } }],
      },
      data: {
        status: 'ACTIVE',
        startedAt: expect.any(Date),
        completedAt: null,
      },
    });
    expect(mocks.event).toHaveBeenCalledTimes(1);
  });

  it('rejects a stale, expired, deleted-learner or unpublished-course activation instead of writing an audit event', async () => {
    mocks.enrollment.mockResolvedValue(pendingEnrollment);
    mocks.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      transitionEnrollmentStatus(
        form({ ...activation, accessConfirmation: 'confirmed' }),
      ),
    ).rejects.toThrow();
    expect(mocks.event).not.toHaveBeenCalled();
  });

  it('preserves the existing cancellation path without demanding a payment attestation', async () => {
    mocks.enrollment.mockResolvedValue(pendingEnrollment);
    await transitionEnrollmentStatus(
      form({ enrollmentId: 'existing', toStatus: 'CANCELLED' }),
    );
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: 'existing', status: 'PENDING' },
      data: { status: 'CANCELLED' },
    });
    expect(mocks.event).toHaveBeenCalledTimes(1);
  });

  it('preserves the existing completed-enrollment reopening workflow', async () => {
    mocks.enrollment.mockResolvedValue({
      ...pendingEnrollment,
      status: 'COMPLETED',
    });
    await transitionEnrollmentStatus(form(activation));
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: 'existing', status: 'COMPLETED' },
      data: {
        status: 'ACTIVE',
        startedAt: expect.any(Date),
        completedAt: null,
      },
    });
    expect(mocks.event).toHaveBeenCalledTimes(1);
  });

  it('does not allow a malformed confirmation value or an unauthorized actor to write records', async () => {
    await expect(
      createEnrollment(form({ ...newEnrollment, accessConfirmation: 'true' })),
    ).rejects.toThrow();
    expect(mocks.transaction).not.toHaveBeenCalled();

    mocks.requirePermission.mockRejectedValue(new Error('Unauthorized'));
    await expect(
      createEnrollment(
        form({ ...newEnrollment, accessConfirmation: 'confirmed' }),
      ),
    ).rejects.toThrow('Unauthorized');
    await expect(
      transitionEnrollmentStatus(
        form({ ...activation, accessConfirmation: 'confirmed' }),
      ),
    ).rejects.toThrow('Unauthorized');
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
