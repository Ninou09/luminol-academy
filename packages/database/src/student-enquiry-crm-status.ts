import { z } from 'zod';
import { crmIntakeConfig } from './crm-intake-outbox';
import type { PrismaClient } from '../generated/prisma/client';

const receiptIdSchema = z.string().regex(/^[1-9][0-9]{0,15}$/);
const statusSchema = z.enum(['NEW', 'IN_REVIEW', 'CLOSED']);
const externalIdSchema = z
  .string()
  .regex(/^website:enquiry:portal-[a-f0-9]{64}$/);

export type StudentCrmStatusConfig = { endpoint: string; token: string };

/** No networking unless the separately approved read-only contract is verified.
 * The capture credential cannot also be used for reading.
 */
export function studentCrmStatusConfig(
  env: NodeJS.ProcessEnv = process.env,
): StudentCrmStatusConfig | null {
  const intake = crmIntakeConfig(env);
  const token = env.LUMINOL_CRM_STUDENT_STATUS_TOKEN ?? '';
  if (
    env.LUMINOL_CRM_STUDENT_STATUS_VERIFIED !== '1' ||
    env.LUMINOL_PORTAL_ENQUIRIES_ENABLED !== '1' ||
    !intake.enabled ||
    !intake.endpoint ||
    token === intake.token ||
    !/^[!-~]{32,256}$/.test(token)
  )
    return null;
  return {
    token,
    endpoint: new URL(
      '/api/integrations/portal/enquiry-status',
      intake.endpoint,
    ).href,
  };
}

export async function fetchStudentCrmStatus(
  config: StudentCrmStatusConfig,
  externalId: string,
  receiptId: string,
  transport: typeof fetch = fetch,
) {
  if (
    !externalIdSchema.safeParse(externalId).success ||
    !receiptIdSchema.safeParse(receiptId).success
  )
    return null;
  try {
    const response = await transport(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.token}`,
      },
      body: JSON.stringify({
        contract_version: 1,
        external_id: externalId,
        intake_id: receiptId,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return null;
    // The verified receiver returns a tiny allowlisted record, never names/contact details.
    if (!response.body) return null;
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let raw = '',
      received = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > 2048) return null;
        raw += decoder.decode(value, { stream: true });
      }
      raw += decoder.decode();
    } finally {
      await reader.cancel().catch(() => undefined);
      reader.releaseLock();
    }
    const parsed = z
      .strictObject({
        contract_version: z.literal(1),
        external_id: z.literal(externalId),
        intake_id: z.literal(receiptId),
        status: statusSchema,
      })
      .safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.status : null;
  } catch {
    return null;
  }
}

/** Pull only owned, consented, durably acknowledged portal enquiries.
 * A local check timestamp rejects stale concurrent worker responses.
 * CRM case status never grants access to an enrollment or payment.
 */
export async function refreshStudentCrmStatuses(
  client: PrismaClient,
  config: StudentCrmStatusConfig | null = studentCrmStatusConfig(),
  options: { now?: Date; transport?: typeof fetch } = {},
) {
  if (!config) return { checked: 0, updated: 0, unavailable: 0 };
  const now = options.now ?? new Date();
  const earliest = new Date(now.getTime() - 15 * 60_000);
  const eligible = {
    user: { deletedAt: null },
    enquiry: {
      consent: true,
      status: { notIn: ['SPAM' as const, 'CLOSED' as const] },
      crmIntake: {
        is: { status: 'DELIVERED' as const, receiptId: { not: null } },
      },
    },
  };
  const rows = await client.studentEnquiryRequest.findMany({
    where: {
      ...eligible,
      OR: [{ lastCrmCheckAt: null }, { lastCrmCheckAt: { lte: earliest } }],
    },
    select: {
      enquiryId: true,
      lastCrmCheckAt: true,
      enquiry: { select: { crmIntake: { select: { receiptId: true } } } },
    },
    orderBy: [
      { lastCrmCheckAt: { sort: 'asc', nulls: 'first' } },
      { enquiryId: 'asc' },
    ],
    take: 10,
  });
  let checked = 0,
    updated = 0,
    unavailable = 0;
  for (const row of rows) {
    const receiptId = row.enquiry.crmIntake?.receiptId;
    if (!receiptId) continue;
    const where = {
      enquiryId: row.enquiryId,
      ...eligible,
      lastCrmCheckAt: row.lastCrmCheckAt,
      enquiry: {
        ...eligible.enquiry,
        crmIntake: { is: { status: 'DELIVERED' as const, receiptId } },
      },
    };
    // Mark before network IO: two workers cannot poll the same row concurrently.
    if (
      !(
        await client.studentEnquiryRequest.updateMany({
          where,
          data: { lastCrmCheckAt: now },
        })
      ).count
    )
      continue;
    checked++;
    const status = await fetchStudentCrmStatus(
      config,
      'website:enquiry:' + row.enquiryId,
      receiptId,
      options.transport,
    );
    if (!status) {
      unavailable++;
      continue;
    }
    updated += (
      await client.studentEnquiryRequest.updateMany({
        where: { ...where, lastCrmCheckAt: now },
        data: { crmStatus: status },
      })
    ).count;
  }
  return { checked, updated, unavailable };
}
