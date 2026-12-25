import { describe, expect, it } from 'vitest';
import {
  contactSchema,
  enquiryPhoneSchema,
  normalizeWaitlistPhone,
} from './index';

describe('waitlist CRM contact validation', () => {
  it.each([
    ['0553140293', '+213553140293'],
    ['٠٥٥٣١٤٠٢٩٣', '+213553140293'],
    ['00213553140293', '+213553140293'],
    ['+33 6 12 34 56 78', '+33612345678'],
  ])('normalizes %s to %s', (phone, expected) => {
    expect(normalizeWaitlistPhone(phone)).toBe(expected);
    expect(
      contactSchema.safeParse({
        name: 'Synthetic',
        phone,
        school: 'TRAINING',
        preferredContact: 'PHONE',
        waitlistSlug: 'short-term-therapies',
        waitlistRole: 'PRACTITIONER',
        deliveryPreference: 'ONLINE',
        consent: true,
      }).success,
    ).toBe(true);
  });
  it('rejects a local number that the CRM cannot route without tightening general enquiries', () => {
    expect(enquiryPhoneSchema.safeParse('123456').success).toBe(true);
    expect(
      contactSchema.safeParse({
        name: 'Synthetic',
        phone: '123456',
        school: 'TRAINING',
        preferredContact: 'PHONE',
        waitlistSlug: 'short-term-therapies',
        waitlistRole: 'PRACTITIONER',
        deliveryPreference: 'ONLINE',
        consent: true,
      }).success,
    ).toBe(false);
  });
});
