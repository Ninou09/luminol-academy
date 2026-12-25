import { describe, expect, it } from 'vitest';
import { consultationFaq, contactFaq } from './faq';

describe('public operational answers', () => {
  it.each(['en', 'fr', 'ar'] as const)(
    'does not generalize course duration or open registrations in %s',
    (locale) => {
      const item = contactFaq[locale].items[7]!;
      expect(item.answer).not.toMatch(/18|١٨/);
      expect(item.answer).toContain(
        { en: 'waitlist', fr: 'liste d’attente', ar: 'قائمة الانتظار' }[locale],
      );
      expect(item.answer).toContain(
        { en: 'vary', fr: 'varient', ar: 'تختلف' }[locale],
      );
    },
  );
  it.each(['en', 'fr', 'ar'] as const)(
    'provides three distinct localized logistical answers in %s',
    (locale) => {
      const entries = consultationFaq[locale].items;
      expect(entries).toHaveLength(3);
      expect(new Set(entries.map((item) => item.question)).size).toBe(3);
      expect(entries[1]?.answer).toContain(
        { en: 'before', fr: 'avant', ar: 'قبل' }[locale],
      );
      expect(entries[2]?.answer).toContain(
        { en: 'sensitive', fr: 'sensibles', ar: 'الحساسة' }[locale],
      );
    },
  );
});
