import { randomUUID } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { isIP } from 'node:net';
import { z } from 'zod';
import type { Prisma, PrismaClient } from '../generated/prisma/client';
import {
  buildPortalRegistrationEvent,
  portalRegistrationContract,
  portalRegistrationEventId,
} from './portal-registration';

const path = '/api/integrations/portal/registrations';
const MAX_ATTEMPTS = 8;
const LEASE_MS = 60_000;
const IO_TIMEOUT_MS = 10_000;
const MAX_RECEIPT_BYTES = 2048;

export type RegistrationDeliveryConfig = Readonly<{
  endpoint: string;
  token: string;
}>;

export function registrationDeliveryConfig(
  env: NodeJS.ProcessEnv = process.env,
): RegistrationDeliveryConfig | null {
  const token = env.LUMINOL_PORTAL_REGISTRATION_TOKEN ?? '';
  if (
    env.LUMINOL_PORTAL_REGISTRATION_DELIVERY_ENABLED !== '1' ||
    env.LUMINOL_PORTAL_REGISTRATION_CONTRACT_VERIFIED !== '1' ||
    env.LUMINOL_PORTAL_REGISTRATION_NOTICE_VERIFIED !== '1' ||
    !/^[!-~]{32,256}$/.test(token) ||
    [
      env.LUMINOL_CRM_INTAKE_TOKEN,
      env.LUMINOL_CRM_STUDENT_STATUS_TOKEN,
      env.CRON_SECRET,
      env.CLERK_SECRET_KEY,
      env.CLERK_WEBHOOK_SECRET,
    ].includes(token)
  )
    return null;
  try {
    const url = new URL(env.LUMINOL_PORTAL_REGISTRATION_ENDPOINT ?? '');
    const host = url.hostname;
    if (
      url.protocol !== 'https:' ||
      url.origin !== env.LUMINOL_PORTAL_REGISTRATION_VERIFIED_ORIGIN ||
      url.pathname !== path ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash ||
      !host.includes('.') ||
      isIP(host) ||
      !/^[a-z0-9.-]+$/.test(host) ||
      host.endsWith('.') ||
      /\.(?:localhost|local|internal|onion|lan|home|invalid|test)$/.test(host)
    )
      return null;
    return { endpoint: url.href, token };
  } catch {
    return null;
  }
}

/** Private, reserved, loopback and non-unicast IPv4 destinations fail closed. */
export function isPublicRegistrationAddress(address: string): boolean {
  if (isIP(address) !== 4) return false;
  const [a, b, c] = address.split('.').map(Number);
  if (a === undefined || b === undefined || c === undefined) return false;
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 &&
      (b === 168 ||
        (b === 0 && (c === 0 || c === 2)) ||
        (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
}

type Event = z.infer<typeof portalRegistrationContract>;
type DeliveryResponse = { status: number; body: string };
export type RegistrationTransport = (
  config: RegistrationDeliveryConfig,
  event: Event,
) => Promise<DeliveryResponse>;

/**
 * Direct TLS to the DNS-verified and pinned public IPv4 address. A custom
 * lookup prevents rebinding between validation and connection; hostname and
 * certificate verification still use the configured origin. No redirects,
 * proxy, unbounded responses or fallback to another host.
 */
async function httpsTransport(
  config: RegistrationDeliveryConfig,
  event: Event,
): Promise<DeliveryResponse> {
  const url = new URL(config.endpoint);
  if (
    url.protocol !== 'https:' ||
    url.pathname !== path ||
    url.username ||
    url.password ||
    url.port ||
    url.search ||
    url.hash
  )
    throw new Error('UNSAFE_ADDRESS');
  const started = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let addresses;
  try {
    addresses = await Promise.race([
      lookup(url.hostname, { family: 4, all: true }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('DNS_TIMEOUT')),
          IO_TIMEOUT_MS,
        );
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
  if (
    !addresses.length ||
    !addresses.every(({ address }) => isPublicRegistrationAddress(address))
  )
    throw new Error('UNSAFE_ADDRESS');
  const pinned = addresses[0]!.address;
  const remaining = IO_TIMEOUT_MS - (Date.now() - started);
  if (remaining < 1) throw new Error('TRANSPORT_TIMEOUT');
  const body = JSON.stringify(event);
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        method: 'POST',
        family: 4,
        agent: false,
        rejectUnauthorized: true,
        // In Node 20+ only IPv4 is requested here. Preserve normal TLS hostname.
        lookup: (_host, _options, callback) => callback(null, pinned, 4),
        signal: AbortSignal.timeout(remaining),
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: 'Bearer ' + config.token,
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        let received = 0;
        res.on('data', (chunk: Buffer) => {
          received += chunk.length;
          if (received > MAX_RECEIPT_BYTES) {
            res.destroy(new Error('RECEIPT_TOO_LARGE'));
            return;
          }
          chunks.push(chunk);
        });
        res.on('error', reject);
        res.on('aborted', () => reject(new Error('RECEIPT_ABORTED')));
        res.on('end', () =>
          resolve({
            status: res.statusCode ?? 500,
            body: Buffer.concat(chunks).toString('utf8'),
          }),
        );
      },
    );
    req.on('error', reject);
    req.end(body);
  });
}

