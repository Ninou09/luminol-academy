import { afterAll, describe, expect, it, vi } from 'vitest';
import { db } from './index';
import { refreshStudentCrmStatuses } from './student-enquiry-crm-status';
import { createHash } from 'node:crypto';

const suite = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const prefix = 'student-status-' + process.pid + '-' + Date.now();
const ids = ['one', 'two', 'unowned', 'pending', 'no-consent'].map(
  (s) =>
    'portal-' +
    createHash('sha256')
      .update(prefix + s)
      .digest('hex'),
);
const config = {
  endpoint: 'https://crm.example.test/api/integrations/portal/enquiry-status',
  token: 's'.repeat(64),
};

suite('student CRM status PostgreSQL projection', () => {
  afterAll(async () => {
    await db.enquiry.deleteMany({ where: { id: { in: ids } } });
    await db.user.deleteMany({ where: { id: prefix } });
    await db.$disconnect();
  });
  it('updates only exact delivered owned active consented receipts and preserves previous state on failure', async () => {
    await db.user.create({
      data: { id: prefix, clerkId: prefix, email: prefix + '@example.test' },
    });
    await db.enquiry.createMany({
      data: ids.map((id, i) => ({
        id,
        name: 'Synthetic',
        email: prefix + '@example.test',
        school: 'PSYCHOLOGY',
        message: '',
        consent: i !== 4,
      })),
    });
    await db.studentEnquiryRequest.createMany({
      data: ids
        .filter((_, i) => i !== 2)
        .map((enquiryId) => ({ enquiryId, userId: prefix })),
    });
    await db.crmIntakeOutbox.createMany({
      data: ids.map((enquiryId, i) => ({
        enquiryId,
        payload: {},
        status: i === 3 ? 'PENDING' : 'DELIVERED',
        nextAttemptAt: new Date('2099-01-01T00:00:00Z'),
        receiptId: String(i + 1),
      })),
    });
    const transport = vi
      .fn<typeof fetch>()
      .mockImplementation(async (_url, init) => {
        const body = JSON.parse(String(init?.body));
        return Response.json({ ...body, status: 'IN_REVIEW' });
      });
    const now = new Date();
    const [a, b] = await Promise.all([
      refreshStudentCrmStatuses(db, config, { now, transport }),
      refreshStudentCrmStatuses(db, config, { now, transport }),
    ]);
    // The test database contains only synthetic enquiry ownership records.
    expect(a.updated + b.updated).toBe(2);
    expect(transport).toHaveBeenCalledTimes(2);
    expect(
      await db.studentEnquiryRequest.count({
        where: { userId: prefix, crmStatus: 'IN_REVIEW' },
      }),
    ).toBe(2);
    expect(
      await db.enquiry.count({ where: { id: { in: ids }, status: 'NEW' } }),
    ).toBe(5);
    const failed = await refreshStudentCrmStatuses(db, config, {
      now: new Date(now.getTime() + 16 * 60_000),
      transport: vi.fn<typeof fetch>().mockRejectedValue(new Error('offline')),
    });
    expect(failed.unavailable).toBe(2);
    expect(
      await db.studentEnquiryRequest.count({
        where: { userId: prefix, crmStatus: 'IN_REVIEW' },
      }),
    ).toBe(2);
  });
});
