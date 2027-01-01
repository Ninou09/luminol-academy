import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { runtime } from '../../apps/admin/test/enquiry-journey-runtime';

// Only identity-provider I/O, CMS content and Next's request lifecycle are
// fixtures. The route, authorization, actions, transaction/audit tables and
// learner reads below are the same modules deployed by the three apps.
const { db } = await import('../../packages/database/src');
const { requireUser, requirePermission, synchronizeClerkUser } =
  await import('../../packages/auth/src');
const { POST } = await import('../../apps/web/app/api/enquiries/route');
const {
  updateEnquiryOwnership,
  transitionEnquiryStatus,
  updateEnquiryFollowUpPlan,
  updateEnquiryOutcome,
} = await import('../../apps/admin/app/enquiries/actions');
const { createEnrollment } =
  await import('../../apps/admin/app/enrollments/actions');
const { requireConsultationActor } =
  await import('../../apps/admin/lib/consultation-actor.server');
const { createClientRecord, createConsultationAppointment, clientScopeWhere } =
  await import('../../packages/database/src/consultations');
const { getLearnerDashboard } =
  await import('../../apps/portal/lib/dashboard.server');
const { getLearnerCourse } =
  await import('../../apps/portal/lib/course.server');

const run = randomUUID().slice(0, 12);
const id = (name: string) => `fixture-${name}-${run}`;
const email = (name: string) => `${id(name)}@example.test`;
const form = (data: Record<string, string>) => {
  const result = new FormData();
  for (const [k, v] of Object.entries(data)) result.set(k, v);
  return result;
};

function submit(draft: Record<string, unknown>, key = randomUUID()) {
  return POST(
    new Request('https://academy.example.test/api/enquiries', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'sec-fetch-site': 'same-origin',
        'idempotency-key': key,
      },
      body: JSON.stringify(draft),
    }),
  );
}

