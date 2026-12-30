import { describe, expect, it } from 'vitest';
import {
  getFinanceDisplayCopy,
  getPaymentReceiptState,
  getSubscriptionPeriodKey,
} from './finance-display';

const now = new Date('2026-12-27T00:00:00Z');
const currentPeriodEnd = new Date('2027-01-27T00:00:00Z');

describe('truthful student billing display', () => {
  it.each([
    ['ACTIVE', false, 'periodEnd'],
    ['TRIALING', false, 'periodEnd'],
    ['ACTIVE', true, 'ending'],
    ['PAST_DUE', false, 'renewalUnconfirmed'],
    ['PAUSED', false, 'renewalUnconfirmed'],
    ['CANCELLED', true, 'recordedEnd'],
    ['EXPIRED', false, 'recordedEnd'],
  ] as const)(
    'shows %s without promising renewal',
    (status, cancelAtPeriodEnd, expected) => {
      expect(
        getSubscriptionPeriodKey(
          { status, cancelAtPeriodEnd, currentPeriodEnd },
          now,
        ),
      ).toBe(expected);
    },
  );
  it('does not imply a renewal for an ended active record', () => {
    expect(
      getSubscriptionPeriodKey(
        { status: 'ACTIVE', cancelAtPeriodEnd: false, currentPeriodEnd: now },
        now,
      ),
    ).toBe('periodEnded');
  });
  it.each(['FAILED', 'CANCELLED', 'PROCESSING', 'REQUIRES_CONFIRMATION'])(
    'does not promise a receipt for %s',
    (status) => expect(getPaymentReceiptState(status, false)).toBe('noReceipt'),
  );
  it('distinguishes confirmed, missing, and refunded receipts', () => {
    expect(getPaymentReceiptState('SUCCEEDED', false)).toBe('pendingReceipt');
    expect(getPaymentReceiptState('REFUNDED', true)).toBe('receipt');
    expect(getPaymentReceiptState('SUCCEEDED', true)).toBe('receipt');
  });
  it.each(['en', 'fr', 'ar'] as const)(
    'has localized period, receipt and support labels in %s',
    (locale) => {
      const labels = getFinanceDisplayCopy(locale);
      expect(Object.values(labels).every((label) => label.length > 0)).toBe(
        true,
      );
      expect(Object.keys(labels)).toEqual(
        Object.keys(getFinanceDisplayCopy('en')),
      );
    },
  );
});
