import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createNewsletterUnsubscribeReceipt,
  subscriptionFromToken,
  verifyNewsletterUnsubscribeReceipt,
} from './newsletter.server';

afterEach(() => vi.unstubAllEnvs());

describe('newsletter unsubscribe receipt', () => {
  const now = new Date('2026-12-30T00:00:00Z').getTime();

  it('confirms only a short-lived signed result, not a subscription token', () => {
    vi.stubEnv(
      'NEWSLETTER_UNSUBSCRIBE_SECRET',
      'synthetic-only-receipt-fixture',
    );
    const receipt = createNewsletterUnsubscribeReceipt(now)!;
    const id = 'syntheticsubscriptionfixture';
    const signature = createHmac('sha256', 'synthetic-only-receipt-fixture')
      .update(`luminol-newsletter:v1:${id}`)
      .digest('hex');
    const originalSubscriptionToken = `${id}.${signature}`;
    expect(subscriptionFromToken(originalSubscriptionToken)).toBe(id);
    expect(
      verifyNewsletterUnsubscribeReceipt(originalSubscriptionToken, now),
    ).toBe(false);
    expect(verifyNewsletterUnsubscribeReceipt(receipt, now)).toBe(true);
    expect(subscriptionFromToken(receipt)).toBeNull();
    expect(
      verifyNewsletterUnsubscribeReceipt(receipt, now + 15 * 60 * 1000),
    ).toBe(false);
    expect(verifyNewsletterUnsubscribeReceipt(receipt, now - 1)).toBe(false);
    expect(
      verifyNewsletterUnsubscribeReceipt(
        receipt.replace(/.$/, receipt.endsWith('0') ? '1' : '0'),
        now,
      ),
    ).toBe(false);
    expect(verifyNewsletterUnsubscribeReceipt('1', now)).toBe(false);
    expect(createNewsletterUnsubscribeReceipt(now)).not.toBe(receipt);
  });

  it('never issues or accepts a result without configured signing material', () => {
    vi.stubEnv(
      'NEWSLETTER_UNSUBSCRIBE_SECRET',
      'synthetic-only-receipt-fixture',
    );
    const receipt = createNewsletterUnsubscribeReceipt(now)!;
    vi.stubEnv('NEWSLETTER_UNSUBSCRIBE_SECRET', '');
    vi.stubEnv('RESEND_API_KEY', '');
    expect(createNewsletterUnsubscribeReceipt(now)).toBeNull();
    expect(verifyNewsletterUnsubscribeReceipt(receipt, now)).toBe(false);
  });
});
