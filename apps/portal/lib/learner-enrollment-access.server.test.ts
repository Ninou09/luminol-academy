import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const lockQuery = vi.fn();
  const enrollmentFindFirst = vi.fn();
  const enrollmentFindMany = vi.fn();
  const enrollmentUpdateMany = vi.fn();
  const enrollmentFindUniqueOrThrow = vi.fn();
  const learningFindMany = vi.fn();
  const learningFindUnique = vi.fn();
  const learningUpsert = vi.fn();
  const learningCount = vi.fn();
  const lessonFindFirst = vi.fn();
  const lessonFindMany = vi.fn();
  const sessionsFindMany = vi.fn();
  const eventCreate = vi.fn();
  return {
    lockQuery,
    enrollmentFindFirst,
    enrollmentFindMany,
    enrollmentUpdateMany,
    enrollmentFindUniqueOrThrow,
    learningFindMany,
    learningFindUnique,
    learningUpsert,
    learningCount,
    lessonFindFirst,
    lessonFindMany,
    sessionsFindMany,
    eventCreate,
    db: {
      $queryRaw: lockQuery,
      enrollment: {
        findFirst: enrollmentFindFirst,
        findMany: enrollmentFindMany,
        updateMany: enrollmentUpdateMany,
        findUniqueOrThrow: enrollmentFindUniqueOrThrow,
      },
      learningRecord: {
        findMany: learningFindMany,
        findUnique: learningFindUnique,
        upsert: learningUpsert,
        count: learningCount,
      },
      lesson: { findFirst: lessonFindFirst, findMany: lessonFindMany },
      cohortSession: { findMany: sessionsFindMany },
      enrollmentStatusEvent: { create: eventCreate },
    },
  };
});

