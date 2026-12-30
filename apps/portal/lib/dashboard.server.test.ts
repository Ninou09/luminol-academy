import { describe, it, expect, vi } from 'vitest';
import { getLearnerDashboard } from './dashboard.server';
const mock = vi.hoisted(() => ({
  enrollment: vi.fn(),
  learning: vi.fn(),
  certificate: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('@luminol/database', () => ({
  db: {
    enrollment: { findMany: mock.enrollment },
    learningRecord: { findMany: mock.learning },
    certificate: { findMany: mock.certificate },
  },
}));
describe('learner historical dashboard ownership', () => {
  it('reads only the supplied authenticated student, including unavailable history', async () => {
    const now = new Date('2027-01-01T00:00:00Z');
    mock.enrollment.mockResolvedValue([
      {
        id: 'withdrawn',
        status: 'CANCELLED',
        enrolledAt: now,
        startedAt: null,
        completedAt: null,
        expiresAt: null,
        course: {
          id: 'course',
          slug: 'course',
          title: 'Synthetic course',
          published: true,
          modules: [],
        },
      },
    ]);
    mock.learning.mockResolvedValue([]);
    mock.certificate.mockResolvedValue([]);
    const result = await getLearnerDashboard('student-only', now);
    for (const read of [mock.enrollment, mock.learning, mock.certificate])
      expect(read).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 'student-only' } }),
      );
    expect(result.courses).toHaveLength(1);
    expect(result.courses[0]?.status).toBe('CANCELLED');
    expect(result.summary.activeCourses).toBe(0);
  });
});
