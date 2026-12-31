import { AuthorizationError } from '@luminol/auth';
import {
  LOCALE_REQUEST_HEADER,
  parseLocale,
  parseLocalizedPathname,
  type Locale,
} from '@luminol/localization';
import { isZoomParticipantLinksEnabled } from '@luminol/professional';

import { renderLearnerZoomFailure } from '../../../../lib/learner-zoom-failure';
import { getLearnerZoomParticipantUrl } from '../../../../lib/learner-zoom.server';

const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
};

function unavailable(status: 404 | 503 = 404, locale?: Locale) {
  // Cross-origin/missing-origin requests remain empty and fail closed. For an
  // ordinary same-origin form, every unavailable outcome has exactly the same
  // public wording; the page discloses no eligibility or provider-link data.
  if (!locale) return new Response(null, { status, headers: privateHeaders });
  return new Response(renderLearnerZoomFailure(locale, status), {
    status,
    headers: {
      ...privateHeaders,
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy':
        "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  // An ordinary same-origin POST form needs no client script or provider SDK.
  // Reject cross-origin and missing Origin instead of leaking a private URL.
  const requestUrl = new URL(request.url);
  if (request.headers.get('origin') !== requestUrl.origin) return unavailable();
  const locale =
    parseLocalizedPathname(requestUrl.pathname)?.locale ??
    parseLocale(request.headers.get(LOCALE_REQUEST_HEADER));
  if (!isZoomParticipantLinksEnabled(process.env))
    return unavailable(404, locale);
  try {
    const { sessionId } = await params;
    const participantUrl = await getLearnerZoomParticipantUrl(sessionId);
    if (!participantUrl) return unavailable(404, locale);

    return new Response(null, {
      status: 303,
      headers: { ...privateHeaders, Location: participantUrl },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) return unavailable(404, locale);
    // Do not leak or log the URL, query parameters, or database error details.
    return unavailable(503, locale);
  }
}
