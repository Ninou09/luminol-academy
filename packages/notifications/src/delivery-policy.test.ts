import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  findUniqueOrThrow: vi.fn(),
  updateMany: vi.fn(),
  update: vi.fn(),
  createAttempt: vi.fn(),
  send: vi.fn(),
}));
vi.mock('@luminol/database', () => {
  const db = {
    notification: {
      findUnique: mocks.findUnique,
      findUniqueOrThrow: mocks.findUniqueOrThrow,
      updateMany: mocks.updateMany,
      update: mocks.update,
    },
    notificationDeliveryAttempt: { create: mocks.createAttempt },
  };
  return {
    db: { ...db, $transaction: (task: (tx: typeof db) => unknown) => task(db) },
  };
});
import { deliverEmail } from './server';

const now = new Date('2026-12-29T12:00:00Z');
const base = {
  id: 'notice-1',
  eventId: 'event-1',
  recipientId: 'learner-a',
  organizationId: null,
  channel: 'EMAIL',
  status: 'PROCESSING',
  lockToken: 'lease-1',
  lockedUntil: new Date('2100-01-01T00:00:00Z'),
  scheduledAt: now,
  title: 'Synthetic message',
  body: 'Synthetic body',
  attemptCount: 0,
  event: { category: 'MARKETING' },
  recipient: {
    email: 'learner-a@example.test',
    deletedAt: null,
    notificationPreferences: [],
  },
};
const consent = { organizationId: null, enabled: true, consentedAt: now };
const declined = { organizationId: null, enabled: false, consentedAt: null };
const provider = { send: mocks.send };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.updateMany.mockResolvedValue({ count: 1 });
  mocks.findUniqueOrThrow.mockResolvedValue({ status: 'CANCELLED' });
  mocks.send.mockResolvedValue({ providerReference: 'fixture-provider' });
  mocks.update.mockImplementation(async ({ data }) => ({ ...base, ...data }));
});

describe('email rechecks current delivery permission', () => {
  it.each([
    ['withdrawn consent', [declined]],
    ['no consent', []],
    ['enabled but no recorded consent', [{ ...consent, consentedAt: null }]],
  ])(
    'does not send a previously queued marketing message: %s',
    async (_label, preferences) => {
      mocks.findUnique.mockResolvedValue({
        ...base,
        recipient: { ...base.recipient, notificationPreferences: preferences },
      });
      await deliverEmail(base.id, provider, base.lockToken);
      expect(mocks.send).not.toHaveBeenCalled();
      expect(mocks.createAttempt).not.toHaveBeenCalled();
      expect(mocks.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: base.id,
            status: 'PROCESSING',
            lockToken: base.lockToken,
          }),
          data: expect.objectContaining({
            status: 'CANCELLED',
            lockToken: null,
            lockedUntil: null,
          }),
        }),
      );
    },
  );

  it('does not send even transactional email to a deleted account', async () => {
    mocks.findUnique.mockResolvedValue({
      ...base,
      event: { category: 'TRANSACTIONAL' },
      recipient: { ...base.recipient, deletedAt: now },
    });
    await deliverEmail(base.id, provider, base.lockToken);
    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'CANCELLED' }),
      }),
    );
  });

  it.each([
    [
      'transactional account notice',
      {
        ...base,
        event: { category: 'TRANSACTIONAL' },
        recipient: { ...base.recipient, notificationPreferences: [declined] },
      },
    ],
    [
      'consented marketing',
      {
        ...base,
        recipient: { ...base.recipient, notificationPreferences: [consent] },
      },
    ],
    [
      'explicit scoped consent',
      {
        ...base,
        organizationId: 'org-a',
        recipient: {
          ...base.recipient,
          notificationPreferences: [
            declined,
            { ...consent, organizationId: 'org-a' },
          ],
        },
      },
    ],
  ])(
    'sends an allowed %s using the existing delivery key',
    async (_label, item) => {
      mocks.findUnique.mockResolvedValue(item);
      await deliverEmail(base.id, provider, base.lockToken);
      expect(mocks.send).toHaveBeenCalledTimes(1);
      expect(mocks.send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: base.recipient.email,
          idempotencyKey: 'event-1:email',
        }),
      );
    },
  );

  it('uses the specific organization preference instead of general consent', async () => {
    mocks.findUnique.mockResolvedValue({
      ...base,
      organizationId: 'org-a',
      recipient: {
        ...base.recipient,
        notificationPreferences: [
          consent,
          { ...declined, organizationId: 'org-a' },
        ],
      },
    });
    await deliverEmail(base.id, provider, base.lockToken);
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it('rechecks after claiming an unclaimed email', async () => {
    mocks.findUnique.mockResolvedValueOnce({
      ...base,
      status: 'PENDING',
      lockToken: null,
    });
    mocks.updateMany.mockImplementationOnce(async ({ data }) => {
      mocks.findUnique.mockResolvedValue({
        ...base,
        lockToken: data.lockToken,
        recipient: { ...base.recipient, notificationPreferences: [declined] },
      });
      return { count: 1 };
    });
    await deliverEmail(base.id, provider);
    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.findUnique).toHaveBeenCalledTimes(2);
  });

  it('does not send after the lease has expired', async () => {
    mocks.findUnique.mockResolvedValue({ ...base, lockedUntil: now });
    await deliverEmail(base.id, provider, base.lockToken);
    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it('does not act after the lease is lost', async () => {
    mocks.findUnique
      .mockResolvedValueOnce(base)
      .mockResolvedValueOnce({ ...base, lockToken: 'new-lease' });
    await deliverEmail(base.id, provider, base.lockToken);
    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
});
