import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { z } from 'zod';
import type { Prisma, PrismaClient } from '../generated/prisma/client';

export const crmIntakeEndpoint =
  'https://luminol-academy-crm.vercel.app/api/integrations/n8n/inquiries';
export const crmIntakeCaptureEnabled = (env: NodeJS.ProcessEnv = process.env) =>
  env.LUMINOL_CRM_INTAKE_CAPTURE_ENABLED === '1';
const roleSchema = z.enum(['PSYCHOLOGIST', 'PRACTITIONER']);
const deliverySchema = z.enum(['IN_PERSON', 'ONLINE', 'FLEXIBLE', 'NOT_SURE']);
const payloadSchema = z
  .strictObject({
    contract_version: z.literal(2),
    external_id: z.string().min(1).max(150),
    name: z.string().min(1).max(100),
    email: z
      .union([z.literal(''), z.email()])
      .refine((value) => value.length <= 254),
    phone: z.union([z.literal(''), z.string().regex(/^\+[1-9]\d{7,14}$/)]),
    language: z.enum(['العربية', 'English', 'Français']),
    consent: z.literal(true),
    consent_scope: z.literal('ENQUIRY_REPLY_ONLY'),
    preferred_contact: z.enum(['EMAIL', 'PHONE', 'WHATSAPP']),
    service_type: z.string().min(1).max(80),
    course_interest: z.string().max(180),
    source: z.enum(['website', 'website-waitlist']),
    campaign: z.literal(''),
    submitted_at: z.iso.datetime(),
    programme_slug: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(96)
      .optional(),
    waitlist_role: roleSchema.optional(),
    delivery_preference: deliverySchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (
      (value.preferred_contact === 'EMAIL' && !value.email) ||
      (value.preferred_contact !== 'EMAIL' && !value.phone)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'A valid preferred contact is required',
      });
    if (
      value.source === 'website-waitlist' &&
      (!value.waitlist_role ||
        !value.delivery_preference ||
        !value.programme_slug ||
        !value.phone)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Waitlist needs an explicit role, format and programme',
      });
  });
export type CrmIntakePayload = z.infer<typeof payloadSchema>;
const receiptSchema = z.object({
  contract_version: z.literal(2),
  ok: z.literal(true),
  external_id: z.string(),
  intake_id: z.number().int().positive(),
  task_id: z.number().int().positive(),
  replayed: z.boolean(),
});
const MAX_ATTEMPTS = 8;
const LEASE_MS = 60_000;

function normalizedPhone(value: string | null | undefined) {
  let phone = (value ?? '')
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776))
    .replace(/[\s().\-\u200e\u200f]/g, '');
  if (phone.startsWith('00')) phone = '+' + phone.slice(2);
  if (/^0[567]\d{8}$/.test(phone)) phone = '+213' + phone.slice(1);
  if (/^213[567]\d{8}$/.test(phone)) phone = '+' + phone;
  return phone;
}

type IntakeOptions = { waitlistRole?: z.infer<typeof roleSchema> };
export function buildCrmIntakePayload(
  enquiry: Pick<
    Prisma.EnquiryCreateManyInput,
    | 'name'
    | 'email'
    | 'phone'
    | 'locale'
    | 'consent'
    | 'school'
    | 'programmeSlug'
    | 'programmeTitleSnapshot'
    | 'source'
    | 'deliveryPreference'
    | 'preferredContact'
  > & { id: string; createdAt: Date },
  options: IntakeOptions = {},
) {
  const isWaitlist = enquiry.source === 'website-waitlist';
  const serviceType =
    enquiry.school === 'PSYCHOLOGY'
      ? enquiry.programmeSlug || isWaitlist
        ? 'Psychology course'
        : 'Psychology consultation'
      : enquiry.school === 'LANGUAGES'
        ? 'Language course'
        : enquiry.school === 'TRAINING'
          ? 'Training'
          : 'Other';
  // Ordinary enquiries transmit only the selected contact channel. The native
  // waitlist explicitly requires a phone and allows an optional reply email.
  const phone =
    isWaitlist || enquiry.preferredContact !== 'EMAIL'
      ? normalizedPhone(enquiry.phone)
      : '';
  const email =
    isWaitlist || enquiry.preferredContact === 'EMAIL'
      ? (enquiry.email ?? '').trim().toLowerCase()
      : '';
  // Preserve the requested contact method: invalid phone must not lead to fallback to email.
  const raw = {
    contract_version: 2,
    external_id: `website:enquiry:${enquiry.id}`,
    name: enquiry.name,
    email,
    phone,
    language:
      enquiry.locale === 'ar'
        ? 'العربية'
        : enquiry.locale === 'fr'
          ? 'Français'
          : 'English',
    consent: enquiry.consent,
    consent_scope: 'ENQUIRY_REPLY_ONLY',
    preferred_contact: enquiry.preferredContact,
    service_type: serviceType,
    course_interest: enquiry.programmeTitleSnapshot ?? '',
    source: isWaitlist ? 'website-waitlist' : 'website',
    campaign: '',
    submitted_at: enquiry.createdAt.toISOString(),
    ...(enquiry.programmeSlug ? { programme_slug: enquiry.programmeSlug } : {}),
    ...(options.waitlistRole ? { waitlist_role: options.waitlistRole } : {}),
    ...(enquiry.deliveryPreference
      ? { delivery_preference: enquiry.deliveryPreference }
      : {}),
  };
  const parsed = payloadSchema.safeParse(raw);
  if (
    !parsed.success ||
    ((enquiry.preferredContact === 'PHONE' ||
      enquiry.preferredContact === 'WHATSAPP') &&
      !phone) ||
    (enquiry.preferredContact === 'EMAIL' && !email)
  )
    return null;
  return parsed.data;
}

