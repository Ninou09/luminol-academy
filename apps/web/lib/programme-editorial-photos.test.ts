import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  getProgrammeEditorialPhotos,
  programmeEditorialPhotoCredit,
} from './programme-editorial-photos';

const courses = [
  'cbt-techniques-course',
  'eft-training-course',
  'marriage-counseling-course',
  'family-counselor-course',
  'schema-therapy-course',
  'learning-difficulties-course',
  'child-psychology-diagnosis-intervention',
  'acceptance-commitment-therapy-act',
  'effective-parenting-program',
  'learning-difficulties-parents-teachers',
  'self-hypnosis',
  'short-term-therapies',
];

describe('approved programme editorial images', () => {
  it('maps every course to three uniquely sourced, localized and existing WebP assets', () => {
    const paths = new Set<string>();
    const contentHashes = new Set<string>();
    const layouts = new Set<string>();
    for (const slug of courses) {
      const set = getProgrammeEditorialPhotos(slug);
      expect(set).not.toBeNull();
      layouts.add(set!.layout);
      expect(set!.photos.map(({ slot }) => slot)).toEqual([
        'lead',
        'detail',
        'practice',
      ]);
      for (const photo of set!.photos) {
        expect(photo.src).toMatch(
          /^\/media\/programmes\/editorial\/[a-z-]+-0[1-3]\.webp$/,
        );
        expect(photo.width / photo.height).toBe(1.5);
        for (const locale of ['en', 'fr', 'ar'] as const) {
          expect(photo.alt[locale].length).toBeGreaterThan(35);
        }
        paths.add(photo.src);
        const source = resolve(
          import.meta.dirname,
          '../public',
          `.${photo.src}`,
        );
        expect(existsSync(source)).toBe(true);
        const bytes = readFileSync(source);
        expect(bytes.subarray(0, 4).toString()).toBe('RIFF');
        expect(bytes.subarray(8, 12).toString()).toBe('WEBP');
        contentHashes.add(createHash('sha256').update(bytes).digest('hex'));
      }
    }
    expect(paths.size).toBe(36);
    expect(contentHashes.size).toBe(36);
    expect(layouts.size).toBe(3);
  });

  it('does not silently invent a photograph for unknown programmes', () => {
    expect(getProgrammeEditorialPhotos('unknown-programme')).toBeNull();
    expect(programmeEditorialPhotoCredit.source).toMatch(/AI-generated/);
  });
});
