import { randomBytes } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { db } from './index';
import {
  captureVerifiedPortalRegistration,
  portalRegistrationEventId,
} from './portal-registration';

const suite = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const prefix = 'portal-registration-fixture-' + process.pid + '-' + Date.now();
const ids: string[] = [];
const flags = {
  LUMINOL_PORTAL_REGISTRATION_SYNC_ENABLED: '1',
  LUMINOL_PORTAL_REGISTRATION_NOTICE_VERIFIED: '1',
  LUMINOL_PORTAL_REGISTRATION_CAPTURE_AFTER: '2000-01-01T00:00:00.000Z',
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_live_fixture',
};

async function account(roleKeys: string[]) {
  const id = 'c' + randomBytes(12).toString('hex');
  ids.push(id);
  const clerkId = prefix + id;
  await db.user.create({
    data: { id, clerkId, email: clerkId + '@example.test' },
  });
  for (const key of roleKeys) {
    const role = await db.role.upsert({
      where: { key },
      create: { key, name: key },
      update: {},
    });
    await db.userRole.create({ data: { userId: id, roleId: role.id } });
  }
  return { id, clerkId };
}

function capture(user: { id: string; clerkId: string }) {
  return db.$transaction((tx) =>
    captureVerifiedPortalRegistration(
      tx,
      user.id,
      user.clerkId,
      Date.now(),
      flags,
    ),
  );
}

suite('durable PostgreSQL registration projection', () => {
  afterAll(async () => {
    await db.user.deleteMany({ where: { id: { in: ids } } });
    await db.portalRegistrationOutbox.deleteMany({
      where: { learnerId: { in: ids } },
    });
    await db.$disconnect();
  });

  it('captures exactly once across parallel retries and queues deletion even after the gate switches off', async () => {
    const user = await account(['student']);
    const results = await Promise.all([capture(user), capture(user)]);
    expect(results.filter(Boolean)).toHaveLength(1);
    const deletedAt = new Date();
    await db.user.update({ where: { id: user.id }, data: { deletedAt } });
    expect(await capture(user)).toBe(false);
    await db.user.update({
      where: { id: user.id },
      data: { deletedAt: new Date(deletedAt.getTime() + 1_000) },
    });
    const tombstone = await db.portalRegistrationOutbox.findUniqueOrThrow({
      where: {
        id: portalRegistrationEventId(user.id, 'VERIFIED_STUDENT_DELETED'),
      },
    });
    expect(tombstone.verifiedAt).toEqual(deletedAt);
    expect(
      await db.portalRegistrationOutbox.count({
        where: { learnerId: user.id },
      }),
    ).toBe(2);
  });

  it('does not capture role collisions, prior registrations, or create orphan deletion events', async () => {
    const mixed = await account(['student', prefix + '-staff']);
    expect(await capture(mixed)).toBe(false);
    const unknown = await account([]);
    expect(await capture(unknown)).toBe(false);
    const old = await account(['student']);
    const future = {
      ...flags,
      LUMINOL_PORTAL_REGISTRATION_CAPTURE_AFTER: '2099-01-01T00:00:00.000Z',
    };
    expect(
      await db.$transaction((tx) =>
        captureVerifiedPortalRegistration(
          tx,
          old.id,
          old.clerkId,
          Date.now(),
          future,
        ),
      ),
    ).toBe(false);
    await db.user.update({
      where: { id: mixed.id },
      data: { deletedAt: new Date() },
    });
    expect(
      await db.portalRegistrationOutbox.count({
        where: { learnerId: mixed.id },
      }),
    ).toBe(0);
    await db.role.delete({ where: { key: prefix + '-staff' } });
  });

  it('serializes a concurrent deletion with registration and retains the terminal event on hard removal', async () => {
    const user = await account(['student']);
    await Promise.all([
      capture(user),
      db.user.update({
        where: { id: user.id },
        data: { deletedAt: new Date() },
      }),
    ]);
    const snapshot = await db.portalRegistrationOutbox.findMany({
      where: { learnerId: user.id },
    });
    expect(
      snapshot.length === 0 ||
        (snapshot.length === 2 &&
          snapshot.some((r) => r.event === 'VERIFIED_STUDENT_DELETED')),
    ).toBe(true);
    const captured = await account(['student']);
    expect(await capture(captured)).toBe(true);
    await db.user.delete({ where: { id: captured.id } });
    expect(
      await db.portalRegistrationOutbox.count({
        where: { learnerId: captured.id, event: 'VERIFIED_STUDENT_DELETED' },
      }),
    ).toBe(1);
  });
});
