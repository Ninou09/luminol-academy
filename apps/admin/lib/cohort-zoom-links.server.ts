import 'server-only';

import { db } from '@luminol/database';
import { isZoomParticipantLinksEnabled } from '@luminol/professional';

/** Only the existing platform-admin sessions screen calls this helper. */
export async function getCohortZoomLinksStatus(sessionIds: string[]) {
  if (!isZoomParticipantLinksEnabled(process.env)) {
    return { available: false, assignedSessionIds: [] as string[] };
  }
  if (sessionIds.length === 0) {
    return { available: true, assignedSessionIds: [] as string[] };
  }

  try {
    const links = await db.cohortSessionZoomLink.findMany({
      where: { sessionId: { in: sessionIds } },
      select: { sessionId: true },
    });
    return {
      available: true,
      assignedSessionIds: links.map(({ sessionId }) => sessionId),
    };
  } catch {
    // Misconfigured preview must not display false link status or raw errors.
    return { available: false, assignedSessionIds: [] as string[] };
  }
}
