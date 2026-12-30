import { z } from 'zod';

export const nameSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().max(80),
});
const photoTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function isValidProfilePhoto(file: { type: string; size: number }) {
  return (
    photoTypes.has(file.type) && file.size > 0 && file.size <= 5 * 1024 * 1024
  );
}

export function profileInitials(name: string) {
  return name
    .trim()
    .split(/\s+/u)
    .slice(0, 2)
    .map((part) => Array.from(part)[0] ?? '')
    .join('')
    .toLocaleUpperCase();
}

export function passwordsMatch(
  password: string,
  confirmation: FormDataEntryValue | null,
) {
  return password.length >= 8 && password === confirmation;
}

/** A browser MIME string is only a hint; reject mismatched file signatures before upload. */
export async function hasSupportedProfilePhotoSignature(
  file: Pick<File, 'type' | 'size' | 'slice'>,
) {
  if (!isValidProfilePhoto(file)) return false;
  try {
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const matches = (offset: number, expected: number[]) =>
      expected.every((byte, index) => bytes[offset + index] === byte);
    if (file.type === 'image/jpeg') return matches(0, [0xff, 0xd8, 0xff]);
    if (file.type === 'image/png')
      return matches(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    return (
      matches(0, [0x52, 0x49, 0x46, 0x46]) &&
      matches(8, [0x57, 0x45, 0x42, 0x50])
    );
  } catch {
    return false;
  }
}
