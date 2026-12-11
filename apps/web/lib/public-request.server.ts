import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

export function responseHeaders(): Headers {
  return new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Request-Id': randomUUID(),
  });
}

export function trustedClientAddress(request: Request): string | null {
  if (process.env.VERCEL !== '1') return null;
  const forwarded =
    request.headers.get('x-vercel-forwarded-for') ??
    request.headers.get('x-forwarded-for');
  const address = forwarded?.split(',')[0]?.trim();
  if (!address || address.includes('%')) return null;
  const version = isIP(address);
  if (version === 6)
    return new URL(`http://[${address}]/`).hostname.slice(1, -1);
  return version === 4 ? address : null;
}

type JsonFailure = { status: 403 | 415; error: string };

export function validateJsonRequest(request: Request): JsonFailure | null {
  const origin = request.headers.get('origin');
  if (
    request.headers.get('sec-fetch-site')?.toLowerCase() === 'cross-site' ||
    (origin !== null && origin !== new URL(request.url).origin)
  ) {
    return { status: 403, error: 'Cross-site submission is not allowed' };
  }

  const mediaType = request.headers
    .get('content-type')
    ?.split(';', 1)[0]
    ?.trim();
  if (mediaType?.toLowerCase() !== 'application/json') {
    return { status: 415, error: 'Content-Type must be application/json' };
  }

  return null;
}
