import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Prisma, PrismaClient } from '../generated/prisma/client';
import {
  buildCrmIntakePayload,
  crmIntakeConfig,
  crmIntakeEndpoint,
  dispatchCrmIntakeBatch,
  sendCrmIntake,
  storeCrmQueuedEnquiry,
} from './crm-intake-outbox';

const now = new Date('2026-12-25T10:00:00Z');
const base: Prisma.EnquiryCreateManyInput & { id: string; createdAt: Date } = {
  id: 'demo-id',
  createdAt: now,
  name: 'Synthetic',
  email: 'TEST@example.com',
  phone: '0553140293',
  locale: 'fr',
  school: 'PSYCHOLOGY',
  consent: true,
  preferredContact: 'WHATSAPP',
  programmeSlug: 'short-term-therapies',
  programmeTitleSnapshot: 'Synthetic programme',
  source: 'website-waitlist',
  deliveryPreference: 'ONLINE',
  message: 'Never transmit this free text',
  city: 'Private city',
  utmCampaign: 'private-campaign',
};
const flags = {
  LUMINOL_CRM_INTAKE_CAPTURE_ENABLED: '1',
  LUMINOL_CRM_INTAKE_DELIVERY_ENABLED: '1',
  LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED: '1',
  LUMINOL_CRM_WAITLIST_CONTRACT_VERIFIED: '1',
  LUMINOL_CRM_INTAKE_TOKEN: 'abcdefghijklmnopqrstuvwxyz0123456789',
  LUMINOL_CRM_INTAKE_ENDPOINT: crmIntakeEndpoint,
  LUMINOL_CRM_INTAKE_VERIFIED_ORIGIN: 'https://luminol-academy-crm.vercel.app',
};
const payload = () =>
  buildCrmIntakePayload(base, { waitlistRole: 'PSYCHOLOGIST' })!;
afterEach(() => vi.unstubAllEnvs());

