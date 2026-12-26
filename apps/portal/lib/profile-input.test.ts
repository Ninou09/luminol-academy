import { describe, expect, it } from 'vitest';
import {
  isValidProfilePhoto,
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