/** Save the receipt and immutable outbound fields in one transaction. Retry of an existing id never creates an extra queue item. */
export async function storeCrmQueuedEnquiry(
  client: PrismaClient,
  id: string | undefined,
  data: Prisma.EnquiryCreateManyInput,
  options: IntakeOptions = {},
) {
  if (!crmIntakeCaptureEnabled()) {
    if (!id) {
      const saved = await client.enquiry.create({ data });
      return { id: saved.id, created: true };
    }
    const result = await client.enquiry.createMany({
      data: { ...data, id },
      skipDuplicates: true,
    });
    return { id, created: result.count === 1 };
  }
  return client.$transaction(async (tx) => {
    const createdAt = new Date();
    const enquiryId = id ?? randomUUID();
    const result = await tx.enquiry.createMany({
      data: { ...data, id: enquiryId, createdAt },
      skipDuplicates: true,
    });
    if (result.count !== 1) return { id: enquiryId, created: false };
    const payload = buildCrmIntakePayload(
      { ...data, id: enquiryId, createdAt },
      options,
    );
    await tx.crmIntakeOutbox.create({
      data: {
        enquiryId,
        payload: payload ?? {},
        waitlistRole: options.waitlistRole ?? null,
        status: payload ? 'PENDING' : 'NEEDS_REVIEW',
        errorCode: payload ? null : 'INVALID_OR_UNSUPPORTED_FIELDS',
      },
    });
    return { id: enquiryId, created: true };
  });
}

export type CrmIntakeConfig = {
  enabled: boolean;
  token: string;
  endpoint: string | null;
  waitlistVerified: boolean;
};
export function crmIntakeConfig(
  env: NodeJS.ProcessEnv = process.env,
): CrmIntakeConfig {
  const capture = crmIntakeCaptureEnabled(env),
    delivery = env.LUMINOL_CRM_INTAKE_DELIVERY_ENABLED === '1',
    verified = env.LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED === '1';
  const token = env.LUMINOL_CRM_INTAKE_TOKEN ?? '';
  let endpoint: string | null = null;
  try {
    const configured = new URL(env.LUMINOL_CRM_INTAKE_ENDPOINT ?? '');
    const trusted = env.LUMINOL_CRM_INTAKE_VERIFIED_ORIGIN;
    if (
      configured.protocol === 'https:' &&
      configured.origin === trusted &&
      !configured.username &&
      !configured.password &&
      !configured.port &&
      !configured.search &&
      !configured.hash &&
      configured.pathname === '/api/integrations/n8n/inquiries' &&
      configured.hostname.includes('.') &&
      !isIP(configured.hostname) &&
      !configured.hostname.endsWith('.local') &&
      !configured.hostname.endsWith('.internal')
    )
      endpoint = configured.href;
  } catch {
    /* Missing or malformed operator verification fails closed. */
  }
  return {
    enabled:
      capture &&
      delivery &&
      verified &&
      endpoint !== null &&
      /^[!-~]{32,256}$/.test(token),
    token,
    endpoint,
    waitlistVerified: env.LUMINOL_CRM_WAITLIST_CONTRACT_VERIFIED === '1',
  };
}

type DeliveryOutcome =
  | { kind: 'delivered'; receiptId: string; receiptTaskId: string }
  | { kind: 'retry' | 'review'; code: string };