describe('website intake contract', () => {
  it('only carries the strict approved minimal fields, exact source and locale', () => {
    const result = payload();
    expect(result).toEqual({
      contract_version: 2,
      external_id: 'website:enquiry:demo-id',
      name: 'Synthetic',
      email: 'test@example.com',
      phone: '+213553140293',
      language: 'Français',
      consent: true,
      consent_scope: 'ENQUIRY_REPLY_ONLY',
      preferred_contact: 'WHATSAPP',
      service_type: 'Psychology course',
      course_interest: 'Synthetic programme',
      source: 'website-waitlist',
      campaign: '',
      submitted_at: now.toISOString(),
      programme_slug: 'short-term-therapies',
      waitlist_role: 'PSYCHOLOGIST',
      delivery_preference: 'ONLINE',
    });
    expect(JSON.stringify(result)).not.toContain('free text');
    expect(JSON.stringify(result)).not.toContain('private-campaign');
  });
  it('ordinary enquiries redact the contact channel that was not selected', () => {
    const ordinary = { ...base, source: 'website' };
    expect(buildCrmIntakePayload(ordinary)).toMatchObject({
      email: '',
      phone: '+213553140293',
    });
    expect(
      buildCrmIntakePayload({ ...ordinary, preferredContact: 'EMAIL' }),
    ).toMatchObject({ email: 'test@example.com', phone: '' });
  });
  it('never guesses unknown local phone, absent waitlist role, or changed consent', () => {
    expect(
      buildCrmIntakePayload(
        { ...base, phone: '123456789' },
        { waitlistRole: 'PRACTITIONER' },
      ),
    ).toBeNull();
    expect(buildCrmIntakePayload(base)).toBeNull();
    expect(
      buildCrmIntakePayload(
        { ...base, consent: false },
        { waitlistRole: 'PRACTITIONER' },
      ),
    ).toBeNull();
  });
  it('requires independent flags and explicit waitlist receiver contract', async () => {
    expect(crmIntakeConfig({}).enabled).toBe(false);
    for (const flag of [
      'LUMINOL_CRM_INTAKE_CAPTURE_ENABLED',
      'LUMINOL_CRM_INTAKE_DELIVERY_ENABLED',
      'LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED',
      'LUMINOL_CRM_INTAKE_TOKEN',
      'LUMINOL_CRM_INTAKE_ENDPOINT',
      'LUMINOL_CRM_INTAKE_VERIFIED_ORIGIN',
    ])
      expect(crmIntakeConfig({ ...flags, [flag]: '' }).enabled).toBe(false);
    const transport = vi.fn<typeof fetch>();
    expect(
      await sendCrmIntake(
        payload(),
        crmIntakeConfig({
          ...flags,
          LUMINOL_CRM_WAITLIST_CONTRACT_VERIFIED: '0',
        }),
        transport,
      ),
    ).toEqual({ kind: 'review', code: 'CONTRACT_UNVERIFIED' });
    expect(transport).not.toHaveBeenCalled();
  });
  it('requires an exact operator-verified HTTPS origin and fixed intake route', () => {
    const allowed = 'https://crm.example.test';
    const path = '/api/integrations/n8n/inquiries';
    expect(
      crmIntakeConfig({
        ...flags,
        LUMINOL_CRM_INTAKE_ENDPOINT: allowed + path,
        LUMINOL_CRM_INTAKE_VERIFIED_ORIGIN: allowed,
      }).enabled,
    ).toBe(true);
    for (const endpoint of [
      'http://crm.example.test' + path,
      allowed + '/api/v1/inquiries',
      allowed + path + '?foo=bar',
      'https://other.example.test' + path,
      'https://user:password@crm.example.test' + path,
    ])
      expect(
        crmIntakeConfig({
          ...flags,
          LUMINOL_CRM_INTAKE_ENDPOINT: endpoint,
          LUMINOL_CRM_INTAKE_VERIFIED_ORIGIN: allowed,
        }).enabled,
      ).toBe(false);
  });
  it('posts the same external ID and only trusts a v2 receipt', async () => {
    const v2 = {
      contract_version: 2,
      ok: true,
      external_id: payload().external_id,
      intake_id: 10,
      task_id: 12,
      replayed: true,
    };
    const transport = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(v2))
      .mockResolvedValueOnce(Response.json({ ...v2, contract_version: 1 }))
      .mockResolvedValueOnce(
        Response.json({ ...v2, external_id: 'different' }),
      );
    expect(
      await sendCrmIntake(payload(), crmIntakeConfig(flags), transport),
    ).toEqual({ kind: 'delivered', receiptId: '10', receiptTaskId: '12' });
    expect(transport).toHaveBeenCalledWith(
      crmIntakeEndpoint,
      expect.objectContaining({
        method: 'POST',
        redirect: 'error',
        body: JSON.stringify(payload()),
      }),
    );
    expect(
      await sendCrmIntake(payload(), crmIntakeConfig(flags), transport),
    ).toEqual({ kind: 'review', code: 'INVALID_RECEIPT' });
    expect(
      await sendCrmIntake(payload(), crmIntakeConfig(flags), transport),
    ).toEqual({ kind: 'review', code: 'INVALID_RECEIPT' });
  });
  it.each([
    [401, 'review'],
    [403, 'review'],
    [400, 'review'],
    [409, 'retry'],
    [429, 'retry'],
    [503, 'retry'],
  ] as const)(
    'handles HTTP %s as %s without propagating body',
    async (status, kind) => {
      const transport = vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response('private response', { status }));
      expect(
        (await sendCrmIntake(payload(), crmIntakeConfig(flags), transport))
          .kind,
      ).toBe(kind);
    },
  );
  it('rejects oversized receipts and preserves uncertain transport for malformed bodies', async () => {
    const transport = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response('x', { headers: { 'content-length': '2049' } }),
      )
      .mockResolvedValueOnce(new Response('x'.repeat(2049)))
      .mockResolvedValueOnce(new Response('{'));
    expect(
      await sendCrmIntake(payload(), crmIntakeConfig(flags), transport),
    ).toEqual({ kind: 'review', code: 'INVALID_RECEIPT' });
    expect(
      await sendCrmIntake(payload(), crmIntakeConfig(flags), transport),
    ).toEqual({ kind: 'review', code: 'INVALID_RECEIPT' });
    expect(
      await sendCrmIntake(payload(), crmIntakeConfig(flags), transport),
    ).toEqual({ kind: 'retry', code: 'TRANSPORT_UNCERTAIN' });
  });
  it('keeps transport failure uncertain', async () => {
    const transport = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new Error('private failure'));
    expect(
      await sendCrmIntake(payload(), crmIntakeConfig(flags), transport),
    ).toEqual({ kind: 'retry', code: 'TRANSPORT_UNCERTAIN' });
  });
});

