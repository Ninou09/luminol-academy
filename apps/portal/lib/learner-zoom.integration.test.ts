import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ requireUser: vi.fn() }));
vi.mock('@luminol/auth', () => ({ requireUser: mocks.requireUser }));

import { db } from '@luminol/database';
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
    await db.user.deleteMany({ where: { id: { in: Object.values(userIds) } } });
    await db.course.deleteMany({ where: { id: courseId } });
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
});
