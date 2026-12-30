import 'server-only';
import {
  db,
  portalRegistrationCaptureEnabled,
  portalRegistrationEventId,
} from '@luminol/database';
import { type requireUser } from '@luminol/auth';

type Account = Pick<
  Awaited<ReturnType<typeof requireUser>>,
  'id' | 'deletedAt' | 'roles'
>;

/** This is a private correlation identifier, not authentication, a CRM match, or an access token. */
export async function getOwnLearnerAccountReference(
  user: Account,
  env: NodeJS.ProcessEnv = process.env,
): Promise<string | null> {
  if (
    env.LUMINOL_PORTAL_ACCOUNT_REFERENCE_NOTICE_VERIFIED !== '1' ||
    !portalRegistrationCaptureEnabled(env) ||
    user.deletedAt !== null ||
    user.roles.length !== 1 ||
    user.roles[0]?.role.key !== 'student' ||
    !/^c[a-z0-9]{24}$/.test(user.id)
  )
    return null;
  try {
    // Recheck the role and deletion state with the projection in a single transaction.
    return await db.$transaction(async (tx) => {
      const eligible = await tx.user.findFirst({
        where: {
          id: user.id,
          deletedAt: null,
          roles: {
            some: { role: { key: 'student' } },
            every: { role: { key: 'student' } },
          },
        },
        select: { id: true },
      });
      if (!eligible) return null;
      const [created, deleted] = await Promise.all([
        tx.portalRegistrationOutbox.findUnique({
          where: {
            id: portalRegistrationEventId(
              user.id,
              'VERIFIED_STUDENT_REGISTERED',
            ),
          },
          select: { id: true, learnerId: true, event: true, verifiedAt: true },
        }),
        tx.portalRegistrationOutbox.findUnique({
          where: {
            id: portalRegistrationEventId(user.id, 'VERIFIED_STUDENT_DELETED'),
          },
          select: { id: true },
        }),
      ]);
      const cutoff = Date.parse(
        env.LUMINOL_PORTAL_REGISTRATION_CAPTURE_AFTER ?? '',
      );
      if (
        !created ||
        deleted ||
        created.learnerId !== user.id ||
        created.event !== 'VERIFIED_STUDENT_REGISTERED' ||
        !Number.isFinite(cutoff) ||
        !Number.isFinite(created.verifiedAt.getTime()) ||
        created.verifiedAt.getTime() < cutoff ||
        created.verifiedAt.getTime() > Date.now()
      )
        return null;
      return user.id;
    });
  } catch {
    // Missing schema or temporary database failure never reveals a reference.
    return null;
  }
}