/** The verified receiver must return contract v2 and the same external ID. A v1 HTTP 200 must not acknowledge consent or waitlist metadata. */
export async function sendCrmIntake(
  payload: CrmIntakePayload,
  config: CrmIntakeConfig,
  transport: typeof fetch = fetch,
): Promise<DeliveryOutcome> {
  if (
    !config.enabled ||
    !config.endpoint ||
    (payload.source === 'website-waitlist' && !config.waitlistVerified)
  )
    return { kind: 'review', code: 'CONTRACT_UNVERIFIED' };
  try {
    const response = await transport(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.token}`,
      },
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 401 || response.status === 403)
      return { kind: 'review', code: 'AUTHORIZATION_FAILED' };
    if (response.status === 409)
      return { kind: 'retry', code: 'CONFLICT_OR_CONCURRENT_WRITE' };
    if (response.status === 429 || response.status >= 500)
      return { kind: 'retry', code: 'RECEIVER_UNAVAILABLE' };
    if (!response.ok) return { kind: 'review', code: 'RECEIVER_REJECTED' };
    const receipt = receiptSchema.safeParse(await response.json());
    if (!receipt.success || receipt.data.external_id !== payload.external_id)
      return { kind: 'review', code: 'INVALID_RECEIPT' };
    return {
      kind: 'delivered',
      receiptId: String(receipt.data.intake_id),
      receiptTaskId: String(receipt.data.task_id),
    };
  } catch {
    return { kind: 'retry', code: 'TRANSPORT_UNCERTAIN' };
  }
}

/** Atomic compare-and-swap lease. A crash after delivery is safely retried using receiver's stable ID. A stale worker cannot save receipt. */
export async function dispatchCrmIntakeBatch(
  client: PrismaClient,
  config: CrmIntakeConfig = crmIntakeConfig(),
  options: { limit?: number; now?: Date; transport?: typeof fetch } = {},
) {
  if (!config.enabled) return { processed: 0, disabled: true };
  const now = options.now ?? new Date();
  const due: Prisma.CrmIntakeOutboxWhereInput = {
    OR: [
      { status: 'PENDING', nextAttemptAt: { lte: now } },
      { status: 'PROCESSING', lockedUntil: { lte: now } },
    ],
  };
  const rows = await client.crmIntakeOutbox.findMany({
    where: due,
    select: { id: true },
    take: Math.max(1, Math.min(25, options.limit ?? 10)),
    orderBy: [{ nextAttemptAt: 'asc' }, { id: 'asc' }],
  });
  let processed = 0;
  for (const row of rows) {
    const lockToken = randomUUID();
    const leaseTime = options.now ?? new Date();
    const claimed = await client.crmIntakeOutbox.updateMany({
      where: { id: row.id, ...due },
      data: {
        status: 'PROCESSING',
        lockToken,
        lockedUntil: new Date(leaseTime.getTime() + LEASE_MS),
        attempts: { increment: 1 },
      },
    });
    if (claimed.count !== 1) continue;
    const item = await client.crmIntakeOutbox.findFirst({
      where: { id: row.id, lockToken },
      select: {
        payload: true,
        attempts: true,
        enquiry: { select: { consent: true, status: true } },
      },
    });
    if (!item) continue;
    const parsed = payloadSchema.safeParse(item.payload);
    const outcome: DeliveryOutcome =
      !item.enquiry.consent ||
      item.enquiry.status === 'SPAM' ||
      item.enquiry.status === 'CLOSED'
        ? { kind: 'review', code: 'CONSENT_OR_STATUS_CHANGED' }
        : !parsed.success
          ? { kind: 'review', code: 'INVALID_SNAPSHOT' }
          : item.attempts > MAX_ATTEMPTS
            ? { kind: 'review', code: 'MAX_ATTEMPTS' }
            : await sendCrmIntake(
                parsed.data,
                config,
                options.transport ?? fetch,
              );
    const finished = options.now ?? new Date();
    const common = { lockToken: null, lockedUntil: null };
    const result: Prisma.CrmIntakeOutboxUpdateManyMutationInput =
      outcome.kind === 'delivered'
        ? {
            ...common,
            status: 'DELIVERED',
            payload: {},
            errorCode: null,
            receiptId: outcome.receiptId,
            receiptTaskId: outcome.receiptTaskId,
            deliveredAt: finished,
          }
        : outcome.kind === 'retry' && item.attempts < MAX_ATTEMPTS
          ? {
              ...common,
              status: 'PENDING',
              errorCode: outcome.code,
              nextAttemptAt: new Date(
                finished.getTime() +
                  Math.min(
                    3_600_000,
                    60_000 * 2 ** Math.max(0, item.attempts - 1),
                  ),
              ),
            }
          : { ...common, status: 'NEEDS_REVIEW', errorCode: outcome.code };
    await client.crmIntakeOutbox.updateMany({
      where: { id: row.id, lockToken, status: 'PROCESSING' },
      data: result,
    });
    processed++;
  }
  return { processed, disabled: false };
}
