import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '../generated/prisma/client';
import {
  buildPortalRegistrationEvent,
  captureVerifiedPortalRegistration,
  portalRegistrationCaptureEnabled,
  portalRegistrationContract,
  portalRegistrationEventId,
} from './portal-registration';

const learnerId = 'c' + 'a'.repeat(24);
const clerkId = 'user-provider-id';
const verifiedAt = new Date('2026-12-27T00:00:00.000Z');
const flags = {
  LUMINOL_PORTAL_REGISTRATION_SYNC_ENABLED: '1',
  LUMINOL_PORTAL_REGISTRATION_NOTICE_VERIFIED: '1',
  LUMINOL_PORTAL_REGISTRATION_CAPTURE_AFTER: '2026-12-27T00:00:00.000Z',
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_live_fixture',
};

function fixture() {
  const query = vi.fn().mockResolvedValue([{ id: learnerId }]);
  const findFirst = vi.fn().mockResolvedValue({ id: learnerId });
  const execute = vi.fn().mockResolvedValue(1);
  const tx = {
    $queryRaw: query,
    $executeRaw: execute,
    user: { findFirst },
  } as unknown as Prisma.TransactionClient;
  return { tx, query, findFirst, execute };
}

describe('pseudonymous registration projection', () => {
  it.each(['VERIFIED_STUDENT_REGISTERED', 'VERIFIED_STUDENT_DELETED'] as const)(
    'serializes only the strict cross-system contract for %s',
    (event) => {
      const row = {
        id: portalRegistrationEventId(learnerId, event),
        learnerId,
        event,
        verifiedAt,
      };
      const payload = buildPortalRegistrationEvent(row);
      expect(payload).toEqual({
        contract_version: 1,
        external_id:
          (event === 'VERIFIED_STUDENT_REGISTERED'
            ? 'website:registration:'
            : 'website:registration-deleted:') + learnerId,
        learner_id: learnerId,
        event,
        verified_at: '2026-12-27T00:00:00.000Z',
        scope: 'ACCOUNT_ADMINISTRATION_ONLY',
      });
      expect(
        portalRegistrationContract.safeParse({
          ...payload,
          email: 'private@example.test',
        }).success,
      ).toBe(false);
      expect(
        portalRegistrationContract.safeParse({
          ...payload,
          learner_id: 'clerk-user',
        }).success,
      ).toBe(false);
      expect(
        portalRegistrationContract.safeParse({
          ...payload,
          external_id: 'wrong',
        }).success,
      ).toBe(false);
      expect(
        portalRegistrationContract.safeParse({ ...payload, scope: 'MARKETING' })
          .success,
      ).toBe(false);
      expect(
        portalRegistrationContract.safeParse({
          ...payload,
          verified_at: 'not-a-date',
        }).success,
      ).toBe(false);
    },
  );

  it('keeps capture off unless all operator gates, live identity and cutoff are present', async () => {
    const { tx, query } = fixture();
    for (const [key, value] of Object.entries(flags)) {
      expect(value).toBeTruthy();
      const incomplete = { ...flags, [key]: undefined };
      expect(portalRegistrationCaptureEnabled(incomplete)).toBe(false);
      expect(
        await captureVerifiedPortalRegistration(
          tx,
          learnerId,
          clerkId,
          incomplete,
        ),
      ).toBe(false);
    }
    expect(
      portalRegistrationCaptureEnabled({
        ...flags,
        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_fixture',
      }),
    ).toBe(false);
    expect(
      portalRegistrationCaptureEnabled({
        ...flags,
        LUMINOL_PORTAL_REGISTRATION_CAPTURE_AFTER: 'no',
      }),
    ).toBe(false);
    expect(query).not.toHaveBeenCalled();
  });

  it('locks the exact active provider-linked newly-created account and requires only the student role', async () => {
    const { tx, query, findFirst, execute } = fixture();
    expect(
      await captureVerifiedPortalRegistration(
        tx,
        learnerId,
        clerkId,
        verifiedAt.getTime(),
        flags,
      ),
    ).toBe(true);
    expect(query).toHaveBeenCalledWith(
      expect.arrayContaining([expect.stringContaining('FOR UPDATE')]),
      learnerId,
      clerkId,
      verifiedAt,
    );
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        id: learnerId,
        roles: {
          some: { role: { key: 'student' } },
          every: { role: { key: 'student' } },
        },
      },
      select: { id: true },
    });
    expect(execute).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.stringContaining('ON CONFLICT ("id") DO NOTHING'),
      ]),
      'website:registration:' + learnerId,
      learnerId,
    );
    execute.mockResolvedValueOnce(0);
    expect(
      await captureVerifiedPortalRegistration(
        tx,
        learnerId,
        clerkId,
        verifiedAt.getTime(),
        flags,
      ),
    ).toBe(false);
  });

  it('never captures malformed, deleted, mismatched, pre-cutoff or non-student accounts', async () => {
    const { tx, query, findFirst, execute } = fixture();
    expect(
      await captureVerifiedPortalRegistration(
        tx,
        'clerk_user',
        clerkId,
        verifiedAt.getTime(),
        flags,
      ),
    ).toBe(false);
    expect(query).not.toHaveBeenCalled();
    query.mockResolvedValueOnce([]);
    expect(
      await captureVerifiedPortalRegistration(
        tx,
        learnerId,
        clerkId,
        verifiedAt.getTime(),
        flags,
      ),
    ).toBe(false);
    expect(findFirst).not.toHaveBeenCalled();
    findFirst.mockResolvedValueOnce(null);
    expect(
      await captureVerifiedPortalRegistration(
        tx,
        learnerId,
        clerkId,
        verifiedAt.getTime(),
        flags,
      ),
    ).toBe(false);
    expect(execute).not.toHaveBeenCalled();
  });
});

it('rejects unknown, malformed, old or future authoritative provider creation timestamps before DB access', async () => {
  const { tx, query } = fixture();
  for (const value of [
    undefined,
    null,
    NaN,
    Infinity,
    '2026-12-27T00:00:00.000Z',
    1.5,
    verifiedAt.getTime() - 1,
    Date.now() + 60_000,
  ]) {
    expect(
      await captureVerifiedPortalRegistration(
        tx,
        learnerId,
        clerkId,
        value,
        flags,
      ),
    ).toBe(false);
  }
  expect(query).not.toHaveBeenCalled();
});
