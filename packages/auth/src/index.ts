import 'server-only';

import { auth, clerkClient } from '@clerk/nextjs/server';
import {
  captureVerifiedPortalRegistration,
  db,
  portalRegistrationCaptureEnabled,
  portalRegistrationEventId,
} from '@luminol/database';
import type { PermissionKey } from '@luminol/types';
import { Webhook } from 'svix';
import { z } from 'zod';
import { hasPermission, hasPlatformPermission } from './authorization';

export { hasPermission, hasPlatformPermission } from './authorization';

export { ClerkProvider, SignIn, SignUp, UserButton } from '@clerk/nextjs';

const clerkEmailSchema = z.object({
  id: z.string(),
  email_address: z.email(),
  verification: z.object({ status: z.string().optional() }).nullish(),
});
const clerkUserSchema = z.object({
  id: z.string().min(1),
  email_addresses: z.array(clerkEmailSchema),
  primary_email_address_id: z.string().nullable(),
  first_name: z.string().nullable(),
  last_name: z.string().nullable(),
  image_url: z.url().nullable().optional(),
  last_sign_in_at: z.number().nullable().optional(),
  updated_at: z.number().optional(),
});
const clerkEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.enum(['user.created', 'user.updated']),
    data: clerkUserSchema,
  }),
  z.object({
    type: z.literal('user.deleted'),
    data: z.object({ id: z.string().min(1) }),
  }),
]);

export type ClerkUserEvent = z.infer<typeof clerkEventSchema>;

export class AuthorizationError extends Error {
  constructor(message = 'You are not authorized to access this resource') {
    super(message);
    this.name = 'AuthorizationError';
  }
}

interface PermissionAssignment {
  permission: { key: string };
}

interface RoleAssignment {
  role: { key: string; permissions: PermissionAssignment[] };
}

export async function requireUser() {
  const { userId } = await auth();
  if (!userId) throw new AuthorizationError('Authentication required');

  const user = await db.user.findUnique({
    where: { clerkId: userId, deletedAt: null },
    include: {
      roles: {
        include: {
          role: { include: { permissions: { include: { permission: true } } } },
        },
      },
    },
  });
  if (!user) throw new AuthorizationError('User account is not synchronized');
  return user;
}

export async function requirePermission(permission: PermissionKey) {
  const user = await requireUser();
  if (!hasPermission(user.roles, permission)) throw new AuthorizationError();
  return user;
}

/**
 * Authorizes deliberately cross-organization administration. The trusted
 * authority is the synchronized server-side role/permission graph, never a
 * form field or organization identifier supplied by the browser.
 */
export async function requirePlatformPermission(permission: PermissionKey) {
  const user = await requireUser();
  if (!hasPlatformPermission(user.roles, permission))
    throw new AuthorizationError();
  return user;
}

export async function requireRole(roleKey: string) {
  const user = await requireUser();
  if (!user.roles.some(({ role }: RoleAssignment) => role.key === roleKey))
    throw new AuthorizationError();
  return user;
}

export function verifyClerkWebhook(
  payload: string,
  headers: { id: string; timestamp: string; signature: string },
  secret: string,
): ClerkUserEvent {
  // Throws when the signature or timestamp is invalid. Svix 2 no longer
  // returns the event, so the verified body is parsed here.
  new Webhook(secret).verify(payload, {
    'svix-id': headers.id,
    'svix-timestamp': headers.timestamp,
    'svix-signature': headers.signature,
  });
  return clerkEventSchema.parse(JSON.parse(payload));
}

// Compare provider snapshot versions, not local arrival time. A delayed or
// retried signed event can otherwise restore an older email or profile.
function providerSnapshotDate(value: unknown): Date | null {
  return typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= 8_640_000_000_000_000
    ? new Date(value)
    : null;
}