vi.mock('@luminol/database', () => ({
  db: {
    ...mocks.db,
    $transaction: (task: (tx: typeof mocks.db) => unknown) => task(mocks.db),
  },
}));
vi.mock('@luminol/auth', () => ({
  requireUser: async () => ({ id: 'learner-1' }),
  AuthorizationError: class AuthorizationError extends Error {},
}));
vi.mock('@luminol/localization', () => ({ localizeHref: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('./request-locale', () => ({ getPortalRequestLocale: vi.fn() }));

import { completeLesson } from '../app/courses/[slug]/actions';
import { getLearnerCourse, getLearnerLesson } from './course.server';
import { getLearnerSessionSchedule } from './learner-session-schedule.server';
import { searchLearnerContent } from './learning-search.server';

const now = new Date('2026-12-26T17:00:00.000Z');
const unexpired = [{ expiresAt: null }, { expiresAt: { gt: now } }];
const readable = {
  userId: 'learner-1',
  status: { in: ['ACTIVE', 'COMPLETED'] },
  OR: unexpired,
  course: { published: true },
};
const active = {
  ...readable,
  status: { in: ['ACTIVE'] },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(now);
  mocks.lockQuery.mockResolvedValue([{ id: 'enrollment-id' }]);
  mocks.enrollmentFindFirst.mockResolvedValue(null);
  mocks.enrollmentFindMany.mockResolvedValue([]);
  mocks.sessionsFindMany.mockResolvedValue([]);
  mocks.lessonFindFirst.mockResolvedValue(null);
  mocks.learningFindUnique.mockResolvedValue(null);
});

afterEach(() => vi.useRealTimers());

describe('learner paid-content authorization queries', () => {
  it('scopes direct course and lesson reads to the owner, a published course and unexpired confirmed enrollment', async () => {
    await expect(getLearnerCourse('learner-1', 'course-1')).resolves.toBeNull();
    await expect(
      getLearnerLesson('learner-1', 'course-1', 'lesson-1'),
    ).resolves.toBeNull();
    expect(mocks.enrollmentFindFirst).toHaveBeenCalledTimes(2);
    for (const [query] of mocks.enrollmentFindFirst.mock.calls) {
      expect(query.where).toEqual({
        ...readable,
        course: { published: true, slug: 'course-1' },
      });
    }
  });

  it('does not search pending, cancelled, expired or unpublished content', async () => {
    await expect(
      searchLearnerContent('learner-1', 'course'),
    ).resolves.toMatchObject({ results: [] });
    expect(mocks.enrollmentFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: readable }),
    );
  });

  it('requires active current enrollment before a lesson can be marked complete', async () => {
    const form = new FormData();
    form.set('lessonId', 'lesson-1');
    await expect(completeLesson(form)).rejects.toThrow();
    expect(mocks.lessonFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'lesson-1',
          published: true,
          module: {
            published: true,
            course: { enrollments: { some: active } },
          },
        },
      }),
    );
    expect(mocks.learningUpsert).not.toHaveBeenCalled();
  });

  it('rejects a stale or revoked enrollment before reading or writing lesson progress', async () => {
    mocks.lockQuery.mockResolvedValueOnce([]);
    const form = new FormData();
    form.set('lessonId', 'lesson-1');
    await expect(completeLesson(form)).rejects.toThrow();
    expect(mocks.lessonFindFirst).not.toHaveBeenCalled();
    expect(mocks.learningUpsert).not.toHaveBeenCalled();
    const sql = (
      mocks.lockQuery.mock.calls[0]?.[0] as TemplateStringsArray
    ).join('?');
    expect(sql).toContain('FOR UPDATE OF enrollment, course, module, lesson');
    expect(sql).toContain('enrollment."expiresAt" > CURRENT_TIMESTAMP');
    expect(sql).toContain('course."published" = true');
    expect(mocks.lockQuery.mock.calls[0]).toContain('learner-1');
    expect(mocks.lockQuery.mock.calls[0]).toContain('lesson-1');
  });

  it('keeps the active, unexpired confirmation guard on the final completion transition', async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      id: 'lesson-1',
      module: { course: { id: 'course-id', slug: 'course-1' } },
    });
    mocks.lessonFindMany.mockResolvedValue([{ id: 'lesson-1' }]);
    mocks.learningCount.mockResolvedValue(1);
    mocks.enrollmentUpdateMany.mockResolvedValue({ count: 1 });
    mocks.enrollmentFindUniqueOrThrow.mockResolvedValue({
      id: 'enrollment-id',
    });
    const form = new FormData();
    form.set('lessonId', 'lesson-1');
    await completeLesson(form);
    expect(mocks.enrollmentUpdateMany).toHaveBeenCalledWith({
      where: { ...active, courseId: 'course-id' },
      data: { status: 'COMPLETED', completedAt: now },
    });
    expect(mocks.eventCreate).toHaveBeenCalledTimes(1);
  });

  it('preserves the original completion timestamp when a learner retries an already completed lesson', async () => {
    const lesson = {
      id: 'lesson-1',
      module: { course: { id: 'course-id', slug: 'course-1' } },
    };
    mocks.lessonFindFirst.mockResolvedValue(lesson);
    mocks.lessonFindMany.mockResolvedValue([
      { id: 'lesson-1' },
      { id: 'lesson-2' },
    ]);
    mocks.learningCount.mockResolvedValue(1);
    const form = new FormData();
    form.set('lessonId', lesson.id);

    await completeLesson(form);
    const originalCompletion = mocks.learningUpsert.mock.calls[0]?.[0].create;
    expect(originalCompletion.completedAt).toEqual(now);
    expect(originalCompletion.status).toBe('COMPLETED');
    mocks.learningFindUnique.mockResolvedValue({ status: 'COMPLETED' });
    vi.setSystemTime(new Date(now.getTime() + 60_000));

    await completeLesson(form);

    expect(mocks.learningUpsert).toHaveBeenCalledTimes(1);
    expect(mocks.learningFindUnique).toHaveBeenLastCalledWith({
      where: {
        userId_courseId_lessonId: {
          userId: 'learner-1',
          courseId: 'course-id',
          lessonId: 'lesson-1',
        },
      },
      select: { status: true },
    });
    expect(mocks.enrollmentUpdateMany).not.toHaveBeenCalled();
    expect(mocks.eventCreate).not.toHaveBeenCalled();
  });

  it('still transitions an in-progress lesson and emits exactly one final enrollment event', async () => {
    mocks.learningFindUnique.mockResolvedValue({ status: 'IN_PROGRESS' });
    mocks.lessonFindFirst.mockResolvedValue({
      id: 'lesson-1',
      module: { course: { id: 'course-id', slug: 'course-1' } },
    });
    mocks.lessonFindMany.mockResolvedValue([{ id: 'lesson-1' }]);
    mocks.learningCount.mockResolvedValue(1);
    mocks.enrollmentUpdateMany.mockResolvedValue({ count: 1 });
    mocks.enrollmentFindUniqueOrThrow.mockResolvedValue({
      id: 'enrollment-id',
    });
    const form = new FormData();
    form.set('lessonId', 'lesson-1');
    await completeLesson(form);
    expect(mocks.learningUpsert).toHaveBeenCalledTimes(1);
    expect(mocks.learningUpsert.mock.calls[0]?.[0].update).toEqual({
      status: 'COMPLETED',
      progress: 100,
      completedAt: now,
      lastActivityAt: now,
    });
    expect(mocks.eventCreate).toHaveBeenCalledTimes(1);

    // An expired, cancelled or completed enrollment no longer has the
    // active write lock. No additional learning or enrollment event is made.
    mocks.lockQuery.mockResolvedValueOnce([]);
    await expect(completeLesson(form)).rejects.toThrow();
    expect(mocks.learningUpsert).toHaveBeenCalledTimes(1);
    expect(mocks.eventCreate).toHaveBeenCalledTimes(1);
  });

  it('requires active current enrollment and active membership in a planned or active cohort for future sessions', async () => {
    await expect(getLearnerSessionSchedule(now)).resolves.toMatchObject({
      upcoming: [],
      past: [],
    });
    expect(mocks.sessionsFindMany).toHaveBeenCalledTimes(2);
    expect(mocks.sessionsFindMany).toHaveBeenNthCalledWith(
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
                enrollment: active,
              },
            },
          },
        },
        take: 100,
        orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
      }),
    );
    expect(mocks.sessionsFindMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {
          OR: [{ status: { not: 'SCHEDULED' } }, { endsAt: { lte: now } }],
          cohort: {
            enrollments: { some: { enrollment: { userId: 'learner-1' } } },
          },
        },
        take: 100,
        orderBy: [{ startsAt: 'desc' }, { id: 'desc' }],
      }),
    );
  });
});
