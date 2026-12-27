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
