import { AuthorizationError } from '@luminol/auth';
import { isZoomParticipantLinksEnabled } from '@luminol/professional';

import { getLearnerZoomParticipantUrl } from '../../../../lib/learner-zoom.server';

const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
};

function unavailable(status = 404) {
  return new Response(null, { status, headers: privateHeaders });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  if (!isZoomParticipantLinksEnabled(process.env)) return unavailable();
  try {
    // An ordinary same-origin POST form needs no client script or provider SDK.
    // Reject cross-origin and missing Origin instead of leaking a private URL.
    if (request.headers.get('origin') !== new URL(request.url).origin) {
      return unavailable();
    }
    const { sessionId } = await params;
    const participantUrl = await getLearnerZoomParticipantUrl(sessionId);
    if (!participantUrl) return unavailable();

    return new Response(null, {
      status: 303,
      headers: { ...privateHeaders, Location: participantUrl },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) return unavailable();
    // Do not leak or log the URL, query parameters, or database error details.
    return unavailable(503);
  }
}
