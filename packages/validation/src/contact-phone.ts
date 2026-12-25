import { z } from 'zod';

// Preserve ordinary display formatting while accepting Arabic-Indic and
// Eastern Arabic-Indic digits. Do not infer the caller's country or add a code.
const asciiDigits = (phone: string) =>
  phone
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) =>
      String(
        digit.charCodeAt(0) - (digit.charCodeAt(0) >= 0x06f0 ? 0x06f0 : 0x0660),
      ),
    )
    .replace(/[\u00a0\u202f]/g, ' ');

/** A bounded, dialable local or international number, not a carrier lookup.
 * Retain the validated draft's original digits and spacing so a pre-release
 * retry with the same idempotency key still finds the original enquiry. */
export const enquiryPhoneSchema = z
  .string()
  .trim()
  .max(30)
  .refine((value) => {
    const normalized = asciiDigits(value);
    if (!/^(?:\+?[0-9]|\([0-9])[0-9 ().-]*$/.test(normalized)) return false;
    return /^\+?\d{6,15}$/.test(normalized.replace(/[() .-]/g, ''));
  }, 'Phone number is invalid');

/** Invoke only for a validated enquiry phone, after deriving its request key. */
export function normalizeEnquiryPhone(value: string) {
  const normalized = asciiDigits(value);
  // Consultation client intake supports normal presentation lengths.
  // Compact unusually spaced valid numbers to keep them convertible.
  return normalized.length > 24 || !/^\+?[0-9]/.test(normalized)
    ? normalized.replace(/[() .-]/g, '')
    : normalized;
}

/** CRM waitlist accepts explicit international or Algerian mobile numbers. */
export function normalizeWaitlistPhone(value: string) {
  let phone = asciiDigits(value).replace(/[() .-]/g, '');
  if (phone.startsWith('00')) phone = '+' + phone.slice(2);
  if (/^0[567]\d{8}$/.test(phone)) phone = '+213' + phone.slice(1);
  if (/^213[567]\d{8}$/.test(phone)) phone = '+' + phone;
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}

export const waitlistPhoneSchema = enquiryPhoneSchema.refine(
  (value) => normalizeWaitlistPhone(value) !== null,
  'Enter an Algerian mobile number or an international number with country code',
);
