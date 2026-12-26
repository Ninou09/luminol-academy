import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  findFirst: vi.fn(),
  findMany: vi.fn(),
}));

vi.mock('@luminol/auth', () => ({
  requireUser: mocks.requireUser,
  AuthorizationError: class AuthorizationError extends Error {},
}));
vi.mock('@luminol/database', () => ({
  db: {
    cohortSessionZoomLink: {
      findFirst: mocks.findFirst,
      findMany: mocks.findMany,
    },
  },
}));

import { AuthorizationError } from '@luminol/auth';
import { POST } from '../app/schedule/[sessionId]/join/route';
import {
  getLearnerJoinableZoomSessionIds,
  getLearnerZoomParticipantUrl,
} from './learner-zoom.server';

const now = new Date('2026-12-26T19:00:00Z');
const opening = new Date('2026-12-26T19:15:00Z');
const participant = 'https://us06web.zoom.us/j/12345678901?pwd=synthetic';
const membership = {
  active: true,
  endedAt: null,
  joinedAt: { lte: now },
  enrollment: {
    userId: 'learner-1',
    status: { in: ['ACTIVE'] },
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    course: { published: true },
  },
};
const eligibleSession = {
  status: 'SCHEDULED',
  startsAt: { lte: opening },
  endsAt: { gt: now },
  cohort: {
    status: 'ACTIVE',
    course: { published: true },
    AND: [
      { OR: [{ startsAt: null }, { startsAt: { lte: opening } }] },
      { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
    ],
    enrollments: { some: membership },
  },
};
function linked(
  participantUrl: string = participant,
  enrollmentCourseId = 'course-1',
) {
  return {
    participantUrl,
    session: {
      cohort: {
        courseId: 'course-1',
        enrollments: [{ enrollment: { courseId: enrollmentCourseId } }],
      },
    },
  };
}

function request(origin: string | null = 'https://portal.example.test') {
  return new Request('https://portal.example.test/en/schedule/session-1/join', {
    method: 'POST',
    headers: origin === null ? {} : { origin },
  });
}

function params(sessionId = 'session-1') {
  return { params: Promise.resolve({ sessionId }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('LUMINOL_ZOOM_PARTICIPANT_LINKS_ENABLED', '1');
  vi.useFakeTimers();
  vi.setSystemTime(now);
  mocks.requireUser.mockResolvedValue({ id: 'learner-1' });
  mocks.findFirst.mockResolvedValue(null);
  mocks.findMany.mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('private Zoom participant entrypoint', () => {
  it('does not access authentication or new DB storage when disabled', async () => {
    vi.stubEnv('LUMINOL_ZOOM_PARTICIPANT_LINKS_ENABLED', '0');
    expect((await POST(request(), params())).status).toBe(404);
    await expect(
      getLearnerZoomParticipantUrl('session-1', now),
    ).resolves.toBeNull();
    await expect(
      getLearnerJoinableZoomSessionIds('learner-1', ['session-1'], now),
    ).resolves.toEqual([]);
    expect(mocks.requireUser).not.toHaveBeenCalled();
    expect(mocks.findFirst).not.toHaveBeenCalled();
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it.each(['https://foreign.example.test', null])(
    'rejects cross-origin or missing origin (%s) before querying',
    async (origin) => {
      const response = await POST(request(origin), params());
      expect(response.status).toBe(404);
      expect(response.headers.has('location')).toBe(false);
      expect(mocks.requireUser).not.toHaveBeenCalled();
      expect(mocks.findFirst).not.toHaveBeenCalled();
    },
  );

  it('requires a synchronized learner before accessing participant storage', async () => {
    mocks.requireUser.mockRejectedValue(new AuthorizationError());
    const response = await POST(request(), params());
    expect(response.status).toBe(404);
    expect(response.headers.has('location')).toBe(false);
    expect(mocks.findFirst).not.toHaveBeenCalled();
  });

  it('redirects only from a freshly scoped authorized POST and never returns link HTML', async () => {
    mocks.findFirst.mockResolvedValue(linked());
    const response = await POST(request(), params());
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(participant);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    expect(await response.text()).toBe('');
    expect(mocks.findFirst).toHaveBeenCalledExactlyOnceWith({
      where: { sessionId: 'session-1', session: eligibleSession },
      select: {
        participantUrl: true,
        session: {
          select: {
            cohort: {
              select: {
                courseId: true,
                enrollments: {
                  where: membership,
                  select: { enrollment: { select: { courseId: true } } },
                },
              },
            },
          },
        },
      },
    });
  });

  it('fails closed on absent, inactive, wrong-user, expired, wrong-cohort or out-of-window records', async () => {
    const response = await POST(request(), params('unknown-session'));
    expect(response.status).toBe(404);
    expect(response.headers.has('location')).toBe(false);
    expect(mocks.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { sessionId: 'unknown-session', session: eligibleSession },
      }),
    );
  });

  it('verifies course consistency even if the storage record is corrupted', async () => {
    mocks.findFirst.mockResolvedValue(linked(participant, 'other-course'));
    expect((await POST(request(), params())).status).toBe(404);
  });

  it('revalidates stored participant links and rejects a host/start link', async () => {
    mocks.findFirst.mockResolvedValue(
      linked('https://zoom.us/s/123456789?zak=host'),
    );
    const response = await POST(request(), params());
    expect(response.status).toBe(404);
    expect(response.headers.has('location')).toBe(false);
  });

  it('fails closed on malformed session identifiers before querying', async () => {
    expect((await POST(request(), params('bad/identifier'))).status).toBe(404);
    expect(mocks.requireUser).not.toHaveBeenCalled();
    expect(mocks.findFirst).not.toHaveBeenCalled();
  });

  it('hides database failure text and never emits a URL on failure', async () => {
    mocks.findFirst.mockRejectedValue(new Error(participant));
    const response = await POST(request(), params());
    expect(response.status).toBe(503);
    expect(response.headers.has('location')).toBe(false);
    expect(await response.text()).toBe('');
  });

  it('requests only session IDs for eligible list metadata, never a meeting URL', async () => {
    mocks.findMany.mockResolvedValue([
      { sessionId: 'session-1', participantUrl: participant },
    ]);
    const ids = await getLearnerJoinableZoomSessionIds(
      'learner-1',
      ['session-1'],
      now,
    );
    expect(ids).toEqual(['session-1']);
    expect(mocks.findMany).toHaveBeenCalledExactlyOnceWith({
      where: {
        sessionId: { in: ['session-1'] },
        session: eligibleSession,
      },
      select: { sessionId: true },
    });
  });

  it('remains usable with the flag enabled but the additive table unavailable', async () => {
    mocks.findMany.mockRejectedValue(new Error('table unavailable'));
    await expect(
      getLearnerJoinableZoomSessionIds('learner-1', ['session-1'], now),
    ).resolves.toEqual([]);
  });
});
