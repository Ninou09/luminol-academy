import { describe, expect, it } from 'vitest';

import {
  answerFromSite,
  normaliseQuestion,
  assistantPages,
} from './assistant-offline';

describe('assistant answers from site facts', () => {
  it('answers opening hours in English, French, Arabic and Darja', () => {
    expect(answerFromSite('What are your opening hours?', 'en')).toContain(
      'closed on Friday',
    );
    expect(answerFromSite('Quels sont vos horaires ?', 'fr')).toContain(
      'vendredi',
    );
    expect(answerFromSite('ما هي أوقات العمل؟', 'ar')).toContain('الجمعة');
    expect(answerFromSite('waqtach tfat7o?', 'ar')).toContain('الجمعة');
  });

  it('never states an amount for fees', () => {
    for (const [question, locale] of [
      ['need prices', 'en'],
      ['combien coûte une consultation ?', 'fr'],
      ['شحال السومة تاع الدورة؟', 'ar'],
    ] as const) {
      const answer = answerFromSite(question, locale);
      expect(answer).not.toMatch(/\d{3,}\s?(da|dzd|دج|dinar)/i);
      expect(answer).toContain('+213 553 14 02 93');
    }
  });

  it('uses the current catalogue and preserves waitlist status', () => {
    const answer = answerFromSite('Which courses do you offer?', 'en', [
      {
        _id: 'act',
        slug: { current: 'acceptance-commitment-therapy-act' },
        title: 'العلاج بالتقبل والالتزام',
        summary: 'Public course summary',
        school: 'psychology',
        languages: ['ar'],
        featured: true,
      },
    ]);
    expect(answer).toContain(
      'Acceptance and Commitment Therapy (ACT) (waitlist)',
    );
    expect(answer).not.toContain('18 hours');
    expect(answerFromSite('Which courses do you offer?', 'en', [])).toContain(
      'See Programmes',
    );
  });

  it('does not confuse contact with the ACT course', () => {
    const answer = answerFromSite('how can I contact you', 'en');
    expect(answer).toContain('WhatsApp');
    expect(answer).not.toContain('18 hours');
  });

  it('gives the address and the consultations offer in Arabic', () => {
    expect(answerFromSite('وين راكم؟ العنوان', 'ar')).toContain('البليدة');
    expect(answerFromSite('أريد استشارة زوجية', 'ar')).toContain('زوجية');
  });

  it('falls back to a helpful overview for unknown questions', () => {
    expect(answerFromSite('qwerty', 'fr')).toContain('Je peux répondre');
  });

  it('normalises accents and Arabic diacritics', () => {
    expect(normaliseQuestion('Éducation')).toBe('education');
    expect(normaliseQuestion('الدَّورة')).toBe('الدوره');
  });
});

describe('public assistant guidance', () => {
  it('returns a clear boundary for personal treatment requests in every language', () => {
    expect(answerFromSite('What medication should I take?', 'en')).toContain(
      'qualified health professional',
    );
    expect(answerFromSite('Pouvez-vous me diagnostiquer ?', 'fr')).toContain(
      'professionnel de santé',
    );
    expect(answerFromSite('أريد وصفة طبية', 'ar')).toContain('مختص صحي');
  });
  it('links quick questions to the relevant public routes', () => {
    expect(assistantPages('Which programmes are available?')).toEqual([
      '/programmes',
      '/psy-library',
    ]);
    expect(assistantPages('Comment demander une consultation ?')).toContain(
      '/consultations',
    );
    const online = 'هل يوجد تكوين عن بُعد؟';
    expect(assistantPages(online)).toEqual(['/programmes', '/consultations']);
    expect(answerFromSite(online, 'ar')).toContain('عن بُعد');
    expect(answerFromSite(online, 'ar')).not.toContain('شارع');
    expect(assistantPages('وين راكم؟')).toEqual(['/contact']);
    expect(assistantPages('كيف أحجز استشارة؟')).toEqual(['/consultations']);
    expect(assistantPages('أين تقع الأكاديمية؟')).toEqual(['/contact']);
    expect(assistantPages('zzzx')).toEqual(['/contact']);
  });
});
