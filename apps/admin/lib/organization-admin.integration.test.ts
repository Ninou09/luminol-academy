import { randomUUID } from 'node:crypto';
import { db } from '@luminol/database';
import { describe, expect, it } from 'vitest';
import { getOrganizationAdminDashboard } from './organization-admin.server';

describe.skipIf(!process.env.TEST_DATABASE_URL)(
  'batched organization dashboard',
  () => {
    it('keeps seat eligibility and completion counts scoped to each organization', async () => {
      const suffix = randomUUID();
      const prefix = `Batched organizations ${suffix}`;
      const [first, second] = await Promise.all([
        db.organization.create({ data: { name: `${prefix} A`, seatLimit: 2 } }),
        db.organization.create({ data: { name: `${prefix} B`, seatLimit: 2 } }),
      ]);
      const person = await db.user.create({
        data: { clerkId: suffix, email: `${suffix}@example.test` },
      });
      await db.organizationMembership.createMany({
        data: [first!, second!].map(({ id }) => ({
          organizationId: id,
          userId: person.id,
          role: 'LEARNER',
          active: true,
        })),
      });
      await db.organizationSeat.create({
        data: {
          organizationId: first.id,
          userId: person.id,
          status: 'ACTIVE',
        },
      });
      const course = await db.course.create({
        data: {
          sanityId: suffix,
          slug: suffix,
          title: prefix,
          published: true,
        },
      });
      const [assignment, enrollment] = await Promise.all([
        db.organizationCourse.create({
          data: { organizationId: first.id, courseId: course.id },
        }),
        db.enrollment.create({
          data: {
            userId: person.id,
            courseId: course.id,
            status: 'COMPLETED',
            completedAt: new Date(),
          },
        }),
      ]);
      await db.organizationEnrollmentSponsorship.create({
        data: {
          organizationCourseId: assignment.id,
          enrollmentId: enrollment.id,
        },
      });

      const { organizations } = await getOrganizationAdminDashboard({
        organizationQuery: prefix,
        userQuery: suffix,
      });
      expect(organizations).toHaveLength(2);
      expect(organizations[0]).toMatchObject({
        id: first.id,
        availableSeatMemberships: [],
        progress: {
          assignmentCount: 1,
          completedAssignments: 1,
          completionPercent: 100,
        },
      });
      expect(organizations[1]).toMatchObject({
        id: second.id,
        availableSeatMemberships: [{ user: { id: person.id } }],
        progress: {
          assignmentCount: 0,
          completedAssignments: 0,
          completionPercent: 0,
        },
      });
    });
  },
);
