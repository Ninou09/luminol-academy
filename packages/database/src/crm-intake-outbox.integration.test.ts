import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { db } from './index';
import {
  crmIntakeConfig,
  dispatchCrmIntakeBatch,
  storeCrmQueuedEnquiry,
} from './crm-intake-outbox';
import type { Prisma } from '../generated/prisma/client';

const suite = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const prefix = `crm-intake-test-${process.pid}-${Date.now()}`;
const fixture: Prisma.EnquiryCreateManyInput = {
  name: 'Synthetic',
  email: 'synthetic@example.test',
  phone: '0553140293',
  locale: 'fr',
  school: 'PSYCHOLOGY',
  consent: true,
  preferredContact: 'WHATSAPP',
  programmeSlug: 'short-term-therapies',
  programmeTitleSnapshot: 'Synthetic programme',
  source: 'website-waitlist',
  deliveryPreference: 'ONLINE',
  message: 'Do not copy this message',
};
const flags = {
  LUMINOL_CRM_INTAKE_CAPTURE_ENABLED: '1',
  LUMINOL_CRM_INTAKE_DELIVERY_ENABLED: '1',
  LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED: '1',
  LUMINOL_CRM_WAITLIST_CONTRACT_VERIFIED: '1',
  LUMINOL_CRM_INTAKE_TOKEN: 'abcdefghijklmnopqrstuvwxyz0123456789',
  LUMINOL_CRM_INTAKE_ENDPOINT:
    'https://crm.example.test/api/integrations/n8n/inquiries',
  LUMINOL_CRM_INTAKE_VERIFIED_ORIGIN: 'https://crm.example.test',
};

suite('CRM intake PostgreSQL outbox', () => {
  afterEach(() => vi.unstubAllEnvs());
  afterAll(async () => {
    await db.enquiry.deleteMany({ where: { id: { startsWith: prefix } } });
    await db.$disconnect();
  });
  it('creates exactly one durable row under simultaneous identical submissions', async () => {
    vi.stubEnv('LUMINOL_CRM_INTAKE_CAPTURE_ENABLED', '1');
    const id = `${prefix}-atomic`;
    const results = await Promise.all([
      storeCrmQueuedEnquiry(db, id, fixture, { waitlistRole: 'PSYCHOLOGIST' }),
      storeCrmQueuedEnquiry(db, id, fixture, { waitlistRole: 'PSYCHOLOGIST' }),
    ]);
    expect(results.filter((x) => x.created)).toHaveLength(1);
    expect(await db.enquiry.count({ where: { id } })).toBe(1);
    const queued = await db.crmIntakeOutbox.findUniqueOrThrow({
      where: { enquiryId: id },
    });
    expect(queued.payload).toMatchObject({
      contract_version: 2,
      external_id: `website:enquiry:${id}`,
      preferred_contact: 'WHATSAPP',
      waitlist_role: 'PSYCHOLOGIST',
      language: 'Français',
    });
    expect(JSON.stringify(queued.payload)).not.toContain('Do not copy');
  });
  it('parallel workers elect one sender and persist a verified receipt', async () => {
    vi.stubEnv('LUMINOL_CRM_INTAKE_CAPTURE_ENABLED', '1');
    const id = `${prefix}-parallel`;
    // Exclude the prior test's queue from the dispatch query.
    await db.crmIntakeOutbox.updateMany({
      where: { enquiryId: `${prefix}-atomic` },
      data: { status: 'NEEDS_REVIEW' },
    });
    await storeCrmQueuedEnquiry(db, id, fixture, {
      waitlistRole: 'PRACTITIONER',
    });
    const transport = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        contract_version: 2,
        ok: true,
        external_id: `website:enquiry:${id}`,
        intake_id: 15,
        task_id: 17,
        replayed: false,
      }),
    );
    const results = await Promise.all([
      dispatchCrmIntakeBatch(db, crmIntakeConfig(flags), { transport }),
      dispatchCrmIntakeBatch(db, crmIntakeConfig(flags), { transport }),
    ]);
    expect(results.reduce((sum, r) => sum + r.processed, 0)).toBe(1);
    expect(transport).toHaveBeenCalledOnce();
    expect(
      await db.crmIntakeOutbox.findUniqueOrThrow({ where: { enquiryId: id } }),
    ).toMatchObject({
      status: 'DELIVERED',
      payload: {},
      attempts: 1,
      receiptId: '15',
      receiptTaskId: '17',
    });
  });
  it.each(['en', 'fr', 'ar'] as const)(
    'delivers an ordinary programme request in %s without duplicate work',
    async (locale) => {
      vi.stubEnv('LUMINOL_CRM_INTAKE_CAPTURE_ENABLED', '1');
      const id = `${prefix}-course-${locale}`;
      const course = {
        ...fixture,
        locale,
        source: 'website',
        preferredContact: 'EMAIL' as const,
        programmeSlug: 'cbt-techniques-course',
        programmeTitleSnapshot: {
          en: 'Cognitive behavioural therapy techniques',
          fr: 'Techniques de thérapie cognitivo-comportementale',
          ar: 'فنيات العلاج المعرفي السلوكي',
        }[locale],
      };
      expect((await storeCrmQueuedEnquiry(db, id, course)).created).toBe(true);
      expect((await storeCrmQueuedEnquiry(db, id, course)).created).toBe(false);
      const queued = await db.crmIntakeOutbox.findUniqueOrThrow({
        where: { enquiryId: id },
      });
      expect(queued.payload).toMatchObject({
        external_id: `website:enquiry:${id}`,
        programme_slug: course.programmeSlug,
        course_interest: course.programmeTitleSnapshot,
        email: course.email,
        phone: '',
        language: { en: 'English', fr: 'Français', ar: 'العربية' }[locale],
        source: 'website',
        preferred_contact: 'EMAIL',
      });
      expect(queued.payload).not.toHaveProperty('waitlist_role');
      const transport = vi.fn<typeof fetch>().mockResolvedValue(
        Response.json({
          contract_version: 2,
          ok: true,
          external_id: `website:enquiry:${id}`,
          intake_id: 101,
          task_id: 102,
          replayed: false,
        }),
      );
      expect(
        (
          await dispatchCrmIntakeBatch(db, crmIntakeConfig(flags), {
            transport,
          })
        ).processed,
      ).toBe(1);
      expect(
        (
          await dispatchCrmIntakeBatch(db, crmIntakeConfig(flags), {
            transport,
          })
        ).processed,
      ).toBe(0);
      expect(transport).toHaveBeenCalledOnce();
      expect(
        await db.crmIntakeOutbox.findUniqueOrThrow({
          where: { enquiryId: id },
        }),
      ).toMatchObject({
        status: 'DELIVERED',
        receiptId: '101',
        receiptTaskId: '102',
      });
    },
  );
});