const receiptSchema = z.strictObject({
  contract_version: z.literal(1),
  external_id: z.string(),
  learner_id: z.string(),
  status: z.enum(['NEW', 'REVIEWED', 'DELETED']),
  replayed: z.boolean(),
});

type Outcome =
  | { kind: 'delivered'; status: 'NEW' | 'REVIEWED' | 'DELETED' }
  | { kind: 'retry' | 'review'; code: string };

export async function sendPortalRegistration(
  config: RegistrationDeliveryConfig,
  event: Event,
  transport: RegistrationTransport = httpsTransport,
): Promise<Outcome> {
  if (!portalRegistrationContract.safeParse(event).success)
    return { kind: 'review', code: 'INVALID_EVENT' };
  try {
    const res = await transport(config, event);
    if (res.status === 401 || res.status === 403)
      return { kind: 'review', code: 'AUTHORIZATION_FAILED' };
    if (res.status === 409 || res.status === 429 || res.status >= 500)
      return { kind: 'retry', code: 'RECEIVER_UNAVAILABLE_OR_CONFLICT' };
    if (res.status !== 200 || Buffer.byteLength(res.body) > MAX_RECEIPT_BYTES)
      return { kind: 'review', code: 'RECEIVER_REJECTED' };
    let raw: unknown;
    try {
      raw = JSON.parse(res.body);
    } catch {
      return { kind: 'review', code: 'INVALID_RECEIPT' };
    }
    const receipt = receiptSchema.safeParse(raw);
    if (
      !receipt.success ||
      receipt.data.external_id !== event.external_id ||
      receipt.data.learner_id !== event.learner_id ||
      (event.event === 'VERIFIED_STUDENT_DELETED' &&
        receipt.data.status !== 'DELETED')
    )
      return { kind: 'review', code: 'INVALID_RECEIPT' };
    return { kind: 'delivered', status: receipt.data.status };
  } catch (error) {
    if (error instanceof Error && error.message === 'UNSAFE_ADDRESS')
      return { kind: 'review', code: 'UNSAFE_ADDRESS' };
    return { kind: 'retry', code: 'TRANSPORT_OR_RECEIPT_UNCERTAIN' };
  }
}

/** Atomic lease; deletions can independently drain after capture stops.
 * Never suppress an already acknowledged registration. A pending one is
 * superseded only by an enduring local deletion event, and its deletion is
 * still independently tracked and must receive a terminal CRM receipt.
 */