export async function synchronizeClerkUser(
  event: ClerkUserEvent,
): Promise<void> {
  if (event.type === 'user.deleted') {
    // Deletion is terminal for the immutable Clerk subject. Preserve a minimal
    // tombstone even if its creation webhook has not arrived yet.
    const redacted = {
      email: `deleted+${event.data.id}@invalid.local`,
      firstName: null,
      lastName: null,
      imageUrl: null,
      lastSignInAt: null,
      clerkProfileUpdatedAt: null,
      deletedAt: new Date(),
    };
    await db.user.upsert({
      where: { clerkId: event.data.id },
      create: { clerkId: event.data.id, ...redacted },
      update: redacted,
    });
    return;
  }
  const primary = event.data.email_addresses.find(
    ({ id }) => id === event.data.primary_email_address_id,
  );
  // A signed provider event proves its origin, not that the user verified an
  // address. Ignore incomplete identities until a verified update or the
  // authenticated first-visit flow provides that evidence.
  const snapshot = providerSnapshotDate(event.data.updated_at);
  if (!primary || primary.verification?.status !== 'verified' || !snapshot)
    return;

  const profile = {
    email: primary.email_address,
    clerkProfileUpdatedAt: snapshot,
    firstName: event.data.first_name,
    lastName: event.data.last_name,
    imageUrl: event.data.image_url ?? null,
    ...(event.data.last_sign_in_at != null
      ? { lastSignInAt: new Date(event.data.last_sign_in_at) }
      : {}),
  };

  // The conditional update locks an active row for the rest of this
  // transaction. It cannot remove a concurrent or previously saved tombstone.
  // Never reuse a user matching a different provider subject by email.
  await db.$transaction(async (tx) => {
    const created = await tx.user.createMany({
      data: { clerkId: event.data.id, ...profile },
      skipDuplicates: true,
    });
    if (created.count === 0) {
      const updated = await tx.user.updateMany({
        where: {
          clerkId: event.data.id,
          deletedAt: null,
          OR: [
            { clerkProfileUpdatedAt: null },
            { clerkProfileUpdatedAt: { lt: snapshot } },
          ],
        },
        data: profile,
      });
      if (updated.count !== 1) {
        const existing = await tx.user.findUnique({
          where: { clerkId: event.data.id },
          select: { deletedAt: true, clerkProfileUpdatedAt: true },
        });
        if (
          existing?.deletedAt ||
          (existing?.clerkProfileUpdatedAt &&
            existing.clerkProfileUpdatedAt.getTime() >= snapshot.getTime())
        )
          return;
        throw new Error('Clerk user could not be synchronized');
      }
    }

    // A verified update may precede the creation event. Only the transaction
    // that inserts the subject assigns the default learner role; repeated
    // messages cannot add a role to an existing staff or learner account.
    if (created.count === 1) {
      const user = await tx.user.findUniqueOrThrow({
        where: { clerkId: event.data.id },
        select: { id: true },
      });
      const studentRole = await tx.role.upsert({
        where: { key: 'student' },
        create: { key: 'student', name: 'Student' },
        update: {},
      });
      await tx.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: studentRole.id } },
        create: { userId: user.id, roleId: studentRole.id },
        update: {},
      });
    }
  });
}

/**
 * Learner-only first-visit provisioning. The authenticated Clerk session and
 * provider's verified primary email are authoritative; no browser-supplied
 * identifiers, email matching, staff roles or record linkage.
 * Existing accounts, including deleted ones, remain governed by requireUser.
 */
export async function provisionAuthenticatedLearner() {
  const { userId } = await auth();
  if (!userId) throw new AuthorizationError('Authentication required');
  const existing = await db.user.findUnique({
    where: { clerkId: userId },
    select: { id: true, deletedAt: true },
  });
  if (existing) {
    if (existing.deletedAt) throw new AuthorizationError();
    return requireUser();
  }
  const provider = await clerkClient();
  const identity = await provider.users.getUser(userId);
  const snapshot = providerSnapshotDate(identity.updatedAt);
  const primary = identity.emailAddresses.find(
    (email) => email.id === identity.primaryEmailAddressId,
  );
  if (
    identity.id !== userId ||
    !snapshot ||
    !primary ||
    primary.verification?.status !== 'verified' ||
    !z.email().safeParse(primary.emailAddress).success
  ) {
    throw new AuthorizationError('User account is not synchronized');
  }

  await db.$transaction(async (tx) => {
    const created = await tx.user.createMany({
      data: {
        clerkId: userId,
        email: primary.emailAddress,
        clerkProfileUpdatedAt: snapshot,
        firstName: identity.firstName,
        lastName: identity.lastName,
      },
      skipDuplicates: true,
    });
    if (created.count !== 1) return;
    const user = await tx.user.findUniqueOrThrow({
      where: { clerkId: userId },
    });
    const role = await tx.role.upsert({
      where: { key: 'student' },
      create: { key: 'student', name: 'Student' },
      update: {},
    });
    await tx.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: role.id } },
      create: { userId: user.id, roleId: role.id },
      update: {},
    });
    if (portalRegistrationCaptureEnabled()) {
      await captureVerifiedPortalRegistration(
        tx,
        user.id,
        userId,
        identity.createdAt,
      );
    }
  });
  // An email collision must never attach an existing record to a different
  // Clerk subject. The lookup is by the same authenticated provider ID.
  return requireUser();
}

/**
 * Capture a verified Clerk-backed student after the first real portal visit,
 * including accounts created by the signed webhook. The browser supplies no ID.
 * This never gates or grants educational access and remains off by default.
 */
export async function captureAuthenticatedLearnerRegistration() {
  if (!portalRegistrationCaptureEnabled()) return false;
  const user = await requireUser();
  if (user.roles.length !== 1 || user.roles[0]?.role.key !== 'student')
    return false;
  const previous = await db.portalRegistrationOutbox.findUnique({
    where: {
      id: portalRegistrationEventId(user.id, 'VERIFIED_STUDENT_REGISTERED'),
    },
    select: { id: true },
  });
  if (previous) return false;

  const provider = await clerkClient();
  const identity = await provider.users.getUser(user.clerkId);
  const primary = identity.emailAddresses.find(
    (email) => email.id === identity.primaryEmailAddressId,
  );
  if (
    identity.id !== user.clerkId ||
    !primary ||
    primary.verification?.status !== 'verified' ||
    !z.email().safeParse(primary.emailAddress).success
  )
    return false;

  return db.$transaction((tx) =>
    captureVerifiedPortalRegistration(
      tx,
      user.id,
      user.clerkId,
      identity.createdAt,
    ),
  );
}
