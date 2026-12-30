import { describe, expect, it } from 'vitest';
import { privacyPolicy } from './privacy-policy';
import { publicLegal } from './public-legal';

describe('public privacy information and non-binding enquires', () => {
  for (const locale of ['en', 'fr', 'ar'] as const) {
    it(`${locale} publishes a privacy contact, updated rights and distinguishes local and optional external AI`, () => {
      const policy = privacyPolicy[locale];
      const sections = new Map(
        policy.sections.map((entry) => [entry.id, entry.body.join(' ')]),
      );
      expect(sections.get('contact-point')).toContain(
        'luminolacademy09@gmail.com',
      );
      expect(sections.get('rights')).toContain('25-11');
      expect(sections.get('rights')).toContain('18-07');
      expect(sections.get('assistant')).toContain('Anthropic');
      expect(sections.get('retention')).not.toMatch(/EURL|RC\s*\d|NIF\s*\d/iu);
      expect(policy.updated).toContain('2026');
      expect(sections.get('rights')).toContain('luminolacademy09@gmail.com');
      expect(publicLegal[locale].documents.terms.paragraphs[0]).toMatch(
        {
          en: /without commitment or payment/i,
          fr: /sans engagement ni paiement/i,
          ar: /دون التزام أو دفع/u,
        }[locale],
      );
      // No public numeric price is promised in the information-only terms.
      expect(publicLegal[locale].documents.terms.paragraphs[0]).not.toMatch(
        /\d+\s*(?:DZD|DA|دج|دينار)/iu,
      );
    });
  }
});
