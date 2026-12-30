import { describe, expect, it } from 'vitest';

import { getSafeProjectArtifactHref } from './project-artifact-url';

describe('learner and reviewer project links', () => {
  it('preserves a secure external document link', () => {
    const href = 'https://example.test/work?view=1';
    expect(getSafeProjectArtifactHref(href)).toBe(href);
  });

  it.each([
    null,
    '',
    'http://example.test/work',
    'https://user:pass@example.test/work',
    'https://user@example.test/work',
    'https://example.test/a b',
    'javascript:alert(1)',
  ])('does not render a missing or unsafe link (%s)', (url) => {
    expect(getSafeProjectArtifactHref(url)).toBeNull();
  });
});
