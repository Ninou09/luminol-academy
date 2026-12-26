import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { founderCopy } from './founder';
import { founderNarration } from './founder-narration';

describe('Founder biography audio', () => {
  for (const locale of ['en', 'fr', 'ar'] as const) {
    it(`serves an independent ${locale} recording with the published biography`, () => {
      const audio = founderNarration[locale];
      expect(audio.file).toBe(`/media/founder/founder-biography-${locale}.mp3`);
      const published = `${founderCopy[locale].intro} ${founderCopy[locale].careerBody}`;
      expect(audio.transcript).toBe(
        locale === 'ar'
          ? published
              .replace('عام 2019 لتجمع', 'عام 2019، لتجمع')
              .replace('التدريب المهني', 'التكوين المهني')
              .replace('التدريب الميداني', 'التربصات الميدانية')
          : published,
      );
      const file = resolve(import.meta.dirname, '../public', `.${audio.file}`);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(80_000);
      expect(statSync(file).size).toBeLessThan(800_000);
      const alternate = file.replace(/\.mp3$/, '.ogg');
      expect(existsSync(alternate)).toBe(true);
      expect(statSync(alternate).size).toBeGreaterThan(80_000);
      expect(statSync(alternate).size).toBeLessThan(800_000);
    });
  }
});
