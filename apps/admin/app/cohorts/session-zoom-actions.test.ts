import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const authorize = vi.fn();
  const queryRaw = vi.fn();
  const upsert = vi.fn();
  const deleteMany = vi.fn();
  const findMany = vi.fn();
  const audit = vi.fn();
  const tx = {
    $queryRaw: queryRaw,
    cohortSessionZoomLink: { upsert, deleteMany },
  };
  return {
    authorize,
    queryRaw,
    upsert,
    deleteMany,
    findMany,
    audit,
    transaction: vi.fn((task: (arg: typeof tx) => unknown) => task(tx)),
    tx,
  };
});

vi.mock('@luminol/auth', () => ({
  requirePlatformPermission: mocks.authorize,
}));
vi.mock('@luminol/database', () => ({
  db: {
    $transaction: mocks.transaction,
    cohortSessionZoomLink: { findMany: mocks.findMany },
  },
}));
vi.mock('../../lib/cohort-delivery-audit.server', () => ({
  auditCohortDelivery: mocks.audit,
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { getCohortZoomLinksStatus } from '../../lib/cohort-zoom-links.server';
import {
  removeCohortSessionZoomLink,
  setCohortSessionZoomLink,
} from './session-actions';

const url = 'https://us06web.zoom.us/j/12345678901?pwd=synthetic';
const now = new Date('2026-12-26T19:00:00Z');

function form(participantUrl: string = url) {
  const formData = new FormData();
  formData.set('cohortId', 'cohort-1');
  formData.set('sessionId', 'session-1');
  formData.set('participantUrl', participantUrl);
  return formData;
}
function scopedSession(endsAt = new Date('2026-12-26T20:00:00Z')) {
  mocks.queryRaw.mockResolvedValueOnce([
    { id: 'cohort-1', startsAt: null, endsAt: null },
  ]);
  mocks.queryRaw.mockResolvedValueOnce([
    { id: 'session-1', status: 'SCHEDULED', endsAt },
  ]);
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('LUMINOL_ZOOM_PARTICIPANT_LINKS_ENABLED', '1');
  vi.useFakeTimers();
  vi.setSystemTime(now);
  mocks.authorize.mockResolvedValue({ id: 'administrator-1' });
  mocks.transaction.mockImplementation(
    (task: (arg: typeof mocks.tx) => unknown) => task(mocks.tx),
  );
  mocks.upsert.mockResolvedValue({ sessionId: 'session-1' });
  mocks.deleteMany.mockResolvedValue({ count: 1 });
  mocks.findMany.mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('owner-only compatibility Zoom configuration', () => {
  it('does not touch auth or new DB storage when disabled', async () => {
    vi.stubEnv('LUMINOL_ZOOM_PARTICIPANT_LINKS_ENABLED', '0');
    await expect(setCohortSessionZoomLink(form())).rejects.toThrow('disabled');
    await expect(removeCohortSessionZoomLink(form())).rejects.toThrow(
      'disabled',
    );
    await expect(getCohortZoomLinksStatus(['session-1'])).resolves.toEqual({
      available: false,
      assignedSessionIds: [],
    });
    expect(mocks.authorize).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it('requires the platform academy-management permission before writes', async () => {
    mocks.authorize.mockRejectedValue(new Error('Unauthorized'));
    await expect(setCohortSessionZoomLink(form())).rejects.toThrow(
      'Unauthorized',
    );
    await expect(removeCohortSessionZoomLink(form())).rejects.toThrow(
      'Unauthorized',
    );
    expect(mocks.authorize).toHaveBeenCalledWith('academy:manage');
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('rejects a host/start link before entering a DB transaction', async () => {
    await expect(
      setCohortSessionZoomLink(form('https://zoom.us/s/123456789?zak=host')),
    ).rejects.toThrow('participant');
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('writes to the exact locked scheduled session, returns no URL, and audits only identifiers', async () => {
    scopedSession();
    await expect(setCohortSessionZoomLink(form())).resolves.toBeUndefined();
    expect(mocks.queryRaw.mock.calls[0]?.[1]).toBe('cohort-1');
    expect(mocks.queryRaw.mock.calls[1]?.slice(1)).toEqual([
      'session-1',
      'cohort-1',
    ]);
    expect(mocks.upsert).toHaveBeenCalledExactlyOnceWith({
      where: { sessionId: 'session-1' },
      create: { sessionId: 'session-1', participantUrl: url },
      update: { participantUrl: url },
      select: { sessionId: true },
    });
    expect(mocks.audit).toHaveBeenCalledExactlyOnceWith(
      mocks.tx,
      'administrator-1',
      'cohort-1',
      'cohort_session.zoom_participant_link_set',
      'cohortSession',
      'session-1',
    );
    expect(JSON.stringify(mocks.audit.mock.calls[0]?.slice(1))).not.toContain(
      url,
    );
  });

  it('denies a session not owned by the submitted cohort or not scheduled', async () => {
    mocks.queryRaw.mockResolvedValueOnce([
      { id: 'cohort-1', startsAt: null, endsAt: null },
    ]);
    mocks.queryRaw.mockResolvedValueOnce([]);
    await expect(setCohortSessionZoomLink(form())).rejects.toThrow(
      'scheduled session',
    );
    expect(mocks.upsert).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
  });

  it('denies assignment after the session end', async () => {
    scopedSession(now);
    await expect(setCohortSessionZoomLink(form())).rejects.toThrow(
      'scheduled session',
    );
    expect(mocks.upsert).not.toHaveBeenCalled();
  });

  it('never returns a raw participant URL from an unexpected database error', async () => {
    scopedSession();
    mocks.upsert.mockRejectedValue(new Error(url));
    await expect(setCohortSessionZoomLink(form())).rejects.toThrow(
      'Could not save participant link for this scheduled session',
    );
    expect(mocks.audit).not.toHaveBeenCalled();
  });

  it('removes the exact link and records an audit event without link text', async () => {
    scopedSession();
    await removeCohortSessionZoomLink(form());
    expect(mocks.deleteMany).toHaveBeenCalledExactlyOnceWith({
      where: { sessionId: 'session-1' },
    });
    expect(mocks.audit).toHaveBeenCalledExactlyOnceWith(
      mocks.tx,
      'administrator-1',
      'cohort-1',
      'cohort_session.zoom_participant_link_removed',
      'cohortSession',
      'session-1',
    );
  });

  it('lists only assigned session IDs, not learner or raw meeting URL data', async () => {
    mocks.findMany.mockResolvedValue([
      { sessionId: 'session-1', participantUrl: url },
    ]);
    await expect(getCohortZoomLinksStatus(['session-1'])).resolves.toEqual({
      available: true,
      assignedSessionIds: ['session-1'],
    });
    expect(mocks.findMany).toHaveBeenCalledExactlyOnceWith({
      where: { sessionId: { in: ['session-1'] } },
      select: { sessionId: true },
    });
  });
});
