import { describe, expect, it, vi } from 'vitest';
import {
  fetchStudentCrmStatus,
  refreshStudentCrmStatuses,
  studentCrmStatusConfig,
} from './student-enquiry-crm-status';
import type { PrismaClient } from '../generated/prisma/client';

const external = 'website:enquiry:portal-' + 'a'.repeat(64);
const config = {
  endpoint: 'https://crm.example.test/api/integrations/portal/enquiry-status',
  token: 's'.repeat(64),
};
const env = {
  NODE_ENV: 'test' as const,
  LUMINOL_PORTAL_ENQUIRIES_ENABLED: '1',
  LUMINOL_CRM_STUDENT_STATUS_VERIFIED: '1',
  LUMINOL_CRM_STUDENT_STATUS_TOKEN: 's'.repeat(64),
  LUMINOL_CRM_INTAKE_CAPTURE_ENABLED: '1',
  LUMINOL_CRM_INTAKE_DELIVERY_ENABLED: '1',
  LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED: '1',
  LUMINOL_CRM_INTAKE_ENDPOINT:
    'https://crm.example.test/api/integrations/n8n/inquiries',
  LUMINOL_CRM_INTAKE_VERIFIED_ORIGIN: 'https://crm.example.test',
  LUMINOL_CRM_INTAKE_TOKEN: 'i'.repeat(64),
};
const reply = {
  contract_version: 1,
  external_id: external,
  intake_id: '13',
  status: 'IN_REVIEW',
};

describe('student CRM status read-only contract', () => {
  it('requires independent flags, distinct credentials and a previously verified origin', () => {
    expect(studentCrmStatusConfig(env)).toEqual(config);
    for (const bad of [
      { LUMINOL_CRM_STUDENT_STATUS_VERIFIED: '0' },
      { LUMINOL_PORTAL_ENQUIRIES_ENABLED: '0' },
      { LUMINOL_CRM_STUDENT_STATUS_TOKEN: env.LUMINOL_CRM_INTAKE_TOKEN },
      { LUMINOL_CRM_INTAKE_VERIFIED_ORIGIN: 'https://wrong.example.test' },
    ])
      expect(studentCrmStatusConfig({ ...env, ...bad })).toBeNull();
  });
  it('transmits only receipt identifiers, refuses redirects, and accepts an exact known status', async () => {
    const transport = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json(reply));
    expect(await fetchStudentCrmStatus(config, external, '13', transport)).toBe(
      'IN_REVIEW',
    );
    expect(transport).toHaveBeenCalledWith(
      config.endpoint,
      expect.objectContaining({
        method: 'POST',
        redirect: 'error',
        body: JSON.stringify({
          contract_version: 1,
          external_id: external,
          intake_id: '13',
        }),
      }),
    );
  });
  it.each([
    { intake_id: '14' },
    { external_id: external + 'b' },
    { status: 'ACTIVE' },
    { status: 'CONTACTED' },
    { email: 'synthetic@example.test' },
    { contract_version: 2 },
  ])('does not trust an incorrect or excessive response %j', async (change) => {
    const transport = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ ...reply, ...change }));
    expect(
      await fetchStudentCrmStatus(config, external, '13', transport),
    ).toBeNull();
  });
  it('rejects invalid IDs, oversized responses, and network failures', async () => {
    const transport = vi.fn<typeof fetch>();
    expect(
      await fetchStudentCrmStatus(config, 'not-a-receipt', '13', transport),
    ).toBeNull();
    expect(transport).not.toHaveBeenCalled();
    transport.mockResolvedValueOnce(new Response('x'.repeat(3000)));
    expect(
      await fetchStudentCrmStatus(config, external, '13', transport),
    ).toBeNull();
    transport.mockRejectedValueOnce(new Error('offline'));
    expect(
      await fetchStudentCrmStatus(config, external, '13', transport),
    ).toBeNull();
  });
  it('does not replace prior status on failure or send after losing a concurrent claim', async () => {
    const rows = [
      {
        enquiryId: external.slice('website:enquiry:'.length),
        lastCrmCheckAt: null,
        enquiry: { crmIntake: { receiptId: '13' } },
      },
    ];
    const findMany = vi.fn().mockResolvedValue(rows);
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const client = {
      studentEnquiryRequest: { findMany, updateMany },
    } as unknown as PrismaClient;
    const transport = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 503 }));
    const now = new Date('2026-12-27T00:00:00.000Z');
    expect(
      await refreshStudentCrmStatuses(client, config, { now, transport }),
    ).toEqual({ checked: 1, updated: 0, unavailable: 1 });
    expect(updateMany).toHaveBeenCalledOnce();
    expect(updateMany.mock.calls[0]?.[0].data).toEqual({ lastCrmCheckAt: now });
    updateMany.mockClear().mockResolvedValue({ count: 0 });
    transport.mockClear();
    expect(
      await refreshStudentCrmStatuses(client, config, { now, transport }),
    ).toEqual({ checked: 0, updated: 0, unavailable: 0 });
    expect(transport).not.toHaveBeenCalled();
  });
  it('checks receipt, owner eligibility and freshness again before saving', async () => {
    const rows = [
      {
        enquiryId: external.slice('website:enquiry:'.length),
        lastCrmCheckAt: null,
        enquiry: { crmIntake: { receiptId: '13' } },
      },
    ];
    const findMany = vi.fn().mockResolvedValue(rows);
    const updateMany = vi
      .fn()
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    const client = {
      studentEnquiryRequest: { findMany, updateMany },
    } as unknown as PrismaClient;
    const now = new Date('2026-12-27T00:00:00.000Z');
    expect(
      await refreshStudentCrmStatuses(client, config, {
        now,
        transport: vi
          .fn<typeof fetch>()
          .mockResolvedValue(Response.json(reply)),
      }),
    ).toEqual({ checked: 1, updated: 0, unavailable: 0 });
    expect(updateMany.mock.calls[1]?.[0]).toMatchObject({
      where: {
        user: { deletedAt: null },
        lastCrmCheckAt: now,
        enquiry: {
          consent: true,
          crmIntake: { is: { status: 'DELIVERED', receiptId: '13' } },
        },
      },
      data: { crmStatus: 'IN_REVIEW' },
    });
  });
});
