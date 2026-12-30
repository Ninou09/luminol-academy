import { describe, expect, it } from 'vitest';
import { photoEntrance } from './photo-entrance';

describe('editorial photo entrance sequence', () => {
  it('cycles four distinct families without adjacent repetition', () => {
    const sequence = Array.from({ length: 10 }, (_, index) =>
      photoEntrance(index, '/fr/about'),
    );
    expect(new Set(sequence.slice(0, 4)).size).toBe(4);
    expect(
      sequence.every(
        (style, index) => index === 0 || style !== sequence[index - 1],
      ),
    ).toBe(true);
  });
  it('preserves the same design when the interface language changes', () => {
    expect(photoEntrance(3, '/fr/programmes/eft-training-course')).toBe(
      photoEntrance(3, '/ar/programmes/eft-training-course'),
    );
    expect(photoEntrance(3, '/en/programmes/eft-training-course')).toBe(
      photoEntrance(3, '/fr/programmes/eft-training-course'),
    );
  });
});
