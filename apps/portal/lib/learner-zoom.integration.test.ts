import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  requirePermission: vi.fn(),
}));
vi.mock('@luminol/auth', () => ({
  requireUser: mocks.requireUser,
  requirePermission: mocks.requirePermission,
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { db } from '@luminol/database';
import { transitionEnrollmentStatus } from '../../admin/app/enrollments/actions';
import { getLearnerLesson } from './course.server';
import { searchLearnerContent } from './learning-search.server';
import { getLearnerSessionSchedule } from './learner-session-schedule.server';
import {
  getLearnerJoinableZoomSessionIds,
  getLearnerZoomParticipantUrl,
} from './learner-zoom.server';

// The repository's CI provides an isolated local PostgreSQL database. Never
// run this fixture against a configured production/remote connection.
const testUrl = process.env.TEST_DATABASE_URL;
const isLocalTestDatabase = (() => {
  if (!testUrl || testUrl !== process.env.DATABASE_URL) return false;
  try {
    return ['localhost', '127.0.0.1', '[::1]'].includes(
      new URL(testUrl).hostname,
    );
  } catch {
    return false;
  }
})();
const suite = isLocalTestDatabase ? describe : describe.skip;
const suffix = `zoom-${process.pid}-${Date.now()}`;
const courseId = `course-${suffix}`;
const cohortId = `cohort-${suffix}`;
const otherCohortId = `other-cohort-${suffix}`;
const sessionId = `session-${suffix}`;
const ownerId = `owner-${suffix}`;
const secondCourseId = `second-course-${suffix}`;
const lessonSlug = `lesson-${suffix}`;
const secondLessonSlug = `second-lesson-${suffix}`;
const now = new Date('2026-12-26T19:00:00Z');
const start = new Date('2026-12-26T19:10:00Z');
const end = new Date('2026-12-26T20:00:00Z');
const joinedAt = new Date('2026-12-20T08:00:00Z');
const url = 'https://zoom.us/j/12345678901?pwd=synthetic-fixture';
const userIds = {
  active: `active-${suffix}`,
  pending: `pending-${suffix}`,
  expired: `expired-${suffix}`,
  other: `other-${suffix}`,
  completed: `completed-${suffix}`,
  inactive: `inactive-${suffix}`,
};

suite('Zoom participant link persistence and actual enrollment query', () => {
  beforeAll(async () => {
    vi.stubEnv('LUMINOL_ZOOM_PARTICIPANT_LINKS_ENABLED', '1');
    await db.course.create({
      data: {
        id: courseId,
        sanityId: courseId,
        slug: courseId,
        title: 'Synthetic zoom fixture',
        published: true,
      },
    });
    await db.cohort.createMany({
      data: [
        { id: cohortId, courseId, name: 'Cohort fixture', status: 'ACTIVE' },
        {
          id: otherCohortId,
          courseId,
          name: 'Other cohort fixture',
          status: 'ACTIVE',
        },
      ],
    });
    await db.user.createMany({
      data: Object.values(userIds).map((id) => ({
        id,
        clerkId: id,
        email: `${id}@example.test`,
      })),
    });
    for (const [kind, userId] of Object.entries(userIds)) {
      const status =
        kind === 'pending'
          ? 'PENDING'
          : kind === 'completed'
            ? 'COMPLETED'
            : 'ACTIVE';
      const enrollment = await db.enrollment.create({
        data: {
          userId,
          courseId,
          status,
          expiresAt: kind === 'expired' ? now : null,
        },
        select: { id: true },
      });
      await db.cohortEnrollment.create({
        data: {
          enrollmentId: enrollment.id,
          cohortId: kind === 'other' ? otherCohortId : cohortId,
          active: kind !== 'inactive',
          joinedAt,
          endedAt: kind === 'inactive' ? now : null,
        },
      });
    }
    await db.cohortSession.create({
      data: {
        id: sessionId,
        cohortId,
        startsAt: start,
        endsAt: end,
        timeZone: 'Africa/Algiers',
        status: 'SCHEDULED',
      },
    });
    await db.cohortSessionZoomLink.create({
      data: { sessionId, participantUrl: url },
    });
  });

  afterAll(async () => {
    await db.cohortSession.deleteMany({ where: { id: sessionId } });
    await db.cohortEnrollment.deleteMany({
      where: { cohortId: { in: [cohortId, otherCohortId] } },
    });
    await db.enrollment.deleteMany({
      where: { userId: { in: Object.values(userIds) } },
    });
    await db.cohort.deleteMany({
      where: { id: { in: [cohortId, otherCohortId] } },
    });
    await db.user.deleteMany({
      where: { id: { in: [...Object.values(userIds), ownerId] } },
    });
    await db.course.deleteMany({
      where: { id: { in: [courseId, secondCourseId] } },
    });
    vi.unstubAllEnvs();
  });

  it('resolves an eligible participant within the opening window', async () => {
    mocks.requireUser.mockResolvedValue({ id: userIds.active });
    await expect(getLearnerZoomParticipantUrl(sessionId, now)).resolves.toBe(
      url,
    );
    await expect(
      getLearnerJoinableZoomSessionIds(userIds.active, [sessionId], now),
    ).resolves.toEqual([sessionId]);
  });

  it.each(['pending', 'expired', 'other', 'completed', 'inactive'] as const)(
    'denies the %s learner at the actual database boundary',
    async (kind) => {
      mocks.requireUser.mockResolvedValue({ id: userIds[kind] });
      await expect(
        getLearnerZoomParticipantUrl(sessionId, now),
      ).resolves.toBeNull();
      await expect(
        getLearnerJoinableZoomSessionIds(userIds[kind], [sessionId], now),
      ).resolves.toEqual([]);
    },
  );

  it('opens at the exact fifteen-minute boundary and closes at the end', async () => {
    mocks.requireUser.mockResolvedValue({ id: userIds.active });
    const opens = new Date(start.getTime() - 15 * 60_000);
    await expect(
      getLearnerZoomParticipantUrl(sessionId, new Date(opens.getTime() - 1)),
    ).resolves.toBeNull();
    await expect(getLearnerZoomParticipantUrl(sessionId, opens)).resolves.toBe(
      url,
    );
    await expect(getLearnerZoomParticipantUrl(sessionId, start)).resolves.toBe(
      url,
    );
    await expect(
      getLearnerZoomParticipantUrl(sessionId, end),
    ).resolves.toBeNull();
  });

  it('denies a cancelled session or inactive cohort and retains the original link safely', async () => {
    mocks.requireUser.mockResolvedValue({ id: userIds.active });
    await db.cohort.update({
      where: { id: cohortId },
      data: { status: 'PLANNED' },
    });
    try {
      await expect(
        getLearnerZoomParticipantUrl(sessionId, now),
      ).resolves.toBeNull();
    } finally {
      await db.cohort.update({
        where: { id: cohortId },
        data: { status: 'ACTIVE' },
      });
    }
    await db.cohortSession.update({
      where: { id: sessionId },
      data: { status: 'CANCELLED' },
    });
    try {
      await expect(
        getLearnerZoomParticipantUrl(sessionId, now),
      ).resolves.toBeNull();
    } finally {
      await db.cohortSession.update({
        where: { id: sessionId },
        data: { status: 'SCHEDULED' },
      });
    }
  });

  it('rejects host links at the database constraint and prevents link reuse for a missing session', async () => {
    await expect(
      db.cohortSessionZoomLink.update({
        where: { sessionId },
        data: { participantUrl: 'https://zoom.us/s/123456789?zak=host' },
      }),
    ).rejects.toThrow();
    await expect(
      db.cohortSessionZoomLink.create({
        data: { sessionId: `missing-${suffix}`, participantUrl: url },
      }),
    ).rejects.toThrow();
    mocks.requireUser.mockResolvedValue({ id: userIds.active });
    await expect(getLearnerZoomParticipantUrl(sessionId, now)).resolves.toBe(
      url,
    );
  });
  it('applies the existing staff compatibility transitions to course reads, search, calendar and participant links without affecting another learner', async () => {
    await db.user.create({
      data: { id: ownerId, clerkId: ownerId, email: `${ownerId}@example.test` },
    });
    const addLesson = (id: string, slug: string, title: string) =>
      db.courseModule.create({
        data: {
          courseId: id,
          title,
          position: 1,
          published: true,
          lessons: { create: { slug, title, position: 1, published: true } },
        },
      });
    await addLesson(courseId, lessonSlug, 'Synthetic lifecycle sentinel Alpha');
    await db.course.create({
      data: {
        id: secondCourseId,
        sanityId: secondCourseId,
        slug: secondCourseId,
        title: 'Synthetic second course',
        published: true,
      },
    });
    await addLesson(
      secondCourseId,
      secondLessonSlug,
      'Synthetic lifecycle sentinel Beta',
    );
    await db.enrollment.create({
      data: {
        userId: userIds.active,
        courseId: secondCourseId,
        status: 'ACTIVE',
      },
    });
    const record = await db.enrollment.findUniqueOrThrow({
      where: { userId_courseId: { userId: userIds.pending, courseId } },
    });
    const form = (toStatus: string, confirm = false) => {
      const input = new FormData();
      input.set('enrollmentId', record.id);
      input.set('toStatus', toStatus);
      if (confirm) input.set('accessConfirmation', 'confirmed');
      return input;
    };
    const expectAccess = async (userId: string, allowed: boolean) => {
      mocks.requireUser.mockResolvedValue({ id: userId });
      const lesson = await getLearnerLesson(userId, courseId, lessonSlug);
      expect(Boolean(lesson)).toBe(allowed);
      const search = await searchLearnerContent(
        userId,
        'Synthetic lifecycle sentinel Alpha',
      );
      expect(
        search.results.some((item) => item.lessonSlug === lessonSlug),
      ).toBe(allowed);
      const schedule = await getLearnerSessionSchedule(now);
      expect(schedule.upcoming.some((item) => item.id === sessionId)).toBe(
        allowed,
      );
      expect(schedule.joinableSessionIds.includes(sessionId)).toBe(allowed);
      await expect(getLearnerZoomParticipantUrl(sessionId, now)).resolves.toBe(
        allowed ? url : null,
      );
    };
    mocks.requirePermission.mockResolvedValue({ id: ownerId });
    await expectAccess(userIds.pending, false);
    await expect(transitionEnrollmentStatus(form('ACTIVE'))).rejects.toThrow(
      'Confirm payment or approved access',
    );
    expect(
      await db.enrollmentStatusEvent.count({
        where: { enrollmentId: record.id },
      }),
    ).toBe(0);
    await expectAccess(userIds.pending, false);
    const activations = await Promise.allSettled([
      transitionEnrollmentStatus(form('ACTIVE', true)),
      transitionEnrollmentStatus(form('ACTIVE', true)),
    ]);
    expect(
      activations.filter(({ status }) => status === 'fulfilled'),
    ).toHaveLength(1);
    await expectAccess(userIds.pending, true);
    await expect(
      getLearnerLesson(userIds.pending, secondCourseId, secondLessonSlug),
    ).resolves.toBeNull();
    expect(
      (
        await searchLearnerContent(
          userIds.pending,
          'Synthetic lifecycle sentinel Beta',
        )
      ).results.some((item) => item.lessonSlug === secondLessonSlug),
    ).toBe(false);
    await expectAccess(userIds.active, true);
    expect(
      await getLearnerLesson(userIds.active, secondCourseId, secondLessonSlug),
    ).not.toBeNull();
    const revocations = await Promise.allSettled([
      transitionEnrollmentStatus(form('CANCELLED')),
      transitionEnrollmentStatus(form('CANCELLED')),
    ]);
    expect(
      revocations.filter(({ status }) => status === 'fulfilled'),
    ).toHaveLength(1);
    await expectAccess(userIds.pending, false);
    await expectAccess(userIds.active, true);
    expect(
      await getLearnerLesson(userIds.active, secondCourseId, secondLessonSlug),
    ).not.toBeNull();
    expect(
      await db.enrollmentStatusEvent.findMany({
        where: { enrollmentId: record.id },
        select: { actorUserId: true, fromStatus: true, toStatus: true },
        orderBy: { createdAt: 'asc' },
      }),
    ).toEqual([
      { actorUserId: ownerId, fromStatus: 'PENDING', toStatus: 'ACTIVE' },
      { actorUserId: ownerId, fromStatus: 'ACTIVE', toStatus: 'CANCELLED' },
    ]);
    expect(mocks.requirePermission).toHaveBeenCalledWith('academy:manage');
  }, 30000);
});
