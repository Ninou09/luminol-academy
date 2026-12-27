import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  invoice: vi.fn(),
  payment: vi.fn(),
  receipt: vi.fn(),
  subscription: vi.fn(),
}));

vi.mock('@luminol/database', () => ({
  db: {
    invoice: { findMany: mocks.invoice },
    paymentIntent: { findMany: mocks.payment },
    receipt: { findMany: mocks.receipt },
    subscription: { findMany: mocks.subscription },
  },
  InvoiceStatus: { DRAFT: 'DRAFT' },
  SubscriptionStatus: {},
}));

import { getCustomerFinanceSummary } from './server';

beforeEach(() => {
  vi.clearAllMocks();
  Object.values(mocks).forEach((mock) => mock.mockResolvedValue([]));
});

describe('customer finance summary', () => {
  it('only reads the specified customer, including invoice and payment relations', async () => {
    const customerId = 'synthetic-learner';
    const invoice = { customerId, status: { not: 'DRAFT' } };
    expect(await getCustomerFinanceSummary(customerId)).toEqual({
      invoices: [],
      payments: [],
      receipts: [],
      subscriptions: [],
    });
    expect(mocks.invoice).toHaveBeenCalledWith(
      expect.objectContaining({ where: invoice }),
    );
    expect(mocks.payment).toHaveBeenCalledWith(
      expect.objectContaining({ where: { customerId, invoice } }),
    );
    expect(mocks.receipt).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { customerId, invoice, paymentIntent: { customerId, invoice } },
      }),
    );
    expect(mocks.subscription).toHaveBeenCalledWith(
      expect.objectContaining({ where: { customerId } }),
    );
  });
  it('selects minimal presentation fields rather than provider identifiers or internal data', async () => {
    await getCustomerFinanceSummary('synthetic-learner');
    for (const mock of Object.values(mocks)) {
      expect(mock.mock.calls[0]?.[0]).toHaveProperty('select');
      expect(mock.mock.calls[0]?.[0]).not.toHaveProperty('include');
      for (const field of [
        'providerReference',
        'idempotencyKey',
        'organizationId',
        'customerId',
      ]) {
        expect(mock.mock.calls[0]?.[0].select).not.toHaveProperty(field);
      }
    }
  });
  it('rejects missing customer identity before querying', async () => {
    await expect(getCustomerFinanceSummary('')).rejects.toThrow();
    for (const mock of Object.values(mocks))
      expect(mock).not.toHaveBeenCalled();
  });
});
