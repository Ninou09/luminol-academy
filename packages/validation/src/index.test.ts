import { describe, expect, it } from 'vitest';
import {
  contactSchema,
  enquiryNameSchema,
  localeSchema,
  normalizeEnquiryPhone,
} from './index';

const validEnquiry = {
  name: 'Luminol Learner',
  email: 'learner@example.com',
  phone: '',
  city: 'Blida',
  preferredContact: 'EMAIL',
  deliveryPreference: 'FLEXIBLE',
  timingPreference: 'WITHIN_MONTH',
  school: 'LANGUAGES',
  message: 'I would like to understand the available language pathways.',
  locale: 'en',
  consent: true,
  website: '',
};

describe('contactSchema', () => {
  it('accepts a complete public enquiry', () => {
    expect(contactSchema.safeParse(validEnquiry).success).toBe(true);
  });

  it('shares trimmed name validation with the public form', () => {
    for (const name of ['', '   ', ' A ']) {
      expect(enquiryNameSchema.safeParse(name).success).toBe(false);
      expect(contactSchema.safeParse({ ...validEnquiry, name }).success).toBe(
        false,
      );
    }
    for (const name of ['  Synthetic Learner  ', '  طالب تجريبي  ']) {
      expect(enquiryNameSchema.parse(name)).toBe(name.trim());
      expect(contactSchema.parse({ ...validEnquiry, name }).name).toBe(
        name.trim(),
      );
    }
  });

  it('requires privacy consent', () => {
    expect(
      contactSchema.safeParse({ ...validEnquiry, consent: false }).success,
    ).toBe(false);
  });

  it('rejects honeypot submissions', () => {
    expect(
      contactSchema.safeParse({
        ...validEnquiry,
        website: 'https://spam.example',
      }).success,
    ).toBe(false);
  });

  it('rejects unsupported school and qualification values', () => {
    expect(
      contactSchema.safeParse({ ...validEnquiry, school: 'UNKNOWN' }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({
        ...validEnquiry,
        preferredContact: 'MESSENGER',
      }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({
        ...validEnquiry,
        deliveryPreference: 'HYBRID_ONLY',
      }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...validEnquiry, timingPreference: 'URGENT' })
        .success,
    ).toBe(false);
  });

  it('accepts a bounded programme slug and rejects arbitrary offer text', () => {
    const result = contactSchema.safeParse({
      ...validEnquiry,
      programmeSlug: 'Acceptance-Commitment-Therapy',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.programmeSlug).toBe('acceptance-commitment-therapy');
    }

    expect(
      contactSchema.safeParse({
        ...validEnquiry,
        programmeSlug: 'not a valid programme slug',
      }).success,
    ).toBe(false);
  });

  it('accepts bounded campaign attribution and normalizes blank values away', () => {
    const result = contactSchema.safeParse({
      ...validEnquiry,
      landingPath: '/en/programmes/act',
      utmSource: ' instagram ',
      utmMedium: 'paid_social',
      utmCampaign: 'august-psychology',
      utmContent: 'reel-03',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toMatchObject({
        landingPath: '/en/programmes/act',
        utmSource: 'instagram',
        utmMedium: 'paid_social',
        utmCampaign: 'august-psychology',
        utmContent: 'reel-03',
      });
    }

    const blank = contactSchema.safeParse({
      ...validEnquiry,
      landingPath: '',
      utmSource: '   ',
    });
    expect(blank.success).toBe(true);
    if (blank.success) {
      expect(blank.data.landingPath).toBeUndefined();
      expect(blank.data.utmSource).toBeUndefined();
    }
  });

  it('rejects oversized campaign values and non-path landing context', () => {
    expect(
      contactSchema.safeParse({
        ...validEnquiry,
        utmCampaign: 'x'.repeat(161),
      }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({
        ...validEnquiry,
        landingPath: 'https://example.com/en/contact?utm_source=test',
      }).success,
    ).toBe(false);
  });

  it('requires an email address only when email follow-up is selected', () => {
    expect(
      contactSchema.safeParse({ ...validEnquiry, email: '   ' }).success,
    ).toBe(false);

    const phoneFirst = contactSchema.safeParse({
      ...validEnquiry,
      email: '   ',
      preferredContact: 'WHATSAPP',
      phone: '0555 12 34 56',
    });
    expect(phoneFirst.success).toBe(true);
    if (phoneFirst.success) {
      expect(phoneFirst.data.email).toBe('');
    }
  });

  it('requires a phone number for phone and WhatsApp follow-up', () => {
    expect(
      contactSchema.safeParse({
        ...validEnquiry,
        preferredContact: 'PHONE',
        phone: '',
      }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({
        ...validEnquiry,
        preferredContact: 'WHATSAPP',
        phone: '0555 12 34 56',
      }).success,
    ).toBe(true);
  });

  it('rejects contact numbers that cannot be dialled and accepts local/international phone digits', () => {
    const base = { ...validEnquiry, email: '', preferredContact: 'PHONE' };
    for (const phone of [
      'abc',
      '1',
      '12345',
      '12-34-5',
      '1234567890123456',
      '+213555123456;99',
    ]) {
      expect(contactSchema.safeParse({ ...base, phone }).success, phone).toBe(
        false,
      );
    }
    for (const [phone, stored] of [
      ['0555 12 34 56', '0555 12 34 56'],
      ['+213 (555) 12-34-56', '+213 (555) 12-34-56'],
      ['(202) 555-0142', '2025550142'],
      ['0 5 5 5  1  2  3  4  5  6 ', '0555123456'],
      ['٠٥٥٥ ١٢ ٣٤ ٥٦', '0555 12 34 56'],
      ['۰۵۵۵ ۱۲ ۳۴ ۵۶', '0555 12 34 56'],
    ] as const) {
      const parsed = contactSchema.parse({ ...base, phone }).phone!;
      expect(parsed).toBe(phone.trim());
      expect(normalizeEnquiryPhone(parsed)).toBe(stored);
    }
  });

  it('permits a blank optional phone on email enquiries', () => {
    expect(contactSchema.parse({ ...validEnquiry, phone: '  ' }).phone).toBe(
      '',
    );
  });

  it('accepts a minimal phone enquiry without inventing qualification answers', () => {
    const result = contactSchema.parse({
      name: 'Luminol Learner',
      phone: '0555 12 34 56',
      preferredContact: 'WHATSAPP',
      school: 'PSYCHOLOGY',
      locale: 'ar',
      consent: true,
    });
    expect(result.email).toBe('');
    expect(result.message).toBe('');
    expect(result.city).toBeUndefined();
    expect(result.deliveryPreference).toBeUndefined();
    expect(result.timingPreference).toBeUndefined();
  });

  it('still rejects missing contact details and oversized optional fields', () => {
    expect(
      contactSchema.safeParse({ ...validEnquiry, email: undefined }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...validEnquiry, city: 'x'.repeat(121) })
        .success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({
        ...validEnquiry,
        message: 'x'.repeat(2_001),
      }).success,
    ).toBe(false);
  });
});

describe('localeSchema', () => {
  it('accepts supported locales', () =>
    expect(localeSchema.parse('ar')).toBe('ar'));

  it('rejects unsupported locales', () =>
    expect(() => localeSchema.parse('de')).toThrow());
});

describe('native waitlist validation', () => {
  const draft = {
    ...validEnquiry,
    phone: '+213555123456',
    preferredContact: 'WHATSAPP',
    deliveryPreference: 'IN_PERSON',
    waitlistSlug: 'short-term-therapies',
    waitlistRole: 'PSYCHOLOGIST',
  };
  it('requires a phone, role and format for the known waitlist', () => {
    expect(contactSchema.safeParse(draft).success).toBe(true);
    for (const change of [
      { waitlistRole: undefined },
      { phone: '' },
      { preferredContact: 'EMAIL' },
      { deliveryPreference: 'FLEXIBLE' },
      { waitlistSlug: 'not-published' },
      { programmeSlug: 'another-programme' },
    ])
      expect(contactSchema.safeParse({ ...draft, ...change }).success).toBe(
        false,
      );
    expect(
      contactSchema.safeParse({ ...draft, waitlistSlug: undefined }).success,
    ).toBe(false);
  });
});
