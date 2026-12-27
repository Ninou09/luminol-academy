import { describe, expect, it } from 'vitest';
import {
  isValidProfilePhoto,
  hasSupportedProfilePhotoSignature,
  nameSchema,
  passwordsMatch,
  profileInitials,
} from './profile-input';

describe('personal profile inputs', () => {
  it('accepts names in all portal languages and normalizes whitespace', () => {
    expect(
      nameSchema.parse({ firstName: '  فاطمة ', lastName: ' خداوي ' }),
    ).toEqual({ firstName: 'فاطمة', lastName: 'خداوي' });
    expect(nameSchema.safeParse({ firstName: ' ', lastName: '' }).success).toBe(
      false,
    );
    expect(
      nameSchema.safeParse({ firstName: 'a'.repeat(81), lastName: '' }).success,
    ).toBe(false);
  });
  it('only accepts supported image types and bounded sizes', () => {
    expect(isValidProfilePhoto({ type: 'image/webp', size: 1024 })).toBe(true);
    expect(isValidProfilePhoto({ type: 'image/svg+xml', size: 1024 })).toBe(
      false,
    );
    expect(isValidProfilePhoto({ type: 'image/png', size: 0 })).toBe(false);
    expect(
      isValidProfilePhoto({ type: 'image/jpeg', size: 5 * 1024 * 1024 + 1 }),
    ).toBe(false);
  });
  it('creates initials from localized names', () => {
    expect(profileInitials('Student')).toBe('S');
    expect(profileInitials('فاطمة خداوي')).toBe('فخ');
    expect(profileInitials(' ')).toBe('');
  });
  it('requires matching password values and minimum length', () => {
    expect(passwordsMatch('abcdef123', 'abcdef123')).toBe(true);
    expect(passwordsMatch('abc', 'abc')).toBe(false);
    expect(passwordsMatch('abcdefgh', 'abcdefghi')).toBe(false);
    expect(passwordsMatch('abcdefgh', null)).toBe(false);
  });
});

it('rejects spoofed image MIME, incorrect signatures and truncated WebP files', async () => {
  const file = (bytes: number[], type: string) =>
    new File([new Uint8Array(bytes)], 'photo', { type });
  await expect(
    hasSupportedProfilePhotoSignature(
      file([0xff, 0xd8, 0xff, 0xe0], 'image/jpeg'),
    ),
  ).resolves.toBe(true);
  await expect(
    hasSupportedProfilePhotoSignature(
      file([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'image/png'),
    ),
  ).resolves.toBe(true);
  await expect(
    hasSupportedProfilePhotoSignature(
      file(
        [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50],
        'image/webp',
      ),
    ),
  ).resolves.toBe(true);
  await expect(
    hasSupportedProfilePhotoSignature(
      file([0x3c, 0x73, 0x76, 0x67], 'image/png'),
    ),
  ).resolves.toBe(false);
  await expect(
    hasSupportedProfilePhotoSignature(
      file([0x52, 0x49, 0x46, 0x46], 'image/webp'),
    ),
  ).resolves.toBe(false);
  await expect(
    hasSupportedProfilePhotoSignature(file([0xff, 0xd8, 0xff], 'image/png')),
  ).resolves.toBe(false);
});
