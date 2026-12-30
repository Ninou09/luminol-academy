import { describe, expect, it } from 'vitest';
import {
  assistantProviderDailyLimit,
  assistantProviderInputFitsBudget,
  hasProviderMonetaryAmount,
  isAcademyPriceQuestion,
} from './assistant-provider-policy';

describe('public assistant operational policy', () => {
  it('requires explicit enablement and a bounded positive decimal quota', () => {
    expect(assistantProviderDailyLimit({})).toBeNull();
    expect(
      assistantProviderDailyLimit({
        LUMINOL_ASSISTANT_PROVIDER_DAILY_CALL_LIMIT: '10',
      }),
    ).toBeNull();
    for (const limit of ['', '0', '-1', '1e3', ' 1', '1.0', '01', '10001']) {
      expect(
        assistantProviderDailyLimit({
          LUMINOL_ASSISTANT_PROVIDER_ENABLED: '1',
          LUMINOL_ASSISTANT_PROVIDER_DAILY_CALL_LIMIT: limit,
        }),
      ).toBeNull();
    }
    expect(
      assistantProviderDailyLimit({
        LUMINOL_ASSISTANT_PROVIDER_ENABLED: 'true',
        LUMINOL_ASSISTANT_PROVIDER_DAILY_CALL_LIMIT: '10',
      }),
    ).toBeNull();
    expect(
      assistantProviderDailyLimit({
        LUMINOL_ASSISTANT_PROVIDER_ENABLED: '1',
        LUMINOL_ASSISTANT_PROVIDER_DAILY_CALL_LIMIT: '10',
      }),
    ).toBe(10);
  });

  it('counts UTF-8 bytes from public CMS prompt and safe history', () => {
    expect(assistantProviderInputFitsBudget('ordinary academy facts', [])).toBe(
      true,
    );
    expect(assistantProviderInputFitsBudget('ع'.repeat(33_000), [])).toBe(
      false,
    );
    expect(
      assistantProviderInputFitsBudget('A'.repeat(64 * 1024), [
        { role: 'user', content: 'ب'.repeat(17_000) },
      ]),
    ).toBe(false);
  });

  it.each([
    'What is the price?',
    'What are the fees for Luminol?',
    'How much is the CBT course?',
    'Is the CBT course free?',
    'Combien coûte la formation TCC ?',
    'Quels sont les tarifs de l’académie ?',
    'كم سعر دورة العلاج المعرفي السلوكي؟',
    'شحال السعر؟',
  ])('recognises academy fee enquiries: %s', (question) => {
    expect(isAcademyPriceQuestion(question)).toBe(true);
  });

  it.each([
    'How many hours is CBT?',
    'How long is the training programme?',
    'What is the date of the course?',
    'Combien d’heures dure la formation TCC ?',
    'Combien de jours dure votre cours ?',
    'كم ساعة تستغرق دورة العلاج المعرفي السلوكي؟',
    'متى يبدأ البرنامج؟',
    'What is price elasticity in economics?',
    'What does free energy mean in physics?',
  ])(
    'does not mistake time or ordinary education for a fee: %s',
    (question) => {
      expect(isAcademyPriceQuestion(question)).toBe(false);
    },
  );

  it('only uses a course context already separately assessed by the caller', () => {
    expect(
      isAcademyPriceQuestion('How much is it?', 'Tell me about the CBT course'),
    ).toBe(true);
    expect(
      isAcademyPriceQuestion('How much is it?', 'Compare CBT and ACT courses'),
    ).toBe(false);
    expect(
      isAcademyPriceQuestion('How many hours?', 'Tell me about the CBT course'),
    ).toBe(false);
  });

  it.each([
    'The fee is 3500 DZD',
    'Prix: 3500',
    'Le tarif est de 3 500 DA',
    '٣٥٠٠ د.ج',
    'التكلفة: ۳۵۰۰',
    'DZD 3500',
    '1 500,00 DA',
    'EUR 20',
    'Pay $10',
  ])('recognises common provider monetary amounts: %s', (text) => {
    expect(hasProviderMonetaryAmount(text)).toBe(true);
  });

  it.each([
    'The course has 30 hours and starts 2027-01-08.',
    'La formation dure 40 heures.',
    '٣٠ ساعة في عام ٢٠٢٧',
    'Reception is +213 777 07 71 97.',
    'The agenda 30 covers 3 modules.',
  ])('does not block ordinary numbers or dates: %s', (text) => {
    expect(hasProviderMonetaryAmount(text)).toBe(false);
  });
});
