import { describe, expect, it } from 'vitest';
import {
  getStudentRequestPresentation,
  hasStudentRequestDeliveryReceipt,
} from './student-request-presentation';

describe('student request presentation', () => {
  it('distinguishes locally saved, delayed and unconfirmed delivery even with a status projection', () => {
    for (const status of ['NEW', 'IN_REVIEW', 'CONTACTED']) {
      for (const [deliveryStatus, expected] of [
        ['PENDING', 'queued'],
        ['PROCESSING', 'queued'],
        ['NEEDS_REVIEW', 'delayed'],
        ['DELIVERED', 'deliveryUnknown'],
        [null, 'deliveryUnknown'],
      ] as const) {
        expect(
          getStudentRequestPresentation({
            status,
            deliveryStatus,
            deliveryReceiptRecorded: false,
          }),
        ).toBe(expected);
      }
    }
  });

  it('shows only confirmed receipt with known case states and keeps closed requests closed', () => {
    for (const [status, expected] of [
      ['NEW', 'received'],
      ['IN_REVIEW', 'review'],
      ['CONTACTED', 'contacted'],
      ['CLOSED', 'closed'],
      ['UNKNOWN', 'deliveryUnknown'],
    ] as const) {
      expect(
        getStudentRequestPresentation({
          status,
          deliveryStatus: 'DELIVERED',
          deliveryReceiptRecorded: true,
        }),
      ).toBe(expected);
    }
    expect(
      getStudentRequestPresentation({
        status: 'CLOSED',
        deliveryStatus: 'PENDING',
        deliveryReceiptRecorded: false,
      }),
    ).toBe('closed');
  });
});

it('requires a valid recorded receipt and successful delivery timestamp', () => {
  const valid = {
    status: 'DELIVERED',
    deliveredAt: new Date('2026-12-27T00:00:00Z'),
    receiptId: '23',
  };
  expect(hasStudentRequestDeliveryReceipt(valid)).toBe(true);
  for (const candidate of [
    null,
    { ...valid, deliveredAt: null },
    { ...valid, deliveredAt: new Date(NaN) },
    { ...valid, receiptId: null },
    { ...valid, receiptId: 'invalid' },
    { ...valid, status: 'PENDING' },
  ]) {
    expect(hasStudentRequestDeliveryReceipt(candidate)).toBe(false);
  }
});
