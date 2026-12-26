import 'server-only';

import { requireUser } from '@luminol/auth';
import { db, type Prisma } from '@luminol/database';
import {
  isZoomParticipantLinksEnabled,
  normalizeZoomParticipantUrl,
  zoomParticipantJoinWindowEnd,
} from '@luminol/professional';

import { getLearnerEnrollmentAccessWhere } from './learner-enrollment-access';

function activeMembership(userId: string, now: Date) {
  return {
    active: true,
    endedAt: null,
    joinedAt: { lte: now },
    enrollment: getLearnerEnrollmentAccessWhere(userId, now, 'active'),
  } satisfies Prisma.CohortEnrollmentWhereInput;
}

function joinableSessionScope(
  userId: string,
  now: Date,
): Prisma.CohortSessionWhereInput {
  const openingWindow = zoomParticipantJoinWindowEnd(now);
  return {
    status: 'SCHEDULED',
    startsAt: { lte: openingWindow },
    endsAt: { gt: now },
    cohort: {
      status: 'ACTIVE',
      course: { published: true },
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: openingWindow } }] },
        { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      ],
      enrollments: { some: activeMembership(userId, now) },
    },
  };
}

/**
 * Metadata only. The caller has already authenticated the learner; no meeting
 * URL is selected or returned. This must not touch the new table if disabled.
 */
export async function getLearnerJoinableZoomSessionIds(
  userId: string,
  sessionIds: string[],
  now: Date,
): Promise<string[]> {
  if (!isZoomParticipantLinksEnabled(process.env) || sessionIds.length === 0)
    return [];
  try {
    const links = await db.cohortSessionZoomLink.findMany({
      where: {
        sessionId: { in: sessionIds },
        session: joinableSessionScope(userId, now),
      },
      select: { sessionId: true },
    });
    return links.map(({ sessionId }) => sessionId);
  } catch {
    // Preserve the existing schedule if the deployment is not ready.
    // Never log a Prisma error that could contain sensitive data.
    return [];
  }
}

/** Server-only, fresh authorization before the participant redirect. */
export async function getLearnerZoomParticipantUrl(
  sessionId: string,
  now = new Date(),
): Promise<string | null> {
  if (
    !isZoomParticipantLinksEnabled(process.env) ||
    !/^[A-Za-z0-9_-]{1,128}$/u.test(sessionId)
  ) {
    return null;
  }

  const user = await requireUser();
  const link = await db.cohortSessionZoomLink.findFirst({
    where: {
      sessionId,
      session: joinableSessionScope(user.id, now),
    },
    select: {
      participantUrl: true,
      session: {
        select: {
          cohort: {
            select: {
              courseId: true,
              enrollments: {
                where: activeMembership(user.id, now),
                select: { enrollment: { select: { courseId: true } } },
              },
            },
          },
        },
      },
    },
  });
  if (!link) return null;
  const cohort = link.session.cohort;
  if (
    !cohort.enrollments.some(
      ({ enrollment }) => enrollment.courseId === cohort.courseId,
    )
  ) {
    return null;
  }
  return normalizeZoomParticipantUrl(link.participantUrl);
}