export async function dispatchPortalRegistrationBatch(
  client: PrismaClient,
  config: RegistrationDeliveryConfig | null = registrationDeliveryConfig(),
  options: {
    limit?: number;
    now?: Date;
    transport?: RegistrationTransport;
  } = {},
) {
  const counts = {
    processed: 0,
    delivered: 0,
    retrying: 0,
    needsReview: 0,
    superseded: 0,
  };
  if (!config) return { ...counts, disabled: true };
  const now = options.now ?? new Date();
  const due: Prisma.PortalRegistrationOutboxWhereInput = {
    OR: [
      { deliveryStatus: 'PENDING', nextAttemptAt: { lte: now } },
      { deliveryStatus: 'PROCESSING', lockedUntil: { lte: now } },
    ],
  };
  const rows = await client.portalRegistrationOutbox.findMany({
    where: due,
    select: { id: true },
    orderBy: [{ event: 'desc' }, { nextAttemptAt: 'asc' }, { id: 'asc' }],
    take: Math.max(1, Math.min(25, options.limit ?? 10)),
  });
  for (const row of rows) {
    const lockToken = randomUUID();
    const leaseTime = options.now ?? new Date();
    const claimed = await client.portalRegistrationOutbox.updateMany({
      where: { id: row.id, ...due },
      data: {
        deliveryStatus: 'PROCESSING',
        lockToken,
        lockedUntil: new Date(leaseTime.getTime() + LEASE_MS),
        attempts: { increment: 1 },
      },
    });
    if (claimed.count !== 1) continue;
    const item = await client.portalRegistrationOutbox.findFirst({
      where: { id: row.id, lockToken, deliveryStatus: 'PROCESSING' },
      select: {
        id: true,
        learnerId: true,
        event: true,
        verifiedAt: true,
        attempts: true,
      },
    });
    if (!item) continue;
    const deleted =
      item.event === 'VERIFIED_STUDENT_REGISTERED'
        ? await client.portalRegistrationOutbox.findUnique({
            where: {
              id: portalRegistrationEventId(
                item.learnerId,
                'VERIFIED_STUDENT_DELETED',
              ),
            },
            select: { id: true },
          })
        : null;
    let data: Prisma.PortalRegistrationOutboxUpdateManyMutationInput;
    let bucket: 'delivered' | 'retrying' | 'needsReview' | 'superseded';
    const common = { lockToken: null, lockedUntil: null };
    if (deleted) {
      data = { ...common, deliveryStatus: 'SUPERSEDED', errorCode: null };
      bucket = 'superseded';
    } else {
      let outcome: Outcome = { kind: 'review', code: 'INVALID_EVENT' };
      if (item.attempts > MAX_ATTEMPTS)
        outcome = { kind: 'review', code: 'MAX_ATTEMPTS' };
      else {
        try {
          const event = buildPortalRegistrationEvent(item);
          outcome = await sendPortalRegistration(
            config,
            event,
            options.transport,
          );
        } catch {
          /* Invalid persisted event stays in manual review. */
        }
      }
      const finished = options.now ?? new Date();
      if (outcome.kind === 'delivered') {
        data = {
          ...common,
          deliveryStatus: 'DELIVERED',
          errorCode: null,
          receiptStatus: outcome.status,
          deliveredAt: finished,
        };
        bucket = 'delivered';
      } else if (outcome.kind === 'retry' && item.attempts < MAX_ATTEMPTS) {
        data = {
          ...common,
          deliveryStatus: 'PENDING',
          errorCode: outcome.code,
          nextAttemptAt: new Date(
            finished.getTime() +
              Math.min(3_600_000, 60_000 * 2 ** (item.attempts - 1)),
          ),
        };
        bucket = 'retrying';
      } else {
        data = {
          ...common,
          deliveryStatus: 'NEEDS_REVIEW',
          errorCode: outcome.code,
        };
        bucket = 'needsReview';
      }
    }
    const saved = await client.portalRegistrationOutbox.updateMany({
      where: { id: row.id, lockToken, deliveryStatus: 'PROCESSING' },
      data,
    });
    if (saved.count === 1) {
      counts.processed++;
      counts[bucket]++;
    }
  }
  return { ...counts, disabled: false };
}

/** Explicit operator-only terminal deletion retry, with unchanged event IDs and timestamps.
 * A reviewed operator can retry a bounded batch after restoring the receiver.
 * No identifiers or payload are returned or logged.
 */
export async function retryPortalRegistrationDeletions(
  client: PrismaClient,
  config: RegistrationDeliveryConfig | null = registrationDeliveryConfig(),
  now = new Date(),
) {
  if (!config) return { reset: 0, disabled: true };
  const where: Prisma.PortalRegistrationOutboxWhereInput = {
    event: 'VERIFIED_STUDENT_DELETED',
    deliveryStatus: 'NEEDS_REVIEW',
  };
  const rows = await client.portalRegistrationOutbox.findMany({
    where,
    select: { id: true },
    orderBy: [{ verifiedAt: 'asc' }, { id: 'asc' }],
    take: 25,
  });
  const result = await client.portalRegistrationOutbox.updateMany({
    where: { ...where, id: { in: rows.map(({ id }) => id) } },
    data: {
      deliveryStatus: 'PENDING',
      attempts: 0,
      nextAttemptAt: now,
      lockToken: null,
      lockedUntil: null,
      errorCode: null,
    },
  });
  return { reset: result.count, disabled: false };
}
