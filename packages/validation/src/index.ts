import { z } from 'zod';
import { enquiryPhoneSchema, waitlistPhoneSchema } from './contact-phone';

export {
  enquiryPhoneSchema,
  normalizeEnquiryPhone,
  normalizeWaitlistPhone,
  waitlistPhoneSchema,
} from './contact-phone';

export const localeSchema = z.enum(['ar', 'en', 'fr']);
export const enquirySchoolSchema = z.enum([
  'PSYCHOLOGY',
  'LANGUAGES',
  'TRAINING',
  'GENERAL',
]);
export const enquiryContactPreferenceSchema = z.enum([
  'EMAIL',
  'PHONE',
  'WHATSAPP',
]);
export const enquiryDeliveryPreferenceSchema = z.enum([
  'IN_PERSON',
  'ONLINE',
  'FLEXIBLE',
  'NOT_SURE',
]);
export const enquiryTimingPreferenceSchema = z.enum([
  'SOON',
  'WITHIN_MONTH',
  'LATER',
  'NOT_SURE',
]);
export const publicProgrammeSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(96)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const enquiryCampaignValueSchema = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim().length === 0 ? undefined : value,
  z.string().trim().min(1).max(160).optional(),
);

const enquiryLandingPathSchema = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim().length === 0 ? undefined : value,
  z
    .string()
    .trim()
    .min(1)
    .max(240)
    .regex(/^\/[^?#\s]*$/)
    .optional(),
);

const enquiryEmailSchema = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim() : value),
  z.union([z.literal(''), z.email().max(254)]),
);

export const enquiryNameSchema = z.string().trim().min(2).max(100);

export const contactSchema = z
  .object({
    name: enquiryNameSchema,
    email: enquiryEmailSchema.default(''),
    phone: z.union([z.string().trim().max(0), enquiryPhoneSchema]).optional(),
    city: z.string().trim().max(120).optional(),
    preferredContact: enquiryContactPreferenceSchema,
    deliveryPreference: enquiryDeliveryPreferenceSchema.optional(),
    timingPreference: enquiryTimingPreferenceSchema.optional(),
    school: enquirySchoolSchema,
    programmeSlug: publicProgrammeSlugSchema.optional(),
    programmeInterest: z
      .enum(['published-programme', 'reviewed-outline'])
      .optional(),
    waitlistSlug: z.literal('short-term-therapies').optional(),
    waitlistRole: z.enum(['PSYCHOLOGIST', 'PRACTITIONER']).optional(),
    landingPath: enquiryLandingPathSchema,
    utmSource: enquiryCampaignValueSchema,
    utmMedium: enquiryCampaignValueSchema,
    utmCampaign: enquiryCampaignValueSchema,
    utmContent: enquiryCampaignValueSchema,
    message: z.string().trim().max(2_000).default(''),
    locale: localeSchema.default('en'),
    consent: z.literal(true),
    website: z.string().max(0).optional(),
  })
  .superRefine((data, context) => {
    if (data.programmeInterest) {
      if (
        !data.programmeSlug ||
        data.waitlistSlug ||
        data.waitlistRole ||
        data.message ||
        data.city ||
        data.timingPreference ||
        (data.preferredContact === 'EMAIL' && Boolean(data.phone)) ||
        (data.preferredContact !== 'EMAIL' && Boolean(data.email)) ||
        (data.preferredContact !== 'EMAIL' &&
          !waitlistPhoneSchema.safeParse(data.phone).success)
      ) {
        context.addIssue({
          code: 'custom',
          message:
            'A programme interest request needs a verified programme and a reply channel, without personal notes.',
          path: ['programmeInterest'],
        });
      }
    }
    if (data.waitlistSlug) {
      if (!waitlistPhoneSchema.safeParse(data.phone).success)
        context.addIssue({
          code: 'custom',
          message:
            'A valid international or Algerian mobile number is required.',
          path: ['phone'],
        });
      if (
        data.programmeSlug ||
        !data.waitlistRole ||
        !data.phone ||
        !['PHONE', 'WHATSAPP'].includes(data.preferredContact) ||
        !['IN_PERSON', 'ONLINE'].includes(data.deliveryPreference ?? '')
      ) {
        context.addIssue({
          code: 'custom',
          message:
            'A waitlist request needs a role, phone and participation format.',
          path: ['waitlistSlug'],
        });
      }
    } else if (data.waitlistRole) {
      context.addIssue({
        code: 'custom',
        message: 'Unexpected waitlist role.',
        path: ['waitlistRole'],
      });
    }
    if (data.preferredContact === 'EMAIL' && !data.email) {
      context.addIssue({
        code: 'custom',
        message:
          'An email address is required for the selected contact method.',
        path: ['email'],
      });
    }

    if (
      (data.preferredContact === 'PHONE' ||
        data.preferredContact === 'WHATSAPP') &&
      !data.phone?.trim()
    ) {
      context.addIssue({
        code: 'custom',
        message: 'A phone number is required for the selected contact method.',
        path: ['phone'],
      });
    }
  });

export type ContactInput = z.infer<typeof contactSchema>;