const testUrl = process.env.TEST_DATABASE_URL;
describe.skipIf(!testUrl)(
  'disposable PostgreSQL: enquiry to staff workflow',
  () => {
    let learnerId: string;
    let courseId: string;
    beforeAll(async () => {
      if (!testUrl || testUrl !== process.env.DATABASE_URL)
        throw new Error(
          'Use the same disposable local DATABASE_URL and TEST_DATABASE_URL.',
        );
      const url = new URL(testUrl);
      if (
        url.protocol !== 'postgresql:' ||
        !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
        url.search
      )
        throw new Error(
          'This journey suite only writes to a disposable local PostgreSQL database.',
        );
      for (const setting of [
        'RESEND_API_KEY',
        'NOTIFICATION_FROM_EMAIL',
        'TELEGRAM_BOT_TOKEN',
        'TELEGRAM_CHAT_ID',
        'TURNSTILE_SECRET_KEY',
        'VERCEL',
      ] as const)
        vi.stubEnv(setting, '');
      vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'fixtureqa');
      vi.stubEnv('NEXT_PUBLIC_SANITY_DATASET', 'qa');
      // Never call a remote provider. Unexpected outbound destinations fail the suite.
      vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL) => {
          const target = new URL(
            input instanceof Request ? input.url : String(input),
          );
          if (
            target.origin !== 'https://fixtureqa.api.sanity.io' ||
            JSON.parse(target.searchParams.get('$slug') ?? 'null') !==
              id('programme')
          )
            throw new Error('Unexpected non-fixture request');
          return Response.json({
            result: {
              _id: id('programme'),
              title: 'Fixture language programme',
              summary: 'Synthetic programme for workflow verification.',
              slug: { current: id('programme') },
              school: 'languages',
            },
          });
        }),
      );
      for (const [name, role] of [
        ['owner', 'admin'],
        ['desk', 'enquiry-agent'],
        ['consultant', 'consultant'],
        ['otherspecialist', 'consultant'],
        ['otherlearner', 'student'],
      ] as const) {
        await db.user.create({
          data: {
            id: id(name),
            clerkId: id(name),
            email: email(name),
            roles: { create: { role: { connect: { key: role } } } },
          },
        });
      }
      await synchronizeClerkUser({
        type: 'user.created',
        data: {
          id: id('learner'),
          first_name: 'Fixture',
          last_name: 'Learner',
          email_addresses: [
            {
              id: 'primary',
              email_address: email('learner'),
              verification: { status: 'verified' },
            },
          ],
          primary_email_address_id: 'primary',
          updated_at: 1_798_329_600_000,
        },
      });
      runtime.clerkId = id('learner');
      learnerId = (await requireUser()).id;
      courseId = (
        await db.course.create({
          data: {
            sanityId: id('programme'),
            slug: id('programme'),
            title: 'Fixture language programme',
            published: true,
          },
        })
      ).id;
    });
    afterAll(async () => {
      runtime.clerkId = null;
      runtime.after.length = 0;
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
      await db.$disconnect();
    });

    it('stores a verified programme once, records staff follow-up and opens the course only after authorized enrollment', async () => {
      const draft = {
        name: id('visitor'),
        email: email('learner'),
        preferredContact: 'EMAIL',
        school: 'GENERAL',
        programmeSlug: id('programme'),
        landingPath: '/en/contact',
        message: 'Fixture request only.',
        locale: 'en',
        consent: true,
      };
      const key = randomUUID();
      expect((await submit(draft, key)).status).toBe(201);
      expect((await submit(draft, key)).status).toBe(200);
      const rows = await db.enquiry.findMany({
        where: { email: email('learner') },
      });
      expect(rows).toHaveLength(1);
      const enquiry = rows[0]!;
      expect(enquiry).toMatchObject({
        status: 'NEW',
        school: 'LANGUAGES',
        programmeSlug: id('programme'),
        programmeTitleSnapshot: 'Fixture language programme',
        consent: true,
      });
      expect(runtime.after).toHaveLength(1);
      await runtime.after.shift()!();
      const queued = await db.notificationEvent.findUniqueOrThrow({
        where: {
          idempotencyKey: `enquiry-received-${enquiry.id}-${id('owner')}`,
        },
        include: { notifications: true },
      });
      expect(queued.notifications.map((item) => item.channel).sort()).toEqual([
        'EMAIL',
        'IN_APP',
      ]);
      const staffAlert = JSON.stringify(queued.payload);
      for (const privateField of [draft.name, draft.email, draft.message])
        expect(staffAlert).not.toContain(privateField);
      expect(
        await db.enrollment.count({ where: { userId: learnerId, courseId } }),
      ).toBe(0);

      runtime.clerkId = id('desk');
      await updateEnquiryOwnership(
        form({ enquiryId: enquiry.id, operation: 'assign-to-me' }),
      );
      await transitionEnquiryStatus(
        form({ enquiryId: enquiry.id, toStatus: 'IN_REVIEW' }),
      );
      await updateEnquiryFollowUpPlan(
        form({
          enquiryId: enquiry.id,
          operation: 'save',
          nextFollowUpOn: '2031-03-15',
          nextAction: 'Confirm programme details in writing.',
        }),
      );
      await transitionEnquiryStatus(
        form({ enquiryId: enquiry.id, toStatus: 'CONTACTED' }),
      );
      await updateEnquiryOutcome(
        form({
          enquiryId: enquiry.id,
          operation: 'save',
          outcome: 'Fixture follow-up recorded.',
        }),
      );
      const saved = await db.enquiry.findUniqueOrThrow({
        where: { id: enquiry.id },
        include: {
          ownershipEvents: true,
          followUpEvents: true,
          outcomeEvents: true,
          statusEvents: { orderBy: { createdAt: 'asc' } },
        },
      });
      expect(saved).toMatchObject({
        ownerUserId: id('desk'),
        status: 'CONTACTED',
        nextAction: 'Confirm programme details in writing.',
        outcome: 'Fixture follow-up recorded.',
      });
      expect(saved.statusEvents.map((event) => event.toStatus)).toEqual([
        'IN_REVIEW',
        'CONTACTED',
      ]);
      for (const events of [
        saved.ownershipEvents,
        saved.followUpEvents,
        saved.outcomeEvents,
        saved.statusEvents,
      ])
        expect(events.map((event) => event.actorUserId)).toEqual(
          events.map(() => id('desk')),
        );
      expect([
        saved.ownershipEvents.length,
        saved.followUpEvents.length,
        saved.outcomeEvents.length,
      ]).toEqual([1, 1, 1]);
      const enroll = form({ userId: learnerId, courseId });
      await expect(createEnrollment(enroll)).rejects.toMatchObject({
        name: 'AuthorizationError',
      });
      runtime.clerkId = id('owner');
      await createEnrollment(enroll);
      runtime.clerkId = id('learner');
      expect(
        await getLearnerCourse((await requireUser()).id, id('programme')),
      ).toBeNull();
      runtime.clerkId = id('owner');
      await createEnrollment(
        form({ userId: learnerId, courseId, accessConfirmation: 'confirmed' }),
      );
      runtime.clerkId = id('learner');
      expect(
        (await getLearnerDashboard((await requireUser()).id)).courses.map(
          (c) => c.id,
        ),
      ).toEqual([courseId]);
      expect(
        (await getLearnerCourse((await requireUser()).id, id('programme')))
          ?.course.id,
      ).toBe(courseId);
      runtime.clerkId = id('otherlearner');
      expect(
        (await getLearnerDashboard((await requireUser()).id)).courses,
      ).toEqual([]);
      expect(
        await getLearnerCourse((await requireUser()).id, id('programme')),
      ).toBeNull();
    });

    it('keeps a consultation request separate from booking, then scopes the confirmed appointment to the assigned specialist', async () => {
      const draft = {
        name: id('consultvisitor'),
        email: '',
        phone: '+1 202 555 0142',
        preferredContact: 'PHONE',
        school: 'PSYCHOLOGY',
        landingPath: '/fr/consultations',
        message: 'Demande de rappel de test.',
        locale: 'fr',
        consent: true,
      };
      expect((await submit({ ...draft, consent: false })).status).toBe(400);
      expect(await db.enquiry.count({ where: { name: draft.name } })).toBe(0);
      expect((await submit(draft)).status).toBe(201);
      const enquiry = await db.enquiry.findFirstOrThrow({
        where: { name: draft.name },
        include: { client: true },
      });
      expect(enquiry).toMatchObject({
        status: 'NEW',
        phone: draft.phone,
        consent: true,
        programmeSlug: null,
        client: null,
      });
      await runtime.after.shift()!();
      runtime.clerkId = id('desk');
      await expect(requireConsultationActor()).rejects.toMatchObject({
        name: 'AuthorizationError',
      });
      runtime.clerkId = id('owner');
      const owner = (await requireConsultationActor()).actor;
      expect(owner.scope).toBe('all');
      const client = await createClientRecord(db, {
        actor: owner,
        displayName: enquiry.name,
        phone: enquiry.phone,
        preferredLocale: 'fr',
        contactConsent: true,
        sourceEnquiryId: enquiry.id,
      });
      expect(client).toMatchObject({
        sourceEnquiryId: enquiry.id,
        contactConsent: true,
      });
      expect(
        await db.consultationAppointment.count({
          where: { clientId: client.id },
        }),
      ).toBe(0);
      const appointment = await createConsultationAppointment(db, {
        actor: owner,
        consultantUserId: id('consultant'),
        clientId: client.id,
        startsAt: new Date('2031-03-15T09:00:00Z'),
        durationMinutes: 60,
        mode: 'ONLINE',
        priceMinor: 300000,
      });
      expect(appointment).toMatchObject({
        status: 'CONFIRMED',
        consultantUserId: id('consultant'),
      });
      for (const [person, expectedCount] of [
        ['consultant', 1],
        ['otherspecialist', 0],
      ] as const) {
        runtime.clerkId = id(person);
        const specialist = (await requireConsultationActor()).actor;
        expect(specialist.scope).toBe('own');
        expect(
          await db.client.count({
            where: { id: client.id, ...clientScopeWhere(specialist) },
          }),
        ).toBe(expectedCount);
      }
    });

    it('never restores a deleted Clerk identity when stale events arrive out of order', async () => {
      const subject = id('deleted-before-create');
      const data = {
        id: subject,
        first_name: 'Synthetic',
        last_name: null,
        email_addresses: [
          {
            id: 'primary',
            email_address: email('deleted-before-create'),
            verification: { status: 'verified' },
          },
        ],
        primary_email_address_id: 'primary',
        updated_at: 1_798_329_600_000,
      };
      await synchronizeClerkUser({
        type: 'user.deleted',
        data: { id: subject },
      });
      await synchronizeClerkUser({ type: 'user.created', data });
      await synchronizeClerkUser({ type: 'user.updated', data });
      const tombstone = await db.user.findUniqueOrThrow({
        where: { clerkId: subject },
        include: { roles: true },
      });
      expect(tombstone.deletedAt).not.toBeNull();
      expect(tombstone.email).toBe(`deleted+${subject}@invalid.local`);
      expect(tombstone.roles).toHaveLength(0);
      runtime.clerkId = subject;
      await expect(requireUser()).rejects.toThrow('not synchronized');

      const existing = id('deleted-after-create');
      const existingData = {
        ...data,
        id: existing,
        email_addresses: [
          {
            id: 'primary',
            email_address: email('deleted-after-create'),
            verification: { status: 'verified' },
          },
        ],
      };
      await synchronizeClerkUser({ type: 'user.created', data: existingData });
      await synchronizeClerkUser({
        type: 'user.deleted',
        data: { id: existing },
      });
      await synchronizeClerkUser({ type: 'user.created', data: existingData });
      runtime.clerkId = existing;
      await expect(requireUser()).rejects.toThrow('not synchronized');
      const redacted = await db.user.findUniqueOrThrow({
        where: { clerkId: existing },
      });
      expect(redacted.firstName).toBeNull();
      expect(redacted.deletedAt).not.toBeNull();
      runtime.clerkId = null;
    });

    it('requires a verified primary identity and gives a new subject only the default student role', async () => {
      const subject = id('webhook-pending');
      const data = {
        id: subject,
        first_name: 'Synthetic',
        last_name: null,
        email_addresses: [
          {
            id: 'primary',
            email_address: email('webhook-pending'),
            verification: { status: 'unverified' },
          },
        ],
        primary_email_address_id: 'primary',
        updated_at: 1_798_329_600_000,
      };
      await synchronizeClerkUser({ type: 'user.created', data });
      expect(
        await db.user.findUnique({ where: { clerkId: subject } }),
      ).toBeNull();
      const verified = {
        ...data,
        email_addresses: [
          { ...data.email_addresses[0]!, verification: { status: 'verified' } },
        ],
      };
      await synchronizeClerkUser({ type: 'user.updated', data: verified });
      const learner = await db.user.findUniqueOrThrow({
        where: { clerkId: subject },
        include: { roles: { include: { role: true } } },
      });
      expect(learner.roles.map(({ role }) => role.key)).toEqual(['student']);
      await synchronizeClerkUser({ type: 'user.created', data: verified });
      const repeated = await db.user.findUniqueOrThrow({
        where: { clerkId: subject },
        include: { roles: { include: { role: true } } },
      });
      expect(repeated.roles.map(({ role }) => role.key)).toEqual(['student']);
      // A newer verified profile must not be overwritten by delayed or equal-version events.
      const fresh = {
        ...verified,
        updated_at: verified.updated_at + 1,
        email_addresses: [
          {
            id: 'primary',
            email_address: email('webhook-fresh'),
            verification: { status: 'verified' },
          },
        ],
      };
      await synchronizeClerkUser({ type: 'user.updated', data: fresh });
      await synchronizeClerkUser({ type: 'user.updated', data: verified });
      await synchronizeClerkUser({
        type: 'user.updated',
        data: { ...verified, updated_at: fresh.updated_at },
      });
      const latest = await db.user.findUniqueOrThrow({
        where: { clerkId: subject },
        include: { roles: { include: { role: true } } },
      });
      expect(latest.email).toBe(email('webhook-fresh'));
      expect(latest.clerkProfileUpdatedAt?.getTime()).toBe(fresh.updated_at);
      expect(latest.roles.map(({ role }) => role.key)).toEqual(['student']);

      const staffSubject = id('webhook-preexisting-staff');
      await db.user.create({
        data: {
          clerkId: staffSubject,
          email: email('webhook-preexisting-staff'),
          roles: { create: { role: { connect: { key: 'admin' } } } },
        },
      });
      await synchronizeClerkUser({
        type: 'user.created',
        data: {
          ...verified,
          id: staffSubject,
          email_addresses: [
            {
              id: 'primary',
              email_address: email('webhook-preexisting-staff'),
              verification: { status: 'verified' },
            },
          ],
        },
      });
      const staff = await db.user.findUniqueOrThrow({
        where: { clerkId: staffSubject },
        include: { roles: { include: { role: true } } },
      });
      expect(staff.roles.map(({ role }) => role.key)).toEqual(['admin']);
    });

    it('rejects anonymous, unsynced and deactivated identities; a learner cannot work the staff desk', async () => {
      runtime.clerkId = null;
      await expect(requireUser()).rejects.toThrow('Authentication required');
      runtime.clerkId = id('unsynced');
      await expect(requireUser()).rejects.toThrow('not synchronized');
      runtime.clerkId = id('learner');
      await expect(requirePermission('enquiry:work')).rejects.toMatchObject({
        name: 'AuthorizationError',
      });
      runtime.clerkId = id('otherlearner');
      await synchronizeClerkUser({
        type: 'user.deleted',
        data: { id: id('otherlearner') },
      });
      await expect(requireUser()).rejects.toThrow('not synchronized');
    });
  },
);
