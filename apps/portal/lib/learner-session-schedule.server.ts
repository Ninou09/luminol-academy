import 'server-only';

import { requireUser } from '@luminol/auth';
import { db, type Prisma } from '@luminol/database';

import { getLearnerEnrollmentAccessWhere } from './learner-enrollment-access';
import { getLearnerJoinableZoomSessionIds } from './learner-zoom.server';
import {
  splitLearnerSessionSchedule,
  type LearnerSessionScheduleItem,
} from './learner-session-schedule';

const SESSION_LIMIT = 100;

export async function getLearnerSessionSchedule(now = new Date()) {
  const user = await requireUser();

  const select = {
    id: true,
    title: true,
    status: true,
    startsAt: true,
    endsAt: true,
    timeZone: true,
    cohort: {
      select: {
        id: true,
        name: true,
        course: {
          select: { id: true, title: true },
        },
      },
    },
    attendance: {
      where: {
        cohortEnrollment: {
          enrollment: { userId: user.id },
        },
      },
      take: 1,
      orderBy: [{ recordedAt: 'desc' }, { id: 'desc' }],
      select: {
        status: true,
        recordedAt: true,
      },
    },
  } satisfies Prisma.CohortSessionSelect;
  // Keep the nearest future/live sessions from being crowded out by old or distant records.
  const [upcoming, past] = await Promise.all([
    db.cohortSession.findMany({
      where: {
        status: 'SCHEDULED',
        endsAt: { gt: now },
        cohort: {
          status: { in: ['PLANNED', 'ACTIVE'] },
          enrollments: {
            some: {
              active: true,
              enrollment: getLearnerEnrollmentAccessWhere(
                user.id,
                now,
                'active',
              ),
            },
          },
        },
      },
      take: SESSION_LIMIT,
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
      select,
    }),
    db.cohortSession.findMany({
      where: {
        OR: [{ status: { not: 'SCHEDULED' } }, { endsAt: { lte: now } }],
        cohort: { enrollments: { some: { enrollment: { userId: user.id } } } },
      },
      take: SESSION_LIMIT,
      orderBy: [{ startsAt: 'desc' }, { id: 'desc' }],
      select,
    }),
  ]);
  const sessions = [...upcoming, ...past];

  const projected: LearnerSessionScheduleItem[] = sessions.map((session) => {
    const attendance = session.attendance[0] ?? null;
    return {
      id: session.id,
      title: session.title,
      status: session.status,
      startsAt: session.startsAt,
      endsAt: session.endsAt,
      timeZone: session.timeZone,
      cohort: {
        id: session.cohort.id,
        name: session.cohort.name,
      },
      course: {
        id: session.cohort.course.id,
        title: session.cohort.course.title,
      },
      attendanceStatus: attendance?.status ?? null,
      attendanceRecordedAt: attendance?.recordedAt ?? null,
    };
  });

  const joinableSessionIds = await getLearnerJoinableZoomSessionIds(
    user.id,
    upcoming.map(({ id }) => id),
    now,
  );
  return {
    ...splitLearnerSessionSchedule(projected, now),
    joinableSessionIds,
    limit: SESSION_LIMIT,
  };
}
