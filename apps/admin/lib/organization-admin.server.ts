import 'server-only';

import { db, Prisma, type OrganizationMembershipRole } from '@luminol/database';
import { z } from 'zod';

import { ORGANIZATION_ADMIN_COLLECTION_LIMIT } from './organization-admin';

const ORGANIZATION_PAGE_SIZE = 25;
const OPTION_LIMIT = 100;

const dashboardQuerySchema = z.object({
  organizationQuery: z.string().trim().max(160).default(''),
  organizationPage: z.coerce.number().int().positive().max(10_000).default(1),
  userQuery: z.string().trim().max(160).default(''),
  teamQuery: z.string().trim().max(160).default(''),
  courseQuery: z.string().trim().max(160).default(''),
});

export type OrganizationAdminDashboardQuery = z.input<
  typeof dashboardQuerySchema
>;

export async function getOrganizationAdminDashboard(
  rawQuery: OrganizationAdminDashboardQuery = {},
) {
  const query = dashboardQuerySchema.parse(rawQuery);
  const organizationWhere: Prisma.OrganizationWhereInput =
    query.organizationQuery
      ? {
          name: {
            contains: query.organizationQuery,
            mode: 'insensitive',
          },
        }
      : {};
  const userWhere: Prisma.UserWhereInput = query.userQuery
    ? {
        deletedAt: null,
        OR: [
          {
            email: { contains: query.userQuery, mode: 'insensitive' },
          },
          {
            firstName: {
              contains: query.userQuery,
              mode: 'insensitive',
            },
          },
          {
            lastName: {
              contains: query.userQuery,
              mode: 'insensitive',
            },
          },
        ],
      }
    : { deletedAt: null };
  const teamWhere: Prisma.TeamWhereInput = {
    archivedAt: null,
    ...(query.teamQuery
      ? {
          name: {
            contains: query.teamQuery,
            mode: 'insensitive' as const,
          },
        }
      : {}),
  };
  const courseSearchWhere: Prisma.CourseWhereInput = query.courseQuery
    ? {
        OR: [
          {
            title: {
              contains: query.courseQuery,
              mode: 'insensitive',
            },
          },
          {
            slug: {
              contains: query.courseQuery,
              mode: 'insensitive',
            },
          },
        ],
      }
    : {};
  const publishedCourseWhere: Prisma.CourseWhereInput = {
    published: true,
    ...courseSearchWhere,
  };

  const organizationCount = await db.organization.count({
    where: organizationWhere,
  });
  const pageCount = Math.max(
    1,
    Math.ceil(organizationCount / ORGANIZATION_PAGE_SIZE),
  );
  const organizationPage = Math.min(query.organizationPage, pageCount);

  const organizations = await db.organization.findMany({
    where: organizationWhere,
    skip: (organizationPage - 1) * ORGANIZATION_PAGE_SIZE,
    take: ORGANIZATION_PAGE_SIZE,
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      name: true,
      status: true,
      seatLimit: true,
      archivedAt: true,
      memberships: {
        where: { active: true, user: userWhere },
        take: ORGANIZATION_ADMIN_COLLECTION_LIMIT,
        orderBy: [{ joinedAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          role: true,
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      },
      teams: {
        where: teamWhere,
        take: ORGANIZATION_ADMIN_COLLECTION_LIMIT,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          name: true,
          memberships: {
            where: {
              organizationMembership: { active: true, user: userWhere },
            },
            take: ORGANIZATION_ADMIN_COLLECTION_LIMIT,
            orderBy: { id: 'asc' },
            select: {
              id: true,
              organizationMembership: {
                select: {
                  id: true,
                  user: {
                    select: {
                      firstName: true,
                      lastName: true,
                      email: true,
                    },
                  },
                },
              },
            },
          },
          _count: {
            select: {
              memberships: {
                where: { organizationMembership: { active: true } },
              },
            },
          },
        },
      },
      seats: {
        where: {
          status: { in: ['INVITED', 'ACTIVE'] },
          user: userWhere,
        },
        take: ORGANIZATION_ADMIN_COLLECTION_LIMIT,
        orderBy: [{ invitedAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          status: true,
          userId: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      },
      courses: {
        where: { active: true, course: courseSearchWhere },
        take: ORGANIZATION_ADMIN_COLLECTION_LIMIT,
        orderBy: [{ assignedAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          course: { select: { id: true, title: true } },
        },
      },
      _count: {
        select: {
          memberships: { where: { active: true } },
          teams: { where: { archivedAt: null } },
          seats: true,
          courses: { where: { active: true } },
        },
      },
    },
  });

  const [users, publishedCourses] = await Promise.all([
    db.user.findMany({
      take: OPTION_LIMIT,
      where: userWhere,
      orderBy: [{ email: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
      },
    }),
    db.course.findMany({
      take: OPTION_LIMIT,
      where: publishedCourseWhere,
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
      select: { id: true, title: true },
    }),
  ]);

  const organizationIds = organizations.map((organization) => organization.id);
  const visibleTeamIds = organizations.flatMap((organization) =>
    organization.teams.map((team) => team.id),
  );
  const visibleMembershipIds = organizations.flatMap((organization) =>
    organization.memberships.map((membership) => membership.id),
  );
  const candidateUserIds = users.map((user) => user.id);
  const candidateCourseIds = publishedCourses.map((course) => course.id);

  const userPattern = `%${query.userQuery}%`;
  const seatUserSearch = query.userQuery
    ? Prisma.sql`AND (person.email ILIKE ${userPattern}
        OR person."firstName" ILIKE ${userPattern}
        OR person."lastName" ILIKE ${userPattern})`
    : Prisma.empty;
  const organizationList = organizationIds.length
    ? Prisma.join(organizationIds)
    : Prisma.empty;
  const [
    seatEligibility,
    candidateActiveMemberships,
    candidateActiveCourses,
    candidateTeamMemberships,
    progress,
  ] = await Promise.all([
    organizationIds.length
      ? db.$queryRaw<
          {
            id: string;
            organizationId: string;
            role: OrganizationMembershipRole;
            userId: string;
            firstName: string | null;
            lastName: string | null;
            email: string;
          }[]
        >`
          SELECT eligible.*
          FROM "Organization" AS organization
          CROSS JOIN LATERAL (
            SELECT membership.id, membership."organizationId", membership.role,
              person.id AS "userId", person."firstName", person."lastName", person.email,
              membership."joinedAt"
            FROM "OrganizationMembership" AS membership
            JOIN "User" AS person ON person.id = membership."userId"
            WHERE membership."organizationId" = organization.id
              AND membership.active AND person."deletedAt" IS NULL
              ${seatUserSearch}
              AND NOT EXISTS (
                SELECT 1 FROM "OrganizationSeat" AS seat
                WHERE seat."organizationId" = organization.id AND seat."userId" = person.id
              )
            ORDER BY membership."joinedAt" DESC, membership.id DESC
            LIMIT ${ORGANIZATION_ADMIN_COLLECTION_LIMIT}
          ) AS eligible
          WHERE organization.id IN (${organizationList})
          ORDER BY eligible."organizationId", eligible."joinedAt" DESC, eligible.id DESC
        `
      : Promise.resolve([]),
    organizationIds.length > 0 && candidateUserIds.length > 0
      ? db.organizationMembership.findMany({
          where: {
            organizationId: { in: organizationIds },
            userId: { in: candidateUserIds },
            active: true,
          },
          select: { organizationId: true, userId: true },
        })
      : Promise.resolve([]),
    organizationIds.length > 0 && candidateCourseIds.length > 0
      ? db.organizationCourse.findMany({
          where: {
            organizationId: { in: organizationIds },
            courseId: { in: candidateCourseIds },
            active: true,
          },
          select: { organizationId: true, courseId: true },
        })
      : Promise.resolve([]),
    visibleTeamIds.length > 0 && visibleMembershipIds.length > 0
      ? db.teamMembership.findMany({
          where: {
            teamId: { in: visibleTeamIds },
            organizationMembershipId: { in: visibleMembershipIds },
          },
          select: { teamId: true, organizationMembershipId: true },
        })
      : Promise.resolve([]),
    organizationIds.length
      ? db.$queryRaw<
          {
            organizationId: string;
            assignmentCount: bigint;
            completedAssignments: bigint;
          }[]
        >`
          SELECT assignment."organizationId", COUNT(*) AS "assignmentCount",
            COUNT(*) FILTER (WHERE enrollment.status = 'COMPLETED') AS "completedAssignments"
          FROM "OrganizationCourse" AS assignment
          JOIN "OrganizationEnrollmentSponsorship" AS sponsorship
            ON sponsorship."organizationCourseId" = assignment.id AND sponsorship.active
          JOIN "Enrollment" AS enrollment ON enrollment.id = sponsorship."enrollmentId"
          WHERE assignment."organizationId" IN (${organizationList})
          GROUP BY assignment."organizationId"
        `
      : Promise.resolve([]),
  ]);

  const seatEligibleByOrganization = new Map<
    string,
    {
      id: string;
      organizationId: string;
      role: OrganizationMembershipRole;
      user: {
        id: string;
        firstName: string | null;
        lastName: string | null;
        email: string;
      };
    }[]
  >();
  for (const {
    id,
    organizationId,
    role,
    userId,
    firstName,
    lastName,
    email,
  } of seatEligibility) {
    const members = seatEligibleByOrganization.get(organizationId) ?? [];
    members.push({
      id,
      organizationId,
      role,
      user: { id: userId, firstName, lastName, email },
    });
    seatEligibleByOrganization.set(organizationId, members);
  }
  const activeMembershipKeys = new Set(
    candidateActiveMemberships.map(
      (membership) => `${membership.organizationId}:${membership.userId}`,
    ),
  );
  const activeCourseKeys = new Set(
    candidateActiveCourses.map(
      (assignment) => `${assignment.organizationId}:${assignment.courseId}`,
    ),
  );
  const teamMembershipKeys = new Set(
    candidateTeamMemberships.map(
      (membership) =>
        `${membership.teamId}:${membership.organizationMembershipId}`,
    ),
  );
  const progressByOrganization = new Map(
    progress.map((row) => {
      const completedAssignments = Number(row.completedAssignments);
      const assignmentCount = Number(row.assignmentCount);
      return [
        row.organizationId,
        {
          organizationId: row.organizationId,
          assignmentCount,
          completedAssignments,
          completionPercent: Math.round(
            (completedAssignments / assignmentCount) * 100,
          ),
        },
      ];
    }),
  );

  return {
    organizations: organizations.map((organization) => ({
      ...organization,
      teams: organization.teams.map((team) => ({
        ...team,
        availableMemberships: organization.memberships.filter(
          (membership) =>
            !teamMembershipKeys.has(`${team.id}:${membership.id}`),
        ),
      })),
      availableSeatMemberships:
        seatEligibleByOrganization.get(organization.id) ?? [],
      availableMembershipUsers: users.filter(
        (user) => !activeMembershipKeys.has(`${organization.id}:${user.id}`),
      ),
      availablePublishedCourses: publishedCourses.filter(
        (course) => !activeCourseKeys.has(`${organization.id}:${course.id}`),
      ),
      progress: progressByOrganization.get(organization.id) ?? {
        organizationId: organization.id,
        assignmentCount: 0,
        completedAssignments: 0,
        completionPercent: 0,
      },
    })),
    options: { users, publishedCourses },
    query: { ...query, organizationPage },
    pagination: {
      page: organizationPage,
      pageCount,
      total: organizationCount,
      pageSize: ORGANIZATION_PAGE_SIZE,
      hasPreviousPage: organizationPage > 1,
      hasNextPage: organizationPage < pageCount,
    },
    limits: {
      optionSearchResults: OPTION_LIMIT,
      collectionResults: ORGANIZATION_ADMIN_COLLECTION_LIMIT,
    },
  };
}
