import { describe, expect, it } from 'vitest';
import {
  photoCreditCaption,
  illustrativePhotoCredit,
  peoplePhotos,
} from './people-photos';
import { academyArchive, academyArchiveLabel } from './academy-archive';
import { founderPhotos } from './founder-photos';

describe('public photo captions preserve real sources without generic illustration badges', () => {
  for (const locale of ['en', 'fr', 'ar'] as const) {
    it(`preserves real archive and external credits (${locale})`, () => {
      expect(photoCreditCaption(academyArchive.seminar, locale)).toBe(
        academyArchiveLabel[locale],
      );
      const external = {
        ...peoplePhotos.academyLecture,
        credit: {
          source: 'https://example.invalid/credited-photo',
          license: 'Credit required',
          label: {
            en: 'Photographer credit',
            fr: 'Crédit photographe',
            ar: 'حقوق المصوّر',
          },
          crop: 'center',
        },
      };
      expect(photoCreditCaption(external, locale)).toBe(
        external.credit.label[locale],
      );
    });
    it(`omits generic internal illustration captions with provenance intact (${locale})`, () => {
      expect(photoCreditCaption(founderPhotos.teaching, locale)).toBeNull();
      expect(
        photoCreditCaption(peoplePhotos.academyLecture, locale),
      ).toBeNull();
      expect(founderPhotos.teaching.credit.source).toBe(
        illustrativePhotoCredit.source,
      );
      expect(founderPhotos.teaching.credit.license).toContain('AI-assisted');
      expect(founderPhotos.teaching.alt[locale].length).toBeGreaterThan(20);
    });
  }
});
