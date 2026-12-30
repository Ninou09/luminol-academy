import { describe, expect, it } from 'vitest';

import {
  crisisReply,
  looksLikeCrisis,
  looksLikeSensitiveDisclosure,
} from './assistant-safety';

describe('assistant crisis check', () => {
  it.each([
    'I want to die',
    'thinking about suicide',
    'je veux mourir',
    'بغيت نموت',
    'أفكر في الانتحار',
  ])('flags "%s"', (text) => {
    expect(looksLikeCrisis(text)).toBe(true);
  });

  it.each([
    'What events are coming up?',
    'Où se trouve l’académie ?',
    'أين تقع الأكاديمية؟',
  ])('does not flag "%s"', (text) => {
    expect(looksLikeCrisis(text)).toBe(false);
  });

  it('gives human contacts in every language', () => {
    for (const reply of Object.values(crisisReply)) {
      expect(reply).toContain('+213 777 07 71 97');
      expect(reply).toContain('+213 553 14 02 93');
    }
  });
});

describe('assistant disclosure and danger checks', () => {
  it.each(['I no longer want to live', 'Il me frappe', 'لا أريد أن أعيش'])(
    'recognizes the immediate risk cue "%s"',
    (message) => {
      expect(looksLikeCrisis(message)).toBe(true);
    },
  );
});

describe('assistant credential disclosure checks', () => {
  it.each([
    'Password: fixture-only-value',
    'Notes\nAPI_KEY=fixture-only-value',
    'ACCESS_TOKEN=fixture-only-value',
    'Mot de passe : fixture-only-value',
    'Clé API : fixture-only-value',
    'Jeton d’accès : fixture-only-value',
    'مفتاح API: fixture-only-value',
    'رمز الوصول: fixture-only-value',
  ])(
    'protects a labelled credential without a possessive sentence',
    (message) => {
      expect(looksLikeSensitiveDisclosure(message)).toBe(true);
    },
  );

  it.each([
    'What is an API key?',
    'How do I protect an access token?',
    'Comment protéger une clé API ?',
    'كيف أحمي مفتاح API؟',
    'API key:   \nWhat is this label?',
    'Please explain: what is a password?',
  ])('allows ordinary educational questions', (message) => {
    expect(looksLikeSensitiveDisclosure(message)).toBe(false);
  });
});

describe('assistant recognises unlabelled personal contact and payment patterns', () => {
  it.each([
    'fixture+course@example.test',
    'Contactez-moi à fixture@example.test',
    'أرسلوا التفاصيل إلى fixture@example.test',
    '+1 202 555 0143',
    '(202) 555-0143',
    '٠٥٥٥ ١٢ ٣٤ ٥٦',
    '٠٥٥٥\u200f ١٢ ٣٤ ٥٦',
    '202‑555‑0143',
    'مثال@مثال.اختبار',
    '0555123456',
    '0555 123 456',
    '0000 0000 0000 0000',
    '۴۰۰۰ ۰۰۰۰ ۰۰۰۰ ۰۰۰۰',
  ])('stops private pattern %s', (message) => {
    expect(looksLikeSensitiveDisclosure(message)).toBe(true);
  });

  it.each([
    'What is your contact email?',
    'Is luminolacademy09@gmail.com the official address?',
    'Is +213 777 07 71 97 reception?',
    'Is LUMINOLACADEMY09@GMAIL.COM the official address?',
    'Is 0777 07 71 97 your number?',
    'Est-ce le WhatsApp officiel +213 553 14 02 93 ?',
    'هل رقم الاستقبال ٠٠٢١٣٧٧٧٠٧٧١٩٧؟',
    'When is the course on 2026-12-30 at 10:00?',
    'Le 05-02-2026, à 10 h, est-ce possible ?',
    'Is a programme 10 000 DZD?',
    'Compare modules 1, 2 and 3.',
  ])('allows published contacts and normal academy questions %s', (message) => {
    expect(looksLikeSensitiveDisclosure(message)).toBe(false);
  });
});
