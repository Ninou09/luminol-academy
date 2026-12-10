'use server';
import { randomUUID } from 'node:crypto';
import { AuthorizationError, requireUser } from '@luminol/auth';
import { db } from '@luminol/database';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
const readSchema = z.object({
  notificationId: z.string().min(1),
  read: z.enum(['true', 'false']),
});
export async function setNotificationRead(formData: FormData) {
  const user = await requireUser();
  const input = readSchema.parse({
    notificationId: formData.get('notificationId'),
    read: formData.get('read'),
  });
  const result = await db.notification.updateMany({
    where: {
      id: input.notificationId,
      recipientId: user.id,
      channel: 'IN_APP',
    },
    data: { readAt: input.read === 'true' ? new Date() : null },
  });
  if (result.count !== 1) throw new AuthorizationError();
  revalidatePath('/notifications');
}
const preferenceSchema = z.object({
  enabled: z.enum(['on']).optional(),
  timeZone: z.string().min(1).max(100),
});
export async function updateMarketingPreference(formData: FormData) {
  const user = await requireUser();
  const input = preferenceSchema.parse({
    enabled: formData.get('enabled') ?? undefined,
    timeZone: formData.get('timeZone'),
  });
  new Intl.DateTimeFormat('en', { timeZone: input.timeZone }).format();
  const enabled = input.enabled === 'on';
  const now = new Date();
  await db.$executeRaw`
    INSERT INTO "NotificationPreference"
      (id, "userId", channel, category, enabled, "timeZone", "consentedAt", "updatedAt")
    VALUES
      (${randomUUID()}, ${user.id}, 'EMAIL', 'MARKETING', ${enabled},
        ${input.timeZone}, ${enabled ? now : null}, ${now})
    ON CONFLICT ("userId", COALESCE("organizationId", ''), "channel", "category")
    DO UPDATE SET enabled = EXCLUDED.enabled, "timeZone" = EXCLUDED."timeZone",
      "consentedAt" = EXCLUDED."consentedAt", "updatedAt" = EXCLUDED."updatedAt"
  `;
  revalidatePath('/notifications');
}
