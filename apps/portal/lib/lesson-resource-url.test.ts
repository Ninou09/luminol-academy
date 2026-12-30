import { describe, expect, it } from 'vitest';

import { getSafeResourceUrl } from './lesson-resource-url';

describe('lesson resource links', () => {
  it('preserves a valid HTTPS link, including provider parameters', () => {
    const url = 'https://academy.example/material.pdf?download=1';
    expect(getSafeResourceUrl(url)).toBe(url);
  });

  it.each([
    null,
    '',
    '/file.pdf',
    'javascript:alert(1)',
    'data:text/plain,resource',
    'file:///tmp/file.pdf',
    'http://academy.example/material.pdf',
    'https://username@academy.example/material.pdf',
    'https://user:pass@academy.example/material.pdf',
    'https://:pass@academy.example/material.pdf',
  ])('does not expose unsafe or missing links (%s)', (url) => {
    expect(getSafeResourceUrl(url)).toBeNull();
  });
});
