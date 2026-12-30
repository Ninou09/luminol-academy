import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getOwnLearnerAccountReference } from './learner-account-reference.server';
const mock = vi.hoisted(() => ({
  user: vi.fn(),
  outbox: vi.fn(),
  transaction: vi.fn(),
  gate: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('@luminol/database', () => ({
  db: { $transaction: mock.transaction },
  portalRegistrationCaptureEnabled: mock.gate,
  portalRegistrationEventId: (id: string, event: string) => `${event}:${id}`,
}));
const id = 'c' + 'a'.repeat(24);
const makeUser = () =>
  ({
    id,
    deletedAt: null,
    roles: [{ role: { key: 'student' } }],
  }) as unknown as Parameters<typeof getOwnLearnerAccountReference>[0];
const env: NodeJS.ProcessEnv = {
  NODE_ENV: 'test',
  LUMINOL_PORTAL_ACCOUNT_REFERENCE_NOTICE_VERIFIED: '1',
  LUMINOL_PORTAL_REGISTRATION_CAPTURE_AFTER: '2026-01-01T00:00:00.000Z',
};
const registered = () => ({
  id: 'registered',
  learnerId: id,
  event: 'VERIFIED_STUDENT_REGISTERED',
  verifiedAt: new Date('2026-01-02T00:00:00Z'),
});
beforeEach(() => {
  vi.clearAllMocks();
  mock.gate.mockReturnValue(true);
  mock.user.mockResolvedValue({ id });
  mock.outbox.mockImplementation(({ where }) =>
    Promise.resolve(
      where.id.startsWith('VERIFIED_STUDENT_REGISTERED') ? registered() : null,
    ),
  );
  mock.transaction.mockImplementation((fn) =>
    fn({
      user: { findFirst: mock.user },
      portalRegistrationOutbox: { findUnique: mock.outbox },
    }),
  );
});
describe('own private reference', () => {
  it('never queries when notice or registration gate is absent', async () => {
    expect(
      await getOwnLearnerAccountReference(makeUser(), { NODE_ENV: 'test' }),
    ).toBeNull();
    mock.gate.mockReturnValue(false);
    expect(await getOwnLearnerAccountReference(makeUser(), env)).toBeNull();
    expect(mock.transaction).not.toHaveBeenCalled();
  });
  it('exclusive student only and deleted identity fails closed', async () => {
    for (const roles of [
      [],
      [{ role: { key: 'admin' } }],
      [{ role: { key: 'student' } }, { role: { key: 'admin' } }],
    ]) {
      expect(
        await getOwnLearnerAccountReference(
          { ...makeUser(), roles } as ReturnType<typeof makeUser>,
          env,
        ),
      ).toBeNull();
    }
    expect(
      await getOwnLearnerAccountReference(
        { ...makeUser(), deletedAt: new Date() },
        env,
      ),
    ).toBeNull();
    expect(mock.transaction).not.toHaveBeenCalled();
  });
  it('returns only own opaque id after exact projection', async () => {
    expect(await getOwnLearnerAccountReference(makeUser(), env)).toBe(id);
    expect(mock.user).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id, deletedAt: null }),
      }),
    );
  });
  it('missing profile/projection, other account, stale date or deleted event rejects', async () => {
    mock.user.mockResolvedValueOnce(null);
    expect(await getOwnLearnerAccountReference(makeUser(), env)).toBeNull();
    for (const result of [
      null,
      { ...registered(), learnerId: 'other' },
      { ...registered(), verifiedAt: new Date('2025-01-01') },
    ]) {
      mock.outbox.mockResolvedValueOnce(result).mockResolvedValueOnce(null);
      expect(await getOwnLearnerAccountReference(makeUser(), env)).toBeNull();
    }
    mock.outbox
      .mockResolvedValueOnce(registered())
      .mockResolvedValueOnce({ id: 'deletion' });
    expect(await getOwnLearnerAccountReference(makeUser(), env)).toBeNull();
  });
  it('schema or DB failure hides reference', async () => {
    mock.transaction.mockRejectedValueOnce(Error('schema missing'));
    expect(await getOwnLearnerAccountReference(makeUser(), env)).toBeNull();
  });
});
