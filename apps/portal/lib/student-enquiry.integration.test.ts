import { afterAll, describe, expect, it } from 'vitest';
import { db } from '@luminol/database';
import { studentEnquiriesWhere } from './student-enquiry';

const suite = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const prefix = 'portal-request-test-' + process.pid + '-' + Date.now();

suite('student request ownership in PostgreSQL', () => {
  afterAll(async () => {
    await db.enquiry.deleteMany({ where: { id: { startsWith: prefix } } });
    await db.user.deleteMany({ where: { id: { startsWith: prefix } } });
    await db.$disconnect();
  });
  it('only returns owned requests and keeps old matching email requests out', async () => {
    const a = prefix + '-a',
      b = prefix + '-b',
      email = prefix + '@example.test';
    await db.user.createMany({
      data: [
        { id: a, clerkId: a, email },
        { id: b, clerkId: b, email: 'b-' + email },
      ],
    });
    const rows = ['old', 'one', 'two'].map((s) => ({
      id: prefix + '-' + s,
      email,
      name: 'Synthetic',
      school: 'PSYCHOLOGY' as const,
      message: '',
      consent: true,
    }));
    await db.enquiry.createMany({ data: rows });
    await db.studentEnquiryRequest.createMany({
      data: [
        { enquiryId: prefix + '-one', userId: a },
        { enquiryId: prefix + '-two', userId: b },
      ],
    });
    expect(
      await db.enquiry.findMany({
        where: studentEnquiriesWhere(a),
        select: { id: true },
      }),
    ).toEqual([{ id: prefix + '-one' }]);
    expect(
      await db.enquiry.findMany({
        where: studentEnquiriesWhere(b),
        select: { id: true },
      }),
    ).toEqual([{ id: prefix + '-two' }]);
    // A soft-deleted account must lose history visibility before cleanup.
    await db.user.update({ where: { id: a }, data: { deletedAt: new Date() } });
    expect(await db.enquiry.count({ where: studentEnquiriesWhere(a) })).toBe(0);
    expect(await db.enquiry.count({ where: { id: prefix + '-one' } })).toBe(1);
    expect(await db.enquiry.count({ where: studentEnquiriesWhere(b) })).toBe(1);
    await db.user.delete({ where: { id: a } });
    expect(await db.enquiry.count({ where: { id: prefix + '-one' } })).toBe(1);
    expect(await db.enquiry.count({ where: studentEnquiriesWhere(a) })).toBe(0);
  });
});