describe('queue transactional receipt and delivery lease', () => {
  function captureDb(count = 1) {
    const createMany = vi.fn().mockResolvedValue({ count });
    const create = vi.fn().mockResolvedValue({ id: 'generated' });
    const outbox = vi.fn();
    const tx = { enquiry: { createMany }, crmIntakeOutbox: { create: outbox } };
    const $transaction = vi
      .fn()
      .mockImplementation((fn: (v: typeof tx) => unknown) => fn(tx));
    const client = {
      enquiry: { createMany, create },
      $transaction,
    } as unknown as PrismaClient;
    return { client, $transaction, createMany, create, outbox };
  }
  it('default off preserves existing site intake path', async () => {
    vi.stubEnv('LUMINOL_CRM_INTAKE_CAPTURE_ENABLED', '0');
    const db = captureDb();
    expect(await storeCrmQueuedEnquiry(db.client, undefined, base)).toEqual({
      id: 'generated',
      created: true,
    });
    expect(db.$transaction).not.toHaveBeenCalled();
    expect(db.outbox).not.toHaveBeenCalled();
  });
  it('transaction ensures one immutable outbox on first submission and none on replay', async () => {
    vi.stubEnv('LUMINOL_CRM_INTAKE_CAPTURE_ENABLED', '1');
    const db = captureDb();
    expect(
      await storeCrmQueuedEnquiry(db.client, base.id, base, {
        waitlistRole: 'PSYCHOLOGIST',
      }),
    ).toEqual({ id: base.id, created: true });
    expect(db.outbox).toHaveBeenCalledWith({
      data: expect.objectContaining({
        enquiryId: base.id,
        status: 'PENDING',
        payload: expect.objectContaining({
          contract_version: 2,
          external_id: payload().external_id,
        }),
      }),
    });
    const replay = captureDb(0);
    expect(
      await storeCrmQueuedEnquiry(replay.client, base.id, base, {
        waitlistRole: 'PSYCHOLOGIST',
      }),
    ).toEqual({ id: base.id, created: false });
    expect(replay.outbox).not.toHaveBeenCalled();
  });
  it('unsupported fields retain receipt and manual review', async () => {
    vi.stubEnv('LUMINOL_CRM_INTAKE_CAPTURE_ENABLED', '1');
    const db = captureDb();
    await storeCrmQueuedEnquiry(db.client, base.id, base);
    expect(db.outbox).toHaveBeenCalledWith({
      data: expect.objectContaining({
        status: 'NEEDS_REVIEW',
        payload: {},
        errorCode: 'INVALID_OR_UNSUPPORTED_FIELDS',
      }),
    });
  });
  function deliveryDb({
    claim = 1,
    attempts = 1,
    consent = true,
    status = 'NEW',
  } = {}) {
    const findMany = vi.fn().mockResolvedValue([{ id: 'queue' }]);
    const updateMany = vi
      .fn()
      .mockResolvedValueOnce({ count: claim })
      .mockResolvedValue({ count: 1 });
    const findFirst = vi.fn().mockResolvedValue({
      payload: payload(),
      attempts,
      enquiry: { consent, status },
    });
    const client = {
      crmIntakeOutbox: { findMany, updateMany, findFirst },
    } as unknown as PrismaClient;
    return { client, findMany, updateMany, findFirst };
  }
  it('off does not touch DB or transport, and an unsuccessful lease never delivers', async () => {
    const transport = vi.fn<typeof fetch>();
    const db = deliveryDb({ claim: 0 });
    expect(
      await dispatchCrmIntakeBatch(db.client, crmIntakeConfig({}), {
        now,
        transport,
      }),
    ).toEqual({ processed: 0, disabled: true });
    expect(db.findMany).not.toHaveBeenCalled();
    expect(
      await dispatchCrmIntakeBatch(db.client, crmIntakeConfig(flags), {
        now,
        transport,
      }),
    ).toEqual({ processed: 0, disabled: false });
    expect(transport).not.toHaveBeenCalled();
  });
  it('checks consent again before send and does not lose pending receipt', async () => {
    const transport = vi.fn<typeof fetch>();
    const db = deliveryDb({ consent: false });
    await dispatchCrmIntakeBatch(db.client, crmIntakeConfig(flags), {
      now,
      transport,
    });
    expect(transport).not.toHaveBeenCalled();
    expect(db.updateMany).toHaveBeenLastCalledWith({
      where: expect.objectContaining({
        id: 'queue',
        lockToken: expect.any(String),
        status: 'PROCESSING',
      }),
      data: expect.objectContaining({
        status: 'NEEDS_REVIEW',
        errorCode: 'CONSENT_OR_STATUS_CHANGED',
      }),
    });
  });
  it('retries outages with bounded backoff and eventually stops', async () => {
    const transport = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('', { status: 503 }));
    const db = deliveryDb();
    await dispatchCrmIntakeBatch(db.client, crmIntakeConfig(flags), {
      now,
      transport,
    });
    expect(db.updateMany).toHaveBeenLastCalledWith({
      where: expect.objectContaining({ lockToken: expect.any(String) }),
      data: expect.objectContaining({
        status: 'PENDING',
        nextAttemptAt: new Date(now.getTime() + 60_000),
      }),
    });
    const final = deliveryDb({ attempts: 8 });
    await dispatchCrmIntakeBatch(final.client, crmIntakeConfig(flags), {
      now,
      transport,
    });
    expect(final.updateMany).toHaveBeenLastCalledWith({
      where: expect.objectContaining({ lockToken: expect.any(String) }),
      data: expect.objectContaining({ status: 'NEEDS_REVIEW' }),
    });
  });
  it('durable matching receipt clears duplicate PII snapshot', async () => {
    const transport = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        contract_version: 2,
        ok: true,
        external_id: payload().external_id,
        intake_id: 15,
        task_id: 17,
        replayed: true,
      }),
    );
    const db = deliveryDb();
    await dispatchCrmIntakeBatch(db.client, crmIntakeConfig(flags), {
      now,
      transport,
    });
    expect(db.updateMany).toHaveBeenLastCalledWith({
      where: expect.objectContaining({
        lockToken: expect.any(String),
        status: 'PROCESSING',
      }),
      data: expect.objectContaining({
        status: 'DELIVERED',
        payload: {},
        receiptId: '15',
        receiptTaskId: '17',
      }),
    });
  });
});
