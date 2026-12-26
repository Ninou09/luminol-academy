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
