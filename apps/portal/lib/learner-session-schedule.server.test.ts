import { describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  findMany: vi.fn(),
  joinable: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('@luminol/auth', () => ({ requireUser: mocks.requireUser }));
vi.mock('@luminol/database', () => ({
  db: { cohortSession: { findMany: mocks.findMany } },
}));
vi.mock('./learner-zoom.server', () => ({
  getLearnerJoinableZoomSessionIds: mocks.joinable,
}));
import { getLearnerSessionSchedule } from './learner-session-schedule.server';
import { getLearnerEnrollmentAccessWhere } from './learner-enrollment-access';
describe('learner schedule membership boundary', () => {
  it('requires active current membership for upcoming entries but keeps own history', async () => {
    const now = new Date('2026-12-29T10:00:00Z');
    mocks.requireUser.mockResolvedValue({ id: 'learner-a' });
    mocks.findMany.mockResolvedValue([]);
    mocks.joinable.mockResolvedValue([]);
    await expect(getLearnerSessionSchedule(now)).resolves.toEqual({
      upcoming: [],
      past: [],
      joinableSessionIds: [],
      limit: 100,
    });
    expect(mocks.findMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: {
          status: 'SCHEDULED',
          endsAt: { gt: now },
          cohort: {
            status: { in: ['PLANNED', 'ACTIVE'] },
            enrollments: {
              some: {
                active: true,
                endedAt: null,
                joinedAt: { lte: now },
                enrollment: getLearnerEnrollmentAccessWhere(
                  'learner-a',
                  now,
                  'active',
                ),
              },
            },
          },
        },
      }),
    );
    expect(mocks.findMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {
          OR: [{ status: { not: 'SCHEDULED' } }, { endsAt: { lte: now } }],
          cohort: {
            enrollments: { some: { enrollment: { userId: 'learner-a' } } },
          },
        },
      }),
    );
    expect(mocks.joinable).toHaveBeenCalledExactlyOnceWith(
      'learner-a',
      [],
      now,
    );
  });
});
